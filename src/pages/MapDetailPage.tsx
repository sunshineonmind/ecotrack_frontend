import {useEffect,useState} from "react";
import {Link,useParams} from "react-router-dom";
import {mapService} from "../services/mapService";
import type {StorageMap} from "../services/mapService";
import {AdminAccess,useStorageAdmin} from "../storage/AdminContext";
import {storageApi,StorageError} from "../storage/api";
import type {Bag,Mutation,StorageState,Violation} from "../storage/api";

const COLS=10,ROWS=6,MAX_LAYER=100;
type Cell={x:number;y:number};
const emptyForm={code:"",description:"",eerCode:""};
const cellLabel=(x:number,y:number)=>`${String.fromCharCode(65+y)}${x+1}`;
function textColor(hex:string|null){
  if(!hex||!/^#[0-9a-f]{6}$/i.test(hex))return "#fff";
  const rgb=hex.slice(1).match(/../g)!.map(x=>parseInt(x,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2]>0.179?"#171f24":"#fff";
}
export function MapDetailPage(){
  const {id}=useParams();
  const {token}=useStorageAdmin();
  const [map,setMap]=useState<StorageMap|null>(null);
  const [state,setState]=useState<StorageState|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [violations,setViolations]=useState<Violation[]>([]);
  const [status,setStatus]=useState("");
  const [editing,setEditing]=useState(false);
  const [access,setAccess]=useState(false);
  const [busy,setBusy]=useState(false);
  const [layer,setLayer]=useState("top");
  const [selected,setSelected]=useState<Cell|null>(null);
  const [form,setForm]=useState(emptyForm);
  const [formMode,setFormMode]=useState<"add"|"edit"|null>(null);
  const [bagId,setBagId]=useState<number|null>(null);
  const [moving,setMoving]=useState<number|null>(null);

  useEffect(()=>{
    let cancelled=false;
    setLoading(true);setError("");setViolations([]);setStatus("");setMap(null);setState(null);setSelected(null);setEditing(false);setAccess(false);setLayer("top");setFormMode(null);setMoving(null);
    if(!id){setLoading(false);setError("Identificativo mappa non valido.");return;}
    (async()=>{
      try{
        const data=await mapService.getById(id);
        if(cancelled)return;
        setMap(data);
        const layout=await storageApi.state(id);
        if(!cancelled)setState(layout);
      }catch(e){if(!cancelled)setError(e instanceof Error?e.message:"Errore durante il caricamento.");}
      finally{if(!cancelled)setLoading(false);}
    })();
    return ()=>{cancelled=true;};
  },[id]);
  useEffect(()=>{if(!token){setEditing(false);setFormMode(null);setMoving(null);}},[token]);

  const bags=state?.bags??[];
  const stackAt=(x:number,y:number)=>bags.filter(b=>b.positionX===x&&b.positionY===y).sort((a,b)=>a.positionZ-b.positionZ||a.id-b.id);
  const selectedStack=selected?stackAt(selected.x,selected.y):[];
  const selectedTop=selectedStack.at(-1);
  const levels=Math.max(1,...bags.map(b=>Math.min(MAX_LAYER,b.positionZ)));
  const occupiedCells=new Set(bags.filter(b=>b.positionX>=0&&b.positionX<COLS&&b.positionY>=0&&b.positionY<ROWS).map(b=>`${b.positionX}:${b.positionY}`)).size;
  const canEdit=Boolean(token&&editing&&state?.status!=="CLOSED");
  const activeBag=selectedStack.find(b=>b.id===bagId);
  async function reload(){
    if(!id)return;
    setBusy(true);setError("");setViolations([]);setStatus("");
    try{setState(await storageApi.state(id));setSelected(null);setFormMode(null);setMoving(null);}
    catch(e){setError(e instanceof Error?e.message:"Errore durante il ricaricamento.");}
    finally{setBusy(false);}
  }
  async function mutate(mutation:Mutation){
    if(!state||!id||!token||!canEdit||busy)return;
    setBusy(true);setError("");setViolations([]);setStatus("");
    try{
      const data=await storageApi.mutate(token,id,state.revision,mutation);
      setState(data);setFormMode(null);setMoving(null);setBagId(null);setStatus("Modifica salvata nel database.");
      if(mutation.action==="add"||mutation.action==="move"){setSelected({x:mutation.positionX,y:mutation.positionY});setLayer(String(mutation.positionZ));}
    }catch(e){
      setError(e instanceof Error?e.message:"Modifica non riuscita.");
      if(e instanceof StorageError)setViolations(e.violations);
    }finally{setBusy(false);}
  }
  function moveTo(movingId:number,x:number,y:number){
    const bag=bags.find(b=>b.id===movingId);
    if(!bag||!canEdit||busy)return;
    if(bag.positionX===x&&bag.positionY===y){setMoving(null);return;}
    const destination=stackAt(x,y);
    const z=(destination.at(-1)?.positionZ??0)+1;
    if(z>MAX_LAYER){setError("Limite tecnico di livelli raggiunto.");return;}
    void mutate({action:"move",id:movingId,positionX:x,positionY:y,positionZ:z});
  }
  function selectCell(x:number,y:number){
    if(moving!==null){moveTo(moving,x,y);return;}
    setSelected({x,y});setFormMode(null);setBagId(null);setError("");setViolations([]);
  }
  function startAdd(){
    if(!state?.catalog.length){setError("Censisci almeno un codice rifiuto nella legenda.");return;}
    setForm(emptyForm);setBagId(null);setFormMode("add");
  }
  function startEdit(b:Bag){setForm({code:b.code,description:b.description,eerCode:b.eerCode??""});setBagId(b.id);setFormMode("edit");}
  if(loading)return <div className="page"><p>Caricamento mappa…</p></div>;
  if(!map)return <div className="page"><Link to="/maps">← Mappe</Link><h1>Mappa non trovata</h1>{error&&<div className="error-message">{error}</div>}</div>;
  return <div className="page storage-page">
    <div className="breadcrumb"><Link to="/maps">Mappe</Link><span>›</span>{map.practiceId&&<><Link to={`/practices/${map.practiceId}`}>{map.practiceCode??`Pratica #${map.practiceId}`}</Link><span>›</span></>}<span>{map.name}</span></div>
    <div className="page-header"><div><h1>{map.name}</h1><p>{map.location} · {map.customer}</p><p>Responsabile: {map.responsible}</p></div><div className="storage-inline"><span className="status-badge">{map.status==="ACTIVE"?"ATTIVA":map.status==="DRAFT"?"BOZZA":"CHIUSA"}</span>{state&&state.status!=="CLOSED"&&(editing?<button className="secondary-button button-reset" disabled={busy} onClick={()=>{setEditing(false);setMoving(null);setFormMode(null);}}>Termina modifica</button>:<button className="primary-button button-reset" onClick={()=>token?setEditing(true):setAccess(true)}>Modifica</button>)}</div></div>
    {access&&!token&&<AdminAccess/>}
    {access&&token&&!editing&&<div className="storage-access"><span>Accesso verificato.</span><button className="primary-button button-reset" onClick={()=>{setEditing(true);setAccess(false);}}>Apri editor</button></div>}
    {error&&<div className="error-message" role="alert">{error}{violations.length>0&&<ul>{violations.map(v=><li key={v.key}><strong>{v.ruleName}:</strong> {v.message}</li>)}</ul>}</div>}
    {status&&<div className="storage-success" role="status">{status}</div>}
    {!state?<div className="content-card"><p>Layout non disponibile. Nessuna modifica è stata effettuata.</p><button className="secondary-button button-reset" onClick={reload} disabled={busy}>Riprova</button></div>:<>
      <div className="stats-grid">
        <div className="stat-card"><span>Sacchi presenti</span><strong>{bags.length}</strong></div>
        <div className="stat-card"><span>Celle a terra libere</span><strong>{COLS*ROWS-occupiedCells}</strong></div>
        <div className="stat-card"><span>Codici rifiuto</span><strong>{new Set(bags.map(b=>b.eerCode).filter(Boolean)).size}</strong></div>
      </div>
      <div className="content-card storage-board-card">
        <div className="map-editor-header"><div><h2>Mappa dall'alto</h2><p>{editing?"Modalità modifica · inserisci o sposta i sacchi in cima alle pile.":"Consulta le celle, gli strati e la legenda."}</p></div><button className="secondary-button button-reset" disabled={busy} onClick={reload}>Aggiorna</button></div>
        <div className="storage-board-tools"><div className="form-group"><label htmlFor="layer-select">Vista</label><select id="layer-select" value={layer} onChange={e=>{setLayer(e.target.value);setFormMode(null);}}><option value="top">Vista dall'alto · sacco superiore</option>{Array.from({length:levels},(_,i)=><option value={i+1} key={i+1}>Strato {i+1}</option>)}</select></div><span className="status-badge">{state.rulesCount} regole attive</span></div>
        {moving!==null&&<div className="storage-preview"><strong>Movimentazione di {bags.find(b=>b.id===moving)?.code}</strong><p>Seleziona la cella di destinazione. Il sacco sarà posizionato sul livello libero superiore.</p><button className="secondary-button button-reset" onClick={()=>setMoving(null)} disabled={busy}>Annulla</button></div>}
        <div className="storage-board-scroll">
          <div className="storage-board" style={{gridTemplateColumns:`30px repeat(${COLS}, minmax(68px,1fr))`}}>
            <span/>{Array.from({length:COLS},(_,x)=><span className="storage-axis" key={x}>{x+1}</span>)}
            {Array.from({length:ROWS},(_,y)=><div className="storage-board-row" key={y}><span className="storage-axis">{String.fromCharCode(65+y)}</span>{Array.from({length:COLS},(_,x)=>{
              const stack=stackAt(x,y),top=stack.at(-1),visible=layer==="top"?top:stack.find(b=>b.positionZ===Number(layer));
              const hasConflict=(visible?state.violations.some(v=>v.bagIds.includes(visible.id)):false)||(layer==="top"&&state.violations.some(v=>stack.some(b=>v.bagIds.includes(b.id))));
              const draggable=Boolean(canEdit&&!busy&&visible&&visible.id===top?.id);
              const active=selected?.x===x&&selected?.y===y;
              return <button type="button" key={x} className={`storage-cell ${active?"storage-selected":""} ${hasConflict?"storage-conflict":""}`} style={visible?{backgroundColor:visible.color??"#64748b",color:textColor(visible.color)}:undefined} disabled={busy} aria-label={`${cellLabel(x,y)}, ${visible?.code??"libera nel livello"}, ${stack.length} sacchi`} onClick={()=>selectCell(x,y)} draggable={draggable} onDragStart={e=>{if(!draggable||!visible){e.preventDefault();return;}e.dataTransfer.setData("text/plain",String(visible.id));e.dataTransfer.effectAllowed="move";setMoving(visible.id);}} onDragOver={e=>{if(canEdit&&moving!==null){e.preventDefault();e.dataTransfer.dropEffect="move";}}} onDrop={e=>{if(canEdit&&moving!==null){e.preventDefault();moveTo(moving,x,y);}}} onDragEnd={()=>setMoving(null)}>
                <span className="storage-cell-label">{cellLabel(x,y)}{hasConflict?" · !":""}</span>{visible?<><strong>{visible.code}</strong><small>{visible.eerCode??"Non censito"}</small></>:<span className="storage-empty">{editing?"+":"—"}</span>}<small>{stack.length? `${stack.length} sacch${stack.length===1?"o":"i"} · Z${visible?.positionZ??"—"}`:""}</small>
              </button>;
            })}</div>)}
          </div>
        </div>
        <p className="storage-note">Griglia attuale: {COLS} × {ROWS} celle. Le dimensioni fisiche delle celle non sono ancora configurate.</p>
      </div>
      {selected&&<div className="content-card"><div className="map-editor-header"><div><h2>Cella {cellLabel(selected.x,selected.y)}</h2><p>{selectedStack.length} sacchi sovrapposti, dal livello più basso al più alto.</p></div><button className="secondary-button button-reset" onClick={()=>{setSelected(null);setFormMode(null);setMoving(null);}}>Chiudi</button></div>
        <div className="storage-stack">{[...selectedStack].reverse().map(b=><div key={b.id} className="storage-stack-item"><span className="storage-swatch" style={{background:b.color??"#64748b"}}/><div className="storage-stack-desc"><strong>Strato {b.positionZ} · {b.code}</strong><small>{b.eerCode??"Codice non censito"}{b.description?` · ${b.description}`:""}</small></div>{canEdit&&<div className="storage-inline"><button className="secondary-button button-reset" onClick={()=>startEdit(b)} disabled={busy}>Modifica</button>{b.id===selectedTop?.id&&<><button className="secondary-button button-reset" onClick={()=>{setMoving(b.id);setFormMode(null);}} disabled={busy}>Sposta</button><button className="storage-text-button storage-danger" onClick={()=>{if(window.confirm(`Confermi la rimozione del sacco ${b.code} dalla mappa?`))void mutate({action:"remove",id:b.id});}} disabled={busy}>Rimuovi</button></>}</div>}</div>)}{!selectedStack.length&&<p>Cella libera.</p>}</div>
        {canEdit&&<div className="form-actions"><button className="primary-button button-reset" disabled={busy||(selectedTop?.positionZ??0)>=MAX_LAYER} onClick={startAdd}>+ Aggiungi al livello {(selectedTop?.positionZ??0)+1}</button></div>}
        {canEdit&&formMode&&<form className="storage-bag-form" onSubmit={e=>{e.preventDefault();if(formMode==="edit"&&activeBag)void mutate({action:"edit",id:activeBag.id,...form});else void mutate({action:"add",...form,positionX:selected.x,positionY:selected.y,positionZ:(selectedTop?.positionZ??0)+1});}}>
          <h3>{formMode==="edit"?`Modifica ${activeBag?.code??"sacco"}`:`Nuovo sacco · strato ${(selectedTop?.positionZ??0)+1}`}</h3>
          <div className="form-grid"><div className="form-group"><label htmlFor="bag-code">Codice sacco *</label><input id="bag-code" maxLength={100} required value={form.code} onChange={e=>setForm({...form,code:e.target.value})}/></div><div className="form-group"><label htmlFor="bag-eer">Codice rifiuto *</label><select id="bag-eer" required value={form.eerCode} onChange={e=>setForm({...form,eerCode:e.target.value})}><option value="">Seleziona dalla legenda</option>{state.catalog.map(c=><option key={c.code} value={c.code}>{c.code} — {c.description}</option>)}</select></div><div className="form-group form-group-wide"><label htmlFor="bag-description">Descrizione</label><input id="bag-description" maxLength={500} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></div></div>
          <div className="form-actions"><button type="button" className="secondary-button button-reset" onClick={()=>setFormMode(null)}>Annulla</button><button className="primary-button button-reset" disabled={busy}>{busy?"Salvataggio…":"Salva posizione"}</button></div>
        </form>}
      </div>}
      <div className="content-card"><div className="map-editor-header"><div><h2>Legenda e inventario</h2><p>Colore associato al codice rifiuto.</p></div><Link to="/configuration/storage" className="text-link">Configurazione</Link></div><div className="storage-legend">{state.catalog.map(c=><div key={c.code}><span className="storage-swatch" style={{background:c.color}}/><div><strong>{c.code}</strong><small>{c.description}{c.wasteGroup?` · ${c.wasteGroup}`:""}</small></div><strong>{bags.filter(b=>b.eerCode?.trim().toUpperCase()===c.code.trim().toUpperCase()).length}</strong></div>)}{!state.catalog.length&&<p>Nessun codice configurato nella legenda.</p>}</div></div>
      <div className="content-card"><h2>Verifica stoccaggio</h2><p>{state.violations.length? `${state.violations.length} segnalazioni rilevate.`:"Nessun conflitto rilevato dalle regole configurate."} La verifica software non certifica la sicurezza fisica dello stoccaggio.</p>{state.violations.map(v=><div key={v.key} className={`storage-violation ${v.severity}`}><strong>{v.severity==="block"?"Bloccante":"Avviso"} · {v.ruleName}</strong><span>{v.message}</span></div>)}</div>
    </>}
  </div>;
}
