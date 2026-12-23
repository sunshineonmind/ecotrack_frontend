import { createContext, useContext, useState } from "react";
import type { ReactNode, FormEvent } from "react";
import { storageApi } from "./api";

const AdminContext=createContext<{token:string;setToken:(token:string)=>void}>({token:"",setToken:()=>{}});
export function StorageAdminProvider({children}:{children:ReactNode}){
  const [token,setToken]=useState("");
  return <AdminContext.Provider value={{token,setToken}}>{children}</AdminContext.Provider>;
}
export function useStorageAdmin(){return useContext(AdminContext);}
export function AdminAccess(){
  const {token,setToken}=useStorageAdmin();
  const [draft,setDraft]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function submit(e:FormEvent){
    e.preventDefault();setBusy(true);setError("");
    try{await storageApi.config(draft);setToken(draft);setDraft("");}
    catch(e){setError(e instanceof Error?e.message:"Accesso non disponibile.");}
    finally{setBusy(false);}
  }
  if(token)return <div className="storage-access"><span>Accesso amministrativo temporaneo attivo</span><button className="secondary-button button-reset" onClick={()=>setToken("")}>Esci</button></div>;
  return <form className="content-card" onSubmit={submit}>
    <h2>Accesso amministrativo</h2>
    <p>Le configurazioni e le movimentazioni sono protette. Inserisci la credenziale amministrativa temporanea per continuare.</p>
    <div className="form-group">
      <label htmlFor="storage-access-token">Credenziale amministrativa</label>
      <input id="storage-access-token" type="password" autoComplete="off" value={draft} onChange={e=>setDraft(e.target.value)} required minLength={32}/>
    </div>
    {error&&<div className="error-message" role="alert">{error}</div>}
    <div className="form-actions"><button className="primary-button button-reset" disabled={busy}>{busy?"Verifica…":"Accedi"}</button></div>
  </form>;
}
