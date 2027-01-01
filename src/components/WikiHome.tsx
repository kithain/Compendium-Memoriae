import {useState} from 'react';
import {Box,MessageSquare,Search,type LucideIcon} from 'lucide-react';
import type {Fiche,FicheType} from '../lib/fiches';
import {ficheTypes} from '../lib/fiches';
import {loreCategories} from '../lib/lore';
import {levelLabels,levelOf} from '../lib/devoilement';
import {publicImagePath,publicImageUrl} from '../lib/image-paths';
import {searchFiches} from '../lib/wiki';

export function Thumb({fiche,icon:Icon}:{fiche:Fiche;icon:LucideIcon}){
  const [failed,setFailed]=useState(false),path=publicImagePath(fiche.imagePath??'');
  return <span className="wiki-thumb" aria-hidden="true">{path&&!failed
    ?<img src={publicImageUrl(path,import.meta.env.BASE_URL)} alt="" loading="lazy" decoding="async" onError={()=>setFailed(true)}/>:<Icon size={22}/>}</span>;
}
export function FicheRows({fiches,icons,open,disabled,isGM,summary=true}:{fiches:Fiche[];icons:Record<FicheType,LucideIcon>;open:(fiche:Fiche)=>void;disabled:boolean;isGM:boolean;summary?:boolean}){
  return <ul className="wiki-rows">{fiches.map(fiche=><li key={fiche.id}><button type="button" disabled={disabled} onClick={()=>open(fiche)}>
    <Thumb fiche={fiche} icon={icons[fiche.type]}/>
    <span className="wiki-row-text"><strong>{fiche.name}</strong><small>{fiche.subtitle||loreCategories[fiche.type].singular}{isGM&&levelOf(fiche)!=='full'&&<em className="draft-badge">{levelLabels[levelOf(fiche)]}</em>}</small>
      {summary&&fiche.summary&&<span className="wiki-row-summary">{fiche.summary.replace(/\[\/?MJ\]/g,'')}</span>}</span>
    {fiche.annotationCount>0&&<span className="wiki-row-notes" title={`${fiche.annotationCount} note${fiche.annotationCount>1?'s':''} du groupe`}><MessageSquare size={15}/>{fiche.annotationCount}</span>}
  </button></li>)}</ul>;
}
const byDate=(left:Fiche,right:Fiche)=>right.updatedAt.localeCompare(left.updatedAt)||left.name.localeCompare(right.name,'fr');

export default function WikiHome({fiches,icons,loading,disabled,isGM,campaignName,query,onQuery,onOpen,onCategory,onMap}:{
  fiches:Fiche[];icons:Record<FicheType,LucideIcon>;loading:boolean;disabled:boolean;isGM:boolean;campaignName:string;
  query:string;onQuery:(query:string)=>void;onOpen:(fiche:Fiche)=>void;onCategory:(type:FicheType)=>void;onMap:()=>void}){
  const results=searchFiches(fiches,query),searching=!!query.trim();
  const noted=fiches.filter(fiche=>fiche.annotationCount>0).sort((left,right)=>right.annotationCount-left.annotationCount||left.name.localeCompare(right.name,'fr')).slice(0,8);
  const recent=fiches.filter(fiche=>fiche.published).sort(byDate).slice(0,8);
  const rows={icons,open:onOpen,disabled,isGM};
  return <div className="wiki-home" role="region" aria-label="Accueil du wiki" tabIndex={0}>
    <div className="wiki-welcome"><h2>Le wiki de {campaignName}</h2>
      <p>Cherchez un nom, un lieu ou un mot. Ajoutez ce que vous savez dans les notes de chaque fiche.</p>
      <label className="wiki-search"><Search size={20}/><span className="sr-only">Rechercher dans tout le wiki</span>
        <input type="search" value={query} onChange={event=>onQuery(event.target.value)} placeholder="Thorgar, Pic Brisé, tribunal…" onKeyDown={event=>{if(event.key==='Enter'&&results[0]&&!disabled)onOpen(results[0]);}}/></label></div>
    {loading?<p role="status" className="wiki-empty">Ouverture des fiches…</p>:searching?<section className="wiki-block"><h3 role="status">{results.length?`${results.length} ${results.length>1?'fiches trouvées':'fiche trouvée'}`:'Aucune fiche trouvée'}</h3>
      {results.length?<FicheRows fiches={results.slice(0,40)} {...rows}/>:<p className="wiki-empty">Essayez un mot plus court, ou parcourez les rubriques.</p>}
      {results.length>40&&<p className="wiki-empty">Précisez votre recherche pour voir la suite.</p>}</section>
    :<div className="wiki-columns">
      <nav className="wiki-block" aria-label="Rubriques"><h3>Rubriques</h3><ul className="wiki-index">
        {ficheTypes.map(type=>{const Icon=icons[type],count=fiches.filter(fiche=>fiche.type===type).length;
          return (isGM||count>0)&&<li key={type}><button type="button" disabled={disabled} onClick={()=>onCategory(type)}><Icon size={19}/><span>{loreCategories[type].label}</span><small>{count}</small></button></li>;})}
        <li><button type="button" disabled={disabled} onClick={onMap}><Box size={19}/><span>Carte de la ville</span></button></li></ul></nav>
      <div>{noted.length>0&&<section className="wiki-block"><h3>Annotées par le groupe</h3><FicheRows fiches={noted} summary={false} {...rows}/></section>}
        <section className="wiki-block"><h3>Dernières fiches mises à jour</h3>{recent.length?<FicheRows fiches={recent} {...rows}/>:<p className="wiki-empty">{isGM?'Aucune fiche n’est encore visible par les joueurs.':'Le MJ n’a pas encore partagé de fiche.'}</p>}</section></div>
    </div>}
  </div>;
}
