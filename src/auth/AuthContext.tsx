import {createContext,useContext,useEffect,useState} from "react";
import type {ReactNode} from "react";
import {authApi,has} from "./api";
import type {User,Permission} from "./api";
import {Navigate,Outlet} from "react-router-dom";
const AuthContext=createContext<{user:User|null;loading:boolean;login:(u:string,p:string)=>Promise<void>;logout:()=>Promise<void>;clear:()=>void}>({user:null,loading:true,login:async()=>{},logout:async()=>{},clear:()=>{}});
export function AuthProvider({children}:{children:ReactNode}){
  const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true);
  useEffect(()=>{
    let live=true;
    authApi.me().then(u=>{if(live)setUser(u);}).catch(()=>{if(live)setUser(null);}).finally(()=>{if(live)setLoading(false);});
    const expired=()=>setUser(null);window.addEventListener("tw-session-expired",expired);
    return ()=>{live=false;window.removeEventListener("tw-session-expired",expired);};
  },[]);
  return <AuthContext.Provider value={{user,loading,login:async(u,p)=>setUser(await authApi.login(u,p)),logout:async()=>{await authApi.logout();setUser(null);},clear:()=>setUser(null)}}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
export function RequireAuth(){
  const {user,loading}=useAuth();
  if(loading)return <div className="auth-loading">Caricamento…</div>;
  if(!user)return <Navigate to="/" replace/>;
  return <Outlet/>;
}
export function RequirePermission({permission,admin=false}:{permission?:Permission;admin?:boolean}){
  const {user}=useAuth();
  if((admin&&user?.roleCode!=="ADMIN")||(permission&&!has(user,permission)))return <div className="page"><div className="content-card"><h1>Accesso non autorizzato</h1><p>Il tuo ruolo non dispone dei permessi necessari.</p></div></div>;
  return <Outlet/>;
}
