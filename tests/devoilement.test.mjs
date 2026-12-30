import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

const campaign='10000000-0000-0000-0000-000000000001';
const sql=path=>readFile(new URL(path,import.meta.url),'utf8');
const secret='SECRET';
const data=(overrides={})=>({type:'npc',name:`Ursula ${secret}`,subtitle:`Soigneuse [MJ]${secret}[/MJ]`,location:'Vieille Ville',
  summary:`Soigne le quartier. [mj]${secret}[/mj]`,description:`Connu.\n\n[MJ]\n${secret}\n[/MJ]\n\nAussi connu.`,published:true,...overrides});

for(const attachments of [false,true])test(`Dévoilement progressif, ${attachments?'avec':'sans'} pièces jointes`,async t=>{
  const db=new PGlite();
  try{
    await db.exec(await sql('./fixtures/security.sql'));
    await db.exec(await sql('./fixtures/storage.sql'));
    if(attachments)await db.exec('alter table storage.objects add column metadata jsonb; create unique index storage_object_path on storage.objects(bucket_id,name);');
    for(const file of ['schema','images','deletion','annotations','lore-types',...(attachments?['attachments']:[]),'illustrations'])await db.exec(await sql(`../supabase/${file}.sql`));
    async function as(user){
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user?`00000000-0000-0000-0000-${String(user).padStart(12,'0')}`:'']);
      await db.exec(`set role ${user?'authenticated':'anon'}`);
    }
    const rpc=async(name,args,casts)=>(await db.query(`select public.${name}(${args.map((_,i)=>`$${i+1}::${casts[i]}`).join(',')}) as result`,args)).rows[0].result;
    const save=(value,id=null,version=null)=>rpc('cm_save_fiche_reveal',[campaign,id,version,JSON.stringify(value),null],['uuid','uuid','integer','jsonb','uuid[]']);
    const list=()=>rpc('cm_list_fiches',[campaign],['uuid']);
    const get=id=>rpc('cm_get_fiche',[campaign,id],['uuid','uuid']);
    const asPlayer=()=>rpc('cm_list_fiches_as_player',[campaign],['uuid']);
    const denied=(operation,code='42501')=>assert.rejects(operation,error=>{assert.equal(error.code,code,error.message);return true;});

    await as(1);
    const old=(await rpc('cm_save_fiche',[campaign,null,null,JSON.stringify(data({name:'Ancienne fiche',subtitle:'',summary:'Connue',description:''}))],['uuid','uuid','integer','jsonb'])).fiche;
    await db.exec('reset role');
    const script=await sql('../supabase/devoilement.sql');
    await db.exec(script);await db.exec(script);

    await t.test('une fiche déjà publiée garde son contenu visible',async()=>{
      await as(3);
      const fiche=(await get(old.id)).fiche;
      assert.equal(fiche.name,'Ancienne fiche');assert.equal(fiche.summary,'Connue');assert.equal(fiche.onMap,false);
    });
    await as(1);
    let fiche=(await save(data({knownName:'Ursula',imagePath:'images/pnj/ursula.jpg',mapPlace:'ursula'}))).fiche;
    const hidden=(await save(data({name:'Edran',published:false,onMap:true}))).fiche;

    await t.test('un aperçu ne donne que le nom connu',async()=>{
      assert.equal(fiche.reveal,'glimpse');
      for(const user of [3,4]){
        await as(user);
        for(const seen of [(await list()).fiches.find(item=>item.id===fiche.id),(await get(fiche.id)).fiche]){
          assert.equal(seen.name,'Ursula');
          for(const key of ['subtitle','location','summary','description'])assert.equal(seen[key],'',key);
          assert.equal(seen.imagePath,null);assert.equal(seen.mapPlace,null);assert.equal(seen.onMap,false);
          assert.ok(!JSON.stringify(seen).includes(secret));assert.ok(!('knownName' in seen));
        }
      }
    });
    await t.test('une fiche cachée reste absente, même réglée sur la carte',async()=>{
      await as(3);
      assert.ok(!(await list()).fiches.some(item=>item.id===hidden.id));
      await denied(get(hidden.id));
    });
    await t.test('sur la carte, le lieu devient connu sans le reste',async()=>{
      await as(1);fiche=(await save({...data(),onMap:true,glimpseImage:true},fiche.id,fiche.version)).fiche;
      assert.equal(fiche.knownName,'Ursula','un champ omis est conservé');
      await as(3);const seen=(await get(fiche.id)).fiche;
      assert.deepEqual([seen.onMap,seen.mapPlace,seen.location,seen.summary],[true,'ursula','Vieille Ville','']);
      assert.equal(seen.imagePath,'images/pnj/ursula.jpg');
    });
    await t.test('sans nom connu, un aperçu coupe le titre du PNJ',async()=>{
      await as(1);const other=(await save(data({name:`Néris Vaulne, ${secret}`}))).fiche;
      await as(3);assert.equal((await get(other.id)).fiche.name,'Néris Vaulne');
    });
    await t.test('une fiche révélée retire encore les passages MJ',async()=>{
      await as(1);fiche=(await save({...data(),reveal:'full'},fiche.id,fiche.version)).fiche;
      assert.ok(fiche.description.includes(secret),'le MJ garde tout son texte');
      await as(3);const seen=(await get(fiche.id)).fiche;
      assert.equal(seen.description,'Connu.\n\nAussi connu.');assert.equal(seen.subtitle,'Soigneuse');assert.equal(seen.summary,'Soigne le quartier.');
      assert.ok(!JSON.stringify(seen).includes(secret));
    });
    await t.test('une balise oubliée ou croisée cache trop plutôt que pas assez',async()=>{
      await db.exec('reset role');
      const text=async value=>(await db.query('select compendium.player_text($1) as t',[value])).rows[0].t;
      assert.equal(await text(`Vu [MJ]${secret}`),'Vu');
      assert.equal(await text(`[MJ]a[MJ]b[/MJ]${secret}[/MJ] fin`),'');
      assert.equal(await text(`a [MJ]x[/MJ]b[MJ]y[/MJ] c`),'a b c');
      assert.equal(await text('Texte simple'),'Texte simple');
      assert.equal(await text(`- Vu\n- [MJ]${secret}[/MJ]\n- Su`),'- Vu\n\n- Su');
      assert.equal(await text(`a \\[MJ\\]${secret}\\[/MJ\\] b`),'a  b','forme écrite par l’éditeur visuel');
      assert.equal(await text(`a \\[MJ\\]${secret}`),'a');
    });
    await t.test('l’aperçu du MJ est identique à la réponse d’un joueur',async()=>{
      await as(1);const preview=await asPlayer();
      await as(3);
      const strip=({fiches})=>fiches.map(({attachments,...item})=>item);
      assert.deepEqual(strip(await list()),strip(preview));
      await denied(asPlayer());
    });
    await t.test('un lieu placé sur la carte suit la visibilité de sa fiche',async()=>{
      await as(1);let lieu=(await save({...data({type:'place',name:'Planque',published:false}),mapPoint:'-120.5,33,vieille'})).fiche;
      assert.equal(lieu.mapPoint,'-120.5,33,vieille');
      await as(3);assert.ok(!(await list()).fiches.some(item=>item.id===lieu.id));
      await as(1);lieu=(await save(data({type:'place',name:'Planque'}),lieu.id,lieu.version)).fiche;
      await as(3);assert.equal((await get(lieu.id)).fiche.mapPoint,'-120.5,33,vieille');
      await as(1);assert.equal((await save({...data({type:'place',name:'Planque'}),mapPoint:null},lieu.id,lieu.version)).fiche.mapPoint,null);
    });
    await t.test('seul le MJ règle le dévoilement, avec des valeurs valides',async()=>{
      await as(3);await denied(save(data(),fiche.id,fiche.version));
      await as(1);
      for(const bad of [{reveal:'tout'},{reveal:null},{onMap:'oui'},{mapPlace:'../x'},{mapPoint:'1,2'},{mapPoint:'1,2,vieille;'},{mapPoint:3},{knownName:3}])await denied(save({...data(),...bad},fiche.id,fiche.version),'22023');
      await denied(save(data(),fiche.id,fiche.version-1),'40001');
      await as(null);await denied(list());
    });
  }finally{await db.close();}
});
