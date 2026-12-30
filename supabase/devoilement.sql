-- Run after schema.sql, images.sql, deletion.sql, annotations.sql, lore-types.sql
-- and illustrations.sql. attachments.sql stays optional and can be installed before or after.
-- Progressive disclosure: every player response is redacted here, never in the browser.
-- Can be run again. Fiches already published keep their full text; every later one starts as a glimpse.
begin;
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema='compendium' and table_name='fiches' and column_name='reveal') then
    alter table compendium.fiches add column reveal text not null default 'full' check (reveal in ('glimpse','full'));
    update compendium.fiches set reveal='glimpse' where not published;
    alter table compendium.fiches alter column reveal set default 'glimpse';
  end if;
end $$;
alter table compendium.fiches add column if not exists known_name text not null default '' check (length(known_name)<=160);
alter table compendium.fiches add column if not exists glimpse_image boolean not null default false;
alter table compendium.fiches add column if not exists on_map boolean not null default false;
-- null: deduced by the GM's browser; '': no building; 'pic': this building; 'pic:in': inside it.
alter table compendium.fiches add column if not exists map_place text check (map_place ~ '^([a-z0-9-]{1,40}(:in)?)?$');

-- A place added by the GM on the model: 'x,z,district'. Its place id is 'f-' followed by the fiche id.
alter table compendium.fiches add column if not exists map_point text check (map_point ~ '^-?[0-9]{1,4}(\.[0-9])?,-?[0-9]{1,4}(\.[0-9])?,[a-z]{1,20}$');

-- Removes [MJ]...[/MJ], also as written by the visual editor (\[MJ\]). An unclosed passage hides the rest; crossed markers hide the whole field.
create or replace function compendium.player_text(p_text text) returns text
language plpgsql immutable set search_path='' as $$
declare result text;
begin
  result:=regexp_replace(p_text,'\\?\[\s*(/?)\s*MJ\s*\\?\]','[\1MJ]','gi');
  result:=regexp_replace(result,'\[MJ\].*?(\[/MJ\]|$)','','g');
  if result ~ '\[/?MJ\]' then return ''; end if;
  -- A list item reserved for the GM must not leave an empty bullet behind.
  if result<>p_text then result:=regexp_replace(result,'(^|\n)[ \t]*([-*+]|\d+[.)])[ \t]*(?=\n|$)','\1','g'); end if;
  return trim(regexp_replace(result,E'\n{3,}',E'\n\n','g'));
end;
$$;

create or replace function compendium.fiche_view(f compendium.fiches,p_mj boolean) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  result jsonb:=compendium.fiche_json(f);
  complete boolean:=f.reveal='full';
  mapped boolean:=f.type<>'npc' or f.on_map;
begin
  if p_mj then
    return result||jsonb_build_object('reveal',f.reveal,'knownName',f.known_name,
      'glimpseImage',f.glimpse_image,'onMap',f.on_map,'mapPlace',f.map_place,'mapPoint',f.map_point);
  end if;
  -- « Ursula, dévote de Nyx » devient « Ursula » tant que la fiche n'est qu'un aperçu.
  result:=result||jsonb_build_object(
    'name',coalesce(nullif(f.known_name,''),nullif(case when complete then compendium.player_text(f.name)
        else regexp_replace(compendium.player_text(f.name),'\s*(,|\(| — | – ).*$','') end,''),'Nom inconnu'),
    'subtitle',case when complete then compendium.player_text(f.subtitle) else '' end,
    'location',case when complete or (f.type='npc' and f.on_map) then compendium.player_text(f.location) else '' end,
    'summary',case when complete then compendium.player_text(f.summary) else '' end,
    'description',case when complete then compendium.player_text(f.description) else '' end,
    'imagePath',case when complete or f.glimpse_image then f.image_path end,
    'reveal',f.reveal,'onMap',f.type='npc' and f.on_map,
    'mapPlace',case when mapped then f.map_place end,
    'mapPoint',case when f.type='place' then f.map_point end);
  if result ? 'attachments' and not complete then result:=result||jsonb_build_object('attachments','[]'::jsonb); end if;
  return result;
end;
$$;

