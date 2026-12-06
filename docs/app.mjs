import {strategyPlan,strategyPrompt} from './strategies.mjs';
import {moveName,builtInMoves,sanitizeMoveLibrary,movesForPosition,presentMove,sanitizeFollowUps,MAX_FOLLOW_UPS,followUpOptions,setBuiltInVisibility} from './move-library.mjs';
import {normalizeMove} from './counters.mjs';
import {correctMoveIntent} from './russian-tie.mjs';
import {parseSubmissionVideo,submissionVideo} from './submission-videos.mjs';
import {legPlaybooks,legMoveByKey,legSources,legRules,legSafety,legFollowUp} from './leg-flows.mjs';
import {suggestedRoutes} from './position-recommendations.mjs';
import {makeRecap,layoutRecap,paintRecapPoster,loadRecapArtwork,slideBlob} from './recap.mjs';
import {isRussianTie} from './russian-tie.mjs';
import {themeStyles,beltThemes,themeModes,suggestions,sanitizeAppearance,appearanceTokens,beltVisuals} from './appearance.mjs';
import {cleanSubmissionName,sanitizeCustomSubmissions,sanitizeSubmissionAGame,submissionOptions} from './submissions.mjs';
import {heightFeet,heightInches,heightParts,heightText} from './height.mjs';
import {positionCatalog,catalogSources,catalogChoiceCount} from './position-catalog.mjs';
import {intentions,MAX_EXCHANGES,cleanMove,positionMoves,sanitizeFavorites,moveOptions,responseChoices,defenseReferences,defenseReference,isSavedAGameMove,toggleMoveFavorite,savedResponse,currentPosition,sanitizeTimelines,timelineFinish} from './planner.mjs';
import {LEGACY_KEY,SETUP_KEY,ROUND_PREFIX,readSetup,writeSetup,readRounds,appendRounds,archiveLegacyRounds,backupSnapshot} from './storage.mjs';
import {checkForAppUpdate} from './updates.mjs';
import {builds, weights, starts, cues, match, reverseWeight, statuses, sources, summarize, version} from './data.mjs';
import {positionGroups, positions, positionFor, positionLabel, positionOutcomes, positionSources} from './positions.mjs';
const defaults={my:'balanced-light',them:'',weight:'unknown',start:'seated',selected:[],myWeight:'',theirWeight:'',height:'',attributes:'',opponentStyle:'',moves:'',useMyGame:true,position:'',aGame:{},timelines:{},matchupConfigured:false,customSubmissions:[],moveLibrary:null,submissionAGame:{},appearance:null,view:'matchup',entries:[]};
let state={...defaults}, readable=true;
try {
 const legacy=readSetup(localStorage,LEGACY_KEY);
 const setup=readSetup(localStorage,SETUP_KEY);
 for(const key of Object.keys(defaults)){
  if(key==='entries'||key==='view')continue;
  if(Object.hasOwn(setup,key))state[key]=setup[key];
  else if(Object.hasOwn(legacy,key))state[key]=legacy[key];
 }
 if(!localStorage.getItem(SETUP_KEY)){
  const {entries,view,...initialSetup}=state;
  writeSetup(localStorage,initialSetup);
 }
 archiveLegacyRounds(localStorage,legacy);
} catch { readable=false; }
try {
 const {entries,unreadable}=readRounds(localStorage);
 state.entries=entries;
 if(unreadable)readable=false;
} catch { readable=false; }
const $=(s)=>document.querySelector(s);
const content=$('#content'), dialog=$('#round'), form=$('#logform');
const html=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const checked=(test)=>test?' checked':'';
const selected=(test)=>test?' selected':'';
const ids=builds.map(b=>b[0]);
const views=['matchup','strategies','flow','journal','settings'];
if(!Array.isArray(state.entries))state.entries=[];
if(!Array.isArray(state.selected))state.selected=[];
state.selected=state.selected.filter(k=>Object.hasOwn(cues,k));
const findBuild=(id)=>builds.find(b=>b[0]===id)?.[1]||'Not sure yet';
if(!Object.hasOwn(starts,state.start))state.start='seated';
if(!positionFor(state.position))state.position=state.start;
state.moveLibrary=sanitizeMoveLibrary(state.moveLibrary);state.aGame=sanitizeFavorites(state.aGame);state.timelines=sanitizeTimelines(state.timelines);state.customSubmissions=sanitizeCustomSubmissions(state.customSubmissions);state.submissionAGame=sanitizeSubmissionAGame(state.submissionAGame,state.customSubmissions);
let settingsSection='', timer, focusReturn, installPrompt, logPosition='', positionTrail=[];
const positionOptions=id=>positionGroups.map(([group,label])=>`<optgroup label="${html(label)}">${positions.filter(p=>p.group===group).map(p=>`<option value="${p.id}"${selected(p.id===id)}>${html(positionLabel(p.id))}</option>`).join('')}</optgroup>`).join('');
const positionPlan=(p)=>`<div class="layout plan-grid space"><article class="card plan-card"><span class="eyebrow">First objective</span><h3>${html(p.objective)}</h3></article><article class="card plan-card def"><span class="eyebrow">Watch for</span><h3>${html(p.risk)}</h3></article></div>`;
function notice(msg){const n=$('#notice');n.textContent=msg;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,4200);}
function persist(patch){try{writeSetup(localStorage,patch);return true;}catch{notice('Could not save to this device. Check browser storage and try again.');return false;}}
function goto(view,focus=true,section=''){
 if(!views.includes(view))return;
 if(view==='matchup'&&state.view!=='matchup'&&matchupApplied)matchupEditing=false;
 state.view=view;
 if(view==='settings')settingsSection=section;
 if(view==='journal')refreshRounds();
 render();
 if(focus)(view==='matchup'&&!matchupEditing?$('#timeline-heading'):content.querySelector('h2'))?.focus({preventScroll:true});
}
function buildOptions(id){return '<option value="">Choose a build…</option><option value="unsure"'+selected(id==='unsure')+'>Not sure yet</option>'+builds.map(([key,label])=>`<option value="${key}"${selected(key===id)}>${html(label)}</option>`).join('');}
function options(obj,current){return Object.entries(obj).map(([id,v])=>`<option value="${id}"${selected(id===current)}>${html(Array.isArray(v)?v[0]:v)}</option>`).join('');}
function field(label,name,items,hint=''){return `<label class="input">${label}<select data-pick="${name}">${items}</select>${hint?'<span>'+hint+'</span>':''}</label>`;}
let matchupApplied=state.matchupConfigured===true, matchupEditing=!matchupApplied, matchupDraft=null;
function matchupInputs(){
 return {
  my:ids.includes(state.my)?state.my:'unsure',
  them:ids.includes(state.them)?state.them:state.matchupConfigured===true?'unsure':'',
  weight:Object.hasOwn(weights,state.weight)?state.weight:'unknown',
  position:state.position,myWeight:state.myWeight,theirWeight:state.theirWeight,opponentStyle:state.opponentStyle,
 };
}
let editorPosition=state.position, flowStart=state.position, draft=null, restart=null, clearRequest=null;
const planStart=()=>state.view==='flow'?flowStart:state.position;
const finishesAt=position=>submissionOptions(position,state.customSubmissions,state.submissionAGame);
const visibleMove=(position,move)=>presentMove(position,move,state.moveLibrary);
function visibleQuickMoves(position){
 const seen=new Set();
 return moveOptions(position,state.aGame).flatMap(original=>{
  const move=visibleMove(position,original);
  if(!move)return [];
  const key=move.intent+':'+normalizeMove(move.label);
  if(seen.has(key))return [];
  seen.add(key);return [move];
 });
}
const recommendationsFor=position=>suggestedRoutes(position,state.aGame,finishesAt,visibleMove);
const fullPlanSteps=()=>state.timelines[planStart()]??[];
const activeRestart=()=>restart?.start===planStart()?restart:null;
const planSteps=()=>activeRestart()?fullPlanSteps().slice(0,restart.index):fullPlanSteps();
function restartAt(index){
 const steps=fullPlanSteps();
 if(!Number.isInteger(index)||index<0||index>=steps.length)return;
 restart={start:planStart(),index};draft=null;render();$('#turn-heading')?.focus();
}
const avatar=(side,label)=>`<span class="player ${side}"><svg class="avatar" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 6.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM7 25a9 7 0 0 1 18 0v1H7Z"/></svg><span>${label}</span></span>`;
const aGameBadge='<span class="a-game-badge"><span aria-hidden="true">★</span> A-game</span>';
const quickStars=()=>usesFlowchart();
const sameMove=(a,b)=>a?.intent===b?.intent&&normalizeMove(a?.label)===normalizeMove(b?.label);
const starIcon='<svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d="m12 2 3 6.4 7 .9-5.1 5 1.3 7.1-6.2-3.4-6.2 3.4 1.3-7.1-5.1-5 7-.9Z"/></svg>';
function quickStar(from,item,submission=false){
 if(!quickStars()||!item)return '';
 const active=submission?!!item.aGame:isSavedAGameMove(from,item,state.aGame);
 const key=JSON.stringify(submission?[from,item.id]:[from,item.intent,item.label]);
 return `<button type="button" class="quick-star" data-quick-star="${html(key)}" aria-label="A-game: ${html(item.label)}" title="${active?'Remove from':'Add to'} A-game" aria-pressed="${active}">${starIcon}</button>`;
}
function starRow(action,from,item,submission=false){
 const star=quickStar(from,item,submission);
 return star?`<div class="star-row">${action}${star}</div>`:action;
}
function recapStar(step){
 const finish=savedResponse(step)?.terminal;
 if(finish)return quickStar(step.from,finishesAt(step.from).find(x=>x.id===step.responseId),true);
 const move=visibleMove(step.from,step);
 return quickStar(step.from,move);
}
function rewindIcon(index,current=false){
 const enabled=index>=0;
 const label=current?(enabled?`Back one step to step ${index+1}`:'No previous step'):`Restart from step ${index+1}`;
 return `<button type="button" class="step-rewind" data-rewind-step="${index}" aria-label="${label}" title="${label}"${enabled?'':' disabled'}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10 7-5 5 5 5M5 12h9a4 4 0 0 1 4 4v2"/></svg></button>`;
}
// Decorative connectors leave the DOM's move, outcome, and next-position order intact.
const usesFlowchart=()=>state.view==='matchup';
const timelineStyle=()=>usesFlowchart()?' match-flow':'';
const flowArrow='<span class="flow-arrow" aria-hidden="true"><svg viewBox="0 0 28 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10h22m-7-6 7 6-7 6"/></svg></span>';
function exchange(step,index){
 const reaction=savedResponse(step), finish=reaction.terminal, won=finish||step.responseId?.startsWith('success');
 const favorite=step.aGame??isSavedAGameMove(step.from,step,state.aGame);
 return `<li class="timeline-turn archived-turn"><div class="turn-meta">${rewindIcon(index)}<b>${index+1}</b> <span>${html(positionLabel(step.from))}</span></div>
 <div class="lanes exchange-lanes"><div class="move-bubble mine"><span class="eyebrow">You · ${finish?'submission':step.intent}</span><b>${html(step.label)}</b>${recapStar(step)||(favorite?aGameBadge:'')}</div>${usesFlowchart()?flowArrow:''}<div class="move-bubble ${won?'won':'theirs'}"><span class="eyebrow">${finish?'✓ Submission':won?'✓ Move worked':step.responseId?.startsWith('counter:')?'Opponent counter':'Outcome'}</span><b>${html(reaction.label)}</b></div></div>${finish?'':`<p class="turn-to small"><span aria-hidden="true">↓</span> ${reaction.to===step.from?'Stays at':'Next:'} <strong>${html(positionLabel(reaction.to))}</strong></p>`}</li>`;
}
function libraryMoves(id){
 const groups=new Map();
 for(const {intent,group,label} of movesForPosition(id,state.moveLibrary)){
  const key=intent+':'+group;
  if(!groups.has(key))groups.set(key,{intent,group,moves:[]});
  groups.get(key).moves.push(label);
 }
 return [...groups.values()];
}
function timelineReset(disabled){
 return `<button type="button" class="subtle timeline-reset" data-action="timeline-clear" aria-label="Clear timeline and start over" title="Clear timeline and start over"${disabled?' disabled':''}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11a9 9 0 1 1 2.6 6.5M3 11V5m0 6h6"/></svg></button>`;
}
function timelineControls(full,count,rewinding,pending){
 return full.length||pending?`<div class="timeline-controls">
 ${full.length?`<button class="soft" data-action="timeline-back"${count===0?' disabled':''}>← Back one step</button>
 <label class="input">Restart from step<select data-restart-step><option value="">Choose an exchange…</option>${full.map((step,index)=>`<option value="${index}"${selected(rewinding?.index===index)}>${index+1}. ${html(positionLabel(step.from))}</option>`).join('')}</select></label>`:''}
 ${pending?'<button class="soft" data-action="timeline-cancel-move">Cancel move</button>':''}
 </div>`:'';
}
function completedTimeline(recap,steps){
 const count=recap.exchanges.length;
 const video=submissionVideo(timelineFinish(steps)?.responseId,state.customSubmissions);
 return `<section class="card recap-panel${timelineStyle()}" aria-labelledby="timeline-heading">
 <header class="recap-hero">
 <div class="section-head"><div><span class="eyebrow">COUNTERWEIGHT · REHEARSAL RECAP</span><h2 id="timeline-heading" tabindex="-1">Timeline complete</h2></div>${timelineReset(false)}</div>
 <div id="turn-heading" tabindex="-1" class="recap-title"><span class="recap-pill">✓ PLANNED FINISH</span><h3>${html(recap.finish)}</h3><p>${html(recap.finishPosition)}</p>${video?`<a class="recap-video" href="${html(video.url)}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${html(recap.finish)} on ${video.platform}"><span aria-hidden="true">▶</span> Watch on ${video.platform}</a>`:''}</div>
 <div class="recap-meta"><div><span class="eyebrow">STARTING POSITION</span><b>${html(recap.start)}</b></div><div><span class="eyebrow">EXCHANGES</span><b>${String(count).padStart(2,'0')}</b></div></div>
 </header>
 <div class="recap-body">
 <div class="recap-path-head"><h3>Follow the path</h3>
 <button type="button" class="primary" data-action="open-recap" aria-haspopup="dialog">Share recap</button></div>
 <ol class="recap-path" aria-label="Planned exchanges">${recap.exchanges.map((row,i)=>`<li class="recap-exchange ${row.terminal?'recap-final':row.outcome==='Move successful'?'recap-success':''}">
 <div class="recap-position">${rewindIcon(i)}<span aria-hidden="true">${String(i+1).padStart(2,'0')}</span><strong>${html(row.position)}</strong></div>
 <div class="recap-lanes"><div><span class="eyebrow">Your move</span><b>${html(row.move)}</b>${recapStar(steps[i])||(row.aGame?aGameBadge:'')}</div>${usesFlowchart()?flowArrow:''}<div><span class="eyebrow">${html(row.outcome)}</span><b>${html(row.response)}</b></div></div>
 ${row.next?`<p class="recap-next"><span aria-hidden="true">↓</span> ${row.same?'Stays in':'Next'}: <strong>${html(row.next)}</strong></p>`:''}
 </li>`).join('')}</ol>
 <p class="recap-note small muted">Practice plan, not a match result. The image doesn’t include your matchup details or notes.</p>
 ${timelineControls(steps,count,null,false)}
 </div></section>`;
}
function legDilemmas(from){
 const book=legPlaybooks[from];
 if(!book)return '';
 const full=positionFor(from)?.group==='legs';
 const last=planSteps().at(-1),reaction=last&&savedResponse(last), next=legFollowUp(from,last?.responseId),follow=next&&visibleMove(from,next);
 return `<section class="leg-dilemmas" aria-label="${full?'Leg-lock decision points':'Leg-lock entry'}">
 <span class="eyebrow">${full?'LEG LOCK PLAYBOOK':'OPTIONAL LEG-LOCK ENTRY'}</span>
 <h3>${full?'Read the reaction':'Try a leg-entanglement route'}</h3>
 ${full&&reaction&&last.responseId?.startsWith('counter:leg:')?`<p class="small leg-previous"><strong>Previous reaction:</strong> ${html(reaction.label)}</p>`:''}
 ${follow?starRow(`<button type="button" class="turn-button leg-follow-up" data-leg-move="${follow.key}"><small>Try next after that reaction</small><strong>${html(follow.label)}</strong></button>`,from,follow):''}
 <div class="leg-cue-grid">${book.dilemma.map(([cue,key])=>{
  const m=visibleMove(from,legMoveByKey(from,key));
  if(!m)return '';
  return starRow(`<button type="button" class="turn-button leg-cue" data-leg-move="${key}"><small>${html(cue)}</small><strong>${html(m.label)}</strong>${!quickStars()&&isSavedAGameMove(from,m,state.aGame)?aGameBadge:''}</button>`,from,m);
 }).join('')}</div>
 <details class="leg-rules"><summary>Rules, safety and sources</summary><p class="small muted">${html(legSafety)}</p>
 <p class="small muted">Knee reaping, heel hooks, and other leg locks vary by event, rank, age division and gi/no-gi. This playbook is not a legality checker. Use your event’s current rules before choosing a finish.</p>
 <ul class="detail-list small">${[...book.refs.map(id=>legSources[id]),...legRules].map(([name,url])=>`<li><a href="${html(url)}" target="_blank" rel="noopener noreferrer">${html(name)}</a></li>`).join('')}</ul></details>
 </section>`;
}
function timeline(w=null){
 const start=planStart(), steps=planSteps(), current=currentPosition(start,steps), full=fullPlanSteps(), rewinding=activeRestart();
 const pending=draft?.start===start&&draft.from===current?draft:null;
 const followUps=followUpOptions(pending,state.moveLibrary).filter(x=>!x.move||steps.length<MAX_EXCHANGES-1);
 const responses=pending?responseChoices(current,pending,state.selected,{build:state.them,relativeWeight:state.weight}):null;
 const responseButton=(r,success=false)=>`<button type="button" class="turn-button ${success?'success-button':r.rehearseFirst?'priority-counter':''}" data-plan-reaction="${html(r.id)}">${r.rehearseFirst?'<span class="counter-priority-label">Rehearse first</span>':''}${success&&pending?.key==='suggested'&&pending.responseId===r.id?'<small>Suggested landing</small>':''}${html(r.label)}<small>→ ${r.to===current?'Stay at '+html(positionLabel(current)):html(positionLabel(r.to))}</small></button>`;
 const research=responses?.counters[0]?.source, priority=responses?.counters.find(r=>r.rehearseFirst);
 if(timelineFinish(steps)){
  const recap=makeRecap(start,steps,state.aGame);
  if(recap)return completedTimeline(recap,steps);
 }
 const options=visibleQuickMoves(current), submissions=finishesAt(current);
 const pickedOutsideList=pending&&pending.key!=='library'&&!options.some(move=>sameMove(pending,move));
 return `<section class="card timeline-panel${timelineStyle()}"><div class="section-head"><div><span class="eyebrow">PLAN THE EXCHANGE</span><h2 id="timeline-heading" tabindex="-1">${state.view==='flow'?'Your positional A-game':'Matchup timeline'}</h2></div>${timelineReset(!full.length&&!pending)}</div>
 <div class="lanes timeline-players"><div>${avatar('mine','You')}${w?`<span class="build-label">${html(findBuild(state.my))}</span>`:''}</div><div>${avatar('theirs','Opponent')}${w?`<span class="build-label">${html(findBuild(state.them))}</span>`:''}</div></div>
 <p class="timeline-caption small">${steps.length?`${steps.length} ${steps.length===1?'exchange':'exchanges'} saved on this device`:'Pick a move and plan what happens next.'}</p>
 ${timelineControls(full,steps.length,rewinding,pending)}
 ${rewinding?`<div class="restart-notice"><p role="status"><strong>Restarting at step ${rewinding.index+1}.</strong> Your original path stays saved until you choose a new outcome here.</p><button type="button" class="subtle" data-action="timeline-cancel-restart">Keep original path</button></div>`:''}
 <div class="timeline-track">
 ${steps.length?`<ol class="round-timeline" aria-label="Planned exchanges">${steps.map(exchange).join('')}</ol>`:''}
 <div class="timeline-turn current-turn"><div id="turn-heading" tabindex="-1" class="turn-meta">${rewindIcon(steps.length-1,true)}<b>${steps.length+1}</b><span><span class="eyebrow">CURRENT POSITION</span>${html(positionLabel(current))}</span></div>
 ${steps.length>=MAX_EXCHANGES?'<p class="muted small">This plan has 30 exchanges. Go back a step or clear the timeline.</p>':
 `${!pending?legDilemmas(current):''}${state.view==='matchup'&&!pending&&!legPlaybooks[current]?positionSuggestions(current):''}<div class="lanes current-lanes${pending?' has-selection':''}"><div class="move-bubble mine"><h3>Your moves</h3>${pending?.key==='followup'||pickedOutsideList?`<div class="selected-follow-up">${starRow(`<div><small>${pending.key==='followup'?'Selected follow-up':'Selected move'}</small><b>${html(pending.label)}</b></div>`,current,pending)}</div>`:''}<div class="turn-options">${options.map(move=>starRow(`<button type="button" class="turn-button" aria-pressed="${sameMove(pending,move)}" data-plan-move="${move.key}"><small>${move.intent}</small>${html(move.label)}${move.favorite&&!quickStars()?aGameBadge:''}</button>`,current,move)).join('')}</div>
 <div class="move-library move-library-picker"><label class="move-library-trigger">
 <span aria-hidden="true">${pending?.key==='library'?html(pending.label):'Browse position moves'}</span>
 <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 9 7 7 7-7"/></svg>
 <select data-library-move aria-label="Browse position moves"><option value="">Choose a position move…</option>${libraryMoves(current).map(({intent,group,moves})=>`<optgroup label="${html(intent[0].toUpperCase()+intent.slice(1)+' · '+group)}">${moves.map(label=>`<option value="${html(intent+':'+label)}"${selected(pending?.key==='library'&&pending.intent===intent&&pending.label===label)}>${html(label)}</option>`).join('')}</optgroup>`).join('')}</select></label>
 ${pending?.key==='library'?(quickStar(current,pending)|| (isSavedAGameMove(current,pending,state.aGame)?aGameBadge:'')):''}</div>
 ${submissions.length?`<details class="move-library submission-library"><summary>Submissions (${submissions.length})</summary><p class="muted small">${positionFor(current)?.group==='legs'?'Check your division and gym rules before selecting a leg-lock finish.':'Select a ruleset-appropriate finish to end this plan.'}</p><div class="turn-options">${submissions.map(item=>starRow(`<button type="button" class="turn-button success-button" data-plan-finish="${html(item.id)}">${item.custom?'<small>Saved submission</small>':''}${html(item.label)}${!quickStars()&&(item.aGame||isSavedAGameMove(current,{label:item.label,intent:'offense'},state.aGame))?aGameBadge:''}</button>`,current,item,true)).join('')}</div></details>`:''}</div>
 ${usesFlowchart()?flowArrow:''}<div class="move-bubble theirs outcomes-lane"><h3 id="reaction-heading" tabindex="-1">Opponent options</h3>${responses?
 `<p class="small muted">After <strong>${html(pending.label)}</strong></p>
 ${research?`<h4 class="counter-heading">Opponent counters</h4>${responses.reference?`<p class="small muted">Based on <strong>${html(responses.reference)}</strong></p>`:''}${priority?`<p class="small muted"><strong>${html(findBuild(state.them))}:</strong> ${html(priority.mechanic)}. Practice cue, not a prediction.</p>`:''}<div class="turn-options">${responses.counters.map(r=>responseButton(r)).join('')}</div><a class="small response-source" href="${html(research[1])}" target="_blank" rel="noopener noreferrer">${html(research[0])}</a>`:'<p class="small muted">No researched counters for this custom move.</p>'}
 <div class="success-branch"><h4>✓ Move successful</h4>
 ${followUps.length?`<div class="turn-options planned-follow-ups" aria-label="Planned follow-ups">${followUps.map(item=>`<button type="button" class="turn-button success-button" data-plan-follow-up="${item.index}"><small>Planned follow-up</small>${html(item.move?.label??positionLabel(item.position))}${item.move?`<small>→ ${html(positionLabel(item.position))}</small>`:''}</button>`).join('')}</div>`:''}
 ${responses.successes.length?`<div class="turn-options">${responses.successes.map(r=>responseButton(r,true)).join('')}</div>`:''}
 ${!responses.successes.length?`<label class="input">Choose where you landed<select data-success-landing><option value="">Choose a position…</option>${positionOptions('')}</select></label><button class="turn-button success-button" type="button" data-action="confirm-landing" disabled>Record successful landing</button>`:''}</div>
 <details class="response-outcomes"><summary>Other position outcomes</summary><div class="turn-options">${responseButton({id:'position:stay',label:'Stay in the current position',to:current})}${responses.outcomes.map(r=>responseButton(r)).join('')}</div></details>`:'<p class="small muted">Choose your move to see successful landings and possible counters.</p>'}</div></div>`}
 <button type="button" class="subtle favorites-icon" data-edit-plan="${current}" aria-label="Edit favorites for this position" title="Edit favorites for this position"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 6 18 11M4 20l5-1L21 7l-4-4L5 15l-1 5Z"/></svg></button><button type="button" class="subtle manage-moves-shortcut" data-manage-moves="${html(current)}" title="Manage moves" aria-label="Manage moves for this position">${sectionIcon('M4 6h16M4 12h16M4 18h9m4 0h4m-2-2v4')}</button></div></div></section>`;
}
function storeTimeline(start,steps,expected=null){
 let latest=state.timelines;
 try{const saved=readSetup(localStorage,SETUP_KEY);if(Object.hasOwn(saved,'timelines'))latest=sanitizeTimelines(saved.timelines);}
 catch{if(expected){notice('Could not read the saved plan. No exchanges were replaced.');return false;}}
 if(expected&&JSON.stringify(latest[start]??[])!==JSON.stringify(expected)){
  state.timelines=latest;restart=null;draft=null;render();$('#turn-heading')?.focus();notice('The plan changed in another window. Review it and try again.');return false;
 }
 const timelines={...latest};
 if(steps.length)timelines[start]=steps;else delete timelines[start];
 if(!persist({timelines}))return false;
 state.timelines=timelines;
 return true;
}
function pickIcon(intent){
 const path=intent==='offense'?'M4 12h14m-6-6 6 6-6 6':'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z';
 return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
}
const editorStep=(n,title,body)=>`<div class="editor-step"><span class="step-number" aria-hidden="true">${n}</span><div><h3>${title}</h3><p class="small muted">${body}</p></div></div>`;
let savedEditorPosition='';
function favoriteSelect(intent,id){
 const saved=state.aGame[id]?.[intent]??'';
 const suggested=visibleMove(id,{intent,label:positionMoves(id)[intent]})?.label??'';
 const sourced=libraryMoves(id).filter(x=>x.intent===intent).map(x=>[x.group,x.moves]);
 const personal=String(state.moves||'').split(/[,\n]/).map(cleanMove).filter(label=>label&&!(id==='standing'&&intent==='defense'&&isRussianTie(label)));
 const groups=[...sourced,['From My Game',personal.map(label=>visibleMove(id,{intent,label})?.label).filter(Boolean)]];
 // Keep the exact saved label selectable if a catalog spelling differs.
 const seen=new Set();
 const grouped=groups.map(([name,entries])=>[name,entries.filter(x=>{
  if(!x||seen.has(x))return false;
  seen.add(x);return true;
 })]);
 const custom=!!saved&&!seen.has(saved);
 const markup=grouped.filter(([,entries])=>entries.length).map(([name,entries])=>`<optgroup label="${html(name)}">${entries.map(x=>`<option value="move:${html(x)}"${selected(saved===x)}>${html(x)}</option>`).join('')}</optgroup>`).join('');
 const isOffense=intent==='offense';
 const match=state.aGame[id]?.[intent+'Reference']??'';
 const showReference=!!saved&&!defenseReference(id,saved);
 const referenceGroups=defenseReferences(id).map(({group,labels})=>`<optgroup label="${html(group)}">${labels.map(label=>`<option value="${html(label)}"${selected(label===match)}>${html(label)}</option>`).join('')}</optgroup>`).join('');
 return `<section class="editor-move ${intent}"><div class="editor-move-heading"><span class="move-symbol">${pickIcon(intent)}</span><div><h4>${isOffense?'Offense':'Defense'}</h4><p class="small muted">${isOffense?'How you want to advance.':'How you want to stay safe or recover.'}</p></div></div>
 <label class="input">Favorite ${intent} move<select name="${intent}" data-favorite-select><option value="">Use suggested move</option>${markup}<option value="__custom"${selected(custom)}>Enter a custom move…</option></select></label><label class="input space" ${custom?'':'hidden'}>Custom ${intent} move<input name="${intent}Custom" maxlength="80" value="${custom?html(saved):''}" ${custom?'required':'disabled'}></label>
 <div class="editor-reference-picker" data-reference-picker="${intent}" ${showReference?'':'hidden'}><label class="input">Use defenses from<select name="${intent}Reference" ${showReference?'':'disabled'}><option value="">None · choose outcomes manually</option>${referenceGroups}</select></label><p class="small muted">Optional. Pick a similar move from this position. Your custom name stays the same.</p></div>
 <p class="small muted" data-russian-offense="${intent}" ${id==='standing'&&intent==='defense'&&isRussianTie(saved)?'':'hidden'}>The Russian tie appears under offense in the timeline.</p>
 <div class="editor-preview"><span class="eyebrow" data-preview-kind="${intent}">${saved?'Favorite':'Suggested'}</span><b data-preview-value="${intent}">${html(saved||suggested||'No starter move')}</b></div></section>`;
}
function aGameEditor(){
 const refs=(positionCatalog[editorPosition]?.refs??[]).map(id=>catalogSources[id]);
 const p=positionFor(editorPosition), customized=Object.keys(state.aGame).length;
 return `<section class="card agame-editor" id="agame-editor">
 <header class="editor-intro"><div><span class="eyebrow">PERSONAL PLAYBOOK</span><h2 id="editor-heading" tabindex="-1">My A-game</h2><p class="muted">Build a go-to plan for each position.</p></div><div class="editor-progress"><p><b>${customized} / ${positions.length}</b> customized</p><progress value="${customized}" max="${positions.length}" aria-label="Positions customized"></progress></div></header>
 <div class="editor-body">
 <section class="editor-block">${editorStep('01','Start with a position','Pick the position and the side you’re playing.')}
 <div class="editor-position">${field('Position to edit','editorPosition',positionOptions(editorPosition))}<p class="editor-context"><span>${html(p.perspective)}</span><b>${html(p.title)}</b></p></div></section>
 <form id="agame-form" class="editor-block">${editorStep('02','Choose your moves','Pick from the library, use a suggestion, or add your own.')}
 <div class="layout favorite-fields">${intentions.map(x=>favoriteSelect(x,editorPosition)).join('')}</div>
 <div class="editor-finish">${editorStep('03','Save and rehearse','Your saved moves appear in A-game flow and Matchup.')}
 <div class="editor-actions"><button class="primary" type="submit">Save position favorites</button><button class="soft" type="button" data-action="editor-flow">Open this position in A-game flow</button></div>
 <p id="editor-status" class="small muted" role="status">${savedEditorPosition===editorPosition?'Favorites saved for this position.':state.aGame[editorPosition]?'Showing your saved choices.':'No favorites saved for this position yet.'}</p></div></form>
 <details class="editor-references"><summary>References for ${html(positionLabel(editorPosition))}</summary><p class="muted small">${catalogChoiceCount} options across the library. Sources cover the positional families and terminology, not rankings or ruleset advice.</p><ul class="detail-list">${refs.map(([name,url])=>`<li><a href="${html(url)}" target="_blank" rel="noopener noreferrer">${html(name)}</a></li>`).join('')}</ul></details>
 </div></section>`;
}

