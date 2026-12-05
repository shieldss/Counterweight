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
  if(label===original.label&&item.hidden!==true)continue;
  if(!used(position).has(name))used(position).add(name);
  entries.add(position+'|'+original.key);
  output.overrides.push({position,key:original.key,label,hidden:item.hidden===true});
 }
 for(const item of Array.isArray(raw?.custom)?raw.custom.slice(0,500):[]){
  const position=item?.position, label=moveName(item?.label), id=item?.id;
  if(typeof id!=='string'||!uuid.test(id)||ids.has(id)||!positionFor(position)||!label||!intentions.includes(item?.intent))continue;
  const intent=correctMoveIntent(position,label,item.intent), key=identity(intent,label);
  if(used(position).has(key))continue;
  const reference=defenseReference(position,item.reference);
  used(position).add(key);ids.add(id);
  output.custom.push({id,position,intent,label,...(reference?{reference}:{})});
  if(output.custom.length===300)break;
 }
 return output;
}

export function movesForPosition(position,library,includeHidden=false){
 const overrides=new Map(library.overrides.filter(x=>x.position===position).map(x=>[x.key,x]));
 const built=builtInMoves(position).flatMap(x=>{
  const o=overrides.get(x.key);
  if(!o)return [x];
  if(o.hidden&&!includeHidden)return [];
  return [{...x,label:o.label,sourceLabel:x.label,hidden:o.hidden,modified:true}];
 });
 const custom=library.custom.filter(x=>x.position===position).map(x=>({...x,key:'custom:'+x.id,group:'Custom moves',custom:true}));
 return [...custom,...built];
}

export function presentMove(position,move,library){
 const name=identity(move.intent,move.label);
 const entries=movesForPosition(position,library,true);
 const item=entries.find(x=>identity(x.intent,x.label)===name||x.key===name);
 if(item?.hidden)return null;
 return item?{...move,label:item.label,...(item.sourceLabel?{sourceLabel:item.sourceLabel}:{}),...(item.reference?{reference:item.reference}:{})}:move;
}
