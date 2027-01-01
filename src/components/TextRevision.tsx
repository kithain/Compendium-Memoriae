import {useMemo,useRef,useState} from 'react';
import {Dialog} from 'radix-ui';
import {FileText,X} from 'lucide-react';
import type {CompendiumApi} from '../api';
import type {Fiche,FicheDraft} from '../lib/fiches';
import {emptyFiche} from '../lib/fiches';
import {loreCategories} from '../lib/lore';
import {levelLabels,levelOf} from '../lib/devoilement';
import {compareRevision,parseRevision,textFields,type RevisionItem,type RevisionRow} from '../lib/revision';
import StructuredContent from './StructuredContent';
import {Checkbox} from './ui/checkbox';

const statusLabels={new:'Nouvelle fiche',same:'Déjà à jour',ready:'À mettre à jour',changed:'Modifiée depuis'};
const fieldLabels={name:'Nom',subtitle:'Rôle ou nature',location:'Lieu',summary:'Résumé',description:'Texte'};

function saveBackup(fiches:Fiche[]){
  const url=URL.createObjectURL(new Blob([JSON.stringify(fiches,null,1)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=`compendium-sauvegarde-${new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')}.json`;
  link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}

/** Relecture d'un fichier de textes : le MJ compare, choisit, puis applique. Rien n'est révélé sans son choix. */
export default function TextRevision({api,fiches,asDraft,disabled,onDone}:{api:CompendiumApi;fiches:Fiche[];asDraft:(fiche:Fiche)=>FicheDraft;disabled:boolean;onDone:()=>void}){
  const [open,setOpen]=useState(false),[items,setItems]=useState<RevisionItem[]>([]),[error,setError]=useState('');
  const [texts,setTexts]=useState<Set<string>>(new Set()),[reveals,setReveals]=useState<Set<string>>(new Set());
  const [progress,setProgress]=useState<{done:number;total:number}|null>(null),[report,setReport]=useState('');
  const running=useRef(false),busy=!!progress;
  const rows=useMemo(()=>compareRevision(items,fiches),[items,fiches]);
  const revealReady=fiches.some(fiche=>fiche.reveal!==undefined);
  const visible=(row:RevisionRow)=>!!row.current&&levelOf(row.current)==='full';
  const jobs=rows.filter(row=>row.status!=='same'&&texts.has(row.key)||reveals.has(row.key)&&!visible(row));
  const toggle=(set:Set<string>,key:string,on:boolean)=>{const next=new Set(set);if(on)next.add(key);else next.delete(key);return next;};
  // Révéler une fiche coche aussi son nouveau texte : l'ancien contenait des notes de MJ.
  const reveal=(chosen:RevisionRow[])=>{
    setReveals(previous=>new Set([...previous,...chosen.map(row=>row.key)]));
    setTexts(previous=>new Set([...previous,...chosen.filter(row=>row.status==='ready'||row.status==='new').map(row=>row.key)]));
  };
  const suggest=(kind:'played'|'public')=>reveal(rows.filter(row=>row.item.suggestion===kind&&!visible(row)));

  async function read(file:File){
    setError('');setReport('');
    try{
      if(file.size>5_000_000)throw new Error('Ce fichier est trop lourd pour une révision du wiki.');
      const next=parseRevision(JSON.parse(await file.text()));
      setItems(next);setReveals(new Set());
      setTexts(new Set(compareRevision(next,fiches).filter(row=>row.status==='ready'||row.status==='new').map(row=>row.key)));
    }catch(cause){setItems([]);setError(cause instanceof SyntaxError?'Ce fichier est illisible.':cause instanceof Error?cause.message:'Lecture impossible.');}
  }
  async function apply(){
    if(running.current||!jobs.length)return;
    running.current=true;setReport('');setError('');
    const failures:string[]=[],todo=jobs;
    saveBackup(fiches);
    setProgress({done:0,total:todo.length});
    for(const [position,row] of todo.entries()){
      const {current,item}=row,show=reveals.has(row.key)&&!visible(row);
      const text=texts.has(row.key)&&row.status!=='same'?Object.fromEntries(textFields.map(field=>[field,item[field]])):{};
      // Une nouvelle fiche a toujours besoin de son texte.
      const base=current?asDraft(current):{...emptyFiche(item.type),...Object.fromEntries(textFields.map(field=>[field,item[field]])),
        ...(revealReady?{reveal:'glimpse' as const,knownName:'',glimpseImage:false,onMap:false,mapPlace:null}:{})};
      try{
        await api.saveFiche({...base,...text,...(show?{published:true,...(revealReady?{reveal:'full' as const}:{})}:{})},current?.id,current?.version,
          current?.attachments?.length?current.attachments.map(file=>file.id):undefined);
      }catch(cause){failures.push(`${item.name} : ${cause instanceof Error?cause.message:'enregistrement impossible'}`);}
      setProgress({done:position+1,total:todo.length});
    }
    running.current=false;setProgress(null);
    const done=todo.length-failures.length;
    setReport(`${done} ${done>1?'fiches enregistrées':'fiche enregistrée'}. La sauvegarde d’avant est dans vos téléchargements.`);
    setError(failures.join('\n'));setTexts(new Set());setReveals(new Set());onDone();
  }
  const count=(status:RevisionRow['status'])=>rows.filter(row=>row.status===status).length;
  return <Dialog.Root open={open} onOpenChange={value=>{if(!busy)setOpen(value);}}>
    <Dialog.Trigger asChild><button type="button" className="secondary" disabled={disabled}><FileText size={17}/>Réviser les textes</button></Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="import-backdrop"/><Dialog.Content className="import-dialog revision-dialog">
      <div className="import-dialog-heading"><Dialog.Title>Réviser les textes</Dialog.Title><Dialog.Close className="icon-button" aria-label="Fermer la révision" disabled={busy}><X size={20}/></Dialog.Close></div>
      <Dialog.Description>Ouvrez un fichier de textes préparés, comparez, puis appliquez. Les notes des joueurs, les images et les réglages de la carte sont conservés.</Dialog.Description>
      <input type="file" accept="application/json,.json" disabled={busy} aria-label="Fichier de révision" onChange={event=>{const file=event.target.files?.[0];if(file)void read(file);event.target.value='';}}/>
      {error&&<p role="alert" className="revision-error">{error}</p>}{report&&<p role="status">{report}</p>}
      {rows.length>0&&<><div className="revision-tools">
          <span>{count('ready')} à mettre à jour, {count('new')} nouvelles, {count('same')} déjà à jour{count('changed')>0&&`, ${count('changed')} modifiées depuis`}</span>
          <button type="button" className="secondary" disabled={busy} onClick={()=>setTexts(new Set(rows.filter(row=>row.status==='ready'||row.status==='new').map(row=>row.key)))}>Cocher tous les textes</button>
          <button type="button" className="secondary" disabled={busy} onClick={()=>setTexts(new Set())}>Décocher les textes</button>
          <button type="button" className="secondary" disabled={busy} onClick={()=>suggest('played')}>Révéler ce qui a été joué</button>
          <button type="button" className="secondary" disabled={busy} onClick={()=>suggest('public')}>Révéler ce que toute la ville connaît</button>
          <button type="button" className="secondary" disabled={busy||!reveals.size} onClick={()=>setReveals(new Set())}>Ne rien révéler</button></div>
        <ul className="revision-list">{rows.map(row=><li key={row.key}>
          <div className="revision-row"><div className="revision-name"><strong>{row.item.name}</strong><small>{loreCategories[row.item.type].singular} · {statusLabels[row.status]}{row.current&&` · ${levelLabels[levelOf(row.current)]}`}</small>{row.item.suggestion==='keep'&&<small className="revision-keep">Son existence est un secret : à garder cachée.</small>}</div>
            <label><Checkbox checked={texts.has(row.key)} disabled={busy||row.status==='same'} onCheckedChange={value=>setTexts(previous=>toggle(previous,row.key,value===true))}/>Texte</label>
            <label><Checkbox checked={visible(row)||reveals.has(row.key)} disabled={busy||visible(row)} onCheckedChange={value=>value===true?reveal([row]):setReveals(previous=>toggle(previous,row.key,false))}/>Révéler</label></div>
          {row.status!=='same'&&<details><summary>Comparer</summary><Compare row={row}/></details>}
        </li>)}</ul>
        <div className="revision-apply"><p role="status">{progress?`Enregistrement ${progress.done} sur ${progress.total}…`:reveals.size?`${reveals.size} ${reveals.size>1?'fiches deviendront visibles':'fiche deviendra visible'} pour les joueurs.`:'Aucune fiche ne sera révélée.'}</p>
          <button type="button" className="primary" disabled={busy||!jobs.length} onClick={()=>void apply()}>Appliquer à {jobs.length} {jobs.length>1?'fiches':'fiche'}</button></div></>}
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root>;
}
function Compare({row}:{row:RevisionRow}){
  return <dl className="revision-compare">{textFields.filter(field=>(row.current?.[field]??'').trim()!==row.item[field]).map(field=><div key={field}><dt>{fieldLabels[field]}</dt>
    {row.current&&<dd><span>Actuel</span><StructuredContent text={row.current[field]||'Vide'}/></dd>}<dd><span>Nouveau</span><StructuredContent text={row.item[field]||'Vide'}/></dd></div>)}</dl>;
}
