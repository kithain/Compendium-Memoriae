import type {Fiche} from './fiches';

/** Lieux de la maquette, générés par `output/valombre-3d/js/assembler.mjs`. */
export type MapPlace={id:string;district:string;name:string;text:string;proposal:number;
  /** Position d'un lieu ajouté par le MJ, absent de la maquette d'origine. */
  point?:{x:number;z:number}};
export type MapDistrict={id:string;name:string};
export type MapData={districts:MapDistrict[];places:MapPlace[]};
export type MapTarget={kind:'place'|'zone';id:string};

/** Autres noms sous lesquels une fiche peut désigner un lieu ou un quartier de la maquette. */
const placeAliases:Record<string,string[]>={
  mairie:['hotel de ville de valombre'],coeur:["cour de l'université"],change:['comptoir de change des terrasses'],
  temple:['temple de Smednir'],marteau:["marteau d'étain"],pic:['pic brisé'],mine:["mine d'argent",'profondeurs de la mine'],
  cafe:['le Fil et la Tasse'],tiss:['taudis des Tisserands'],
};
const districtAliases:Record<string,string[]>={
  savoir:['université arcanique','université'],hauteurs:['les hauteurs'],
  avant:['quartier des tisserands','rue des tisserands'],abords:['environs de valombre'],
};
/** Les lieux d'une autre époque ne se déduisent jamais d'un simple nom. */
const pastDistrict='avant';

export function normalize(value:string):string{
  return value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim();
}
const bare=(value:string)=>normalize(value.replace(/\([^)]*\)/g,' ')).replace(/^(le|la|les|l) /,'');
const contains=(text:string,key:string)=>` ${text} `.includes(` ${key} `);
const cache=new WeakMap<MapPlace,string[]>();
function placeKeys(place:MapPlace):string[]{
  let keys=cache.get(place);
  // L'ancien quartier et l'actuel portent le même nom : ce nom seul désigne l'ancien.
  if(!keys){keys=[...(place.id==='tiss'?[]:[bare(place.name)]),...(placeAliases[place.id]??[]).map(bare)];cache.set(place,keys);}
  return keys;
}

/** Lieux nommés dans un champ « Lieu connu » ou « Quartier ou région ». */
export function placesIn(location:string,map:MapData):string[]{
  const text=normalize(location);
  return map.places.filter(place=>placeKeys(place).some(key=>contains(text,key))).map(place=>place.id);
}
export function districtsIn(location:string,map:MapData):string[]{
  const text=normalize(location);
  return map.districts.filter(({id,name})=>[name,...(districtAliases[id]??[])].some(key=>contains(text,normalize(key)))).map(({id})=>id);
}
/** Fiche qui décrit exactement ce lieu de la maquette. */
export function ficheOfPlace(place:MapPlace,fiches:Fiche[]):Fiche|undefined{
  const keys=[bare(place.name),...(placeAliases[place.id]??[]).filter(()=>place.id!=='mine'&&place.id!=='tiss').map(bare)];
  return fiches.find(fiche=>fiche.type==='place'&&keys.includes(bare(fiche.name)));
}