function matchup(){
 const w=weights[state.weight]??weights.unknown, p=positionFor(state.position);
 const input=matchupDraft??matchupInputs();
 const step=(num,title,body)=>`<div class="setup-stage"><span class="setup-num" aria-hidden="true">${num}</span><div><h3>${title}</h3>${body}</div></div>`;
 const setup=`<section class="card matchup-setup">${matchupEditing&&!matchupApplied?
  '<h2 id="matchup-setup-title" tabindex="-1">Set the matchup</h2>':
  `<h2><button type="button" id="matchup-toggle" class="matchup-toggle" aria-expanded="${matchupEditing}" aria-controls="matchup-panel"><span>${matchupEditing?'Set the matchup':'Edit matchup'}<small>${html(findBuild(state.my))} vs. ${html(findBuild(state.them))} · ${html(positionLabel(p.id))}</small></span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 9 7 7 7-7"/></svg></button></h2>`}
  <div id="matchup-panel"${matchupEditing?'':' hidden'}>
  ${matchupEditing?`<form id="matchup-form">
  <div class="matchup-form-top"><p class="muted small">Choose the builds, relative weight, and starting position.</p><button type="button" class="subtle" data-action="swap">⇄ Swap sides</button></div>
  ${step(1,'Who’s on the mat?',`<div class="layout setup-builds"><label class="setup-player mine">${avatar('mine','You')}<span class="input"><select required aria-label="Your build" name="my">${buildOptions(input.my)}</select></span></label><label class="setup-player theirs">${avatar('theirs','Opponent')}<span class="input"><select required aria-label="Their build" name="them">${buildOptions(input.them)}</select></span></label></div>`)}
  ${step(2,'What’s the size difference?',`<label class="input">Relative weight<select name="weight" required>${options(weights,input.weight)}</select></label>
  <details id="matchup-details" class="setup-details"><summary>Optional · Exact weights and opponent notes</summary><div class="layout"><label class="input">My weight (lb)<input name="myWeight" type="number" inputmode="decimal" min="1" max="999" step=".1" value="${html(input.myWeight)}"></label><label class="input">Their weight (lb)<input name="theirWeight" type="number" inputmode="decimal" min="1" max="999" step=".1" value="${html(input.theirWeight)}"></label></div><button type="button" class="soft space" data-action="apply-weight">Use entered weights</button><label class="input space">Observed attributes<input name="opponentStyle" maxlength="120" placeholder="e.g., flexible hips, strong frames" value="${html(input.opponentStyle)}"></label></details>`)}
  ${step(3,'Where do you start?',`<label class="input">Starting position<select name="position" required>${positionOptions(input.position)}</select></label>`)}
  <div class="actions"><button type="submit" class="primary">Save matchup</button>${matchupApplied?'<button type="button" class="subtle" data-action="cancel-matchup">Cancel</button>':'<button type="button" class="soft" data-action="position-only">Practice without opponent details</button>'}</div>
  </form>`:''}</div></section>`;
 if(matchupEditing)return setup;
 return `${setup}${positionControls(w)}${timeline(w)}`;
}
let strategyPosition='';
const strategySetup=()=>({
 position:strategyPosition||state.position,
 my:matchupApplied?state.my:'',them:matchupApplied?state.them:'',
 weight:matchupApplied?state.weight:'unknown',opponentStyle:matchupApplied?state.opponentStyle:'',
});
function strategies(){
 const plan=strategyPlan(strategySetup());
 const play=(label,detail,extra='')=>`<article class="card plan-card ${extra}"><h3>${label}</h3><p class="space">${html(detail.goal)}</p><p class="small muted"><b>Matchup cue:</b> ${html(detail.cue)}</p></article>`;
 return `<section class="card strategy-intro" aria-labelledby="strategy-title">
 <span class="eyebrow">No-gi · Matchup guide</span><h2 id="strategy-title" tabindex="-1">Strategies</h2>
 <p class="muted space">A quick game plan for this matchup. Use the cues you actually see, not the build alone.</p>
 ${matchupApplied?`<div class="strategy-context space" aria-label="Saved matchup"><div>${avatar('mine','You')} <strong>${html(plan.you)}</strong></div><div>${avatar('theirs','Opponent')} <strong>${html(plan.opponent)}</strong></div><p class="small muted">Relative weight: ${html(plan.weight)}</p></div>`:'<p class="strategy-no-match space">No matchup saved yet. You can still explore any position below.</p>'}
 <button type="button" class="soft space" data-action="strategy-edit-matchup">${matchupApplied?'Edit matchup':'Set the matchup'}</button>
 </section>
 <section class="card strategy-overview" aria-labelledby="strategy-overview-title">
 <h3 id="strategy-overview-title">Game plan at a glance</h3>
 <ul class="strategy-principles">${plan.principles.map(([title,body])=>`<li><strong>${html(title)}</strong><p class="small muted">${html(body)}</p></li>`).join('')}</ul>
 </section>
 <section class="card strategy-position" aria-labelledby="strategy-position-title">
 <h3 id="strategy-position-title">Plan a position</h3>
 <div class="space">${field('Position and perspective','strategyPosition',positionOptions(plan.position))}</div>
 <div id="strategy-guidance" class="layout plan-grid space">${play('Offense',plan.offense)}${play('Defense',plan.defense,'def')}</div>
 <p class="space"><b>What to watch for:</b> ${html(plan.frameCue)}</p>
 <p><b>Weight adjustment:</b> ${html(plan.adjustment)}</p>
 <p><b>Try it in a round:</b> ${html(plan.drill)}</p>
 <div class="strategy-copy space"><button class="soft" type="button" data-action="copy-strategy-prompt" aria-describedby="strategy-copy-hint">Copy prompt</button><span id="strategy-copy-hint" class="small muted">Paste into ChatGPT for a deeper discussion. Includes the matchup, position, and any saved opponent notes.</span></div>
 <p id="strategy-copy-status" class="small muted" role="status"></p>
 <label id="strategy-prompt-fallback" class="input space" hidden>Prompt to copy manually<textarea readonly rows="7"></textarea></label>
 </section>`;
}
async function copyStrategyPrompt(){
 const prompt=strategyPrompt(strategySetup());
 const status=$('#strategy-copy-status'),fallback=$('#strategy-prompt-fallback');
 if(!prompt||!status||!fallback)return;
 try{
  await navigator.clipboard.writeText(prompt);
  status.textContent='Prompt copied. Paste it into ChatGPT.';fallback.hidden=true;
 }catch{
  fallback.hidden=false;
  const textarea=fallback.querySelector('textarea');
  textarea.value=prompt;textarea.focus();textarea.select();
  status.textContent='Clipboard unavailable. Copy the selected text manually.';
 }
}
function positionControls(w){
 const current=currentPosition(state.position,planSteps()), p=positionFor(current), m=match(state.my,state.them);
 return `<section class="card position-controls" aria-label="Position controls">
 <div class="position-controls-top">${field('Starting position','matchupPosition',positionOptions(state.position))}${positionTrail.length?'<button class="soft" type="button" data-action="position-back">← Previous start</button>':''}</div>
 <details id="position-drills"><summary>Drills &amp; position notes</summary>
 <h3 class="space">${html(positionLabel(current))}</h3>
 <p class="space"><b>Positional drill:</b> ${html(p.drill)}</p>
 ${positionPlan(p)}
 <div class="actions"><button class="soft" data-position-log="${p.id}">Log this position</button><button class="soft" data-action="edit-position-submissions" data-submission-position="${p.id}">Manage submissions</button></div>
 <details id="related-positions"><summary>Browse related positions</summary>
 <p class="small muted">Switch the starting position without changing the opponent or erasing your plan.</p>
 <div class="routes">${p.routes.map(([cue,to])=>`<button type="button" class="route" data-position-route="${to}">${html(cue)} <span class="route-target">→ ${html(positionLabel(to))}</span></button>`).join('')}</div></details>
 <details id="position-matchup-notes"><summary>Matchup notes</summary>
 <p class="small muted"><strong>${html(w[0])}:</strong> ${html(w[1])}</p>
 ${m?`<p><b>Offense:</b> ${html(m.offense)}.</p><p><b>Defense:</b> ${html(m.defense)}.</p>`:''}
 ${state.opponentStyle?`<p><b>Opponent notes:</b> ${html(state.opponentStyle)}</p>`:''}
 </details>
 <details id="position-references"><summary>Position references and scope</summary><p class="muted">These are no-gi sparring prompts. Agree on the drill and legal techniques with your coach, and respect every tap immediately.</p><ul class="detail-list">${positionSources.map(([name,url])=>`<li><a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join('')}</ul></details>
 </details></section>`;
}
function positionSuggestions(current){
 const routes=recommendationsFor(current);
 if(!routes.length)return '';
 return `<div class="position-suggestions"><div><span class="eyebrow">PLAN THE NEXT MOVE</span><h3>Suggested next moves</h3></div>
 <div class="turn-options">${routes.map((route,i)=>starRow(`<button type="button" class="turn-button" data-suggested-move="${i}"><small>${route.favorite&&!quickStars()?'★ A-game · ':''}${route.intent}</small>${html(route.label)}<small>If it works: ${html(positionLabel(route.to))}${route.finishPosition&&route.finishPosition!==route.to?` · Path toward ${html(positionLabel(route.finishPosition))}`:route.finishPosition?' · Submission options there':''}</small></button>`,current,route)).join('')}</div>
 <p class="small muted">Pick a move to see its success and counter branches.</p></div>`;
}
function flow(){
 return `<section class="card"><span class="eyebrow">No-gi · interactive playbook</span><h2 tabindex="-1">A-game flow</h2><p class="muted space">Pick a starting position to rehearse your saved offense and defense. A plan from the same position is available on the Matchup tab, too.</p><div class="space">${field('A-game starting position','flowStart',positionOptions(flowStart))}</div></section>
 ${timeline()}`;
}
function journal(){
 return `<section class="card"><div class="section-head"><h2 tabindex="-1">Round log</h2><button class="soft" data-action="log">Log a round</button></div><p class="muted">Cue frequency, attempts, and outcomes are counted separately. Position rounds appear in Recent rounds.</p>
 ${Object.entries(cues).map(([key,c])=>{const s=summarize(state.entries,key);return `<div class="hr"><h3>${c.label}</h3><div class="stats"><div><b>${s.seen}/${s.logged}</b><span class="small muted">Cue seen</span></div><div><b>${s.attempts}</b><span class="small muted">Attempted</span></div><div><b>${s.success}/${s.attempts}</b><span class="small muted">Target outcome</span></div></div></div>`;}).join('')}
 </section><section class="card"><h3>Recent rounds</h3>${state.entries.length?state.entries.slice().reverse().slice(0,25).map(e=>`<div class="hr"><b>${html(e.position?positionLabel(e.position):cues[e.cue]?.label??'Round')}</b> <span class="muted small">${html(new Date(e.at).toLocaleDateString())}</span><p class="small">${html(e.position?positionOutcomes[e.positionResult]:statuses[e.status])}${e.response?' · '+html(e.response):''}${e.outcome?' · '+html(e.outcome):''}</p><p class="muted small">${html(findBuild(e.my))} vs. ${html(findBuild(e.them))} · ${html(weights[e.weight]?.[0]??'Not sure')}</p></div>`).join(''):'<p class="muted space">No rounds yet. Log your next round to start testing your plan.</p>'}</section>`;
}
let registrationPromise, checkingUpdate=false, updateStatus='';
function showUpdateStatus(message){
 updateStatus=message;
 const live=$('#update-status');
 if(live)live.textContent=message;
}
async function updateApp(){
 if(checkingUpdate)return;
 checkingUpdate=true;
 const button=$('[data-action="update-app"]');
 if(button)button.disabled=true;
 showUpdateStatus('Checking for updates…');
 try{
  await checkForAppUpdate(await registrationPromise,navigator.serviceWorker,showUpdateStatus,()=>location.reload());
 } finally {
  checkingUpdate=false;
  const current=$('[data-action="update-app"]');
  if(current)current.disabled=false;
 }
}
function heightFields(){
 const {feet,inches}=heightParts(state.height);
 const pick=(part,values,current,suffix)=>`<label class="input">${part==='feet'?'Feet':'Inches'}<select data-height-part="${part}" aria-describedby="height-save"><option value="">Not set</option>${values.map(v=>`<option value="${v}"${selected(v===current)}>${v} ${suffix}</option>`).join('')}</select></label>`;
 return `<fieldset class="height-fields"><legend>Height</legend><div class="layout">${pick('feet',heightFeet,feet,'ft')}${pick('inches',heightInches,inches,'in')}</div><p class="small muted" id="height-save" role="status">Saves automatically.</p></fieldset>`;
}
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
let paletteSource='';
state.appearance=sanitizeAppearance(state.appearance);
function paintAppearance(settings=state.appearance){
 const {dark,settings:clean,tokens}=appearanceTokens(settings,systemTheme.matches);
 const root=document.documentElement;
 root.dataset.theme=clean.style;root.dataset.mode=dark?'dark':'light';root.style.colorScheme=root.dataset.mode;
 for(const [key,value] of Object.entries(tokens))root.style.setProperty('--'+key,value);
 $('meta[name="theme-color"]')?.setAttribute('content',tokens.base);
}
function appearanceCard(){
 const {style,mode}=state.appearance, theme=themeStyles[style], source=paletteSource||theme.source;
 const palette=suggestions[source];
 const styles=Object.entries(themeStyles);
 const themeOptions=entries=>entries.map(([id,v])=>`<option value="${id}"${selected(id===style)}>${html(v.label)}</option>`).join('');
 const controls=(role,title,desc)=>{
  const hex=state.appearance[role]||theme[role];
  return `<section class="appearance-color"><label class="color-picker"><span><strong>${title} color</strong><small>${desc}</small></span><input type="color" value="${hex}" data-appearance-color="${role}" aria-label="${title} color"></label>
  <div class="theme-swatches" role="group" aria-label="${title} color suggestions">${palette[role].map(([label,value])=>`<button type="button" class="theme-swatch" data-swatch="${role}" data-color="${value}" aria-pressed="${hex===value}" aria-label="${title} · ${html(label)}" title="${html(label)}"><span style="--swatch:${value}"></span></button>`).join('')}</div></section>`;
 };
 return `<section class="card appearance-card" id="appearance-card"><div class="section-head"><div><span class="eyebrow">MAKE IT YOURS</span><h2 tabindex="-1">Appearance</h2></div><button type="button" class="subtle" data-action="reset-theme-colors">Reset colors</button></div>
 <div class="layout appearance-options"><label class="input">Theme style<select data-appearance-setting="style"><optgroup label="App styles">${themeOptions(styles.filter(([id])=>!beltThemes[id]))}</optgroup><optgroup label="Belt themes">${themeOptions(styles.filter(([id])=>beltThemes[id]))}</optgroup></select></label>
 <label class="input">Appearance mode<select data-appearance-setting="mode">${options(themeModes,mode)}</select><span>System follows your device’s light or dark setting.</span></label></div>
 <label class="input space">Color suggestions<select data-palette-source>${Object.entries(suggestions).map(([id,v])=>`<option value="${id}"${selected(id===source)}>${html(v.label)}</option>`).join('')}</select></label>
 <div class="layout appearance-colors space">${controls('primary','Primary','Buttons and your side of the timeline.')}${controls('secondary','Secondary','Opponent options and focus outlines.')}</div>
 <p class="small muted space">Changes save on this device. Material You uses the palette you choose here, not your wallpaper.</p>
 </section>`;
}
function refreshAppearanceCard(selector){
 const card=$('#appearance-card');
 if(!card)return;
 card.outerHTML=appearanceCard();
 if(selector)$(selector)?.focus({preventScroll:true});
}
function saveAppearance(patch,selector){
 let latest=state.appearance;
 try{const data=readSetup(localStorage,SETUP_KEY);if(Object.hasOwn(data,'appearance'))latest=sanitizeAppearance(data.appearance);}catch{}
 const appearance=sanitizeAppearance({...latest,...patch});
 if(persist({appearance}))state.appearance=appearance;
 paintAppearance();refreshAppearanceCard(selector);
}
systemTheme.addEventListener('change',()=>paintAppearance());
let submissionEditId='',submissionEditorPosition=state.position,finishStarPosition=state.position;
function submissionSettings(){
 const editing=state.customSubmissions.find(s=>s.id===submissionEditId);
 return `<section class="card submission-settings"><span class="eyebrow">YOUR FINISHES</span><h2 id="submission-settings-heading" tabindex="-1">Submissions</h2><p class="muted space">Save a submission by name and link it to a position. It appears in the timeline when you reach that position.</p>
 <form id="submission-form" class="space"><div class="layout"><label class="input">Submission name<input name="label" maxlength="80" required placeholder="e.g., My scarf-hold finish" value="${html(editing?.label??'')}"></label><label class="input">Linked position<select name="position" required>${positionOptions(editing?.position??submissionEditorPosition)}</select></label></div>
 <label class="input space">Video link (optional)<input type="url" name="videoUrl" maxlength="500" placeholder="https://www.youtube.com/watch?v=…" value="${html(editing?.videoUrl??'')}"><span>Paste a YouTube video or Instagram reel link to show when the timeline reaches this finish.</span></label>
 <label class="label-inline space"><input type="checkbox" name="submissionAGame" ${checked(editing&&state.submissionAGame[editing.position]?.includes('custom-submission:'+editing.id))}> Mark as an A-game submission</label>
 <div class="actions"><button type="submit" class="primary">${editing?'Save submission':'Add submission'}</button>${editing?'<button type="button" class="subtle" data-action="cancel-submission-edit">Cancel</button>':''}</div></form>
 ${state.customSubmissions.length?`<ul class="saved-submissions" aria-label="Saved submissions">${state.customSubmissions.map(x=>`<li><div><strong>${html(x.label)}</strong><span class="small muted">${html(positionLabel(x.position))}</span></div><div class="submission-actions"><button type="button" class="soft" data-edit-submission="${x.id}" aria-label="Edit ${html(x.label)}">Edit</button><button type="button" class="subtle" data-remove-submission="${x.id}" aria-label="Remove ${html(x.label)}">Remove</button></div></li>`).join('')}</ul>`:'<p class="small muted">No custom submissions yet. The built-in options are still available.</p>'}
 ${submissionStars()}</section>`;
}
function submissionStars(){
 return ` <section class="submission-stars"><h3>A-game submissions</h3><p class="small muted">Star the finishes you want at the top of this position’s list.</p>
 <label class="input space">Position for A-game submissions<select data-finish-star-position>${positionOptions(finishStarPosition)}</select></label>
 ${finishesAt(finishStarPosition).length?`<ul class="saved-submissions" aria-label="A-game submission choices">${finishesAt(finishStarPosition).map(x=>`<li><div><strong>${html(x.label)}</strong><span class="small muted">${x.custom?'Custom':'Built-in'}</span></div><button class="submission-star" type="button" data-finish-star="${html(x.id)}" aria-label="A-game: ${html(x.label)}" aria-pressed="${!!x.aGame}">${starIcon}</button></li>`).join('')}</ul>`:'<p class="muted small space">No submissions here yet. Add a custom finish above.</p>'}</section>`;
}
function refreshSubmissionStars(selector){
 const section=$('.submission-stars');if(!section)return;
 section.outerHTML=submissionStars();
 $(selector)?.focus({preventScroll:true});
}
function latestSubmissionData(){
 const data=readSetup(localStorage,SETUP_KEY);
 const items=Object.hasOwn(data,'customSubmissions')?sanitizeCustomSubmissions(data.customSubmissions):state.customSubmissions;
 const aGame=sanitizeSubmissionAGame(Object.hasOwn(data,'submissionAGame')?data.submissionAGame:state.submissionAGame,items);
 return {items,aGame};
}
function saveSubmissionList(items,aGame,selector='#submission-settings-heading'){
 const submissionAGame=sanitizeSubmissionAGame(aGame,items);
 if(!persist({customSubmissions:items,submissionAGame}))return false;
 state.customSubmissions=items;state.submissionAGame=submissionAGame;submissionEditId='';render();$(selector)?.focus({preventScroll:selector!=='#submission-settings-heading'});return true;
}
function toggleFinishStar(id,from=finishStarPosition,refresh=()=>refreshSubmissionStars(`[data-finish-star="${id}"]`)){
 try{
  const {items,aGame}=latestSubmissionData();
  if(!submissionOptions(from,items).some(x=>x.id===id)){notice('That submission is no longer available here.');return;}
  const picked=new Set(aGame[from]??[]);
  if(picked.has(id))picked.delete(id);else picked.add(id);
  aGame[from]=[...picked];
  const submissionAGame=sanitizeSubmissionAGame(aGame,items);
  if(persist({submissionAGame})){
   state.submissionAGame=submissionAGame;state.customSubmissions=items;
   refresh(picked.has(id));
  }
 }catch{notice('Could not save the A-game designation.');}
}
function toggleQuickStar(button){
 if(!quickStars())return;
 const key=button.dataset.quickStar, [from,intent,label]=JSON.parse(key);
 const group=['recap-lanes','exchange-lanes','submission-library','position-suggestions','leg-dilemmas','move-library-picker','selected-follow-up','turn-options'].find(x=>button.closest('.'+x));
 const landing=$('[data-success-landing]')?.value, submissionsOpen=$('.submission-library')?.open, outcomesOpen=$('.response-outcomes')?.open;
 const refresh=active=>{
  render();
  for(const [selector,open] of [['.submission-library',submissionsOpen],['.response-outcomes',outcomesOpen]])if($(selector)&&open!==undefined)$(selector).open=open;
  if(landing&&$('[data-success-landing]')){
   $('[data-success-landing]').value=landing;
   $('[data-action="confirm-landing"]').disabled=!positionFor(landing);
  }
  const buttons=[...content.querySelectorAll('[data-quick-star]')].filter(x=>x.dataset.quickStar===key);
  ((group&&buttons.find(x=>x.closest('.'+group)))||buttons[0]||$('[data-library-move]')||$('#timeline-heading'))?.focus({preventScroll:true});
  notice(active?'Added to A-game.':'Removed from A-game.');
 };
 if(label===undefined){toggleFinishStar(intent,from,refresh);return;}
 try{
  const {library,favorites}=latestMoves(), choice=presentMove(from,{intent,label},library);
  if(!choice){notice('That move is no longer available here.');return;}
  const aGame=toggleMoveFavorite(favorites,from,choice);
  if(!persist({aGame}))return;
  state.aGame=aGame;state.moveLibrary=library;
  refresh(isSavedAGameMove(from,choice,aGame));
 }catch{notice('Could not save the A-game designation.');}
}
function saveSubmission(form){
 const fields=new FormData(form), label=cleanSubmissionName(fields.get('label')), position=fields.get('position');
 if(!positionFor(position)||!label){notice('Enter a submission name and choose its position.');return;}
 const videoUrl=String(fields.get('videoUrl')??'').trim(), video=parseSubmissionVideo(videoUrl);
 if(videoUrl&&!video){notice('Enter a direct YouTube video or Instagram reel or post link.');return;}
 try{
  const {items:latest,aGame}=latestSubmissionData();
  if(submissionEditId&&!latest.some(x=>x.id===submissionEditId)){notice('That submission changed in another window. Reopen Settings and try again.');return;}
  const id=submissionEditId||crypto.randomUUID();
  const items=sanitizeCustomSubmissions([...latest.filter(x=>x.id!==id),{id,position,label,videoUrl:video?.url}]);
  if(!items.some(x=>x.id===id)){notice(latest.length>=100&&!submissionEditId?'The custom submission list is full.':'That submission name is already available for this position.');return;}
  const key='custom-submission:'+id;
  for(const role of Object.keys(aGame))aGame[role]=aGame[role].filter(x=>x!==key);
  if(fields.has('submissionAGame'))aGame[position]=[...(aGame[position]??[]),key];
  submissionEditorPosition=position;finishStarPosition=position;
  if(saveSubmissionList(items,aGame))notice('Submission saved for '+positionLabel(position)+'.');
 }catch{notice('Could not save the submission. Existing entries were not changed.');}
}
let movePosition=state.position,moveEdit='',showBuiltIns=false;
function referenceChoices(position,value){
 return '<option value="">None · choose outcomes manually</option>'+defenseReferences(position).map(({group,labels})=>`<optgroup label="${html(group)}">${labels.map(label=>`<option value="${html(label)}"${selected(value===label)}>${html(label)}</option>`).join('')}</optgroup>`).join('');
}
function followUpMoveOptions(position,key=''){
 const entries=movesForPosition(position,state.moveLibrary);
 const unavailable=key&&!entries.some(m=>m.key===key);
 return `<option value="">Choose a move…</option>${unavailable?`<option value="${html(key)}" selected>Previously linked move (unavailable)</option>`:''}${entries.map(m=>`<option value="${html(m.key)}"${selected(m.key===key)}>${html(m.label)} · ${m.intent}</option>`).join('')}`;
}
function followUpEditor(links,position){
 const kinds={position:'Position only',move:'Existing move',custom:'Name a custom move'};
 return `<section class="follow-up-editor space" aria-labelledby="follow-up-heading">
 <h4 id="follow-up-heading">Follow-ups</h4><p class="small muted">Add up to three options for when this move works. A move follow-up starts the next exchange from the position you choose.</p>
 ${Array.from({length:MAX_FOLLOW_UPS},(_,i)=>{
  const link=links[i],kind=link?.kind??'position',target=link?.position??position;
  return `<fieldset class="follow-up-fields" data-follow-slot="${i}" ${link?'':'hidden disabled'}>
  <legend>Follow-up ${i+1}</legend>
  <div class="layout"><label class="input">Type<select name="kind${i}" data-follow-type>${options(kinds,kind)}</select></label>
  <label class="input">Next position<select name="destination${i}" data-follow-destination>${positionOptions(target)}</select></label></div>
  <label class="input space" data-follow-for="move" ${kind==='move'?'':'hidden'}>Next move<select name="nextMove${i}" data-follow-move ${kind==='move'?'required':'disabled'}>${followUpMoveOptions(target,link?.key)}</select></label>
  <div class="layout space" data-follow-for="custom" ${kind==='custom'?'':'hidden'}>
  <label class="input">Custom move name<input name="nextName${i}" maxlength="80" value="${html(link?.label??'')}" ${kind==='custom'?'required':'disabled'}></label>
  <label class="input">Role<select name="nextIntent${i}" ${kind==='custom'?'':'disabled'}><option value="offense">Offense</option><option value="defense"${selected(link?.intent==='defense')}>Defense</option></select></label></div>
  <button type="button" class="subtle small" data-action="remove-move-follow-up" aria-label="Remove follow-up ${i+1}">Remove</button></fieldset>`;
 }).join('')}
 <button type="button" class="soft space" data-action="add-move-follow-up" ${links.length===MAX_FOLLOW_UPS?'hidden':''}>+ Add follow-up</button></section>`;
}
function syncFollowUpFields(slot){
 const kind=slot.querySelector('[data-follow-type]').value;
 for(const group of slot.querySelectorAll('[data-follow-for]')){
  group.hidden=group.dataset.followFor!==kind;
  for(const input of group.querySelectorAll('input,select')){
   input.disabled=group.hidden;input.required=!group.hidden&&(!input.name.startsWith('nextIntent'));
  }
 }
}
function toggleFollowUp(target,add){
 const form=$('#move-form');if(!form)return;
 const slot=add?form.querySelector('[data-follow-slot][hidden]'):target.closest('[data-follow-slot]');
 if(!slot)return;
 if(add){
  slot.disabled=false;slot.hidden=false;
  const destination=slot.querySelector('[data-follow-destination]');
  destination.value=form.elements.position?.value??movePosition;
  slot.querySelector('[data-follow-type]').value='position';
  slot.querySelector('[data-follow-move]').innerHTML=followUpMoveOptions(destination.value);
  slot.querySelector('input').value='';
  slot.querySelector('[name^=nextIntent]').value='offense';
  syncFollowUpFields(slot);slot.querySelector('[data-follow-type]').focus();
 }else{slot.disabled=true;slot.hidden=true;}
 const button=form.querySelector('[data-action="add-move-follow-up"]');
 button.hidden=!form.querySelector('[data-follow-slot][hidden]');
 if(!add)button.focus();
}
function moveManager(){
 const entries=movesForPosition(movePosition,state.moveLibrary,true);
 const edit=entries.find(x=>x.key===moveEdit);
 const custom=entries.filter(x=>x.custom), builtin=entries.filter(x=>!x.custom);
 const newMove=moveEdit==='new';
 const builtinEdit=!!edit&&!edit.custom;
 const row=m=>`<li><div><strong>${html(m.label)}</strong><span class="muted small">${m.intent==='offense'?'Offense':'Defense'}${m.hidden?' · Hidden':m.renamed?' · Renamed':''}${m.followUps?.length?' · '+m.followUps.length+' follow-up'+(m.followUps.length===1?'':'s'):''}</span></div><div class="submission-actions">
 ${!m.hidden?`<button type="button" class="soft" data-move-command="edit" data-move-key="${html(m.key)}" aria-label="Edit ${html(m.label)}">Edit</button><button type="button" class="subtle" data-move-command="${m.custom?'delete':'hide'}" data-move-key="${html(m.key)}" aria-label="${m.custom?'Delete':'Hide'} ${html(m.label)}">${m.custom?'Delete':'Hide'}</button>`:''}
 ${m.modified?`<button type="button" class="subtle" data-move-command="${m.hidden?'restore':'reset'}" data-move-key="${html(m.key)}" aria-label="${m.hidden?'Restore':'Reset'} ${html(m.label)}${m.hidden?'':' to default'}">${m.hidden?'Restore':'Reset to default'}</button>`:''}</div></li>`;
 return `<section class="card move-manager" aria-labelledby="moves-heading">
 <div class="section-head"><div><span class="eyebrow">POSITION LIBRARY</span><h2 id="moves-heading" tabindex="-1">Moves</h2></div><button type="button" class="primary" data-move-command="new">Add move</button></div>
 <p class="muted">Add or edit a move for a position. You can hide built-in moves and restore them later. Saved timelines keep the original steps.</p>
 <div class="space">${field('Show moves for','movePosition',positionOptions(movePosition))}</div>
 ${newMove||edit?`<form id="move-form" class="move-manager-form space"><h3>${edit?'Edit move':'New custom move'}</h3>
 <label class="input space">Move name<input name="label" maxlength="80" required value="${html(edit?.label??'')}"></label>
 ${builtinEdit?`<p class="muted small space">Renaming this built-in move keeps its existing counters and transitions.</p>`:`<div class="layout space"><label class="input">Position<select name="position">${positionOptions(edit?.position??movePosition)}</select></label><label class="input">Role<select name="intent"><option value="offense"${selected(edit?.intent==='offense')}>Offense</option><option value="defense"${selected(edit?.intent==='defense')}>Defense</option></select></label></div>
 <label class="input space">Use defenses from (optional)<select name="reference">${referenceChoices(edit?.position??movePosition,edit?.reference)}</select><span>Choose a similar built-in move from the same position.</span></label>`}
 ${followUpEditor(edit?.followUps??[],edit?.position??movePosition)}
 <div class="actions"><button type="submit" class="primary">Save move</button><button type="button" class="soft" data-move-command="cancel">Cancel</button></div></form>`:''}
 <h3 class="space">Custom moves</h3>${custom.length?`<ul class="saved-submissions" aria-label="Custom moves">${custom.map(row).join('')}</ul>`:'<p class="small muted space">No custom moves for this position yet.</p>'}
 <details class="move-builtins space"${showBuiltIns?' open':''}><summary>Built-in moves (${builtin.length})</summary><ul class="saved-submissions" aria-label="Built-in moves">${builtin.map(row).join('')}</ul></details></section>`;
}
function latestMoves(){
 const setup=readSetup(localStorage,SETUP_KEY);
 return {library:sanitizeMoveLibrary(Object.hasOwn(setup,'moveLibrary')?setup.moveLibrary:state.moveLibrary),
  favorites:sanitizeFavorites(Object.hasOwn(setup,'aGame')?setup.aGame:state.aGame)};
}
function updateMoveFavorite(favorites,entry,newLabel){
 const options=favorites[entry.position], intent=entry.intent;
 if(options?.stars)options.stars=options.stars.flatMap(star=>star.intent===intent&&normalizeMove(star.label)===normalizeMove(entry.label)?newLabel?[{...star,label:newLabel}]:[]:[star]);
 if(!options||normalizeMove(options[intent])!==normalizeMove(entry.label))return;
 options[intent]=newLabel;
 if(!newLabel)delete options[intent+'Reference'];
}
function applyMoveLibrary(library,favorites,message){
 const moveLibrary=sanitizeMoveLibrary(library),aGame=sanitizeFavorites(favorites);
 if(!persist({moveLibrary,aGame}))return;
 state.moveLibrary=moveLibrary;state.aGame=aGame;moveEdit='';draft=null;render();$('#moves-heading')?.focus();notice(message);
}
function handleMoveCommand(command,key){
 showBuiltIns=$('.move-builtins')?.open??false;
 if(command==='new'||command==='cancel'||command==='edit'){
  moveEdit=command==='new'?'new':command==='edit'?key:'';
  render();(moveEdit?$('#move-form [name=label]'):$('#moves-heading'))?.focus();return;
 }
 try{
  const {library,favorites}=latestMoves();
  const entry=movesForPosition(movePosition,library,true).find(x=>x.key===key);
  if(!entry)return;
  if(command==='delete'&&entry.custom){
   if(!window.confirm('Delete "'+entry.label+'"? It will stay in any saved timelines.'))return;
   library.custom=library.custom.filter(x=>x.id!==entry.id);updateMoveFavorite(favorites,entry,'');
   applyMoveLibrary(library,favorites,'Custom move deleted. Saved timelines are unchanged.');
  }else if(!entry.custom&&(command==='hide'||command==='restore')){
   if((command==='restore')!==!!entry.hidden)return;
   const hidden=command==='hide';
   if(hidden)updateMoveFavorite(favorites,entry,'');
   applyMoveLibrary(setBuiltInVisibility(library,movePosition,key,hidden),favorites,
    hidden?'Built-in move hidden. You can restore it here.':'Move restored with its saved follow-ups.');
  }else if(command==='reset'&&!entry.custom&&!entry.hidden&&entry.modified){
   if(!window.confirm('Reset "'+entry.label+'"? This clears its custom name and follow-ups. Saved timelines stay unchanged.'))return;
   library.overrides=library.overrides.filter(x=>x.position!==movePosition||x.key!==key);
   updateMoveFavorite(favorites,entry,entry.sourceLabel??entry.label);
   applyMoveLibrary(library,favorites,'Built-in move reset to default.');
  }
 }catch{notice('Could not update the move library.');}
}
function saveMove(form){
 const fields=new FormData(form),label=moveName(fields.get('label'));
 if(!label){notice('Enter a move name.');return;}
 showBuiltIns=$('.move-builtins')?.open??false;
 try{
  const {library,favorites}=latestMoves(), entry=movesForPosition(movePosition,library,true).find(x=>x.key===moveEdit);
  if(moveEdit!=='new'&&!entry){notice('That move changed in another window. Reopen Settings and try again.');return;}
  const builtin=entry&&!entry.custom, position=builtin?entry.position:fields.get('position');
  const intent=builtin?entry.intent:correctMoveIntent(position,label,fields.get('intent'));
  if(!positionFor(position)||!intentions.includes(intent))return;
  const candidates=[...form.querySelectorAll('[data-follow-slot]:not([hidden])')].map(slot=>{
   const i=slot.dataset.followSlot, kind=fields.get('kind'+i);
   return {kind,position:fields.get('destination'+i),key:fields.get('nextMove'+i),label:fields.get('nextName'+i),intent:fields.get('nextIntent'+i)};
  });
  const followUps=sanitizeFollowUps(candidates);
  if(followUps.length!==candidates.length){notice('Choose a different, complete option for each follow-up.');return;}
  const conflict=other=>other.key!==entry?.key&&other.intent===intent&&normalizeMove(other.label)===normalizeMove(label);
  if([...builtInMoves(position),...movesForPosition(position,library,true)].some(conflict)){
   notice('That move name is already used for this position and role.');return;
  }
  if(builtin){
   library.overrides=library.overrides.filter(x=>x.position!==position||x.key!==entry.key);
   library.overrides.push({position,key:entry.key,label,hidden:false,followUps});
  }else{
   if(!entry&&library.custom.length>=300){notice('The custom move library is full.');return;}
   const id=entry?.id??crypto.randomUUID();
   library.custom=[...library.custom.filter(x=>x.id!==id),{id,position,intent,label,reference:fields.get('reference'),followUps}];
  }
  if(entry)updateMoveFavorite(favorites,entry,entry.position===position&&entry.intent===intent?label:'');
  movePosition=position;
  applyMoveLibrary(library,favorites,'Move saved for '+positionLabel(position)+'.');
 }catch{notice('Could not save the move.');}
}
const settingsLinks=[
 ['profile','My profile','Height, weight, strengths and favorite moves','M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z'],
 ['agame','My A-game','Favorite offense and defense by position','m12 3 2.7 5.7 6.3.9-4.5 4.5 1 6.3-5.5-3-5.5 3 1-6.3L3 9.6l6.3-.9L12 3Z'],
 ['moves','Moves','Add custom moves or customize the built-in library','M4 6h16M4 12h16M4 18h9m4 0h4m-2-2v4'],
 ['submissions','Submissions','Add custom finishes and star your A-game submissions','M12 3v4m0 10v4M3 12h4m10 0h4m-3-1a6 6 0 1 1-12 2 6 6 0 0 1 12-2Zm-6 1h.01'],
 ['appearance','Appearance','Themes, light and dark mode, and colors','M12 3a9 9 0 1 0 0 18h1a1.5 1.5 0 0 0 1-2.6 1.5 1.5 0 0 1 1-2.4h1a5 5 0 0 0 5-5c0-4.4-4-8-9-8ZM7 12h.01M9 7h.01M14 7h.01M17 10h.01'],
 ['backup','Backups & data','Export or restore all your saved data','M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'],
 ['about','About & updates','App version '+version+', updates and sources','M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-1v5m0-8h.01'],
];
const sectionIcon=path=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
function settings(){
 if(!settingsSection)return `<section class="settings-home" aria-labelledby="settings-heading">
 <header class="settings-menu-heading"><span class="eyebrow">Counterweight</span><h2 id="settings-heading" tabindex="-1">Settings</h2><p class="muted">Make the app yours and manage your playbook.</p></header>
 <nav class="settings-links" aria-label="Settings sections">${settingsLinks.map(([id,title,desc,path])=>`<button type="button" class="settings-link" data-settings-section="${id}" aria-labelledby="settings-title-${id}" aria-describedby="settings-desc-${id}"><span class="settings-icon">${sectionIcon(path)}</span><span><strong id="settings-title-${id}">${html(title)}</strong><small id="settings-desc-${id}">${html(desc)}</small></span><span class="settings-chevron">${sectionIcon('m9 5 7 7-7 7')}</span></button>`).join('')}</nav>
 </section>`;
 const panels={
  profile:()=>`<section class="card"><h2 tabindex="-1">My profile</h2><p class="muted space">Personalize your playbook. Details are stored only in this browser.</p><div class="layout space">${heightFields()}<label class="input">Weight (lb)<input data-input="myWeight" type="number" min="1" max="999" step=".1" value="${html(state.myWeight)}"></label></div><label class="input space">Physical attributes and strengths<textarea data-input="attributes" maxlength="300" rows="2" placeholder="e.g., strong hand fighting and head position">${html(state.attributes)}</textarea></label><label class="input space">Favorite moves<textarea data-input="moves" maxlength="500" rows="2" placeholder="e.g., weave pass, scarf hold, half butterfly">${html(state.moves)}</textarea><span>These names appear under From My Game in the favorites editor.</span></label></section>`,
  agame:aGameEditor,
  moves:moveManager,
  submissions:submissionSettings,
  appearance:appearanceCard,
  backup:()=>`<section class="card"><h2 tabindex="-1">Backups &amp; data</h2><p class="muted space">Export your full backup: custom moves and follow-ups, submissions, A-game stars, position timelines, round logs, and your profile and settings. The file also includes a built-in catalog for reference. Keep it private. Import restores saved data and skips duplicate rounds.</p><div class="actions"><button class="soft" data-action="export">Export JSON</button><button class="soft" data-action="import">Import JSON</button><input type="file" id="importfile" accept=".json,application/json" hidden></div></section>`,
  about:()=>`<section class="card"><span class="eyebrow">Counterweight</span><h2 tabindex="-1">About &amp; updates</h2><p class="muted space">App version <strong id="app-version">${html(version)}</strong></p><div class="actions"><button class="soft" type="button" data-action="update-app"${checkingUpdate?' disabled':''}>Check for updates</button></div><p id="update-status" class="muted small" role="status" aria-live="polite">${html(updateStatus)}</p></section>
 <details class="card"><summary>Sources and scope</summary><p class="muted">The 36 no-gi plans are practical starting hypotheses synthesized from these coaches’ instructionals. The sources do not establish a winning plan by body type.</p><ul class="detail-list">${sources.map(([coach,name,desc,url])=>`<li><a href="${url}" target="_blank" rel="noopener noreferrer">${coach}: ${name}</a><br><span class="muted small">${desc}</span></li>`).join('')}</ul></details>`,
 };
 return `<button type="button" class="soft settings-back" data-action="settings-back">${sectionIcon('M20 12H4m7-7-7 7 7 7')}<span>Back to Settings</span></button>${panels[settingsSection]()}`;
}
function openSettingsSection(section,returnFocus=''){
 if(section&&!settingsLinks.some(([id])=>id===section))return;
 goto('settings',false,section);
 window.scrollTo({top:0,behavior:'instant'});
 const target=returnFocus?$('[data-settings-section="'+returnFocus+'"]'):content.querySelector('h2');
 target?.focus({preventScroll:!returnFocus});
}
const preservedDetails=['matchup-details','position-drills','related-positions','position-matchup-notes','position-references'];
function render(){const openDetails=preservedDetails.filter(id=>$('#'+id)?.open);$('.hero').classList.toggle('hero-sr-only',['matchup','strategies','settings'].includes(state.view));document.querySelectorAll('.tabs [data-view], .settings-gear').forEach(b=>{if(b.dataset.view===state.view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});content.innerHTML=({matchup,strategies,flow,journal,settings}[state.view])();for(const id of openDetails){const detail=$('#'+id);if(detail)detail.open=true;}}
function radio(name,value,label,chosen){return `<label class="option"><input type="radio" name="${name}" value="${html(value)}"${checked(chosen===value)}>${html(label)}</label>`;}
function renderLog(k,status='',response='',outcome=''){
 const c=cues[k];
 $('#logfields').innerHTML=`<label class="input">Cue<select name="cue">${Object.entries(cues).map(([id,v])=>`<option value="${id}"${selected(k===id)}>${v.label}</option>`).join('')}</select></label><fieldset><legend>What happened?</legend>${Object.entries(statuses).map(([id,label])=>radio('status',id,label,status)).join('')}</fieldset><div id="logdetail" ${status==='tried'?'':'hidden'}><label class="input">Response<select name="response"><option value="">Choose response</option>${c.responses.map(x=>`<option${selected(x===response)}>${x}</option>`).join('')}</select></label><fieldset><legend>Outcome</legend>${c.outcomes.map(x=>radio('outcome',x,x,outcome)).join('')}</fieldset></div>`;
}
function openLog(){logPosition='';focusReturn=document.activeElement;$('#logerror').textContent='';renderLog(state.selected.find(k=>cues[k])??'frames');dialog.showModal();}
function openPositionLog(id){
 if(!positionFor(id))return;
 logPosition=id;focusReturn=document.activeElement;$('#logerror').textContent='';
 $('#logfields').innerHTML=`<p class="muted">${html(positionLabel(id))}</p><fieldset><legend>How did the drill go?</legend>${Object.entries(positionOutcomes).map(([key,label])=>radio('positionResult',key,label,'')).join('')}</fieldset>`;
 dialog.showModal();
}
function refreshRounds(){
 try{
  const {entries,unreadable}=readRounds(localStorage);
  state.entries=entries;
  if(unreadable)notice('Some saved data could not be read. Keep any existing backup.');
  return true;
 }catch{notice('Could not read the round log on this device.');return false;}
}
function saveRound(entry,err){
 try {
  appendRounds(localStorage,[{id:crypto.randomUUID(),at:new Date().toISOString(),version,my:state.my,them:state.them,weight:state.weight,start:state.start,...entry}]);
 } catch {err.textContent='The round could not be saved.';return;}
 refreshRounds();
 dialog.close();
 if(state.view==='journal'){render();content.querySelector('h2')?.focus();}
 notice('Round saved on this device.');
}
form.addEventListener('change',e=>{if(e.target.name==='cue'){renderLog(e.target.value);form.elements.cue.focus();}if(e.target.name==='status')$('#logdetail').hidden=e.target.value!=='tried';});
form.addEventListener('submit',e=>{e.preventDefault();const d=new FormData(form),k=d.get('cue'),status=d.get('status'),c=cues[k],response=d.get('response'),outcome=d.get('outcome');const err=$('#logerror');
 if(logPosition){
  const positionResult=d.get('positionResult');
  if(!Object.hasOwn(positionOutcomes,positionResult)){err.textContent='Choose a drill result first.';return;}
  saveRound({position:logPosition,positionResult},err);return;
 }
 if(!Object.hasOwn(statuses,status)||!c){err.textContent='Choose what happened first.';return;}
 if(status==='tried'&&(!c.responses.includes(response)||!c.outcomes.includes(outcome))){err.textContent='Choose a response and outcome.';return;}
 saveRound({cue:k,status,response:status==='tried'?response:'',outcome:status==='tried'?outcome:''},err);
});
$('#logclose').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>focusReturn?.focus());
function update(key,value){state[key]=value;persist({[key]:value});}
function refreshFocus(selector){render();content.querySelector(selector)?.focus({preventScroll:true});}
const clearTimelineDialog=$('#clear-timeline-dialog');
function askClearTimeline(){
 const start=planStart(), steps=fullPlanSteps();
 if(!steps.length){
  if(draft?.start===start){draft=null;restart=null;render();$('#turn-heading')?.focus();}
  return;
 }
 clearRequest={start,steps};
 $('#clear-timeline-note').textContent=`Remove ${steps.length} saved ${steps.length===1?'exchange':'exchanges'} starting from ${positionLabel(start)}. Matchup settings, favorites, other timelines, and round logs stay saved.`;
 clearTimelineDialog.returnValue='';
 clearTimelineDialog.showModal();
}
clearTimelineDialog.addEventListener('close',()=>{
 const request=clearRequest;
 clearRequest=null;
 if(clearTimelineDialog.returnValue!=='clear'||!request||request.start!==planStart()){
  $('[data-action="timeline-clear"]')?.focus();return;
 }
 if(!storeTimeline(request.start,[],request.steps))return;
 draft=null;restart=null;render();$('#turn-heading')?.focus();
 notice('Timeline cleared. Matchup settings kept.');
});
const recapDialog=$('#recap-dialog'), recapGraphic=$('#recap-graphic'), recapStatus=$('#recap-status');
const recapExportButtons=[...recapDialog.querySelectorAll('[data-recap-export]')];
let exportingRecap=false, activePoster=null, artwork=null, artworkRequest=null, recapTrigger=null;
function recapExportsDisabled(disabled){recapExportButtons.forEach(button=>{button.disabled=disabled;});}
function recapArtwork(){
 if(!artworkRequest)artworkRequest=loadRecapArtwork().then(image=>{
  if(image)artwork=image;
  else artworkRequest=null;
  return image;
 });
 return artworkRequest;
}
async function openRecap(trigger){
 if(recapDialog.open)return;
 const recap=makeRecap(planStart(),planSteps(),state.aGame);
 const plan=layoutRecap(recap);
 if(!plan)return;
 const poster={recap,plan,file:null};
 activePoster=poster;recapTrigger=trigger;
 recapStatus.textContent='Preparing the poster…';
 recapExportsDisabled(true);
 recapDialog.showModal();
 try{
  const image=artwork??await recapArtwork();
  if(!recapDialog.open||activePoster!==poster)return;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',`Path to ${recap.finish} from ${recap.start}. ${plan.count} planned ${plan.count===1?'exchange':'exchanges'}.`);
  if(!paintRecapPoster(recap,plan,canvas,image,beltVisuals(state.appearance,systemTheme.matches)))throw Error('Poster unavailable');
  recapGraphic.replaceChildren(canvas);
  const blob=await slideBlob(canvas);
  if(!recapDialog.open||activePoster!==poster)return;
  poster.file=new File([blob],'counterweight-rehearsal-recap.png',{type:'image/png'});
  recapStatus.textContent='';
  recapExportsDisabled(false);
 }catch{
  if(recapDialog.open&&activePoster===poster)recapStatus.textContent='Could not prepare the poster. Close this preview and try again.';
 }
}
recapDialog.addEventListener('close',()=>{
 if(recapDialog.open)return;
 activePoster=null;recapGraphic.replaceChildren();recapStatus.textContent='';
 if(recapTrigger?.isConnected)recapTrigger.focus({preventScroll:true});
 recapTrigger=null;
});
function downloadRecap(blob,filename){
 const url=URL.createObjectURL(blob), link=document.createElement('a');
 link.href=url;link.download=filename;
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function exportRecap(useShare){
 const poster=activePoster, file=poster?.file;
 if(!file||!recapDialog.open||exportingRecap)return;
 exportingRecap=true;
 try{
  if(useShare&&navigator.share&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({title:'Path to '+poster.recap.finish,files:[file]});return;}
   catch(error){if(error?.name==='AbortError')return;}
  }
  if(!recapDialog.open||activePoster!==poster)return;
  downloadRecap(file,file.name);
  recapStatus.textContent='Recap image ready to share.';
 }catch{recapStatus.textContent='Could not export the recap image. Try again.';}
 finally{exportingRecap=false;}
}
function commitReaction(chosen,followIndex=null){
 const start=planStart(), steps=planSteps();
 if(draft?.start!==start||timelineFinish(steps)||steps.length>=MAX_EXCHANGES||draft.from!==currentPosition(start,steps))return;
 const follow=followIndex===null?null:followUpOptions(draft,state.moveLibrary).find(x=>x.index===followIndex);
 if(followIndex!==null&&(!follow||follow.move&&steps.length>=MAX_EXCHANGES-1))return;
 if(follow)chosen='success-followup:'+follow.position;
 const choices=responseChoices(draft.from,draft,state.selected);
 const step={from:draft.from,label:draft.label,intent:draft.intent,responseId:chosen,...(draft.sourceLabel&&chosen.startsWith('success:')?{sourceLabel:draft.sourceLabel}:{}),aGame:isSavedAGameMove(draft.from,draft,state.aGame)};
 const manual=chosen.startsWith('success-manual:')&&!choices.successes.length&&savedResponse(step);
 const valid=!!follow||chosen==='position:stay'||manual||[...choices.successes,...choices.counters,...choices.outcomes].some(x=>x.id===chosen);
 if(valid&&storeTimeline(start,[...steps,step],activeRestart()?fullPlanSteps():null)){
  restart=null;
  draft=follow?.move?{...follow.move,key:'followup',start,from:follow.position}:null;
  render();$(draft?'#reaction-heading':'#turn-heading')?.focus();
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.swatch){
  const {swatch,color}=b.dataset;
  if(swatch==='primary'||swatch==='secondary')saveAppearance({[swatch]:color},`[data-swatch="${swatch}"][data-color="${color}"]`);
  return;
 }
 if(b.id==='matchup-toggle'){
  if(matchupEditing)closeMatchupEditor();
  else{matchupEditing=true;matchupDraft??=matchupInputs();render();$('#matchup-toggle')?.focus();}
  return;
 }
 if(b.dataset.manageMoves&&positionFor(b.dataset.manageMoves)){movePosition=b.dataset.manageMoves;moveEdit='';openSettingsSection('moves');return;}
 if(b.dataset.moveCommand){handleMoveCommand(b.dataset.moveCommand,b.dataset.moveKey);return;}
 if(b.dataset.settingsSection){openSettingsSection(b.dataset.settingsSection);return;}
 if(b.dataset.view==='settings'){openSettingsSection('');return;}
 if(b.dataset.view){if(b.dataset.view==='flow'&&state.view==='matchup')flowStart=state.position;goto(b.dataset.view);return;}
 if(b.dataset.editPlan&&positionFor(b.dataset.editPlan)){editorPosition=b.dataset.editPlan;openSettingsSection('agame');return;}
 if(b.dataset.rewindStep!==undefined){restartAt(Number(b.dataset.rewindStep));return;}
 if(b.dataset.planFinish){
  const start=planStart(), steps=planSteps(), from=currentPosition(start,steps);
  const choice=finishesAt(from).find(x=>x.id===b.dataset.planFinish);
  if(choice&&!timelineFinish(steps)&&steps.length<MAX_EXCHANGES){
   const step={from,label:choice.label,intent:'offense',responseId:choice.id,aGame:!!choice.aGame||isSavedAGameMove(from,{label:choice.label,intent:'offense'},state.aGame)};
   if(storeTimeline(start,[...steps,step],activeRestart()?fullPlanSteps():null)){restart=null;draft=null;render();$('#turn-heading')?.focus();}
  }
  return;
 }
 if(b.dataset.suggestedMove!==undefined&&state.view==='matchup'&&planSteps().length<MAX_EXCHANGES&&!timelineFinish(planSteps())){
  const from=currentPosition(planStart(),planSteps()), move=recommendationsFor(from)[Number(b.dataset.suggestedMove)];
  if(move){draft={...move,key:'suggested',start:planStart(),from};render();$('#reaction-heading')?.focus();}return;
 }
 if(b.dataset.quickStar){toggleQuickStar(b);return;}
 if(b.dataset.finishStar){toggleFinishStar(b.dataset.finishStar);return;}
 if(b.dataset.editSubmission){submissionEditId=b.dataset.editSubmission;render();$('#submission-form input')?.focus();return;}
 if(b.dataset.removeSubmission){
  try{const {items,aGame}=latestSubmissionData();if(saveSubmissionList(items.filter(x=>x.id!==b.dataset.removeSubmission),aGame))notice('Submission removed from your position list.');}
  catch{notice('Could not update your submission list.');}
  return;
 }
 if(b.dataset.legMove&&!timelineFinish(planSteps())&&planSteps().length<MAX_EXCHANGES){
  const start=planStart(),from=currentPosition(start,planSteps()),original=legMoveByKey(from,b.dataset.legMove),move=original&&visibleMove(from,original);
  if(move){draft={...move,key:'leg:'+move.key,start,from};render();$('#reaction-heading')?.focus();}
  return;
 }
 if(b.dataset.planMove&&!timelineFinish(planSteps())&&planSteps().length<MAX_EXCHANGES){const start=planStart(),from=currentPosition(start,planSteps()),move=visibleQuickMoves(from).find(x=>x.key===b.dataset.planMove);if(move){draft={...move,start,from};render();$('#reaction-heading')?.focus();}return;}
 if(b.dataset.planFollowUp!==undefined){commitReaction('',Number(b.dataset.planFollowUp));return;}
 if(b.dataset.planReaction!==undefined){commitReaction(b.dataset.planReaction);return;}
 if(b.dataset.positionLog){openPositionLog(b.dataset.positionLog);return;}
 if(b.dataset.positionRoute){changeStartingPosition(b.dataset.positionRoute,'related');return;}
 switch(b.dataset.action){
 case 'add-move-follow-up':toggleFollowUp(b,true);break;
 case 'remove-move-follow-up':toggleFollowUp(b,false);break;
 case 'strategy-edit-matchup':
  state.view='matchup';matchupEditing=true;matchupDraft??=matchupInputs();render();
  ($('#matchup-toggle')??$('#matchup-setup-title'))?.focus();
  break;
 case 'copy-strategy-prompt':void copyStrategyPrompt();break;
 case 'cancel-matchup':closeMatchupEditor();break;
 case 'confirm-landing':{const to=$('[data-success-landing]')?.value;if(positionFor(to))commitReaction('success-manual:'+to);break;}
 case 'settings-back':openSettingsSection('',settingsSection);break;
 case 'edit-position-submissions':{if(positionFor(b.dataset.submissionPosition))submissionEditorPosition=finishStarPosition=b.dataset.submissionPosition;submissionEditId='';openSettingsSection('submissions');break;}
 case 'cancel-submission-edit':submissionEditId='';render();$('#submission-settings-heading')?.focus();break;
 case 'editor-flow':{
  if($('#agame-form')?.dataset.dirty==='true'){
   $('#editor-status').textContent='Save your changes before opening the flow.';
   $('#agame-form').querySelector('[type=submit]')?.focus();
   break;
  }
  flowStart=editorPosition;draft=null;goto('flow',false);$('#timeline-heading')?.focus();break;
 }
 case 'open-recap':void openRecap(b);break;
 case 'share-recap':void exportRecap(true);break;
 case 'save-recap':void exportRecap(false);break;
 case 'timeline-clear':askClearTimeline();break;
 case 'timeline-back':restartAt(planSteps().length-1);break;
 case 'timeline-cancel-move':draft=null;render();$('#turn-heading')?.focus();break;
 case 'timeline-cancel-restart':restart=null;draft=null;render();$('#turn-heading')?.focus();break;
 case 'position-back':changeStartingPosition(positionTrail.at(-1),'back');break;
 case 'position-only':saveMatchup(b.form,true);break;
 case 'swap':{
  const form=$('#matchup-form');if(!form)break;
  const fields=form.elements;
  [fields.my.value,fields.them.value]=[fields.them.value,fields.my.value];
  [fields.myWeight.value,fields.theirWeight.value]=[fields.theirWeight.value,fields.myWeight.value];
  fields.weight.value=reverseWeight[fields.weight.value]??'unknown';fields.opponentStyle.value='';
  matchupDraft=Object.fromEntries(new FormData(form));break;
 }
 case 'apply-weight':{
  const form=$('#matchup-form');if(!form)break;
  const {myWeight,theirWeight,weight}=form.elements;
  const a=Number(myWeight.value),b=Number(theirWeight.value);
  if(!myWeight.validity.valid||!theirWeight.validity.valid||a<1||a>999||b<1||b>999){notice('Enter both weights from 1 to 999 lb.');break;}
  weight.value=Math.abs(a-b)<=5?'same':a>b?'heavier':'lighter';
  matchupDraft=Object.fromEntries(new FormData(form));weight.focus();break;
 }
 case 'log':openLog();break;
 case 'reset-theme-colors':saveAppearance({primary:'',secondary:''},'[data-action="reset-theme-colors"]');break;
 case 'update-app':void updateApp();break;
 case 'export':{
  try{
   const catalog={
    positionGroups,
    positions:positions.map(p=>({...p,moves:builtInMoves(p.id),submissions:submissionOptions(p.id)})),
   };
   const {backup,unreadable}=backupSnapshot(localStorage,defaults,version,state.view,catalog);
   const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
   const a=document.createElement('a');a.href=url;a.download='counterweight-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   if(unreadable)notice('Some saved rounds could not be read. Keep your older backup too.');
   else notice('Full JSON backup downloaded.');
  }catch{notice('Could not read your saved settings. No backup was exported.');}
  break;
 }
 case 'import':$('#importfile').click();break;
 }
});
content.addEventListener('change',async e=>{
 const t=e.target, k=t.dataset.pick;
 if(t.matches('[data-follow-type]')){syncFollowUpFields(t.closest('[data-follow-slot]'));return;}
 if(t.matches('[data-follow-destination]')){
  t.closest('[data-follow-slot]').querySelector('[data-follow-move]').innerHTML=followUpMoveOptions(t.value);
  return;
 }
 if(k==='movePosition'){if(positionFor(t.value)){movePosition=t.value;moveEdit='';showBuiltIns=$('.move-builtins')?.open??false;refreshFocus('[data-pick="movePosition"]');}return;}
 if(t.matches('#move-form [name=position]')){
  const list=t.form.elements.reference;
  if(list)list.innerHTML=referenceChoices(t.value,'');
  return;
 }
 if(t.matches('[data-finish-star-position]')){if(positionFor(t.value)){finishStarPosition=t.value;refreshSubmissionStars('[data-finish-star-position]');}return;}
 if(t.matches('[data-palette-source]')){
  if(Object.hasOwn(suggestions,t.value)){paletteSource=t.value;refreshAppearanceCard('[data-palette-source]');}
  return;
 }
 if(t.dataset.appearanceSetting){
  const key=t.dataset.appearanceSetting;
  if(key==='style'||key==='mode'){
   if(key==='style')paletteSource='';
   saveAppearance({[key]:t.value},`[data-appearance-setting="${key}"]`);
  }
  return;
 }
 if(t.dataset.appearanceColor){
  const key=t.dataset.appearanceColor;
  if(key==='primary'||key==='secondary')saveAppearance({[key]:t.value},`[data-appearance-color="${key}"]`);
  return;
 }
 if(t.matches('[data-restart-step]')){if(t.value!=='')restartAt(Number(t.value));return;}
 if(t.matches('[data-success-landing]')){const b=$('[data-action="confirm-landing"]');if(b)b.disabled=!positionFor(t.value);return;}
 if(t.matches('[data-library-move]')){
  const start=planStart(),from=currentPosition(start,planSteps());
  const group=libraryMoves(from).find(({intent,moves})=>moves.some(label=>t.value===intent+':'+label));
  if(group){const entry=visibleMove(from,{label:t.value.slice(group.intent.length+1),intent:group.intent});if(!entry)return;draft={...entry,key:'library',start,from};render();$('#reaction-heading')?.focus();}
  else if(draft?.key==='library'){draft=null;render();$('[data-library-move]')?.focus();}
  return;
 }
 if(t.dataset.heightPart){
  const old=heightParts(state.height), part=t.dataset.heightPart;
  if(part!=='feet'&&part!=='inches')return;
  let stored=old;
  try{
   const setup=readSetup(localStorage,SETUP_KEY);
   if(Object.hasOwn(setup,'height'))stored=heightParts(setup.height);
  }catch{}
  const parts={...stored,[part]:t.value}, value=heightText(parts);
  if(persist({height:value})){
   state.height=value;
   for(const part of ['feet','inches'])content.querySelector('[data-height-part="'+part+'"]').value=parts[part];
   $('#height-save').textContent='Height saved.';
  }else{
   t.value=old[part];
   $('#height-save').textContent='Height could not be saved.';
  }
  return;
 }
 if(t.matches('[data-reference-picker] select')){previewFavorite(t.form,t.name.replace(/Reference$/, ''));return;}
 if(t.matches('[data-favorite-select]')){
  const input=t.form.elements[t.name+'Custom'],custom=t.value==='__custom';
  input.closest('label').hidden=!custom;input.disabled=!custom;input.required=custom;
  previewFavorite(t.form,t.name);if(custom)input.focus();return;
 }
 if(k==='editorPosition'||k==='flowStart'){
  if(!positionFor(t.value))return;
  if(k==='editorPosition'){editorPosition=t.value;savedEditorPosition='';}else {flowStart=t.value;draft=null;restart=null;}
  refreshFocus('[data-pick="'+k+'"]');return;
 }
 if(k==='strategyPosition'){
  if(positionFor(t.value)){strategyPosition=t.value;refreshFocus('[data-pick="strategyPosition"]');}
  return;
 }
 if(k==='matchupPosition'){
  if(!changeStartingPosition(t.value))t.value=state.position;
  return;
 }
 if(k){update(k,t.value);refreshFocus('[data-pick="'+k+'"]');return;}
 if(t.id==='importfile'){
  const f=t.files?.[0];if(!f)return;
  try{
   if(f.size>16*1024*1024){notice('This backup exceeds the 16 MB import limit.');return;}
   const data=JSON.parse(await f.text());if(data?.format!=='counterweight'||!Array.isArray(data.entries))throw Error();
   // Catalog definitions are reference data only. Import never replaces the app catalog.
   if(!refreshRounds())return;
   const next={}, imported=[];const known=new Set(state.entries.map(x=>x.id));
   for(const x of data.entries){
    if(!x||typeof x.id!=='string'||x.id.length>120||known.has(x.id)||!Number.isFinite(Date.parse(x.at)))continue;
    if(positionFor(x.position)&&Object.hasOwn(positionOutcomes,x.positionResult)){
     imported.push({id:x.id,at:x.at,position:x.position,positionResult:x.positionResult,...(Object.hasOwn(starts,x.start)?{start:x.start}:{}),my:ids.includes(x.my)?x.my:'',them:ids.includes(x.them)?x.them:'',weight:Object.hasOwn(weights,x.weight)?x.weight:'unknown',version:typeof x.version==='string'?x.version.slice(0,20):'unknown'});known.add(x.id);continue;
    }
    if(!Object.hasOwn(cues,x.cue)||!Object.hasOwn(statuses,x.status))continue;
    const c=cues[x.cue];if(x.status==='tried'&&(!c.responses.includes(x.response)||!c.outcomes.includes(x.outcome)))continue;
    imported.push({id:x.id,at:x.at,cue:x.cue,status:x.status,response:x.status==='tried'?x.response:'',outcome:x.status==='tried'?x.outcome:'',my:ids.includes(x.my)?x.my:'',them:ids.includes(x.them)?x.them:'',weight:Object.hasOwn(weights,x.weight)?x.weight:'unknown',start:Object.hasOwn(starts,x.start)?x.start:'seated',version:typeof x.version==='string'?x.version.slice(0,20):'unknown'});known.add(x.id);
   }
   for(const k of ['height','myWeight','theirWeight','opponentStyle','attributes','moves'])if(typeof data[k]==='string')next[k]=data[k].slice(0,500);
   for(const k of ['my','them'])if(data[k]===''||ids.includes(data[k]))next[k]=data[k];
   if(Object.hasOwn(weights,data.weight))next.weight=data.weight;
   if(Object.hasOwn(starts,data.start))next.start=data.start;
   if(positionFor(data.position))next.position=data.position;else if(Object.hasOwn(starts,data.start))next.position=data.start;
   if(Array.isArray(data.selected))next.selected=[...new Set(data.selected.filter(k=>typeof k==='string'&&Object.hasOwn(cues,k)))];
   if(Object.hasOwn(data,'aGame'))next.aGame=sanitizeFavorites(data.aGame);
   if(Object.hasOwn(data,'timelines'))next.timelines=sanitizeTimelines(data.timelines);
   if(Object.hasOwn(data,'moveLibrary'))next.moveLibrary=sanitizeMoveLibrary(data.moveLibrary);
   if(Object.hasOwn(data,'customSubmissions'))next.customSubmissions=sanitizeCustomSubmissions(data.customSubmissions);
   if(Object.hasOwn(data,'submissionAGame')||Object.hasOwn(data,'customSubmissions'))next.submissionAGame=sanitizeSubmissionAGame(Object.hasOwn(data,'submissionAGame')?data.submissionAGame:state.submissionAGame,next.customSubmissions??state.customSubmissions);
   if(Object.hasOwn(data,'appearance'))next.appearance=sanitizeAppearance(data.appearance);
   if(typeof data.matchupConfigured==='boolean')next.matchupConfigured=data.matchupConfigured;
   if(typeof data.useMyGame==='boolean')next.useMyGame=data.useMyGame;
   try {appendRounds(localStorage,imported);}catch{notice('Not enough browser storage to import these rounds. Existing data is unchanged.');return;}
   if(!persist(next)){
    refreshRounds();
    if(imported.length)notice('Rounds imported, but the saved setup could not be restored.');
    return;
   }
   Object.assign(state,next);moveEdit='';movePosition=state.position;submissionEditId='';submissionEditorPosition=finishStarPosition=state.position;paletteSource='';paintAppearance();draft=null;restart=null;matchupApplied=state.matchupConfigured===true;matchupEditing=!matchupApplied;matchupDraft=null;refreshRounds();positionTrail=[];render();notice('Backup imported. Duplicate rounds were skipped.');
  }catch{notice('That file is not a valid Counterweight backup.');}finally{t.value='';}
 }
});
function closeMatchupEditor(){
 if(!matchupApplied)return;
 matchupEditing=false;matchupDraft=null;render();$('#matchup-toggle')?.focus();
}
function changeStartingPosition(to,reason='picker'){
 if(state.view!=='matchup'||matchupEditing||!positionFor(to)||to===state.position)return false;
 const patch={position:to,start:Object.hasOwn(starts,to)?to:state.start};
 if(!persist(patch))return false;
 if(reason==='related')positionTrail.push(state.position);
 else if(reason==='back')positionTrail.pop();
 else positionTrail=[];
 Object.assign(state,patch);draft=null;restart=null;
 if($('#position-drills'))$('#position-drills').open=false;
 if($('#related-positions'))$('#related-positions').open=false;
 render();$('[data-pick="matchupPosition"]')?.focus();
 return true;
}
function saveMatchup(form,positionOnly=false){
 const values=Object.fromEntries(new FormData(form));
 if(positionOnly){
  if(matchupApplied)return;
  values.them='unsure';values.weight='unknown';values.theirWeight='';values.opponentStyle='';
 }
 if(!['unsure',...ids].includes(values.my)||!['unsure',...ids].includes(values.them)||
   !Object.hasOwn(weights,values.weight)||!positionFor(values.position))return;
 const patch={...values,my:values.my==='unsure'?'':values.my,them:values.them==='unsure'?'':values.them,matchupConfigured:true};
 patch.start=Object.hasOwn(starts,patch.position)?patch.position:state.start;
 if(patch.them!==state.them||patch.my!==state.my)patch.selected=[];
 if(!persist(patch))return;
 if(patch.position!==state.position){draft=null;restart=null;positionTrail=[];}
 Object.assign(state,patch);
 matchupApplied=true;matchupEditing=false;matchupDraft=null;render();$('#timeline-heading')?.focus();
}
content.addEventListener('invalid',e=>{
 if(e.target.form?.id==='matchup-form'&&e.target.closest('#matchup-details'))$('#matchup-details').open=true;
},true);
content.addEventListener('submit',e=>{
 if(e.target.id==='move-form'){e.preventDefault();saveMove(e.target);return;}
 if(e.target.id==='submission-form'){e.preventDefault();saveSubmission(e.target);return;}
 if(e.target.id==='matchup-form'){e.preventDefault();saveMatchup(e.target);return;}
 if(e.target.id!=='agame-form')return;
 e.preventDefault();
 const fields=new FormData(e.target), patch={};
 for(const intent of intentions){
  const chosen=fields.get(intent);
  patch[intent]=cleanMove(chosen==='__custom'?fields.get(intent+'Custom'):String(chosen??'').slice(5));
  if(chosen==='__custom'&&!patch[intent]){notice('Enter a move name or use the suggestion.');return;}
  const reference=defenseReference(editorPosition,fields.get(intent+'Reference'));
  if(reference)patch[intent+'Reference']=reference;
 }
 let latest=state.aGame;
 try{const saved=readSetup(localStorage,SETUP_KEY);if(Object.hasOwn(saved,'aGame'))latest=sanitizeFavorites(saved.aGame);}catch{}
 const aGame=sanitizeFavorites({...latest,[editorPosition]:{...patch,stars:latest[editorPosition]?.stars}});
 if(!persist({aGame}))return;
 state.aGame=aGame;draft=null;savedEditorPosition=editorPosition;render();$('#editor-status')?.scrollIntoView({block:'nearest'});$('#agame-form [type=submit]')?.focus({preventScroll:true});
});
function previewFavorite(form,intent){
 const option=form.elements[intent].value;
 const custom=option==='__custom';
 const value=custom?cleanMove(form.elements[intent+'Custom'].value):option.slice(5);
 form.querySelector('[data-russian-offense="'+intent+'"]').hidden=editorPosition!=='standing'||intent!=='defense'||!isRussianTie(value);
 const picker=form.querySelector('[data-reference-picker="'+intent+'"]');
 const show=!!option&&!defenseReference(editorPosition,value);
 picker.hidden=!show;
 form.elements[intent+'Reference'].disabled=!show;
 form.querySelector('[data-preview-kind="'+intent+'"]').textContent=option?'Your pick':'Suggested';
 form.querySelector('[data-preview-value="'+intent+'"]').textContent=value||(custom?'Enter a move name':visibleMove(editorPosition,{intent,label:positionMoves(editorPosition)[intent]})?.label||'No starter move');
 form.dataset.dirty='true';
 $('#editor-status').textContent='Unsaved changes.';
 savedEditorPosition='';
}
content.addEventListener('input',e=>{
 const t=e.target;
 const color=t.dataset.appearanceColor;
 if(color==='primary'||color==='secondary'){paintAppearance({...state.appearance,[color]:t.value});return;}
 if(t.form?.id==='matchup-form'){matchupDraft=Object.fromEntries(new FormData(t.form));return;}
 if(t.dataset.input)update(t.dataset.input,t.value);
 if(t.form?.id==='agame-form'&&['offenseCustom','defenseCustom'].includes(t.name))previewFavorite(t.form,t.name.slice(0,-6));
});
function connection(){const connected=navigator.onLine;$('#connection').textContent=connected?'No-gi':'Offline';}
window.addEventListener('storage',e=>{
 if(e.key!==null&&e.key!==LEGACY_KEY&&!e.key.startsWith(ROUND_PREFIX))return;
 if(e.key===LEGACY_KEY&&e.newValue){
  try{archiveLegacyRounds(localStorage,JSON.parse(e.newValue));}catch{notice('A round from an older window could not be archived.');}
 }
 refreshRounds();
 if(state.view==='journal'&&!dialog.open)render();
});
window.addEventListener('offline',connection);window.addEventListener('online',connection);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#install').hidden=false;});
window.addEventListener('appinstalled',()=>{$('#install').hidden=true;$('#installhelp').hidden=true;});
$('#install').onclick=async()=>{if(!installPrompt)return;await installPrompt.prompt();installPrompt=null;$('#install').hidden=true;};
if(matchMedia('(display-mode: standalone)').matches)$('#installhelp').hidden=true;
if('serviceWorker' in navigator){
 registrationPromise=navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{
  notice('Offline setup failed. Reload online to try again.');
  return null;
 });
}
paintAppearance();render();connection();if(!readable)notice('Saved data could not be read. Export or re-import your backup if you have one.');
