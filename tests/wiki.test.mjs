import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';

const url=code=>`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
async function compile(name,imports={}){
  let code=ts.transpileModule(await readFile(new URL(`../src/lib/${name}.ts`,import.meta.url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  for(const [path,target] of Object.entries(imports))code=code.replace(`'${path}'`,`'${target}'`);
  return url(code);
}
const wiki=await import(await compile('wiki',{'./carte':await compile('carte')}));
const revision=await import(await compile('revision',{'./fiches':await compile('fiches')}));
const {searchFiches,buildWikiIndex,linkNames,relatedFiches,ficheHash,ficheIdFromHash,splitNoteKind,joinNoteKind}=wiki;
const {parseRevision,compareRevision}=revision;
let count=0;
const fiche=(type,name,extra={})=>({id:`f${++count}`,type,name,subtitle:'',location:'',summary:'',description:'',published:true,version:1,...extra});
const links=(text,fiches,own)=>linkNames(text,buildWikiIndex(fiches),own).filter(part=>part.fiche).map(part=>part.text);

test('la recherche ignore les accents et place les noms en tête',()=>{
  const forge=fiche('place','Forge du Test',{description:'Élodie y travaille.'}),elodie=fiche('npc','Élodie Test');
  assert.deepEqual(searchFiches([forge,elodie],'elodie').map(item=>item.name),['Élodie Test','Forge du Test']);
  assert.deepEqual(searchFiches([forge,elodie],'  '),[]);
});

test('les noms deviennent des liens, une fois chacun, sans changer le texte',()=>{
  const all=[fiche('npc','Élodie Test'),fiche('place','L’Auberge Fictive')];
  const text='Élodie entre à l’Auberge Fictive. Élodie Test ressort. Élodienne non.';
  assert.deepEqual(links(text,all),['Élodie','Auberge Fictive']);
  assert.equal(linkNames(text,buildWikiIndex(all)).map(part=>part.text).join(''),text);
  assert.deepEqual(links(text,all,all[0].id),['Auberge Fictive']);
});

test('un prénom partagé ne désigne personne, une fiche absente ne crée pas de lien',()=>{
  assert.deepEqual(links('Élodie arrive.',[fiche('npc','Élodie Un'),fiche('npc','Élodie Deux')]),[]);
  assert.deepEqual(links('Élodie arrive.',[]),[]);
});

test('les fiches liées le sont dans les deux sens',()=>{
  const npc=fiche('npc','Élodie Test'),place=fiche('place','Auberge Fictive',{description:'Tenue par Élodie Test.'}),all=[npc,place,fiche('place','Puits Isolé')];
  const index=buildWikiIndex(all);
  assert.deepEqual(relatedFiches(npc,all,index).map(item=>item.id),[place.id]);
  assert.deepEqual(relatedFiches(place,all,index).map(item=>item.id),[npc.id]);
});

test('l’adresse d’une fiche se relit et refuse le reste',()=>{
  assert.equal(ficheIdFromHash(ficheHash('0a-b1')),'0a-b1');
  for(const hash of ['','#autre','#fiche/','#fiche/a/b'])assert.equal(ficheIdFromHash(hash),null);
});

test('la nature d’une note est enregistrée dans son texte',()=>{
  assert.deepEqual(splitNoteKind(joinNoteKind('Piste','Suivre le garde.')),{kind:'Piste',text:'Suivre le garde.'});
  assert.deepEqual(splitNoteKind('Une note libre.'),{kind:null,text:'Une note libre.'});
  assert.equal(joinNoteKind('Rumeur','  '),'  ');
});

test('une révision compare sans écraser une fiche modifiée depuis',()=>{
  const text={type:'npc',subtitle:'',location:'',summary:'Résumé',description:''};
  const items=parseRevision({format:'compendium-revision',version:1,fiches:[
    {...text,id:'a',baseVersion:1,name:'A',suggestion:'keep'},{...text,id:'b',baseVersion:1,name:'B'},
    {...text,id:'c',baseVersion:1,name:'C'},{...text,id:'supprimée',baseVersion:1,name:'D'},{...text,name:'E'}]});
  const now=(id,name,extra)=>fiche('npc',name,{id,...extra});
  const rows=compareRevision(items,[now('a','A'),now('b','B',{version:2}),now('c','C',{summary:'Résumé'})]);
  assert.deepEqual(rows.map(row=>[row.item.name,row.status]),[['A','ready'],['B','changed'],['C','same'],['E','new']]);
  assert.equal(items[0].suggestion,'keep');
  assert.throws(()=>parseRevision({fiches:[]}));
  assert.throws(()=>parseRevision({format:'compendium-revision',fiches:[{...text,name:''}]}));
});
