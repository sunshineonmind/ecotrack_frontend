import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {mapService} from "../services/mapService";
import type {StorageMap} from "../services/mapService";
import {useAuth} from "../auth/AuthContext";
import {has} from "../auth/api";
export function MapsPage(){
 const {user}=useAuth(),[maps,setMaps]=useState<StorageMap[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[query,setQuery]=useState("");
 useEffect(()=>{mapService.getAll().then(setMaps).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
 const filtered=maps.filter(m=>[m.name,m.location,m.responsible,m.customer,m.practiceCode].some(v=>v?.toLowerCase().includes(query.toLowerCase())));
 return <div className="page storage-page"><div className="page-header"><div><h1>Mappe</h1><p>Gestisci le aree di stoccaggio.</p></div>{has(user,"write")&&<Link to="/maps/new" className="primary-button">+ Crea mappa</Link>}</div><div className="content-card"><div className="form-group"><label htmlFor="map-search">Cerca mappa</label><input id="map-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nome, luogo, cliente o pratica"/></div><div className="storage-table-wrap"><table className="storage-table"><thead><tr><th>Mappa</th><th>Luogo</th><th>Responsabile</th><th>Cliente</th><th>Sacchi</th><th>Stato</th><th>Aggiornata</th></tr></thead><tbody>{filtered.map(m=><tr key={m.id}><td><Link className="practice-link" to={"/maps/"+m.id}><strong>{m.name}</strong></Link><small>{m.practiceCode}</small></td><td>{m.location}</td><td>{m.responsible}</td><td>{m.customer}</td><td>{m.bagsCount??0}</td><td>{m.status==="ACTIVE"?"Attiva":m.status==="DRAFT"?"Bozza":"Chiusa"}</td><td>{m.updatedAt?new Date(m.updatedAt).toLocaleString("it-IT"):"—"}</td></tr>)}</tbody></table></div>{loading?<p>Caricamento…</p>:error?<div className="error-message">{error}</div>:!filtered.length&&<p>Nessuna mappa trovata.</p>}</div></div>;
}
