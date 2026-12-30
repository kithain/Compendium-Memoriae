import type {Fiche,FicheDraft} from './fiches';

export type RevealLevel='hidden'|'glimpse'|'full';
/** Réglages lus et enregistrés par le MJ. Absents tant que supabase/devoilement.sql n'est pas installé. */
export type RevealFields={reveal?:'glimpse'|'full';knownName?:string;glimpseImage?:boolean;onMap?:boolean;mapPlace?:string|null;
  /** « x,z,quartier » d'un lieu ajouté par le MJ sur la maquette. */
  mapPoint?:string|null};

export const levelOf=(fiche:Pick<FicheDraft,'published'|'reveal'>):RevealLevel=>!fiche.published?'hidden':fiche.reveal??'full';
export const levelPatch=(level:RevealLevel)=>level==='hidden'?{published:false}:{published:true,reveal:level};
export const levelLabels:Record<RevealLevel,string>={hidden:'Caché',glimpse:'Aperçu',full:'Révélé'};
export const levelHelp:Record<RevealLevel,string>={
  hidden:'Les joueurs ne savent pas que cette fiche existe.',
  glimpse:'Les joueurs voient seulement le nom connu, et l’illustration si vous l’autorisez.',
  full:'Les joueurs lisent la fiche, sans les passages réservés au MJ.',
};
/** Nom reçu par les joueurs, calculé comme sur le serveur. En aperçu, le titre après la virgule est retiré. */
export function shownName(fiche:Pick<FicheDraft,'name'|'knownName'|'published'|'reveal'>):string{
  if(fiche.knownName?.trim())return fiche.knownName.trim();
  const clean=splitSecrets(fiche.name).filter(part=>!part.secret).map(part=>part.text).join(' ');
  return (levelOf(fiche)==='full'?clean:clean.replace(/\s*(,|\(| — | – ).*$/,''))||'Nom inconnu';
}
/** Rencontrer un PNJ encore caché lui donne un aperçu, avec son visage si son nom n'est pas masqué. */
export function meetPatch(fiche:Pick<FicheDraft,'published'|'reveal'|'knownName'>,met:boolean):RevealFields&{published?:boolean}{
  return met&&levelOf(fiche)==='hidden'?{onMap:true,published:true,reveal:'glimpse',...(fiche.knownName?.trim()?{}:{glimpseImage:true})}:{onMap:met};
}
export function revealFields(fiche:Fiche):RevealFields{
  return fiche.reveal===undefined?{}:{reveal:fiche.reveal,knownName:fiche.knownName??'',glimpseImage:fiche.glimpseImage??false,onMap:fiche.onMap??false,mapPlace:fiche.mapPlace??null,...(fiche.mapPoint===undefined?{}:{mapPoint:fiche.mapPoint})};
}

// L'éditeur visuel écrit \[MJ\] : les deux formes comptent, comme côté serveur.
const passage=/\\?\[\s*MJ\s*\\?\]([\s\S]*?)(?:\\?\[\s*\/\s*MJ\s*\\?\]|$)/gi;
/** Découpe un texte pour l'affichage du MJ. Le retrait pour les joueurs est fait par le serveur. */
export function splitSecrets(text:string):{secret:boolean;text:string}[]{
  const parts:{secret:boolean;text:string}[]=[];let from=0;
  for(const match of text.matchAll(passage)){
    if(match.index>from)parts.push({secret:false,text:text.slice(from,match.index)});
    parts.push({secret:true,text:match[1]});from=match.index+match[0].length;
  }
  if(from<text.length)parts.push({secret:false,text:text.slice(from)});
  // Une puce entièrement réservée ne laisse pas de tiret seul.
  return parts.map(part=>({...part,text:part.text.replace(/(^|\n)[ \t]*([-*+]|\d+[.)])[ \t]*$/,'').trim()})).filter(part=>part.text);
}
