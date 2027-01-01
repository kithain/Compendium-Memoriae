import {createContext,useContext} from 'react';
import type {Fiche} from '../lib/fiches';
import {ficheHash,linkNames,type WikiIndex} from '../lib/wiki';

export type WikiContext={index:WikiIndex;ownId?:string;open:(fiche:Fiche)=>void};
const Context=createContext<WikiContext|null>(null);
/** Seuls les textes affichés sont entourés. L'éditeur reste en dehors : il ne doit pas enregistrer ces liens. */
export const WikiLinks=Context.Provider;

export function LinkedText({text}:{text:string}){
  const wiki=useContext(Context);
  if(!wiki)return <>{text}</>;
  return <>{linkNames(text,wiki.index,wiki.ownId).map((part,index)=>part.fiche
    ?<a key={index} className="wiki-link" href={ficheHash(part.fiche.id)} onClick={event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey)return;
      event.preventDefault();wiki.open(part.fiche!);
    }}>{part.text}</a>:part.text)}</>;
}
