import {useState,type ReactNode} from 'react';
import {Eye,EyeOff,Footprints,MapPin,Plus,Users} from 'lucide-react';
import type {Fiche} from '../lib/fiches';
import {levelLabels,levelOf} from '../lib/devoilement';
import {publicImagePath,publicImageUrl} from '../lib/image-paths';
import {peopleOfDistrict,peopleOfPlace,type MapData,type MapIndex,type MapPlace,type MapTarget} from '../lib/carte';

type Navigation={map:MapData;index:MapIndex;openFiche:(fiche:Fiche)=>void;openTarget:(target:MapTarget)=>void;disabled:boolean;
  /** Fourni au MJ : affiche ou masque un PNJ sur la carte. */
  onToggle?:(fiche:Fiche)=>void};

function Face({fiche}:{fiche:Fiche}){
  const [failed,setFailed]=useState(false),path=publicImagePath(fiche.imagePath??'');
  return <span className="carte-face" aria-hidden="true">{path&&!failed
    ?<img src={publicImageUrl(path,import.meta.env.BASE_URL)} alt="" loading="lazy" onError={()=>setFailed(true)}/>
    :fiche.name.charAt(0)}</span>;
}
function FicheButtons({fiches,openFiche,disabled,faces,onToggle}:{fiches:Fiche[];openFiche:(fiche:Fiche)=>void;disabled:boolean;faces?:boolean;onToggle?:(fiche:Fiche)=>void}){
  return <ul className="carte-list">{fiches.map(fiche=><li key={fiche.id}><button type="button" disabled={disabled} onClick={()=>openFiche(fiche)}>
    {faces&&<Face fiche={fiche}/>}<span><strong>{fiche.name}</strong>{fiche.subtitle&&<small>{fiche.subtitle}</small>}{!fiche.published&&<em className="draft-badge">{levelLabels[levelOf(fiche)]}</em>}</span>
  </button>{faces&&onToggle&&<button type="button" className="carte-eye" disabled={disabled} aria-pressed={!!fiche.onMap} aria-label={fiche.onMap?`Masquer ${fiche.name} sur la carte`:`Afficher ${fiche.name} sur la carte`} title={fiche.onMap?'Masquer sur la carte':'Rencontré : afficher sur la carte'} onClick={()=>onToggle(fiche)}>{fiche.onMap?<Eye size={18}/>:<EyeOff size={18}/>}</button>}</li>)}</ul>;
}
function Section({title,children}:{title:string;children:ReactNode}){
  return <section className="carte-section"><h3>{title}</h3>{children}</section>;
}

function People({title,people,...nav}:Navigation&{title:string;people:Fiche[]}){
  const met=people.filter(fiche=>fiche.onMap),hidden=people.filter(fiche=>!fiche.onMap);
  return <>{met.length>0&&<Section title={title}><FicheButtons fiches={met} faces {...nav}/></Section>}
    {hidden.length>0&&<Section title="Pas encore rencontrés, absents de la carte"><FicheButtons fiches={hidden} faces {...nav}/></Section>}</>;
}

/** PNJ et lieux intérieurs rattachés à un bâtiment. */
export function PlaceLinks({place,...nav}:Navigation&{place:MapPlace}){
  const people=peopleOfPlace(nav.index,place.id).map(link=>link.fiche);
  const inside=nav.index.inside.filter(link=>link.places.includes(place.id)).map(link=>link.fiche);
  return <><People title="Qui trouver ici" people={people} {...nav}/>
    {inside.length>0&&<Section title="À l’intérieur"><FicheButtons fiches={inside} {...nav}/></Section>}</>;
}
export function WalkButton({onClick}:{onClick:()=>void}){
  return <button type="button" className="secondary carte-walk" onClick={onClick}><Footprints size={16}/>Descendre dans la rue</button>;
}
/** Bâtiment de la maquette qui n'a pas de fiche visible. */
export function PlaceWithoutFiche({place,isGM,onCreate,onWalk,...nav}:Navigation&{place:MapPlace;isGM:boolean;onCreate:()=>void;onWalk:()=>void}){
  const district=nav.map.districts.find(item=>item.id===place.district)!;
  return <article className="journal-page fiche-reader">
    <div className="fiche-identity"><div className="fiche-large-icon"><MapPin size={34}/></div><div><h2>{place.name}</h2>
      <button type="button" className="carte-link" disabled={nav.disabled} onClick={()=>nav.openTarget({kind:'zone',id:district.id})}><MapPin size={15}/>{district.name}</button></div></div>
    {place.text&&<p className="fiche-summary">{place.text}</p>}
    {isGM&&place.proposal===2&&<p className="editor-help">Proposition de la maquette : ce lieu ne figure pas encore dans la campagne.</p>}
    <PlaceLinks place={place} {...nav}/>
    <div className="carte-actions"><WalkButton onClick={onWalk}/>{isGM&&<button type="button" className="primary" disabled={nav.disabled} onClick={onCreate}><Plus size={16}/>Créer la fiche</button>}</div>
  </article>;
}
export function DistrictPanel({id,...nav}:Navigation&{id:string}){
  const district=nav.map.districts.find(item=>item.id===id)!;
  const places=nav.map.places.filter(place=>place.district===id);
  const people=peopleOfDistrict(nav.index,id,nav.map).map(link=>link.fiche);
  const others=nav.index.inside.filter(link=>link.districts.includes(id)&&!link.places.length).map(link=>link.fiche);
  return <article className="journal-page fiche-reader">
    <div className="fiche-identity"><div className="fiche-large-icon"><Users size={34}/></div><div><div className="fiche-role">Quartier</div><h2>{district.name}</h2></div></div>
    <People title="Dans le quartier, sans adresse connue" people={people} {...nav}/>
    {places.length>0?<Section title="Sur la carte"><ul className="carte-list">{places.map(place=>{
      const here=peopleOfPlace(nav.index,place.id).filter(link=>link.fiche.onMap).length;
      return <li key={place.id}><button type="button" disabled={nav.disabled} onClick={()=>nav.openTarget({kind:'place',id:place.id})}><MapPin size={16}/><span><strong>{place.name}</strong>{here>0&&<small>{here} {here>1?'personnes':'personne'}</small>}</span></button></li>;
    })}</ul></Section>:<p className="fiche-summary">Aucun lieu connu dans ce quartier pour le moment.</p>}
    {others.length>0&&<Section title="Autres lieux du quartier"><FicheButtons fiches={others} {...nav}/></Section>}
  </article>;
}
/** Où se trouve un PNJ, ou un lieu sans point propre sur la maquette. */
export function WhereToFind({fiche,...nav}:Navigation&{fiche:Fiche}){
  const link=nav.index.people.find(item=>item.fiche.id===fiche.id)??nav.index.inside.find(item=>item.fiche.id===fiche.id);
  const places=nav.map.places.filter(place=>!!link?.places.includes(place.id));
  const zones=places.length||!link?[]:nav.map.districts.filter(zone=>link.districts.includes(zone.id));
  if(!places.length&&!zones.length)return null;
  return <div className="carte-where"><span>Voir sur la carte</span>{[
    ...places.map(place=>({target:{kind:'place',id:place.id} as MapTarget,name:place.name})),
    ...zones.map(zone=>({target:{kind:'zone',id:zone.id} as MapTarget,name:zone.name})),
  ].map(({target,name})=><button key={`${target.kind}-${target.id}`} type="button" className="carte-chip" disabled={nav.disabled} onClick={()=>nav.openTarget(target)}><MapPin size={14}/>{name}</button>)}</div>;
}
