import {useEffect,useState} from "react";
import type {FormEvent} from "react";
import {Link} from "react-router-dom";
import {readPhoto} from "../storage/image";
import {storageApi,RULE_LABELS,ruleSummary} from "../storage/api";
import type {Config,Rule,RuleInput,RuleVersion,RuleKind,SelectorType,CatalogEntry,AuditMap} from "../storage/api";

const emptyRule:RuleInput={name:"",description:"",sourceType:"code",sourceValue:"",targetType:"code",targetValue:"",kind:"same_cell",distanceCells:null,severity:"block",active:false};
const emptyCatalog:CatalogEntry={code:"",description:"",color:"#64748b",wasteGroup:null,name:"",hazard:"UNCLASSIFIED",disposalDays:null};

export function StorageRulesPage(){
  
  const [config,setConfig]=useState<Config|null>(null);
  const [tab,setTab]=useState<"rules"|"catalog">("rules");
  const [rule,setRule]=useState<RuleInput>(emptyRule);
  const [editing,setEditing]=useState<Rule|null>(null);
  const [showForm,setShowForm]=useState(false);
  const [catalogItem,setCatalogItem]=useState<CatalogEntry>(emptyCatalog);
  const [catalogEditing,setCatalogEditing]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [history,setHistory]=useState<{rule:Rule;versions:RuleVersion[]}|null>(null);
  const [audit,setAudit]=useState<AuditMap[]|null>(null);
  useEffect(()=>{
    let cancelled=false;
    setConfig(null);setError("");setNotice("");setHistory(null);setAudit(null);setShowForm(false);setCatalogItem(emptyCatalog);setCatalogEditing(false);
    storageApi.config().then(c=>{if(!cancelled)setConfig(c);}).catch(e=>{if(!cancelled)setError(e.message);});
    return ()=>{cancelled=true;};
  },[]);
  function startRule(item?:Rule){
    setEditing(item??null);setRule(item?{...item}:emptyRule);setShowForm(true);setError("");setNotice("");
  }
  function options(type:SelectorType){
    return type==="code"?(config?.catalog??[]).map(c=>c.code):type==="group"?Array.from(new Set((config?.catalog??[]).map(c=>c.wasteGroup).filter((g):g is string=>Boolean(g)))).sort():[];
  }
  async function checkMaps(){
    try{setAudit(await storageApi.audit());}
    catch(e){setError(e instanceof Error?e.message:"Verifica mappe non riuscita.");}
  }
  async function saveRule(e:FormEvent){
    e.preventDefault();setBusy(true);setError("");setNotice("");setAudit(null);setHistory(null);
    try{
      setConfig(await storageApi.rule(rule,editing??undefined));setShowForm(false);setNotice("Regola salvata. Le mappe non sono state modificate.");await checkMaps();
    }catch(e){setError(e instanceof Error?e.message:"Salvataggio non riuscito.");}
    finally{setBusy(false);}
  }
  async function saveCatalog(e:FormEvent){
    e.preventDefault();setBusy(true);setError("");setNotice("");setAudit(null);
    try{setConfig(await storageApi.catalog(catalogItem,catalogEditing));setCatalogItem(emptyCatalog);setCatalogEditing(false);setNotice("Legenda aggiornata.");await checkMaps();}
    catch(e){setError(e instanceof Error?e.message:"Salvataggio non riuscito.");}
    finally{setBusy(false);}
  }
  async function loadHistory(item:Rule){
    setError("");setBusy(true);
    try{setHistory({rule:item,versions:await storageApi.history(item.id)});}
    catch(e){setError(e instanceof Error?e.message:"Storico non disponibile.");}
    finally{setBusy(false);}
  }
  return <div className="page storage-page">
    <div className="breadcrumb"><Link to="/">Dashboard</Link><span>›</span><span>Configurazione</span></div>
    <div className="page-header"><div><h1>Regole di stoccaggio</h1><p>Configura la compatibilità e il raggruppamento dei rifiuti sulla mappa.</p></div></div>

    {error&&<div className="error-message" role="alert">{error}</div>}
    {notice&&<div className="storage-success" role="status">{notice}</div>}
    {config&&<>
      <div className="storage-tabs" role="group" aria-label="Configurazione stoccaggio">
        <button type="button" className={tab==="rules"?"selected":""} onClick={()=>setTab("rules")}>Regole ({config.rules.length})</button>
        <button type="button" className={tab==="catalog"?"selected":""} onClick={()=>setTab("catalog")}>Legenda e catalogo ({config.catalog.length})</button>
      </div>
      {tab==="rules"?<>
        <div className="content-card">
          <div className="map-editor-header"><div><h2>Regole configurate</h2><p>{config.rules.filter(r=>r.active).length} attive</p></div><button className="primary-button button-reset" onClick={()=>startRule()} disabled={busy}>+ Nuova regola</button></div>
          {config.rules.length===0?<p>Nessuna regola configurata. Crea i codici e i gruppi nella legenda, poi aggiungi una regola.</p>:
            <div className="storage-table-wrap"><table className="storage-table"><thead><tr><th>Nome e condizioni</th><th>Effetto</th><th>Stato</th><th>Azioni</th></tr></thead><tbody>
              {config.rules.map(r=><tr key={r.id}><td><strong>{r.name}</strong><small>{ruleSummary(r)}</small></td><td>{r.severity==="block"?"Bloccante":"Avviso"}</td><td>{r.active?"Attiva":"Non attiva"}<small>Versione {r.version}</small></td><td><div className="storage-inline"><button className="secondary-button button-reset" onClick={()=>startRule(r)} disabled={busy}>Modifica</button><button className="text-link storage-text-button" onClick={()=>loadHistory(r)} disabled={busy}>Storico</button></div></td></tr>)}
            </tbody></table></div>}
        </div>
        {showForm&&<form className="content-card" onSubmit={saveRule}>
          <div className="map-editor-header"><h2>{editing?"Modifica regola":"Nuova regola"}</h2><button className="secondary-button button-reset" type="button" onClick={()=>setShowForm(false)}>Chiudi</button></div>
          <div className="form-grid">
            <div className="form-group form-group-wide"><label htmlFor="rule-name">Nome *</label><input id="rule-name" required maxLength={150} value={rule.name} onChange={e=>setRule({...rule,name:e.target.value})}/></div>
            <div className="form-group form-group-wide"><label htmlFor="rule-description">Descrizione e riferimento tecnico</label><textarea id="rule-description" rows={3} maxLength={1000} value={rule.description} onChange={e=>setRule({...rule,description:e.target.value})}/></div>
            <div className="form-group"><label htmlFor="source-type">Origine *</label><select id="source-type" value={rule.sourceType} onChange={e=>setRule({...rule,sourceType:e.target.value as SelectorType,sourceValue:""})}><option value="code">Codice rifiuto</option><option value="group">Gruppo della legenda</option><option value="all">Tutti</option></select>
              {rule.sourceType!=="all"&&<select aria-label="Seleziona origine" required value={rule.sourceValue} onChange={e=>setRule({...rule,sourceValue:e.target.value})}><option value="">Seleziona</option>{options(rule.sourceType).map(x=><option key={x}>{x}</option>)}</select>}</div>
            <div className="form-group"><label htmlFor="target-type">Destinazione *</label><select id="target-type" value={rule.targetType} onChange={e=>setRule({...rule,targetType:e.target.value as SelectorType,targetValue:""})}><option value="code">Codice rifiuto</option><option value="group">Gruppo della legenda</option><option value="all">Tutti</option></select>
              {rule.targetType!=="all"&&<select aria-label="Seleziona destinazione" required value={rule.targetValue} onChange={e=>setRule({...rule,targetValue:e.target.value})}><option value="">Seleziona</option>{options(rule.targetType).map(x=><option key={x}>{x}</option>)}</select>}</div>
            <div className="form-group"><label htmlFor="rule-kind">Tipo di regola *</label><select id="rule-kind" value={rule.kind} onChange={e=>setRule({...rule,kind:e.target.value as RuleKind,distanceCells:null})}>{Object.entries(RULE_LABELS).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
            {rule.kind==="distance"&&<div className="form-group"><label htmlFor="rule-distance">Distanza minima in celle *</label><input id="rule-distance" type="number" min={0.01} max={100} step={0.01} value={rule.distanceCells??""} required onChange={e=>setRule({...rule,distanceCells:e.target.value===""?null:Number(e.target.value)})}/><small>Tra i centri delle celle; non è una distanza in metri.</small></div>}
            <div className="form-group"><label htmlFor="rule-severity">Comportamento</label><select id="rule-severity" value={rule.severity} onChange={e=>setRule({...rule,severity:e.target.value as RuleInput["severity"]})}><option value="block">Blocca il posizionamento</option><option value="warning">Mostra un avviso</option></select></div>
            <div className="form-group form-group-wide"><label className="storage-checkbox"><input type="checkbox" checked={rule.active} onChange={e=>setRule({...rule,active:e.target.checked})}/> Regola attiva</label><small>Attivare solo dopo la validazione tecnica. Le regole di sicurezza obbligatorie non vanno configurate come semplici avvisi.</small></div>
          </div>
          <div className="storage-preview"><strong>Anteprima</strong><p>{ruleSummary(rule)}</p><span>{rule.active?"Attiva":"Non attiva"} · {rule.severity==="block"?"Bloccante":"Avviso"}</span></div>
          <div className="form-actions"><button className="primary-button button-reset" disabled={busy}>{busy?"Salvataggio…":"Salva regola"}</button></div>
        </form>}
        {history&&<div className="content-card"><div className="map-editor-header"><h2>Storico · {history.rule.name}</h2><button className="secondary-button button-reset" onClick={()=>setHistory(null)}>Chiudi</button></div>{history.versions.map(v=><div key={v.version} className="storage-history"><strong>Versione {v.version} · {new Date(v.changedAt).toLocaleString("it-IT")}</strong><p>{ruleSummary(v.snapshot)}</p><small>{v.changedBy} · {v.snapshot.active?"Attiva":"Non attiva"} · {v.snapshot.severity==="block"?"Bloccante":"Avviso"}</small></div>)}</div>}
      </>:<>
        <div className="content-card"><div className="map-editor-header"><div><h2>Legenda e catalogo dei rifiuti</h2><p>Il colore associato a un codice viene usato automaticamente sulla mappa.</p></div></div>
          <div className="storage-table-wrap"><table className="storage-table"><thead><tr><th>Codice</th><th>Nome e descrizione</th><th>Classificazione / tempo</th><th>Gruppo</th><th>Colore</th><th></th></tr></thead><tbody>
            {config.catalog.map(c=><tr key={c.code}><td><strong>{c.code}</strong>{c.hasImage&&<img className="catalog-thumb" src={storageApi.catalogImage(c.code)} alt="Immagine legenda"/>}</td><td><strong>{c.name??c.description}</strong><small>{c.description}</small></td><td>{c.hazard==="HAZARDOUS"?"Pericoloso":c.hazard==="NON_HAZARDOUS"?"Non pericoloso":"Non classificato"}<small>{c.disposalDays?c.disposalDays+" giorni":"Non impostato"}</small></td><td>{c.wasteGroup??"—"}</td><td><span className="storage-swatch" style={{background:c.color}}/> {c.color}</td><td><button className="secondary-button button-reset" onClick={()=>{setCatalogItem(c);setCatalogEditing(true);}}>Modifica</button></td></tr>)}
          </tbody></table></div>{!config.catalog.length&&<p>Nessun codice configurato.</p>}
        </div>
        <form className="content-card" onSubmit={saveCatalog}><div className="map-editor-header"><h2>{catalogEditing?"Modifica codice":"Nuovo codice"}</h2>{catalogEditing&&<button type="button" className="secondary-button button-reset" onClick={()=>{setCatalogItem(emptyCatalog);setCatalogEditing(false);}}>Annulla</button>}</div>
          <div className="form-grid"><div className="form-group"><label htmlFor="catalog-code">Codice *</label><input id="catalog-code" value={catalogItem.code} readOnly={catalogEditing} required maxLength={20} onChange={e=>setCatalogItem({...catalogItem,code:e.target.value})}/></div>
          <div className="form-group"><label htmlFor="catalog-name">Nome *</label><input id="catalog-name" required maxLength={150} value={catalogItem.name??""} onChange={e=>setCatalogItem({...catalogItem,name:e.target.value})}/></div><div className="form-group"><label htmlFor="catalog-description">Descrizione *</label><input id="catalog-description" required maxLength={255} value={catalogItem.description} onChange={e=>setCatalogItem({...catalogItem,description:e.target.value})}/></div>
          <div className="form-group"><label htmlFor="catalog-group">Gruppo di compatibilità</label><input id="catalog-group" list="catalog-groups" maxLength={100} value={catalogItem.wasteGroup??""} onChange={e=>setCatalogItem({...catalogItem,wasteGroup:e.target.value})}/><datalist id="catalog-groups">{options("group").map(g=><option key={g} value={g}/>)}</datalist></div>
          <div className="form-group"><label htmlFor="catalog-color">Colore *</label><input id="catalog-color" type="color" value={catalogItem.color} onChange={e=>setCatalogItem({...catalogItem,color:e.target.value})}/></div><div className="form-group"><label htmlFor="hazard">Pericolosità</label><select id="hazard" value={catalogItem.hazard??"UNCLASSIFIED"} onChange={e=>setCatalogItem({...catalogItem,hazard:e.target.value})}><option value="UNCLASSIFIED">Non classificato</option><option value="HAZARDOUS">Pericoloso</option><option value="NON_HAZARDOUS">Non pericoloso</option></select></div><div className="form-group"><label htmlFor="disposal-days">Tempo smaltimento configurato (giorni)</label><input id="disposal-days" type="number" min={1} max={36500} value={catalogItem.disposalDays??""} onChange={e=>setCatalogItem({...catalogItem,disposalDays:e.target.value?Number(e.target.value):null})}/><small>Obiettivo operativo dalla creazione mappa, non una scadenza normativa automatica.</small></div><div className="form-group form-group-wide"><label htmlFor="catalog-image">Immagine / icona</label><input id="catalog-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{const file=e.target.files?.[0];if(file)try{const image=await readPhoto(file);setCatalogItem(c=>({...c,image,removeImage:false}));setError("");}catch(e){setError(e instanceof Error?e.message:"Errore immagine.");}}}/>{catalogItem.hasImage&&<label className="storage-checkbox"><input type="checkbox" checked={catalogItem.removeImage??false} onChange={e=>setCatalogItem({...catalogItem,removeImage:e.target.checked,image:undefined})}/> Rimuovi immagine esistente</label>}</div></div>
          <div className="form-actions"><button className="primary-button button-reset" disabled={busy}>Salva codice</button></div>
        </form>
      </>}
      <div className="content-card"><div className="map-editor-header"><div><h2>Verifica mappe esistenti</h2><p>Le violazioni sono segnalate senza modificare la disposizione reale dei rifiuti.</p></div><button className="secondary-button button-reset" disabled={busy} onClick={async()=>{setBusy(true);await checkMaps();setBusy(false);}}>Verifica</button></div>
        {audit!==null&&(audit.length===0?<p>Nessuna violazione rilevata dalle regole configurate. Non costituisce una certificazione di sicurezza.</p>:audit.map(m=><div className="storage-audit-row" key={m.id}><Link to={`/maps/${m.id}`}>{m.name}</Link><span>{m.violations.filter(v=>v.severity==="block").length} bloccanti · {m.violations.filter(v=>v.severity==="warning").length} avvisi</span></div>))}
      </div>
    </>}
  </div>;
}
