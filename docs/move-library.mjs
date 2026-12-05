import {normalizeMove} from './counters.mjs';
import {legPlaybooks} from './leg-flows.mjs';
import {intentions,positionMoves,defenseReference} from './planner.mjs';
import {positionCatalog} from './position-catalog.mjs';
import {positionFor} from './positions.mjs';
import {correctMoveIntent} from './russian-tie.mjs';

const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const moveName=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,80):'';
const identity=(intent,label)=>intent+':'+normalizeMove(label);
const catalog=new Map();
export function builtInMoves(position){
 if(!positionFor(position))return [];
 if(catalog.has(position))return catalog.get(position);
 const base=positionMoves(position), seen=new Set(), moves=[];
 function add(intent,label,group){
  intent=correctMoveIntent(position,label,intent);
  const key=identity(intent,label);
  if(!label||seen.has(key))return;
  seen.add(key);moves.push({key,position,intent,label,group});
 }
 for(const intent of intentions){
  add(intent,base[intent],'Starter moves');
  for(const [group,labels] of positionCatalog[position]?.[intent]??[])for(const label of labels)add(intent,label,group);
 }
 for(const move of legPlaybooks[position]?.moves??[])add(move.intent,move.label,'Leg entanglements');
 catalog.set(position,moves);return moves;
}

export const MAX_FOLLOW_UPS=3;
export function sanitizeFollowUps(raw){
 const result=[],seen=new Set();
 for(const x of Array.isArray(raw)?raw.slice(0,MAX_FOLLOW_UPS):[]){
  const position=x?.position,kind=x?.kind;
  if(!positionFor(position))continue;
  let item;
  if(kind==='position')item={kind,position};
  if(kind==='move'&&typeof x.key==='string'){
   const valid=x.key.startsWith('custom:')?uuid.test(x.key.slice(7)):builtInMoves(position).some(y=>y.key===x.key);
   if(valid)item={kind,position,key:x.key};
  }
  if(kind==='custom'){
   const label=moveName(x.label),intent=correctMoveIntent(position,label,x.intent);
   if(label&&intentions.includes(intent))item={kind,position,label,intent};
  }
  if(!item)continue;
  const fingerprint=JSON.stringify([kind,position,item.key??normalizeMove(item.label),item.intent]);
  if(seen.has(fingerprint))continue;
  seen.add(fingerprint);result.push(item);
 }
 return result;
}
const links=value=>{const followUps=sanitizeFollowUps(value);return followUps.length?{followUps}:{};};
export function followUpOptions(move,library){
 return (move?.followUps??[]).flatMap((link,index)=>{
  if(link.kind==='position')return [{index,position:link.position}];
  if(link.kind==='custom')return [{index,position:link.position,move:{label:link.label,intent:link.intent}}];
  const next=movesForPosition(link.position,library).find(x=>x.key===link.key);
  return next?[{index,position:link.position,move:next}]:[];
 });
}

export function sanitizeMoveLibrary(raw){
 const output={custom:[],overrides:[]};
 const taken=new Map(), entries=new Set(), ids=new Set();
 function used(position){
  if(!taken.has(position))taken.set(position,new Set(builtInMoves(position).map(x=>identity(x.intent,x.label))));
  return taken.get(position);
 }
 for(const item of Array.isArray(raw?.overrides)?raw.overrides.slice(0,2400):[]){
  const position=item?.position, original=builtInMoves(position).find(m=>m.key===item?.key);
  if(!original||entries.has(position+'|'+original.key))continue;
  let label=moveName(item.label)||original.label;
  const name=identity(original.intent,label);
  if(name!==original.key&&used(position).has(name))label=original.label;
  const follow=links(item.followUps);
  if(label===original.label&&item.hidden!==true&&!follow.followUps)continue;
  if(!used(position).has(name))used(position).add(name);
  entries.add(position+'|'+original.key);
  output.overrides.push({position,key:original.key,label,hidden:item.hidden===true,...follow});
 }
 for(const item of Array.isArray(raw?.custom)?raw.custom.slice(0,500):[]){
  const position=item?.position, label=moveName(item?.label), id=item?.id;
  if(typeof id!=='string'||!uuid.test(id)||ids.has(id)||!positionFor(position)||!label||!intentions.includes(item?.intent))continue;
  const intent=correctMoveIntent(position,label,item.intent), key=identity(intent,label);
  if(used(position).has(key))continue;
  const reference=defenseReference(position,item.reference);
  used(position).add(key);ids.add(id);
  output.custom.push({id,position,intent,label,...(reference?{reference}:{}),...links(item.followUps)});
  if(output.custom.length===300)break;
 }
 return output;
}

// Visibility is not a reset. Keep the local name and follow-up choices.
export function setBuiltInVisibility(library,position,key,hidden){
 const original=builtInMoves(position).find(x=>x.key===key);
 if(!original)return library;
 const saved=library.overrides.find(x=>x.position===position&&x.key===key);
 const overrides=library.overrides.filter(x=>x.position!==position||x.key!==key);
 if(hidden||saved&&(saved.label!==original.label||saved.followUps?.length)){
  overrides.push({...saved,position,key,label:saved?.label??original.label,hidden});
 }
 return {...library,overrides};
}

export function movesForPosition(position,library,includeHidden=false){
 const overrides=new Map(library.overrides.filter(x=>x.position===position).map(x=>[x.key,x]));
 const built=builtInMoves(position).flatMap(x=>{
  const o=overrides.get(x.key);
  if(!o)return [x];
  if(o.hidden&&!includeHidden)return [];
  return [{...x,label:o.label,sourceLabel:x.label,hidden:o.hidden,modified:true,renamed:o.label!==x.label,...(o.followUps?{followUps:o.followUps}:{})}];
 });
 const custom=library.custom.filter(x=>x.position===position).map(x=>({...x,key:'custom:'+x.id,group:'Custom moves',custom:true}));
 return [...custom,...built];
}

export function presentMove(position,move,library){
 const name=identity(move.intent,move.label);
 const entries=movesForPosition(position,library,true);
 const item=entries.find(x=>identity(x.intent,x.label)===name||x.key===name);
 if(item?.hidden)return null;
 return item?{...move,label:item.label,...(item.sourceLabel?{sourceLabel:item.sourceLabel}:{}),...(item.reference&&!move.reference?{reference:item.reference}:{}),...(item.followUps?{followUps:item.followUps}:{})}:move;
}
