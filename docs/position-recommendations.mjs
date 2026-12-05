import {normalizeMove} from './counters.mjs';
import {moveOptions} from './planner.mjs';
import {positionCatalog} from './position-catalog.mjs';
import {positionFor} from './positions.mjs';
import {successChoices} from './success-transitions.mjs';

const MAX_ROUTE_STEPS=6;
const MAX_SUGGESTIONS=2;
const topRole=position=>['Top','Controlling','Managing from above'].includes(position.perspective);
const behindRole=position=>position.perspective==='Escaping'||(position.group==='pin'&&position.perspective==='Bottom');
const guardRole=position=>position.perspective==='Guard player'||position.perspective==='Managing from below'||
 (position.perspective==='Bottom'&&(position.group==='guard'||position.group==='planet'));
function isProgression(from,to){
 const old=positionFor(from),next=positionFor(to);
 if(!old||!next||from===to)return false;
 // Rehearsing a recovery is useful once that situation actually arises, but
 // surrendering top or good guard is not a shortcut to a planned finish.
 if(topRole(old)&&(behindRole(next)||guardRole(next)))return false;
 return !(guardRole(old)&&behindRole(next));
}

// Use only existing move-specific successful landings. An opponent response,
// a manual outcome, or a variant that holds the same position is not an edge.
function advancingMoves(from,favorites,present){
 const seen=new Set();
 const preset=moveOptions(from,favorites);
 const catalog=['offense','defense'].flatMap(intent=>(positionCatalog[from]?.[intent]??[])
  .flatMap(([,labels])=>labels.map(label=>({label,intent}))));
 return [...preset,...catalog].flatMap(original=>{
  const move=present(from,original);if(!move)return [];
  const key=normalizeMove(move.label);
  if(!key||seen.has(key))return [];
  seen.add(key);
  return successChoices(from,move.sourceLabel??move.label)
   .filter(landing=>isProgression(from,landing.to))
   .map(landing=>({label:move.label,intent:move.intent,to:landing.to,responseId:landing.id,
    ...(move.favorite?{favorite:true}:{}),...(move.followUps?{followUps:move.followUps}:{}),...(move.sourceLabel?{sourceLabel:move.sourceLabel}:{}),...(move.reference?{reference:move.reference}:{})}));
 });
}

// Find the nearest listed finish along each prospective branch. A bounded
// breadth-first search, with the original position excluded, prevents loops
// or suggesting a move as useful merely because it comes right back.
export function suggestedRoutes(from,favorites={},finishesAt=()=>[],present=(_from,move)=>move){
 if(!positionFor(from))return [];
 const movesByPosition=new Map(),finishByPosition=new Map();
 function movesAt(id){
  if(!movesByPosition.has(id))movesByPosition.set(id,advancingMoves(id,favorites,present));
  return movesByPosition.get(id);
 }
 function hasFinish(id){
  if(!finishByPosition.has(id)){
   const options=finishesAt(id);
   finishByPosition.set(id,Array.isArray(options)&&options.length>0);
  }
  return finishByPosition.get(id);
 }
 function nearestFinish(next){
  const pending=[[next,1]],seen=new Set([from,next]);
  for(let i=0;i<pending.length;i++){
   const [id,distance]=pending[i];
   if(hasFinish(id))return {distance,finishPosition:id};
   if(distance>=MAX_ROUTE_STEPS)continue;
   for(const option of movesAt(id)){
    if(seen.has(option.to))continue;
    seen.add(option.to);pending.push([option.to,distance+1]);
   }
  }
  return {};
 }
 const outcomes=new Map();
 const candidates=movesAt(from).map(move=>{
  if(!outcomes.has(move.to))outcomes.set(move.to,nearestFinish(move.to));
  return {...move,...outcomes.get(move.to)};
 });
 candidates.sort((a,b)=>(a.distance??MAX_ROUTE_STEPS+1)-(b.distance??MAX_ROUTE_STEPS+1)||
  Number(!!b.favorite)-Number(!!a.favorite)||
  Number(a.intent==='defense')-Number(b.intent==='defense'));
 const reachable=candidates.some(candidate=>candidate.distance!==undefined);
 const picks=[],usedDestinations=new Set(),usedMoves=new Set();
 for(const candidate of candidates){
  if(reachable&&candidate.distance===undefined)break;
  const key=normalizeMove(candidate.label);
  if(usedDestinations.has(candidate.to)||usedMoves.has(key))continue;
  picks.push(candidate);usedDestinations.add(candidate.to);usedMoves.add(key);
  if(picks.length===MAX_SUGGESTIONS)break;
 }
 return picks;
}
