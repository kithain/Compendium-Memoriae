-- À exécuter après annotations.sql (et attachments.sql s'il est utilisé). Peut être réexécuté.
-- Le MJ efface définitivement un message, le sien ou celui d'un joueur, sans laisser de trace.
begin;
create or replace function public.cm_purge_annotation(p_campaign uuid,p_fiche uuid,p_id uuid,p_expected_version integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare mj boolean:=compendium.require_access(p_campaign); a compendium.annotations;
begin
  if not mj then raise exception 'Seul le MJ peut effacer un message définitivement' using errcode='42501'; end if;
  perform 1 from compendium.fiches where campaign_id=p_campaign and id=p_fiche and deleted_at is null for share;
  if not found then raise exception 'Fiche indisponible' using errcode='42501'; end if;
  select * into a from compendium.annotations where id=p_id and campaign_id=p_campaign and fiche_id=p_fiche for update;
  if not found then raise exception 'Annotation indisponible' using errcode='42501'; end if;
  if p_expected_version is distinct from a.version then raise exception 'Ce message a changé. Actualisez la fiche avant de le supprimer.' using errcode='40001'; end if;
  -- Les fichiers joints sont détachés et retirés : plus aucun lecteur n'y accède par ce message.
  if to_regclass('compendium.attachments') is not null then
    update compendium.attachments set linked=false,annotation_id=null,removed_at=coalesce(removed_at,clock_timestamp()) where annotation_id=p_id;
  end if;
  delete from compendium.annotations where id=p_id and campaign_id=p_campaign and fiche_id=p_fiche;
  return jsonb_build_object('annotations',compendium.annotations_json(p_campaign,p_fiche));
end;
$$;
revoke all on function public.cm_purge_annotation(uuid,uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.cm_purge_annotation(uuid,uuid,uuid,integer) to authenticated;
notify pgrst,'reload schema';
commit;
