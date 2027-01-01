import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

const campaign='10000000-0000-0000-0000-000000000001';
const uid=user=>`00000000-0000-0000-0000-${String(user).padStart(12,'0')}`;
for(const files of [false,true])test(`Le MJ efface un message sans trace, ${files?'avec':'sans'} pièces jointes`,async()=>{
  const db=new PGlite();
  const run=async path=>db.exec(await readFile(new URL(path,import.meta.url),'utf8'));
  try{
    for(const file of ['fixtures/security.sql','fixtures/storage.sql','../supabase/schema.sql','../supabase/images.sql','../supabase/deletion.sql','../supabase/annotations.sql','../supabase/lore-types.sql'])await run(file);
    if(files){await db.exec('alter table storage.objects add column metadata jsonb; create unique index storage_object_path on storage.objects(bucket_id,name);');await run('../supabase/attachments.sql');}
    await run('../supabase/effacement-mj.sql');await run('../supabase/effacement-mj.sql');
    const as=async user=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user?uid(user):'']);await db.exec(`set role ${user?'authenticated':'anon'}`);};
    const call=async(sql,args)=>(await db.query(`select public.${sql} as r`,args)).rows[0].r;
    const write=async(f,body)=>(await call('cm_save_annotation($1,$2,null,null,$3)',[campaign,f,body])).annotations.find(a=>a.body===body);
    const erase=(f,id,v)=>call('cm_delete_annotation($1,$2,$3,$4)',[campaign,f,id,v]);
    const purge=(f,id,v)=>call('cm_purge_annotation($1,$2,$3,$4)',[campaign,f,id,v]);
    const denied=(operation,code='42501')=>assert.rejects(operation,error=>{assert.equal(error.code,code,error.message);return true;});
    await as(1);
    const save=async name=>(await call('cm_save_fiche($1,null,null,$2)',[campaign,JSON.stringify({type:'place',name,subtitle:'',location:'',summary:'x',description:'',published:true})])).fiche.id;
    const place=await save('Lieu fictif'),other=await save('Autre lieu');
    const own=await write(place,'Message du MJ');
    await as(3);
    const player=await write(place,'Message du joueur');
    if(files){
      await db.exec('reset role');
      await db.query("insert into compendium.attachments(campaign_id,author_id,target,fiche_id,annotation_id,name,path,mime_type,size,linked) values($1,$2,'annotation',$3,$4,'a.txt','chemin-fictif','text/plain',10,true)",[campaign,uid(3),place,player.id]);
    }
    // Ni un joueur (même auteur), ni un autre MJ, ni un anonyme.
    for(const user of [3,4,2,null]){await as(user);await denied(()=>purge(place,player.id,1));}
    await as(1);
    await denied(()=>purge(other,player.id,1));
    await denied(()=>purge(place,player.id,9),'40001');
    assert.deepEqual((await purge(place,player.id,1)).annotations.map(a=>a.id),[own.id]);
    await erase(place,own.id,1);
    assert.deepEqual((await purge(place,own.id,2)).annotations,[]);
    await denied(()=>purge(place,own.id,2));
    await db.exec('reset role');
    assert.equal((await db.query('select count(*)::int as n from compendium.annotations')).rows[0].n,0);
    if(files){
      const file=(await db.query('select linked,annotation_id,removed_at from compendium.attachments')).rows[0];
      assert.deepEqual([file.linked,file.annotation_id,!!file.removed_at],[false,null,true]);
      await as(4);
      assert.equal((await db.query("select compendium.can_view_attachment('chemin-fictif') as r").catch(()=>({rows:[{r:false}]}))).rows[0].r,false);
    }
  }finally{await db.close();}
});