const commonWords=new Set(['maitre','soeur','emissaire','homme','escouade','patrouille','etudiants','gardes','personnel','champion','presence','collecteur','coursier','officiants','marchand','ancien']);
/** Noms propres d'un PNJ : « Garrek l'armurier, armurier… » donne « Garrek ». */
export function properNames(name:string):string[]{
  const head=name.split(/,| — | – |\(|«/)[0].trim();
  if(/\s(de|du|des)\s/.test(head)&&!/\svon\s/.test(head))return [];
  return head.split(/\s+/).filter(word=>word.length>=3&&/^\p{Lu}/u.test(word)&&!/['’]/.test(word)&&!commonWords.has(normalize(word)));
}
const escape=(value:string)=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const names=(text:string,word:string)=>new RegExp(`(?<![\\p{L}-])${escape(word)}(?![\\p{L}-])`,'u').test(text);

/** Identifiant de lieu d'une fiche placée par le MJ sur une maison. */
export const pointId=(fiche:Fiche)=>`f-${fiche.id}`;
/** Ajoute à la maquette les maisons nommées par le MJ. Un joueur ne reçoit que celles des fiches visibles. */
export function withPoints(map:MapData,fiches:Fiche[]):MapData{
  const added=fiches.flatMap((fiche):MapPlace[]=>{
    if(fiche.type!=='place'||!fiche.mapPoint)return [];
    const [x,z,district]=fiche.mapPoint.split(',');
    if(!Number.isFinite(+x)||!Number.isFinite(+z)||!map.districts.some(zone=>zone.id===district))return [];
    return [{id:pointId(fiche),district,name:fiche.name,text:'',proposal:0,point:{x:+x,z:+z}}];
  });
  return added.length?{...map,places:[...map.places,...added]}:map;
}

export type PersonLink={fiche:Fiche;places:string[];districts:string[];guessed:boolean};
export type MapIndex={
  ficheByPlace:Map<string,Fiche>;
  placeByFiche:Map<string,string>;
  people:PersonLink[];
  /** Fiches de lieux situées dans un bâtiment ou un quartier sans être un point de la maquette. */
  inside:{fiche:Fiche;places:string[];districts:string[]}[];
};

/**
 * Tout se déduit des fiches reçues du serveur. Un joueur ne peut donc pas voir
 * sur la carte un lien tiré d'un brouillon.
 */
export function buildIndex(fiches:Fiche[],map:MapData):MapIndex{
  const ficheByPlace=new Map<string,Fiche>(),placeByFiche=new Map<string,string>();
  const link=(id:string,fiche:Fiche|undefined)=>{
    if(fiche&&!placeByFiche.has(fiche.id)&&!ficheByPlace.has(id)){ficheByPlace.set(id,fiche);placeByFiche.set(fiche.id,id);}
  };
  for(const fiche of fiches)if(map.places.some(place=>place.point&&place.id===pointId(fiche)))link(pointId(fiche),fiche);
  // Le lien enregistré par le MJ passe avant le nom, qui peut être masqué aux joueurs.
  for(const fiche of fiches)if(fiche.type==='place'&&fiche.mapPlace&&map.places.some(place=>place.id===fiche.mapPlace))link(fiche.mapPlace,fiche);
  const unlinked=fiches.filter(fiche=>fiche.mapPlace==null&&!placeByFiche.has(fiche.id));
  for(const place of map.places)link(place.id,ficheOfPlace(place,unlinked));
  const npcs=fiches.filter(fiche=>fiche.type==='npc');
  const counts=new Map<string,number>();
  for(const npc of npcs)for(const word of new Set(properNames(npc.name)))counts.set(word,(counts.get(word)??0)+1);
  const districtOf=(id:string)=>map.places.find(place=>place.id===id)!.district;
  const present=map.places.filter(place=>place.district!==pastDistrict);
  const people=npcs.map((fiche):PersonLink=>{
    const districts=districtsIn(fiche.location,map),explicit=placesIn(fiche.location,map);
    if(fiche.mapPlace!=null)return {fiche,places:map.places.filter(place=>place.id===fiche.mapPlace).map(place=>place.id),districts,guessed:false};
    if(explicit.length)return {fiche,places:explicit,districts,guessed:false};
    const words=properNames(fiche.name).filter(word=>counts.get(word)===1);
    const about=normalize(`${fiche.name} ${fiche.subtitle} ${fiche.summary}`);
    const allowed=(place:MapPlace)=>!districts.length||districts.includes(place.district);
    let places=present.filter(place=>allowed(place)&&(words.some(word=>names(place.name,word))||placeKeys(place).some(key=>contains(about,key))));
    if(!places.length)places=present.filter(place=>{
      const text=ficheByPlace.get(place.id);
      return allowed(place)&&!!text&&words.some(word=>names(`${text.subtitle} ${text.summary} ${text.description}`,word));
    });
    // Un nom cité partout ne situe personne : il reste au niveau du quartier.
    if(places.length>2)places=[];
    return {fiche,places:places.map(place=>place.id),districts,guessed:places.length>0};
  });
  const inside=fiches.filter(fiche=>fiche.type==='place'&&!placeByFiche.has(fiche.id)).map(fiche=>{
    const places=fiche.mapPlace==null?placesIn(`${fiche.name} , ${fiche.location}`,map)
      :map.places.filter(place=>`${place.id}:in`===fiche.mapPlace).map(place=>place.id);
    return {fiche,places,districts:[...new Set([...districtsIn(fiche.location,map),...places.map(districtOf)])]};
  });
  return {ficheByPlace,placeByFiche,people,inside};
}

export const peopleOfPlace=(index:MapIndex,id:string)=>index.people.filter(person=>person.places.includes(id));
/** Personnes du quartier qui n'ont pas de bâtiment dans ce quartier. */
export const peopleOfDistrict=(index:MapIndex,id:string,map:MapData)=>index.people.filter(person=>
  person.districts.includes(id)&&!person.places.some(place=>map.places.some(item=>item.id===place&&item.district===id)));

/** Fiches qui comptent sur la carte d'un joueur : un PNJ n'y entre qu'une fois rencontré. */
export const onPlayerMap=(fiche:Fiche)=>fiche.type!=='npc'||!!fiche.onMap;
/** Carte des joueurs : un bâtiment y est nommé par une fiche visible ou un PNJ rencontré sur place. */
export function playerMap(index:MapIndex,map:MapData):MapData{
  const known=new Set([...index.ficheByPlace.keys(),...index.inside.flatMap(item=>item.places),
    ...index.people.filter(person=>person.fiche.onMap).flatMap(person=>person.places)]);
  return {districts:map.districts,places:map.places.filter(place=>known.has(place.id))
    .map(place=>({...place,name:index.ficheByPlace.get(place.id)?.name??place.name,text:'',proposal:0}))};
}