create or replace function compendium.can_view_image(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select auth.uid() is not null and exists (
    select 1 from compendium.fiches f where f.image_path=p_path and f.deleted_at is null and (
      compendium.is_mj(f.campaign_id) or (f.published and (f.reveal='full' or f.glimpse_image) and exists (
        select 1 from public.room_members rm
        join diceforge_v2.campaign_rooms cr on cr.room_code=rm.room_code
        where cr.campaign_id=f.campaign_id and rm.user_id=auth.uid()
      ))
    )
  );
$$;

create or replace function public.cm_list_fiches(p_campaign uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare mj boolean:=compendium.require_access(p_campaign); result jsonb;
begin
  -- Players receive an order based on the names they know: the real order would hint at hidden ones.
  select coalesce(jsonb_agg(v.fiche order by v.fiche->>'name',v.id),'[]'::jsonb) into result from (
    select f.id,compendium.fiche_view(f,mj) as fiche
    from compendium.fiches f where f.campaign_id=p_campaign and f.deleted_at is null and (mj or f.published)) v;
  return jsonb_build_object('fiches',result);
end;
$$;

-- Exactly what cm_list_fiches gives to a player, for the GM's preview.
create or replace function public.cm_list_fiches_as_player(p_campaign uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if not compendium.require_access(p_campaign) then raise exception 'Aperçu réservé au MJ' using errcode='42501'; end if;
  select coalesce(jsonb_agg(v.fiche order by v.fiche->>'name',v.id),'[]'::jsonb) into result from (
    select f.id,compendium.fiche_view(f,false) as fiche
    from compendium.fiches f where f.campaign_id=p_campaign and f.deleted_at is null and f.published) v;
  return jsonb_build_object('fiches',result);
end;
$$;

create or replace function public.cm_get_fiche(p_campaign uuid,p_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare mj boolean:=compendium.require_access(p_campaign); f compendium.fiches;
begin
  select * into f from compendium.fiches where campaign_id=p_campaign and id=p_id and deleted_at is null and (mj or published);
  if not found then raise exception 'Fiche indisponible' using errcode='42501'; end if;
  return jsonb_build_object('fiche',compendium.fiche_view(f,mj),'annotations',compendium.annotations_json(p_campaign,p_id));
end;
$$;

-- Saves the text and its disclosure in one transaction, through the existing RPCs.
create or replace function public.cm_save_fiche_reveal(p_campaign uuid,p_id uuid,p_expected_version integer,p_fiche jsonb,p_attachment_ids uuid[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; saved_id uuid; f compendium.fiches;
begin
  if not compendium.require_access(p_campaign) then raise exception 'Action réservée au MJ' using errcode='42501'; end if;
  if (p_fiche ? 'reveal' and (p_fiche->>'reveal' is null or p_fiche->>'reveal' not in ('glimpse','full')))
    or (p_fiche ? 'knownName' and (jsonb_typeof(p_fiche->'knownName') is distinct from 'string' or length(p_fiche->>'knownName')>160))
    or (p_fiche ? 'glimpseImage' and jsonb_typeof(p_fiche->'glimpseImage') is distinct from 'boolean')
    or (p_fiche ? 'onMap' and jsonb_typeof(p_fiche->'onMap') is distinct from 'boolean')
    or (p_fiche ? 'mapPlace' and (jsonb_typeof(p_fiche->'mapPlace') not in ('string','null') or p_fiche->>'mapPlace' !~ '^([a-z0-9-]{1,40}(:in)?)?$'))
    or (p_fiche ? 'mapPoint' and (jsonb_typeof(p_fiche->'mapPoint') not in ('string','null') or p_fiche->>'mapPoint' !~ '^-?[0-9]{1,4}(\.[0-9])?,-?[0-9]{1,4}(\.[0-9])?,[a-z]{1,20}$'))
  then raise exception 'Réglage de dévoilement invalide' using errcode='22023'; end if;
  if p_attachment_ids is null then result:=public.cm_save_fiche(p_campaign,p_id,p_expected_version,p_fiche);
  else result:=public.cm_save_fiche_with_attachments(p_campaign,p_id,p_expected_version,p_fiche,p_attachment_ids); end if;
  saved_id:=(result->'fiche'->>'id')::uuid;
  update compendium.fiches set
    reveal=case when p_fiche ? 'reveal' then p_fiche->>'reveal' else reveal end,
    known_name=case when p_fiche ? 'knownName' then trim(p_fiche->>'knownName') else known_name end,
    glimpse_image=case when p_fiche ? 'glimpseImage' then (p_fiche->>'glimpseImage')::boolean else glimpse_image end,
    on_map=case when p_fiche ? 'onMap' then (p_fiche->>'onMap')::boolean else on_map end,
    map_place=case when p_fiche ? 'mapPlace' then p_fiche->>'mapPlace' else map_place end,
    map_point=case when p_fiche ? 'mapPoint' then p_fiche->>'mapPoint' else map_point end
    where campaign_id=p_campaign and id=saved_id returning * into f;
  return jsonb_build_object('fiche',compendium.fiche_view(f,true));
end;
$$;
revoke all on function compendium.player_text(text),compendium.fiche_view(compendium.fiches,boolean) from public,anon,authenticated;
revoke all on function public.cm_list_fiches_as_player(uuid),public.cm_save_fiche_reveal(uuid,uuid,integer,jsonb,uuid[]) from public,anon;
grant execute on function public.cm_list_fiches_as_player(uuid),public.cm_save_fiche_reveal(uuid,uuid,integer,jsonb,uuid[]) to authenticated;
notify pgrst,'reload schema';
commit;
