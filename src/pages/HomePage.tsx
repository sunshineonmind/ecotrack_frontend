import {useState} from "react";
import type {FormEvent} from "react";
import {Link,Navigate} from "react-router-dom";
import {useAuth} from "../auth/AuthContext";
import {has,authApi} from "../auth/api";
export function PublicHomePage(){
  const {user,loading,login}=useAuth(),[username,setUsername]=useState(""),[password,setPassword]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  if(loading)return <div className="auth-loading">Caricamento…</div>;
  if(user)return <Navigate to="/home" replace/>;
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError("");try{await login(username,password);setPassword("");}catch(e){setError(e instanceof Error?e.message:"Accesso non riuscito.");}finally{setBusy(false);}}
  return <main className="public-home"><header className="public-header"><div className="brand-mark">TW</div><div><strong>TravelWaste</strong><small>Waste Management</small></div></header>
    <div className="public-content"><section className="public-intro"><span className="public-kicker">Gestione e tracciabilità</span><h1>La gestione dei rifiuti, in un unico spazio.</h1><p>Organizza le pratiche, monitora le aree di stoccaggio e coordina le risorse coinvolte nel processo di smaltimento.</p>
      <div className="public-features"><article><strong>Pratiche</strong><span>Segui le attività dalla presa in carico alla conclusione.</span></article><article><strong>Mappe</strong><span>Rappresenta l'area fisica e consulta le movimentazioni.</span></article><article><strong>Risorse</strong><span>Consulta operatori, laboratori, trasportatori e discariche.</span></article></div></section>
      <form className="public-login content-card" onSubmit={submit}><div className="brand-mark">TW</div><h2>Accedi a TravelWaste</h2><p>Inserisci le credenziali del tuo account.</p><div className="form-group"><label htmlFor="login-user">Username</label><input id="login-user" autoComplete="username" required value={username} onChange={e=>setUsername(e.target.value)}/></div><div className="form-group"><label htmlFor="login-password">Password</label><input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></div>{error&&<p role="alert" className="error-message">{error}</p>}<button className="primary-button button-reset" disabled={busy}>{busy?"Accesso…":"Login"}</button></form></div>
    <footer>TravelWaste · Piattaforma di gestione dei rifiuti speciali</footer></main>;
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
