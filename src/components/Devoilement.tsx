import {useState} from 'react';
import {Lock,MapPin} from 'lucide-react';
import type {Fiche} from '../lib/fiches';
import {levelHelp,levelLabels,levelOf,levelPatch,meetPatch,shownName,splitSecrets,type RevealFields,type RevealLevel} from '../lib/devoilement';
import type {MapData,MapIndex} from '../lib/carte';
import StructuredContent from './StructuredContent';
import {Checkbox} from './ui/checkbox';

const levels:RevealLevel[]=['hidden','glimpse','full'];
export type RevealPatch=RevealFields&{published?:boolean};

export function LevelChoice({value,onChange,disabled,label}:{value:RevealLevel;onChange:(level:RevealLevel)=>void;disabled:boolean;label:string}){
  return <div className="reveal-levels" role="group" aria-label={label}>{levels.map(level=>
    <button key={level} type="button" aria-pressed={value===level} disabled={disabled} onClick={()=>{if(level!==value)onChange(level);}}>{levelLabels[level]}</button>)}</div>;
}
/** Texte complet du MJ, avec les passages réservés bien visibles. */
export function GMText({text}:{text:string}){
  return <>{splitSecrets(text).map((part,index)=>part.secret
    ?<aside key={index} className="secret-passage"><span><Lock size={13}/>MJ seulement</span><StructuredContent text={part.text}/></aside>
    :<StructuredContent key={index} text={part.text}/>)}</>;
}
export function RevealControls({fiche,index,map,disabled,onPatch,onPlace}:{fiche:Fiche;index:MapIndex;map:MapData;disabled:boolean;
  /** Choisir une maison ordinaire sur la maquette. */
  onPlace?:()=>void;onPatch:(patch:RevealPatch)=>void}){
  const level=levelOf(fiche),npc=fiche.type==='npc',place=fiche.type==='place';
  if(fiche.reveal===undefined)return <section className="reveal-box"><h3>Ce que voient les joueurs</h3><p className="editor-help">Le dévoilement progressif s’active en exécutant <code>supabase/devoilement.sql</code> dans Supabase. D’ici là, aucun PNJ n’apparaît sur la carte.</p></section>;
  const link=(npc?index.people:index.inside).find(item=>item.fiche.id===fiche.id);
  const main=index.placeByFiche.get(fiche.id),current=main??link?.places[0]??'';
  const auto=fiche.mapPlace==null&&current?map.places.find(item=>item.id===current)?.name:undefined;
  const secret=npc&&current.startsWith('f-')&&levelOf(index.ficheByPlace.get(current)??fiche)==='hidden';
  const move=(id:string)=>{if(id!==current)onPatch({...(fiche.mapPoint?{mapPoint:null}:{}),mapPlace:!id?'':place&&index.ficheByPlace.has(id)&&index.ficheByPlace.get(id)!.id!==fiche.id?`${id}:in`:id});};
  return <section className="reveal-box" aria-label="Ce que voient les joueurs">
    <h3>Ce que voient les joueurs</h3>
    <LevelChoice value={level} disabled={disabled} label="Niveau de dévoilement" onChange={next=>onPatch(levelPatch(next))}/>
    <p className="editor-help">{levelHelp[level]}{level!=='hidden'&&<> Nom affiché : <strong>{shownName(fiche)}</strong>.</>}</p>
    {npc&&<label className="publish-choice"><Checkbox checked={!!fiche.onMap} disabled={disabled} onCheckedChange={value=>onPatch(meetPatch(fiche,value===true))}/><span><strong>Rencontré : afficher sur la carte</strong>
      <small>{fiche.onMap&&level==='hidden'?'La fiche est cachée : passez-la en aperçu pour que les joueurs voient ce PNJ.':secret?'La fiche de son bâtiment est cachée : les joueurs ne verront pas où il se trouve.':'Son lieu connu devient visible avec lui.'}</small></span></label>}
    {(npc||place)&&<><label className="field-label" htmlFor="fiche-map-place">Bâtiment sur la carte</label>
      <select id="fiche-map-place" className="fiche-type-select" value={current} disabled={disabled} onChange={event=>move(event.target.value)}>
        <option value="">Aucun bâtiment précis</option>
        {map.districts.map(zone=><optgroup key={zone.id} label={zone.name}>{map.places.filter(item=>item.district===zone.id).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</optgroup>)}
      </select>{auto&&<p className="editor-help">Trouvé d’après les fiches. Choisissez un autre bâtiment pour corriger.</p>}
      {place&&onPlace&&<button type="button" className="secondary reveal-place" disabled={disabled} onClick={onPlace}><MapPin size={16}/>{fiche.mapPoint?'Choisir une autre maison':'Choisir une maison sur la carte'}</button>}</>}
  </section>;
}
/** Réglage rapide de tous les PNJ, à ouvrir après une séance. */
export function PeopleRoster({fiches,disabled,onPatch,onOpen}:{fiches:Fiche[];disabled:boolean;onPatch:(fiche:Fiche,patch:RevealPatch)=>void;onOpen:(fiche:Fiche)=>void}){
  const [query,setQuery]=useState('');
  const clean=(value:string)=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  const rows=fiches.filter(fiche=>fiche.type==='npc'&&clean(fiche.name).includes(clean(query.trim())));
  const ready=fiches.some(fiche=>fiche.reveal!==undefined);
  return <article className="journal-page fiche-reader roster"><h2>PNJ rencontrés</h2>
    <p className="editor-help">{ready?'Cochez ceux que les PJ ont rencontrés. Un PNJ caché reste invisible des joueurs, même coché.':'Exécutez d’abord supabase/devoilement.sql dans Supabase.'}</p>
    <input type="search" className="fiche-type-select" value={query} placeholder="Chercher un PNJ" aria-label="Chercher un PNJ" onChange={event=>setQuery(event.target.value)}/>
    <ul>{rows.map(fiche=><li key={fiche.id}><label><Checkbox checked={!!fiche.onMap} disabled={disabled||!ready} aria-label={`Afficher ${fiche.name} sur la carte`} onCheckedChange={value=>onPatch(fiche,meetPatch(fiche,value===true))}/></label>
      <button type="button" className="carte-link" disabled={disabled} onClick={()=>onOpen(fiche)}><span>{fiche.name}{levelOf(fiche)!=='hidden'&&shownName(fiche)!==fiche.name&&<small>Pour les joueurs : {shownName(fiche)}</small>}</span></button>
      <LevelChoice value={levelOf(fiche)} disabled={disabled||!ready} label={`Dévoilement de ${fiche.name}`} onChange={level=>onPatch(fiche,levelPatch(level))}/></li>)}</ul>
  </article>;
}
