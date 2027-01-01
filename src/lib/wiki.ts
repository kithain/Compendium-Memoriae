import type {Fiche} from './fiches';
import {properNames} from './carte';

/** Recherche et liens du wiki. Tout part des fiches reçues du serveur : rien de caché ne peut apparaître. */
export const searchable=(value:string)=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/’/g,"'").toLocaleLowerCase('fr');

/** Nom, puis rôle et lieu, puis texte : les meilleurs résultats d'abord. */
export function searchFiches(fiches:Fiche[],query:string):Fiche[]{
  const words=searchable(query).split(/\s+/).filter(Boolean);
  if(!words.length)return [];
  return fiches.flatMap(fiche=>{
    const name=searchable(fiche.name),line=searchable(`${fiche.name} ${fiche.subtitle} ${fiche.location}`),all=`${line} ${searchable(`${fiche.summary} ${fiche.description}`)}`;
    if(!words.every(word=>all.includes(word)))return [];
    const rank=name.startsWith(words[0])&&words.every(word=>name.includes(word))?0:words.every(word=>name.includes(word))?1:words.every(word=>line.includes(word))?2:3;
    return [{fiche,rank}];
  }).sort((left,right)=>left.rank-right.rank||left.fiche.name.localeCompare(right.fiche.name,'fr')).map(({fiche})=>fiche);
}

const clean=(name:string)=>name.replace(/’/g,"'").replace(/\([^)]*\)/g,' ').replace(/[«»]/g,' ').replace(/\s+/g,' ').trim();
const withoutArticle=(name:string)=>name.replace(/^(le|la|les) |^l'/i,'');
/** Noms courts employés dans les textes et par les joueurs. */
const shortNames:Record<string,string[]>={
  'Syndicat des Brumes':['Syndicat'],'Royaume de Caldris':['Caldris'],'Ordre de Nyx':['Nyx'],
  'Auberge Le Pic Brisé':['Pic Brisé'],'Hôtel de Ville de Valombre':['Hôtel de Ville'],
  'Terrasses des Six Thanes':['Six Thanes'],'Conseil de Valombre':['Conseil'],
  'Valombre et la Nuit de Nyx':['Nuit de Nyx','Déchirure'],
  'Croyances et rapports entre les peuples':['Concordat'],
};
export type WikiIndex={byName:Map<string,Fiche>;pattern:RegExp|null};
export function buildWikiIndex(fiches:Fiche[]):WikiIndex{
  const byName=new Map<string,Fiche>(),clash=new Set<string>();
  const add=(name:string,fiche:Fiche)=>{
    if(name.length<3)return;
    const known=byName.get(name);
    if(known&&known.id!==fiche.id)clash.add(name);else byName.set(name,fiche);
  };
  for(const fiche of fiches){
    const full=clean(fiche.name),bare=withoutArticle(full);
    add(bare,fiche);
    const head=bare.split(/,| — | – /)[0].trim();
    if(head.includes(' '))add(head,fiche);
    for(const name of shortNames[bare]??[])add(name,fiche);
  }
  // Un prénom ne sert de lien que s'il désigne une seule personne et aucun autre nom.
  const firsts=new Map<string,Fiche|null>();
  for(const fiche of fiches)if(fiche.type==='npc'){
    const first=properNames(fiche.name)[0];
    if(first)firsts.set(first,firsts.has(first)?null:fiche);
  }
  for(const [first,fiche] of firsts)if(fiche&&!byName.has(first))byName.set(first,fiche);
  for(const name of clash)byName.delete(name);
  const names=[...byName.keys()].sort((left,right)=>right.length-left.length);
  return {byName,pattern:names.length?new RegExp(`(?<![\\p{L}\\p{N}-])(?:${names.map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')})(?![\\p{L}\\p{N}-])`,'gu'):null};
}
export type WikiPart={text:string;fiche?:Fiche};
/** Découpe un texte ; chaque fiche n'est liée qu'à sa première mention. */
export function linkNames(text:string,index:WikiIndex,ownId?:string):WikiPart[]{
  if(!index.pattern)return [{text}];
  const parts:WikiPart[]=[],done=new Set<string>();let from=0;
  // Même longueur avant et après : les positions restent justes.
  for(const match of text.replace(/’/g,"'").matchAll(index.pattern)){
    const fiche=index.byName.get(match[0]);
    if(!fiche||fiche.id===ownId||done.has(fiche.id))continue;
    done.add(fiche.id);
    if(match.index>from)parts.push({text:text.slice(from,match.index)});
    parts.push({text:text.slice(match.index,match.index+match[0].length),fiche});
    from=match.index+match[0].length;
  }
  if(from<text.length)parts.push({text:text.slice(from)});
  return parts;
}
const body=(fiche:Fiche)=>`${fiche.subtitle}\n${fiche.location}\n${fiche.summary}\n${fiche.description}`;
/** Fiches citées par celle-ci, puis celles qui la citent. */
export function relatedFiches(fiche:Fiche,fiches:Fiche[],index:WikiIndex):Fiche[]{
  const found=new Map<string,Fiche>();
  for(const part of linkNames(body(fiche),index,fiche.id))if(part.fiche)found.set(part.fiche.id,part.fiche);
  for(const other of fiches)if(other.id!==fiche.id&&!found.has(other.id)
    &&linkNames(body(other),index,other.id).some(part=>part.fiche?.id===fiche.id))found.set(other.id,other);
  return [...found.values()];
}

/** Adresse d'une fiche, à partager avec le groupe. Elle ne contient aucun nom. */
export const ficheHash=(id:string)=>`#fiche/${id}`;
export const ficheIdFromHash=(hash:string)=>/^#fiche\/([\w-]{1,64})$/.exec(hash)?.[1]??null;

/** Nature d'une note. Elle s'écrit au début du texte, donc reste lisible partout. */
export const noteKinds=['Rumeur','Piste','Question'] as const;
export type NoteKind=typeof noteKinds[number];
export function splitNoteKind(text:string):{kind:NoteKind|null;text:string}{
  const match=/^(Rumeur|Piste|Question) : /.exec(text);
  return match?{kind:match[1] as NoteKind,text:text.slice(match[0].length)}:{kind:null,text};
}
export const joinNoteKind=(kind:NoteKind|null,text:string)=>kind&&text.trim()?`${kind} : ${text}`:text;
