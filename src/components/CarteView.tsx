import {useCallback,useEffect,useRef,useState} from 'react';
import {publicImagePath,publicImageUrl} from '../lib/image-paths';
import {peopleOfDistrict,peopleOfPlace,type MapData,type MapIndex,type MapTarget,type PersonLink} from '../lib/carte';

type Props={
  map:MapData;index:MapIndex;
  /** Vue d'un joueur : la maquette ne nomme que les lieux de cette liste. */
  limited:boolean;target:MapTarget|null;visible:boolean;
  /** Demande de descente dans la rue : le numéro change à chaque demande. */
  walk:{id:string;request:number}|null;
  onTarget:(target:MapTarget|null)=>void;onPerson:(ficheId:string)=>void;
};
/** Seuls les PNJ rencontrés ont un portrait, chez le MJ aussi. */
const met=({fiche}:PersonLink)=>!!fiche.onMap;
const portrait=({fiche}:PersonLink)=>{
  const path=publicImagePath(fiche.imagePath??'');
  return {id:fiche.id,name:fiche.name,draft:!fiche.published,image:path?publicImageUrl(path,import.meta.env.BASE_URL):null};
};

/** Maquette 3D de Valombre. Elle signale les clics ; l'application décide de la fiche à ouvrir. */
export default function CarteView({map,index,limited,target,visible,walk,onTarget,onPerson}:Props){
  const frame=useRef<HTMLIFrameElement>(null),[ready,setReady]=useState(false);
  const handlers=useRef({onTarget,onPerson});handlers.current={onTarget,onPerson};
  const send=useCallback((message:Record<string,unknown>)=>
    frame.current?.contentWindow?.postMessage({compendium:1,...message},window.location.origin),[]);

  useEffect(()=>{
    const receive=(event:MessageEvent)=>{
      if(event.origin!==window.location.origin||event.source!==frame.current?.contentWindow||!event.data?.carte)return;
      const {type,id}=event.data as {type:string;id?:unknown};
      if(type==='pret')setReady(true);
      else if(type==='pnj'&&typeof id==='string')handlers.current.onPerson(id);
      else if(type==='lieu'){
        if(typeof id!=='string'){handlers.current.onTarget(null);return;}
        const zone=id.startsWith('z-'),key=zone?id.slice(2):id;
        if((zone?map.districts:map.places).some(item=>item.id===key))handlers.current.onTarget({kind:zone?'zone':'place',id:key});
      }
    };
    window.addEventListener('message',receive);
    return()=>window.removeEventListener('message',receive);
  },[map]);
  useEffect(()=>{if(ready)send({type:'connus',noms:limited?Object.fromEntries(map.places.map(place=>[place.id,place.name])):null});},[ready,limited,map,send]);
  useEffect(()=>{
    if(!ready)return;
    send({type:'pnj',
      places:Object.fromEntries(map.places.map(place=>[place.id,peopleOfPlace(index,place.id).filter(met).map(portrait)])),
      zones:Object.fromEntries(map.districts.map(zone=>[zone.id,peopleOfDistrict(index,zone.id,map).filter(met).map(portrait)]))});
  },[ready,index,map,send]);
  useEffect(()=>{if(ready)send({type:'aller',id:target?(target.kind==='zone'?`z-${target.id}`:target.id):null});},[ready,target?.kind,target?.id,send]);
  useEffect(()=>{if(ready)send({type:'pause',oui:!visible});},[ready,visible,send]);
  useEffect(()=>{if(ready&&walk)send({type:'descendre',id:walk.id});},[ready,walk,send]);

  return <iframe ref={frame} className="carte-frame" title="Maquette 3D de Valombre" src={`${import.meta.env.BASE_URL}carte/index.html?compendium`}/>;
}
