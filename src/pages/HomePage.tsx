import {useState} from "react";
import type {FormEvent} from "react";
import {Link,Navigate} from "react-router-dom";
import {useAuth} from "../auth/AuthContext";
import {has,authApi,registrationApi} from "../auth/api";
import type {RegistrationInput,RegistrationRole} from "../auth/api";
const emptyRegistration:RegistrationInput={firstName:"",lastName:"",email:"",phone:"",username:"",password:"",roleId:0};
export function PublicHomePage(){
  const {user,loading,login}=useAuth();
  const [mode,setMode]=useState<"login"|"register">("login"),[username,setUsername]=useState(""),[password,setPassword]=useState(""),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
  const [registration,setRegistration]=useState(emptyRegistration),[confirmation,setConfirmation]=useState(""),[roles,setRoles]=useState<RegistrationRole[]>([]);
  if(loading)return <div className="auth-loading">Caricamento…</div>;
  if(user)return <Navigate to="/home" replace/>;
  async function submit(e:FormEvent){
    e.preventDefault();if(busy)return;setBusy(true);setError("");setNotice("");
    try{await login(username,password);setPassword("");}catch(e){setError(e instanceof Error?e.message:"Accesso non riuscito.");}finally{setBusy(false);}
  }
  async function openRegistration(){
    setMode("register");setError("");setNotice("");setPassword("");setRoles([]);setBusy(true);
    try{setRoles((await registrationApi.options()).filter(r=>[112,113,114,115,116].includes(r.id)));}
    catch(e){setError(e instanceof Error?e.message:"Registrazione non disponibile.");}
    finally{setBusy(false);}
  }
  function backToLogin(){setMode("login");setError("");setNotice("");setRegistration(emptyRegistration);setConfirmation("");}
  async function register(e:FormEvent){
    e.preventDefault();if(busy)return;setError("");setNotice("");
    if(!roles.some(r=>r.id===registration.roleId)){setError("Seleziona la tipologia di utenza.");return;}
    if(registration.password!==confirmation){setError("Le password non coincidono.");return;}
    if(registration.password.length<12||new TextEncoder().encode(registration.password).length>72){setError("La password deve avere almeno 12 caratteri e massimo 72 byte.");return;}
    setBusy(true);
    try{
      const data=await registrationApi.request(registration);
      setUsername(registration.username);setRegistration(emptyRegistration);setConfirmation("");setPassword("");setMode("login");setNotice(data.message);
    }catch(e){setError(e instanceof Error?e.message:"Registrazione non riuscita.");}finally{setBusy(false);}
  }
  return <main className="public-home public-account-page">
    <div className="public-account-wrap">
      <header className="public-account-brand"><div className="brand-mark" aria-hidden="true">TW</div><h1>TravelWaste</h1><p>Waste Management</p></header>
      <section className={"content-card public-account-card"+(mode==="register"?" public-register-card":"")} aria-labelledby="account-title">
        {mode==="login"?<><div className="public-account-heading"><h2 id="account-title">Accedi a TravelWaste</h2><p>Inserisci le credenziali del tuo account.</p></div>
          {notice&&<div className="storage-success" role="status">{notice}</div>}
          <form className="public-account-form" onSubmit={submit}>
            <div className="form-group"><label htmlFor="login-user">Username</label><input id="login-user" autoComplete="username" required value={username} onChange={e=>setUsername(e.target.value)}/></div>
            <div className="form-group"><label htmlFor="login-password">Password</label><input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></div>
            {error&&<p role="alert" className="error-message">{error}</p>}
            <button type="submit" className="primary-button button-reset" disabled={busy}>{busy?"Accesso…":"Login"}</button>
          </form>
          <div className="public-account-switch"><p>Non hai ancora un account?</p><button type="button" className="secondary-button button-reset" disabled={busy} onClick={openRegistration}>Crea account</button></div>
        </>:<>
          <div className="public-account-heading"><h2 id="account-title">Crea account</h2><p>La richiesta sarà valutata da un amministratore prima dell’accesso.</p></div>
          <form className="public-account-form" onSubmit={register}>
            <div className="form-group"><label htmlFor="register-role">Tipologia di utenza *</label><select id="register-role" required disabled={busy||!roles.length} value={registration.roleId||""} onChange={e=>setRegistration({...registration,roleId:Number(e.target.value)})}><option value="">{busy&&!roles.length?"Caricamento…":"Seleziona tipologia"}</option>{roles.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></div>
            <div className="form-grid">
              {([["firstName","Nome","given-name",100],["lastName","Cognome","family-name",100],["phone","Telefono","tel",50],["email","Email","email",254],["username","Username","username",80]] as const).map(([field,label,autocomplete,max])=><div key={field} className={"form-group"+(field==="username"?" form-group-wide":"")}><label htmlFor={"register-"+field}>{label} *</label><input id={"register-"+field} type={field==="email"?"email":field==="phone"?"tel":"text"} autoComplete={autocomplete} maxLength={max} minLength={field==="username"?3:undefined} required value={registration[field]} onChange={e=>setRegistration({...registration,[field]:e.target.value})}/></div>)}
              <div className="form-group"><label htmlFor="register-password">Password *</label><input id="register-password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={registration.password} onChange={e=>setRegistration({...registration,password:e.target.value})}/><small>Almeno 12 caratteri.</small></div>
              <div className="form-group"><label htmlFor="register-confirm">Conferma password *</label><input id="register-confirm" type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></div>
            </div>
            {error&&<p role="alert" className="error-message">{error}</p>}
            {!busy&&!roles.length?<button type="button" className="secondary-button button-reset" onClick={openRegistration}>Riprova</button>:null}
            <button type="submit" className="primary-button button-reset" disabled={busy||!roles.length}>{busy?"Attendi…":"Invia richiesta"}</button>
          </form>
          <button type="button" className="secondary-button button-reset" disabled={busy} onClick={backToLogin}>Torna al login</button>
        </>}
      </section>
      <footer>TravelWaste · Gestione dei rifiuti speciali</footer>
    </div>
  </main>;
}
export function PrivateHomePage(){
  const {user}=useAuth();
  return <div className="page"><header className="page-header"><div><h1>Ciao, {user?.firstName}!</h1><p>Benvenuto in TravelWaste · {user?.roleLabel}</p></div></header>{has(user,"read")?<div className="home-cards"><Link className="content-card home-action" to="/dashboard"><strong>Dashboard</strong><p>Situazione delle pratiche e attività.</p><span>Apri dashboard →</span></Link><Link className="content-card home-action" to="/practices"><strong>Pratiche</strong><p>Consulta e gestisci le pratiche.</p><span>Apri pratiche →</span></Link><Link className="content-card home-action" to="/maps"><strong>Mappe</strong><p>Visualizza le aree di stoccaggio.</p><span>Apri mappe →</span></Link></div>:<div className="content-card"><p>Il ruolo è stato creato senza permessi di lettura. Contatta l'Admin per l'abilitazione.</p></div>}</div>;
}
export function ProfilePage(){
  const {user,clear}=useAuth(),[oldPassword,setOld]=useState(""),[newPassword,setNew]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  async function change(e:FormEvent){e.preventDefault();setBusy(true);setError("");try{await authApi.password(oldPassword,newPassword);clear();}catch(e){setError(e instanceof Error?e.message:"Errore.");}finally{setBusy(false);}}
  return <div className="page"><h1>Profilo</h1><div className="content-card"><h2>{user?.firstName} {user?.lastName}</h2><p>{user?.username} · {user?.roleLabel}</p><p>{user?.email} · {user?.phone}</p></div><form className="content-card profile-form" onSubmit={change}><h2>Cambia password</h2><div className="form-group"><label htmlFor="old-password">Password corrente</label><input id="old-password" type="password" autoComplete="current-password" value={oldPassword} required onChange={e=>setOld(e.target.value)}/></div><div className="form-group"><label htmlFor="new-password">Nuova password</label><input id="new-password" type="password" autoComplete="new-password" value={newPassword} required minLength={12} maxLength={72} onChange={e=>setNew(e.target.value)}/><small>Almeno 12 caratteri. Verrà richiesto un nuovo accesso.</small></div>{error&&<div className="error-message">{error}</div>}<button className="primary-button button-reset" disabled={busy}>Salva password</button></form></div>;
}
