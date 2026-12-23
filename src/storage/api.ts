export type SelectorType = "code" | "group" | "all";
export type RuleKind = "same_cell" | "adjacent" | "stack" | "distance" | "group";
export type Severity = "block" | "warning";
export interface CatalogEntry { code:string; description:string; color:string; wasteGroup:string|null }
export interface RuleInput {
  name:string; description:string; sourceType:SelectorType; sourceValue:string;
  targetType:SelectorType; targetValue:string; kind:RuleKind;
  distanceCells:number|null; severity:Severity; active:boolean;
}
export interface Rule extends RuleInput { id:number; version:number; updatedAt?:string }
export interface Violation { key:string; ruleId:number|null; ruleName:string; severity:Severity; bagIds:number[]; message:string }
export interface Bag { id:number; code:string; description:string; eerCode:string|null; color:string|null; positionX:number; positionY:number; positionZ:number }
export interface StorageState { bags:Bag[]; catalog:CatalogEntry[]; rulesCount:number; violations:Violation[]; revision:string; status:string }
export interface Config { catalog:CatalogEntry[]; rules:Rule[] }
export interface RuleVersion { version:number; snapshot:RuleInput; changedBy:string; changedAt:string }
export interface AuditMap { id:number; name:string; violations:Violation[] }
export type Mutation = {action:"add";code:string;description:string;eerCode:string;positionX:number;positionY:number;positionZ:number}
  | {action:"edit";id:number;code:string;description:string;eerCode:string}
  | {action:"move";id:number;positionX:number;positionY:number;positionZ:number}
  | {action:"remove";id:number};
export class StorageError extends Error {
  violations:Violation[];
  status:number;
  constructor(message:string,status:number,violations:Violation[]=[]){
    super(message);this.violations=violations;this.status=status;
  }
}
async function request<T>(path:string,token?:string,method="GET",body?:unknown):Promise<T>{
  if(token && location.protocol!=="https:" && !["localhost","127.0.0.1","[::1]"].includes(location.hostname))
    throw new StorageError("L'accesso amministrativo richiede HTTPS.",400);
  const headers:Record<string,string>={};
  if(token)headers.Authorization=`Bearer ${token}`;
  if(body!==undefined)headers["Content-Type"]="application/json";
  const response=await fetch(path,{method,headers,cache:"no-store",body:body===undefined?undefined:JSON.stringify(body)});
  const data=await response.json().catch(()=>null);
  if(!response.ok||data===null)throw new StorageError(data?.message??"Servizio di stoccaggio non disponibile.",response.status,Array.isArray(data?.violations)?data.violations:[]);
  return data as T;
}
export const storageApi={
  config:(token:string)=>request<Config>("/api/storage/config",token),
  catalog:(token:string,item:CatalogEntry,editing:boolean)=>request<Config>("/api/storage/catalog",token,"PUT",{...item,mode:editing?"update":"create"}),
  rule:(token:string,input:RuleInput,existing?:Rule)=>request<Config>(existing?`/api/storage/rules/${existing.id}`:"/api/storage/rules",token,existing?"PUT":"POST",existing?{...input,version:existing.version}:input),
  history:(token:string,id:number)=>request<RuleVersion[]>(`/api/storage/rules/${id}/history`,token),
  audit:(token:string)=>request<AuditMap[]>("/api/storage/audit",token),
  state:(id:string)=>request<StorageState>(`/api/maps/${encodeURIComponent(id)}/storage`),
  mutate:(token:string,id:string,revision:string,mutation:Mutation)=>request<StorageState>(`/api/maps/${encodeURIComponent(id)}/storage`,token,"POST",{...mutation,revision}),
};
export const RULE_LABELS:Record<RuleKind,string>={same_cell:"Divieto nella stessa cella",adjacent:"Divieto di vicinanza",stack:"Divieto di contatto verticale",distance:"Distanza minima",group:"Obbligo di raggruppamento"};
export function selectorLabel(type:SelectorType,value:string){return type==="all"?"Tutti i rifiuti":type==="group"?`Gruppo: ${value}`:`Codice: ${value}`;}
export function ruleSummary(r:RuleInput){
  const suffix = r.kind==="distance"?` — ${r.distanceCells??"?"} celle tra i centri`:r.kind==="adjacent"?" — anche diagonali e stessa cella":r.kind==="stack"?" — livelli consecutivi":r.kind==="group"?" — stessa cella o adiacente, se esistono altri rifiuti di destinazione":"";
  return `${selectorLabel(r.sourceType,r.sourceValue)} → ${selectorLabel(r.targetType,r.targetValue)} · ${RULE_LABELS[r.kind]}${suffix}`;
}
