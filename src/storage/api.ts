import {apiFetch} from "../auth/api";
import type {ImagePayload} from "./image";
export type SelectorType = "code" | "group" | "all";
export type RuleKind = "same_cell" | "adjacent" | "stack" | "distance" | "group";
export type Severity = "block" | "warning";
export interface CatalogEntry { code:string; description:string; color:string; wasteGroup:string|null; name?:string;hazard?:string;disposalDays?:number|null;hasImage?:boolean;image?:ImagePayload;removeImage?:boolean }
export interface RuleInput {
  name:string; description:string; sourceType:SelectorType; sourceValue:string;
  targetType:SelectorType; targetValue:string; kind:RuleKind;
  distanceCells:number|null; severity:Severity; active:boolean;
}
export interface Rule extends RuleInput { id:number; version:number; updatedAt?:string }
export interface Violation { key:string; ruleId:number|null; ruleName:string; severity:Severity; bagIds:number[]; message:string }
export type Grid={cols:number;rows:number};
export interface BagFields {code:string;description:string;eerCode:string;sizeClass?:string|null;weightKg?:number|null;packagingDate?:string|null;notes?:string|null}
export interface Bag { id:number; code:string; description:string; eerCode:string|null; color:string|null; positionX:number; positionY:number; positionZ:number;sizeClass?:string|null;weightKg?:number|null;packagingDate?:string|null;operatorName?:string|null;notes?:string|null }
export interface Photo {id:number;bagCode:string|null;description:string|null;createdBy:string;createdAt:string}
export interface SnapshotSummary {id:number;revision:string;confirmedBy:string;confirmedAt:string}
export interface SnapshotDetail extends SnapshotSummary {snapshot:{grid:Grid;bags:Bag[];catalog:CatalogEntry[];images:Photo[];violations:Violation[]}}
export interface LayoutEvent {id:number;action:"add"|"edit"|"move"|"remove";beforeBag:Bag|null;afterBag:Bag|null;actor:string;createdAt:string}
export interface StorageState { grid:Grid;createdAt:string;images:Photo[];snapshots:SnapshotSummary[];bags:Bag[]; catalog:CatalogEntry[]; rulesCount:number; violations:Violation[]; revision:string; status:string }
export interface Config { catalog:CatalogEntry[]; rules:Rule[] }
export interface RuleVersion { version:number; snapshot:RuleInput; changedBy:string; changedAt:string }
export interface AuditMap { id:number; name:string; violations:Violation[] }
export type Mutation = ({action:"add";positionX:number;positionY:number;positionZ:number}&BagFields)
  | ({action:"edit";id:number}&BagFields)
  | {action:"move";id:number;positionX:number;positionY:number;positionZ:number}
  | {action:"remove";id:number};
export class StorageError extends Error {
  violations:Violation[];
  status:number;
  constructor(message:string,status:number,violations:Violation[]=[]){
    super(message);this.violations=violations;this.status=status;
  }
}
async function request<T>(path:string,method="GET",body?:unknown):Promise<T>{
  const response=await apiFetch(path,{method,headers:body!==undefined?{"Content-Type":"application/json"}:undefined,body:body===undefined?undefined:JSON.stringify(body)});
  const data=await response.json().catch(()=>null);
  if(!response.ok||data===null)throw new StorageError(data?.message??"Servizio di stoccaggio non disponibile.",response.status,Array.isArray(data?.violations)?data.violations:[]);
  return data as T;
}
const path=(id:string)=>`/api/maps/${encodeURIComponent(id)}/storage`;
export const storageApi={
  config:()=>request<Config>("/api/storage/config"),
  catalog:(item:CatalogEntry,editing:boolean)=>request<Config>("/api/storage/catalog","PUT",{...item,mode:editing?"update":"create"}),
  rule:(input:RuleInput,existing?:Rule)=>request<Config>(existing?`/api/storage/rules/${existing.id}`:"/api/storage/rules",existing?"PUT":"POST",existing?{...input,version:existing.version}:input),
  history:(id:number)=>request<RuleVersion[]>(`/api/storage/rules/${id}/history`),
  audit:()=>request<AuditMap[]>("/api/storage/audit"),
  state:(id:string)=>request<StorageState>(path(id)),
  mutate:(id:string,revision:string,mutation:Mutation)=>request<StorageState>(path(id),"POST",{...mutation,revision}),
  resize:(id:string,revision:string,grid:Grid)=>request<StorageState>(path(id)+"/grid","PATCH",{...grid,revision}),
  batch:(id:string,revision:string,items:(BagFields&{positionX:number;positionY:number;positionZ:number})[])=>request<StorageState>(path(id)+"/batch","POST",{revision,items}),
  photo:(id:string,image:ImagePayload,description:string,bagCode?:string)=>request<StorageState>(path(id)+"/photos","POST",{image,description,bagCode}),
  events:(id:string)=>request<LayoutEvent[]>(path(id)+"/history"),
  confirm:(id:string,revision:string)=>request<StorageState>(path(id)+"/snapshots","POST",{revision}),
  snapshot:(id:string,snapshotId:number)=>request<SnapshotDetail>(path(id)+"/snapshots/"+snapshotId),
  photoUrl:(id:string,photoId:number)=>path(id)+"/photos/"+photoId,
  catalogImage:(code:string)=>"/api/storage/catalog/"+encodeURIComponent(code)+"/image",
};
export const RULE_LABELS:Record<RuleKind,string>={same_cell:"Divieto nella stessa cella",adjacent:"Divieto di vicinanza",stack:"Divieto di contatto verticale",distance:"Distanza minima",group:"Obbligo di raggruppamento"};
export function selectorLabel(type:SelectorType,value:string){return type==="all"?"Tutti i rifiuti":type==="group"?`Gruppo: ${value}`:`Codice: ${value}`;}
export function ruleSummary(r:RuleInput){
  const suffix = r.kind==="distance"?` — ${r.distanceCells??"?"} celle tra i centri`:r.kind==="adjacent"?" — anche diagonali e stessa cella":r.kind==="stack"?" — livelli consecutivi":r.kind==="group"?" — stessa cella o adiacente, se esistono altri rifiuti di destinazione":"";
  return `${selectorLabel(r.sourceType,r.sourceValue)} → ${selectorLabel(r.targetType,r.targetValue)} · ${RULE_LABELS[r.kind]}${suffix}`;
}
