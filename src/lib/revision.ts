import type {Fiche,FicheDraft} from './fiches';
import {validateFiche} from './fiches';

/** Textes préparés hors du site. Le fichier reste privé : il n'est ni publié ni livré avec l'application. */
export type Suggestion='played'|'public'|'keep'|'';
type Text=Pick<FicheDraft,'type'|'name'|'subtitle'|'location'|'summary'|'description'>;
export type RevisionItem=Text&{id?:string;baseVersion?:number;suggestion:Suggestion};
export type RevisionRow={key:string;item:RevisionItem;current:Fiche|null;
  /** same : déjà à jour. changed : la fiche a été modifiée depuis la préparation du fichier. */
  status:'new'|'same'|'ready'|'changed'};
export const textFields=['name','subtitle','location','summary','description'] as const;

export function parseRevision(input:unknown):RevisionItem[]{
  const source=input as {format?:unknown;fiches?:unknown}|null;
  if(!source||source.format!=='compendium-revision'||!Array.isArray(source.fiches)||source.fiches.length>1000)throw new Error('Ce fichier n’est pas une révision du wiki.');
  return source.fiches.map((raw,position)=>{
    const entry=raw as Record<string,unknown>,valid=validateFiche({...entry,published:false,imagePath:undefined});
    if(!valid)throw new Error(`Texte invalide à la position ${position+1}.`);
    const {type,name,subtitle,location,summary,description}=valid;
    return {type,name,subtitle,location,summary,description,
      id:typeof entry.id==='string'?entry.id:undefined,baseVersion:typeof entry.baseVersion==='number'?entry.baseVersion:undefined,
      suggestion:(['played','public','keep'] as const).find(value=>value===entry.suggestion)??''};
  });
}
export function compareRevision(items:RevisionItem[],fiches:Fiche[]):RevisionRow[]{
  return items.flatMap((item,position):RevisionRow[]=>{
    const current=(item.id?fiches.find(fiche=>fiche.id===item.id):fiches.find(fiche=>fiche.type===item.type&&fiche.name===item.name))??null;
    // Fiche supprimée entre-temps : on ne la recrée pas.
    if(!current&&item.id)return [];
    const status=!current?'new':textFields.every(field=>current[field].trim()===item[field])&&current.type===item.type?'same'
      :item.baseVersion!==undefined&&current.version!==item.baseVersion?'changed':'ready';
    return [{key:item.id??`new-${position}`,item,current,status}];
  });
}
