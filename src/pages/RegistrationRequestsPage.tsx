import {useEffect,useState} from "react";
import {registrationApi} from "../auth/api";
import type {PendingRegistration} from "../auth/api";

export function RegistrationRequestsPage(){
  const [requests,setRequests]=useState<PendingRegistration[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState<number|null>(null),[error,setError]=useState(""),[notice,setNotice]=useState("");
  async function load(){
    setLoading(true);setError("");
    try{setRequests(await registrationApi.pending());}
    catch(e){setError(e instanceof Error?e.message:"Impossibile caricare le richieste.");}
    finally{setLoading(false);}
  }
  useEffect(()=>{void load();},[]);
  async function review(request:PendingRegistration,approve:boolean){
    if(busy!==null)return;
    const prompt=approve?`Confermare ${request.username}? L'utente potrà accedere con i permessi del ruolo selezionato.`:`Rifiutare la richiesta di ${request.username}? Verrà eliminata e l'utente non sarà creato.`;
    if(!window.confirm(prompt))return;
    setBusy(request.id);setError("");setNotice("");
    try{
      await (approve?registrationApi.approve(request.id):registrationApi.reject(request.id));
      setRequests(rs=>rs.filter(r=>r.id!==request.id));
      setNotice(approve?"Account approvato. L’utente può accedere.":"Richiesta rifiutata.");
    }catch(e){setError(e instanceof Error?e.message:"Operazione non riuscita.");}
    finally{setBusy(null);}
  }
  return <div className="page storage-page">
    <div className="page-header"><div><h1>Account da confermare</h1><p>Valuta le richieste di registrazione. Solo dopo l’approvazione l’utente potrà accedere.</p></div><button type="button" className="secondary-button button-reset" disabled={loading||busy!==null} onClick={load}>Aggiorna</button></div>
    {error&&<div className="error-message" role="alert">{error}</div>}
    {notice&&<div className="storage-success" role="status">{notice}</div>}
    <div className="content-card">
      <div className="map-editor-header"><h2>Richieste in attesa ({requests.length})</h2></div>
      {loading?<p>Caricamento richieste…</p>:!requests.length?<p>{error?"Aggiorna per riprovare.":"Nessun account da confermare."}</p>:
      <div className="storage-table-wrap"><table className="storage-table"><thead><tr><th>Nome e username</th><th>Contatti</th><th>Ruolo richiesto</th><th>Richiesta ricevuta</th><th>Azioni</th></tr></thead><tbody>
        {requests.map(r=><tr key={r.id}><td><strong>{r.firstName} {r.lastName}</strong><small>{r.username}</small></td><td>{r.email}<small>{r.phone}</small></td><td>{r.roleLabel}</td><td>{new Date(r.createdAt).toLocaleString("it-IT")}</td><td><div className="registration-review-actions"><button type="button" className="registration-review registration-approve" disabled={busy!==null} aria-label={"Approva "+r.username} title="Approva" onClick={()=>review(r,true)}><span aria-hidden="true">✓</span> Approva</button><button type="button" className="registration-review registration-reject" disabled={busy!==null} aria-label={"Rifiuta "+r.username} title="Rifiuta" onClick={()=>review(r,false)}><span aria-hidden="true">✕</span> Rifiuta</button></div></td></tr>)}
      </tbody></table></div>}
    </div>
  </div>;
}
