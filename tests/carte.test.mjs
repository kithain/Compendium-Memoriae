import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';

const root=new URL('../',import.meta.url);
const source=ts.transpileModule(await readFile(new URL('src/lib/carte.ts',root),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {buildIndex,placesIn,districtsIn,playerMap,withPoints,pointId,peopleOfPlace,peopleOfDistrict,properNames}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const map=JSON.parse(await readFile(new URL('src/lib/carte-lieux.json',root),'utf8'));
let count=0;
const fiche=(type,name,location='',description='')=>({id:`f${++count}`,type,name,location,description,subtitle:'',summary:'',published:true,version:1});
const placesOf=(index,name)=>index.people.find(person=>person.fiche.name===name).places;

test('le champ de lieu désigne un bâtiment, avec ou sans accents',()=>{
  assert.deepEqual(placesIn('Mine d’Argent, Profondeurs de la Mine',map),['mine']);
  assert.deepEqual(placesIn('auberge le pic brise',map),['pic']);
  assert.deepEqual(placesIn('Vieille Ville',map),[]);
  assert.deepEqual(districtsIn('Terrasses Naines, Centre Civique',map).sort(),['centre','terrasses']);
});

test('un PNJ est retrouvé par son nom dans la fiche du lieu',()=>{
  const garrek=fiche('npc','Garrek l\'armurier, armurier de la Vieille Ville','Vieille Ville');
  const ruelle=fiche('place','Armurerie de la Ruelle','Vieille Ville','Garrek garde une gourdine sous le comptoir.');
  const index=buildIndex([garrek,ruelle],map);
  assert.deepEqual(placesOf(index,garrek.name),['ruelle']);
  assert.equal(peopleOfPlace(index,'ruelle').length,1);
  assert.equal(peopleOfDistrict(index,'vieille',map).length,0);
});

test('sans la fiche du lieu, le lien n’est pas révélé',()=>{
  const garrek=fiche('npc','Garrek l\'armurier','Vieille Ville');
  const index=buildIndex([garrek],map);
  assert.deepEqual(placesOf(index,garrek.name),[]);
  assert.equal(peopleOfDistrict(index,'vieille',map).length,1);
});

test('le lieu écrit par le MJ remplace la déduction',()=>{
  const ursula=fiche('npc','Ursula, apothicaire','Maison des Retours, Vieille Ville');
  assert.deepEqual(placesOf(buildIndex([ursula],map),ursula.name),['retours']);
});

test('les homonymes et les noms composés ne créent pas de faux lien',()=>{
  const penne=fiche('npc','Aldric Penne, libraire','Centre Civique');
  assert.deepEqual(placesOf(buildIndex([penne],map),penne.name),[]);
  const vaulne=fiche('npc','Néris Vaulne, absolveuse','');
  assert.deepEqual(placesOf(buildIndex([vaulne],map),vaulne.name),[]);
  assert.deepEqual(properNames('Homme de main du Syndicat'),[]);
});

test('une pièce est rangée dans son bâtiment',()=>{
  const chambre=fiche('place','Chambre 12 — Auberge du Pic Brisé','Vieille Ville'),auberge=fiche('place','Auberge « Le Pic Brisé »','Vieille Ville');
  const index=buildIndex([chambre,auberge],map);
  assert.equal(index.ficheByPlace.get('pic').id,auberge.id);
  assert.deepEqual(index.inside.map(item=>[item.fiche.id,item.places]),[[chambre.id,['pic']]]);
});

test('le bâtiment choisi par le MJ passe avant tout, même sous un nom d’emprunt',()=>{
  const lieu={...fiche('place','La blanchisserie'),mapPlace:'retours'},cave={...fiche('place','Une cave'),mapPlace:'retours:in'};
  const inconnu={...fiche('npc','Un soigneur','Auberge du Pic Brisé'),mapPlace:'retours',onMap:true},ailleurs={...fiche('npc','Brand','Auberge du Pic Brisé'),mapPlace:''};
  const index=buildIndex([lieu,cave,inconnu,ailleurs],map);
  assert.equal(index.ficheByPlace.get('retours').id,lieu.id);
  assert.deepEqual(index.inside.map(item=>item.fiche.id),[cave.id]);
  assert.deepEqual(placesOf(index,'Un soigneur'),['retours']);
  assert.deepEqual(placesOf(index,'Brand'),[]);
});

test('un lieu n’est nommé que par une fiche visible ou un PNJ rencontré',()=>{
  const rencontre={...fiche('npc','Brand'),mapPlace:'pic',onMap:true},cache={...fiche('npc','Garrek'),mapPlace:'ruelle',onMap:false};
  assert.deepEqual(playerMap(buildIndex([rencontre,cache,fiche('place','Maison Aster')],map),map).places.map(place=>place.id).sort(),['aster','pic']);
  const masque=playerMap(buildIndex([{...fiche('place','Une façade close'),mapPlace:'retours'}],map),map).places;
  assert.deepEqual(masque.map(place=>[place.name,place.text]),[['Une façade close','']]);
});

test('une maison nommée par le MJ devient un lieu avec ses PNJ',()=>{
  const planque={...fiche('place','Planque du Syndicat'),id:'abc',mapPlace:null,mapPoint:'-120.5,33,vieille'};
  const brek={...fiche('npc','Brek','Vieille Ville'),mapPlace:'f-abc',onMap:true};
  const plan=withPoints(map,[planque,brek]),index=buildIndex([planque,brek],plan);
  assert.equal(plan.places.length,map.places.length+1);assert.equal(index.placeByFiche.get('abc'),pointId(planque));
  assert.deepEqual(placesOf(index,'Brek'),['f-abc']);
  assert.deepEqual(playerMap(index,plan).places.map(place=>[place.name,place.point.x]),[['Planque du Syndicat',-120.5]]);
  const cache=withPoints(map,[brek]);
  assert.deepEqual(placesOf(buildIndex([brek],cache),'Brek'),[],'le lieu caché ne se voit pas à travers son PNJ');
  assert.equal(withPoints(map,[{...planque,mapPoint:'1,2,ailleurs'}]).places.length,map.places.length);
});

test('la carte publiée correspond à la liste des lieux',async()=>{
  const page=await readFile(new URL('carte/index.html',root),'utf8');
  for(const place of map.places)assert.ok(page.includes(`['${place.id}','${place.district}',`),place.id);
});
