export type Permission="read"|"write"|"update"|"delete";
export interface User {id:number;firstName:string;lastName:string;username:string;email:string;phone:string;roleId:number;roleCode:string;roleLabel:string;permissions:Record<Permission,boolean>}
export interface UserRecord extends User {active:boolean;createdAt:string;lastAccess:string|null}
export interface Role {id:number;code:string;label:string;canRead:boolean;canWrite:boolean;canUpdate:boolean;canDelete:boolean}
export async function apiFetch(url:string,init:RequestInit={}){
  if(!url.startsWith("/api/"))throw new Error("Indirizzo API non valido.");
  if(location.protocol!=="https:"&&!["localhost","127.0.0.1","[::1]"].includes(location.hostname))throw new Error("TravelWaste richiede HTTPS.");
  const headers=new Headers(init.headers);
  headers.set("X-TravelWaste-Request","1");
  const res=await fetch(url,{...init,headers,cache:"no-store",credentials:"same-origin"});
  if(res.status===401&&!url.startsWith("/api/auth/login")&&!url.startsWith("/api/auth/me"))window.dispatchEvent(new Event("tw-session-expired"));
  return res;
}
export async function apiRequest<T>(url:string,method="GET",body?:unknown):Promise<T>{
  const response=await apiFetch(url,{method,headers:body!==undefined?{"Content-Type":"application/json"}:undefined,body:body===undefined?undefined:JSON.stringify(body)});
  const data=await response.json().catch(()=>null);
  if(!response.ok||data===null)throw new Error(data?.message??"Servizio non disponibile.");
  return data as T;
}
export const authApi={me:()=>apiRequest<User>("/api/auth/me"),login:(username:string,password:string)=>apiRequest<User>("/api/auth/login","POST",{username,password}),logout:()=>apiRequest<{ok:boolean}>("/api/auth/logout","POST"),password:(oldPassword:string,newPassword:string)=>apiRequest<{ok:boolean}>("/api/auth/password","PUT",{oldPassword,newPassword})};
export const has=(user:User|null,p:Permission)=>Boolean(user&&(user.roleCode==="ADMIN"||user.permissions[p]));

export interface RegistrationRole {id:number;label:string}
export interface RegistrationInput {firstName:string;lastName:string;email:string;phone:string;username:string;password:string;roleId:number}
export interface PendingRegistration extends Omit<RegistrationInput,"password"> {id:number;roleLabel:string;createdAt:string}
export const registrationApi={
  options:()=>apiRequest<RegistrationRole[]>("/api/registrations/options"),
  request:(data:RegistrationInput)=>apiRequest<{message:string}>("/api/registrations","POST",data),
  pending:()=>apiRequest<PendingRegistration[]>("/api/registrations/pending"),
  approve:(id:number)=>apiRequest<{ok:boolean}>(`/api/registrations/${id}/approve`,"POST",{}),
  reject:(id:number)=>apiRequest<{ok:boolean}>(`/api/registrations/${id}`,"DELETE")
};
