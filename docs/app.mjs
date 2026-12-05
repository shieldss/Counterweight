import {submissionOptions} from './submissions.mjs';
import {heightFeet,heightInches,heightParts,heightText} from './height.mjs';
import {positionCatalog,catalogSources,catalogChoiceCount} from './position-catalog.mjs';
import {intentions,MAX_EXCHANGES,cleanMove,positionMoves,sanitizeFavorites,moveOptions,responseChoices,defenseReferences,defenseReference,savedResponse,currentPosition,sanitizeTimelines,timelineFinish} from './planner.mjs';
import {LEGACY_KEY,SETUP_KEY,VIEW_KEY,ROUND_PREFIX,readSetup,writeSetup,readRounds,appendRounds,archiveLegacyRounds,backupSnapshot} from './storage.mjs';
import {checkForAppUpdate} from './updates.mjs';
import {builds, weights, starts, cues, match, reverseWeight, statuses, game, sources, summarize, version} from './data.mjs';
import {positionGroups, positions, positionFor, positionLabel, positionOutcomes, positionSources} from './positions.mjs';
const defaults={my:'balanced-light',them:'',weight:'unknown',start:'seated',selected:[],myWeight:'',theirWeight:'',height:'',attributes:'',opponentStyle:'',moves:'',useMyGame:true,position:'',aGame:{},timelines:{},view:'matchup',entries:[]};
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
 state.view=legacy.view??state.view;
 archiveLegacyRounds(localStorage,legacy);
} catch { readable=false; }
try { state.view=sessionStorage.getItem(VIEW_KEY)||state.view; } catch {}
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
const views=['matchup','positions','flow','journal','settings'];
if(!Array.isArray(state.entries))state.entries=[];
if(!Array.isArray(state.selected))state.selected=[];
state.selected=state.selected.filter(k=>Object.hasOwn(cues,k));
if(state.view==='profile')state.view='settings';
if(!views.includes(state.view))state.view='matchup';
const findBuild=(id)=>builds.find(b=>b[0]===id)?.[1]||'Not sure yet';
const favorite=()=>String(state.moves||'').split(/[,\n]/).map(x=>x.trim()).filter(Boolean)[0];
if(!Object.hasOwn(starts,state.start))state.start='seated';
if(!positionFor(state.position))state.position=state.start;
state.aGame=sanitizeFavorites(state.aGame);state.timelines=sanitizeTimelines(state.timelines);
let timer, focusReturn, chosenNode=state.start, installPrompt, logPosition='', positionTrail=[], positionNode=state.position;
const positionOptions=id=>positionGroups.map(([group,label])=>`<optgroup label="${html(label)}">${positions.filter(p=>p.group===group).map(p=>`<option value="${p.id}"${selected(p.id===id)}>${html(positionLabel(p.id))}</option>`).join('')}</optgroup>`).join('');
function pickPosition(id){
 if(!positionFor(id))return;
 state.position=id;
 if(Object.hasOwn(starts,id))state.start=id;
 persist({position:state.position,start:state.start});
}
const positionPlan=(p)=>`<div class="layout plan-grid space"><article class="card plan-card"><span class="eyebrow">First objective</span><h3>${html(p.objective)}</h3></article><article class="card plan-card def"><span class="eyebrow">Watch for</span><h3>${html(p.risk)}</h3></article></div>`;
function notice(msg){const n=$('#notice');n.textContent=msg;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,4200);}
function persist(patch){try{writeSetup(localStorage,patch);return true;}catch{notice('Could not save to this device. Check browser storage and try again.');return false;}}
function goto(view,focus=true){if(!views.includes(view))return;state.view=view;try{sessionStorage.setItem(VIEW_KEY,view);}catch{}if(view==='journal')refreshRounds();render();if(focus)content.querySelector('h2')?.focus({preventScroll:true});}
function buildOptions(id){return '<option value="">Not sure yet</option>'+builds.map(([key,label])=>`<option value="${key}"${selected(key===id)}>${label}</option>`).join('');}
function options(obj,current){return Object.entries(obj).map(([id,v])=>`<option value="${id}"${selected(id===current)}>${html(Array.isArray(v)?v[0]:v)}</option>`).join('');}
function field(label,name,items,hint=''){return `<label class="input">${label}<select data-pick="${name}">${items}</select>${hint?'<span>'+hint+'</span>':''}</label>`;}
function weightText(){const a=Number(state.myWeight),b=Number(state.theirWeight);return a>0&&b>0?`<p class="small muted space">Entered weights: ${html(a)} lb vs. ${html(b)} lb · ${html(Math.round(Math.abs(a-b)*10)/10)} lb difference. The matchup uses your selection above.</p>`:'';}
function card(k){const c=cues[k];return `<article class="card cue-card ${k}"><span class="eyebrow">${c.number} / ${c.position} · ${c.status}</span><h3>${c.title}</h3><ul>${c.lines.map(l=>`<li>${l}</li>`).join('')}</ul></article>`;}
let editorPosition=state.position, flowStart=state.position, draft=null, restart=null;
const planStart=()=>state.view==='flow'?flowStart:state.position;
const fullPlanSteps=()=>state.timelines[planStart()]??[];
const activeRestart=()=>restart?.start===planStart()?restart:null;
const planSteps=()=>activeRestart()?fullPlanSteps().slice(0,restart.index):fullPlanSteps();
function restartAt(index){
 const steps=fullPlanSteps();
 if(!Number.isInteger(index)||index<0||index>=steps.length)return;
 restart={start:planStart(),index};draft=null;render();$('#turn-heading')?.focus();
}
const avatar=(side,label)=>`<span class="player ${side}"><svg class="avatar" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 6.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM7 25a9 7 0 0 1 18 0v1H7Z"/></svg><span>${label}</span></span>`;
function exchange(step,index){
 const reaction=savedResponse(step), finish=reaction.terminal, won=finish||step.responseId?.startsWith('success');
 return `<li class="timeline-turn archived-turn"><div class="turn-meta"><b>${index+1}</b> <span>${html(positionLabel(step.from))}</span></div>
 <div class="lanes exchange-lanes"><div class="move-bubble mine"><span class="eyebrow">You · ${finish?'submission':step.intent}</span><b>${html(step.label)}</b></div><div class="move-bubble ${won?'won':'theirs'}"><span class="eyebrow">${finish?'✓ Submission':won?'✓ Move worked':step.responseId?.startsWith('counter:')?'Opponent counter':'Outcome'}</span><b>${html(reaction.label)}</b></div></div>${finish?'':`<p class="turn-to small"><span aria-hidden="true">↓</span> ${reaction.to===step.from?'Stays at':'Next:'} <strong>${html(positionLabel(reaction.to))}</strong></p>`}</li>`;
}
function libraryMoves(id){
 return intentions.flatMap(intent=>(positionCatalog[id]?.[intent]??[]).map(([group,moves])=>({intent,group,moves})));
}
function timeline(w=null){
 const start=planStart(), steps=planSteps(), current=currentPosition(start,steps), full=fullPlanSteps(), rewinding=activeRestart();
 const pending=draft?.start===start&&draft.from===current?draft:null;
 const responses=pending?responseChoices(current,pending,state.selected):null;
 const responseButton=(r,success=false)=>`<button type="button" class="turn-button ${success?'success-button':''}" data-plan-reaction="${html(r.id)}">${html(r.label)}<small>→ ${r.to===current?'Stay at '+html(positionLabel(current)):html(positionLabel(r.to))}</small></button>`;
 const research=responses?.counters[0]?.source;
 const options=moveOptions(current,state.aGame), submissions=submissionOptions(current), finish=timelineFinish(steps);
 return `<section class="card timeline-panel"><div class="section-head"><div><span class="eyebrow">PLAN THE EXCHANGE</span><h2 id="timeline-heading" tabindex="-1">${state.view==='flow'?'Your positional A-game':'Matchup timeline'}</h2></div></div>
 <div class="lanes timeline-players"><div>${avatar('mine','You')}${w?`<span class="build-label">${html(findBuild(state.my))}</span>`:''}</div><div>${avatar('theirs','Opponent')}${w?`<span class="build-label">${html(findBuild(state.them))}</span>`:''}</div></div>
 <p class="timeline-caption small">${steps.length?`${steps.length} ${steps.length===1?'exchange':'exchanges'} saved on this device`:'Pick a move and plan what happens next.'}</p>
 ${full.length||pending?`<div class="timeline-controls">
 ${full.length?`<button class="soft" data-action="timeline-back"${steps.length===0?' disabled':''}>← Back one step</button>
 <label class="input">Restart from step<select data-restart-step><option value="">Choose an exchange…</option>${full.map((step,index)=>`<option value="${index}"${selected(rewinding?.index===index)}>${index+1}. ${html(positionLabel(step.from))}</option>`).join('')}</select></label>`:''}
 ${!full.length&&pending?'<button class="soft" data-action="timeline-cancel-move">Cancel move</button>':''}
 </div>`:''}
 ${rewinding?`<div class="restart-notice"><p role="status"><strong>Restarting at step ${rewinding.index+1}.</strong> Your original path stays saved until you choose a new outcome here.</p><button type="button" class="subtle" data-action="timeline-cancel-restart">Keep original path</button></div>`:''}
 <div class="timeline-track">
 ${steps.length?`<ol class="round-timeline" aria-label="Planned exchanges">${steps.map(exchange).join('')}</ol>`:''}
 ${finish?`<div class="timeline-turn timeline-finish" id="turn-heading" tabindex="-1"><span class="eyebrow">✓ SUBMISSION FINISH</span><h3>Timeline complete</h3><p class="small muted">${html(finish.label)} from ${html(positionLabel(finish.from))}. Go back to rehearse another branch.</p></div>`:`
 <div class="timeline-turn current-turn"><div id="turn-heading" tabindex="-1" class="turn-meta"><b>${steps.length+1}</b><span><span class="eyebrow">CURRENT POSITION</span>${html(positionLabel(current))}</span></div>
 ${steps.length>=MAX_EXCHANGES?'<p class="muted small">This plan has 30 exchanges. Undo a step to revise it.</p>':
 `<div class="lanes current-lanes"><div class="move-bubble mine"><h3>Your moves</h3><div class="turn-options">${options.map(move=>`<button type="button" class="turn-button" aria-pressed="${pending?.key===move.key}" data-plan-move="${move.key}"><small>${move.intent}${move.favorite?' · favorite':''}</small>${html(move.label)}</button>`).join('')}</div>
 <details class="move-library"${pending?.key==='library'?' open':''}><summary>Browse position moves</summary><label class="input">Choose a move<select data-library-move><option value="">Choose…</option>${libraryMoves(current).map(({intent,group,moves})=>`<optgroup label="${html(intent[0].toUpperCase()+intent.slice(1)+' · '+group)}">${moves.map(label=>`<option value="${html(intent+':'+label)}"${selected(pending?.key==='library'&&pending.intent===intent&&pending.label===label)}>${html(label)}</option>`).join('')}</optgroup>`).join('')}</select></label></details>
 ${submissions.length?`<details class="move-library submission-library"><summary>Submissions (${submissions.length})</summary><p class="muted small">Select a ruleset-appropriate finish to end this plan.</p><div class="turn-options">${submissions.map(item=>`<button type="button" class="turn-button success-button" data-plan-finish="${html(item.id)}">${html(item.label)}</button>`).join('')}</div></details>`:''}</div>
 <div class="move-bubble theirs outcomes-lane"><h3 id="reaction-heading" tabindex="-1">Opponent options</h3>${responses?
 `<p class="small muted">After <strong>${html(pending.label)}</strong></p>
 ${research?`<h4 class="counter-heading">Opponent counters</h4>${responses.reference?`<p class="small muted">Based on <strong>${html(responses.reference)}</strong></p>`:''}<div class="turn-options">${responses.counters.map(r=>responseButton(r)).join('')}</div><a class="small response-source" href="${html(research[1])}" target="_blank" rel="noopener noreferrer">${html(research[0])}</a>`:'<p class="small muted">No researched counters for this custom move.</p>'}
 <div class="success-branch"><h4>✓ Move successful</h4>
 ${responses.successes.length?`<div class="turn-options">${responses.successes.map(r=>responseButton(r,true)).join('')}</div>`:''}
 ${!responses.successes.length?`<label class="input">Choose where you landed<select data-success-landing><option value="">Choose a position…</option>${positionOptions('')}</select></label><button class="turn-button success-button" type="button" data-action="confirm-landing" disabled>Record successful landing</button>`:''}</div>
 <details class="response-outcomes"><summary>Other position outcomes</summary><div class="turn-options">${responseButton({id:'position:stay',label:'Stay in the current position',to:current})}${responses.outcomes.map(r=>responseButton(r)).join('')}</div></details>`:'<p class="small muted">Choose your move to see successful landings and possible counters.</p>'}</div></div>`}
 <button type="button" class="subtle space" data-edit-plan="${current}">Edit favorites for this position</button></div>`}</div></section>`;
}
function storeTimeline(start,steps,expected=null){
 let latest=state.timelines;
 try{const saved=readSetup(localStorage,SETUP_KEY);if(Object.hasOwn(saved,'timelines'))latest=sanitizeTimelines(saved.timelines);}
 catch{if(expected){notice('Could not read the saved plan. No exchanges were replaced.');return false;}}
 if(expected&&JSON.stringify(latest[start]??[])!==JSON.stringify(expected)){
  state.timelines=latest;restart=null;draft=null;render();$('#turn-heading')?.focus();notice('The plan changed in another window. Choose a restart point again.');return false;
 }
 const timelines={...latest,[start]:steps};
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
 const suggested=positionMoves(id)[intent];
 const sourced=positionCatalog[id]?.[intent]??[];
 const personal=String(state.moves||'').split(/[,\n]/).map(cleanMove).filter(Boolean);
 const groups=[['Starter option',[suggested]],...sourced,['From My Game',personal]];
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
 <div class="editor-preview"><span class="eyebrow" data-preview-kind="${intent}">${saved?'Favorite':'Suggested'}</span><b data-preview-value="${intent}">${html(saved||suggested)}</b></div></section>`;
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
 const m=match(state.my,state.them), w=weights[state.weight]??weights.unknown;
 const p=positionFor(state.position);
 const fallback={seated:'Start with a familiar seated entry and see how they react.',top:'Keep a familiar top-half pass; settle before looking for the next control.',bottom:'Retain a usable bottom guard before forcing a sweep.',side:'Settle side control, then choose a transition that is actually open.'}[state.start]??'Start with a familiar entry.';
 const step=(num,title,body)=>`<div class="setup-stage"><span class="setup-num" aria-hidden="true">${num}</span><div><h3>${title}</h3>${body}</div></div>`;
 return `<section class="card matchup-setup"><div class="section-head"><div><span class="eyebrow">MATCHUP BUILDER</span><h2 tabindex="-1">Set the matchup</h2></div><button class="subtle" data-action="swap" ${state.my===state.them&&state.weight==='unknown'&&!state.myWeight&&!state.theirWeight?'disabled':''}>⇄ Swap sides</button></div>
 ${step(1,'Who’s on the mat?',`<div class="layout setup-builds"><label class="setup-player mine">${avatar('mine','You')}<span class="input"><select aria-label="Your build" data-pick="my">${buildOptions(state.my)}</select></span></label><label class="setup-player theirs">${avatar('theirs','Opponent')}<span class="input"><select aria-label="Their build" data-pick="them">${buildOptions(state.them)}</select></span></label></div>`)}
 ${step(2,'What’s the size difference?',`${field('Relative weight','weight',options(weights,state.weight))}${weightText()}
 <details id="matchup-details" class="setup-details"><summary>Optional · Exact weights and opponent notes</summary><div class="layout"><label class="input">My weight (lb)<input data-input="myWeight" type="number" inputmode="decimal" min="1" max="999" step=".1" value="${html(state.myWeight)}"></label><label class="input">Their weight (lb)<input data-input="theirWeight" type="number" inputmode="decimal" min="1" max="999" step=".1" value="${html(state.theirWeight)}"></label></div><button type="button" class="soft space" data-action="apply-weight">Use entered weights</button><label class="input space">Observed attributes<input data-input="opponentStyle" maxlength="120" placeholder="e.g., flexible hips, strong frames" value="${html(state.opponentStyle)}"></label></details>`)}
 ${step(3,'Where do you start?',`${field('Starting position','position',positionOptions(p.id))}<button type="button" class="primary setup-next" data-action="jump-timeline">Go to timeline ↓</button>`)}
 </section>
 ${timeline(w)}
 ${positionPlan(p)}
 <section class="card cue-card"><span class="eyebrow">Mat Card · ${html(positionLabel(p.id))}</span><h3>Try this in positional sparring</h3><p class="muted space">${html(p.drill)}</p><p class="small"><b>${html(w[0])}:</b> ${html(w[1])} Treat this as a training emphasis, not a reason to override the position in front of you.</p><div class="actions"><button class="primary" data-view="positions">Open position flow ›</button><button class="soft" data-position-log="${p.id}">Log this position</button></div></section>
 <details class="card"><summary>Build-based scouting ideas</summary><p class="muted small">Use these as general matchup ideas, not instructions for the selected position.</p><p><b>Offense:</b> ${html(m?.offense??fallback)}.</p><p><b>Defense:</b> ${html(m?.defense??'Protect your frames and inside position before you commit')}.</p>${state.attributes?`<p class="muted small">Your strengths: ${html(state.attributes)}</p>`:''}</details>
 <section class="card"><h2>What they actually do</h2><p class="muted small space">Observed reactions take priority over the build. Choose one, both, or neither.</p><div class="chips">${Object.entries(cues).map(([k,c])=>`<button class="toggle" data-cue="${k}" aria-pressed="${state.selected.includes(k)}">${c.label}</button>`).join('')}<button class="toggle" data-action="no-cues" aria-pressed="${!state.selected.length}">Not sure yet</button></div>${state.opponentStyle?`<p class="muted small space">Your read: ${html(state.opponentStyle)}</p>`:''}</section>
 ${state.selected.length?Object.keys(cues).filter(k=>state.selected.includes(k)).map(card).join(''):`<article class="card cue-card"><span class="eyebrow">A-game Mat Card · ${html(starts[state.start]??starts.seated)}</span><h3>${state.useMyGame?'Start with your A-game':'Start with a familiar entry'}</h3><p class="muted space">${state.useMyGame?html(game.find(n=>n.id===state.start)?.note??game[0].note):html(fallback)}</p>${favorite()?`<p class="small">Move to try when the opening fits: ${html(favorite())}</p>`:''}</article>`}
 <div class="actions"><button class="subtle" data-view="flow">Open A-game flow ›</button><button class="primary" data-action="log">Log a round</button></div>
 <p class="muted small">Coach-informed starting hypotheses, not guarantees by body type. Train with your coach and use ruleset-appropriate techniques.</p>`;
}
function positionLibrary(){
 const p=positionFor(positionNode);
 return `<section class="card"><span class="eyebrow">No-gi · positional sparring</span><h2 tabindex="-1">Starting positions</h2><p class="muted space">Pick where you are and which side you’re on. Follow what actually happens in the exchange.</p><div class="space">${field('Starting position','position',positionOptions(p.id))}</div></section>
 <section class="card cue-card"><div class="section-head"><div><span class="eyebrow">${html(p.perspective)}</span><h2 id="position-title" tabindex="-1">${html(p.title)}</h2></div>${positionTrail.length?'<button class="subtle" data-action="position-back">← Back</button>':''}</div><h3>Where did you end up?</h3><div class="routes">${p.routes.map(([cue,to])=>`<button class="route" data-position-route="${to}">${html(cue)} <span class="route-target">→ ${html(positionLabel(to))}</span></button>`).join('')}</div></section>
 ${positionPlan(p)}
 <section class="card"><h3>Positional round</h3><p class="muted space">${html(p.drill)}</p><div class="actions"><button class="primary" data-position-log="${p.id}">Log this position</button><button class="soft" data-view="flow">Open A-game flow ›</button></div></section>
 <details class="card"><summary>Position references and scope</summary><p class="muted">These are original no-gi sparring prompts. The references help define the positions; they do not endorse specific branches. Agree on the drill and legal techniques with your coach, and respect every tap immediately.</p><ul class="detail-list">${positionSources.map(([name,url])=>`<li><a href="${url}" target="_blank" rel="noopener noreferrer">${html(name)}</a></li>`).join('')}</ul></details>`;
}
function flow(){
 const active=game.find(n=>n.id===chosenNode)??game[0];
 return `<section class="card"><span class="eyebrow">No-gi · interactive playbook</span><h2 tabindex="-1">A-game flow</h2><p class="muted space">Pick a starting position to rehearse your saved offense and defense. A plan from the same position is available on the Matchup tab, too.</p><div class="space">${field('A-game starting position','flowStart',positionOptions(flowStart))}</div></section>
 ${timeline()}
 <section class="card"><h2>Original A-game playbook</h2><p class="muted space">The seated, lockdown, weave-pass, and scarf-hold example is still here.</p><div class="chips">${Object.entries(starts).map(([k,label])=>`<button class="toggle" aria-pressed="${active.id===k}" data-node="${k}">${label}</button>`).join('')}</div></section>
 <section class="card cue-card"><span class="eyebrow">Current position</span><h2 id="node-title" tabindex="-1">${active.title}</h2><p class="muted space">${active.note}</p><div class="routes">${active.routes.map(([label,id])=>`<button class="route" data-node="${id}">${label} → ${game.find(x=>x.id===id)?.title}</button>`).join('')}</div></section>
 <details class="card"><summary>See all positions and branches</summary><div class="flow">${game.map(n=>`<div class="hr"><h3>${n.title}</h3><p class="muted small">${n.note}</p><ul class="small detail-list">${n.routes.map(([label,id])=>`<li>${label} → ${game.find(x=>x.id===id)?.title}</li>`).join('')}</ul></div>`).join('')}</div></details>`;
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
function settings(){
 return `<section class="card"><span class="eyebrow">Counterweight</span><h2 tabindex="-1">Settings</h2><p class="muted space">App version <strong id="app-version">${html(version)}</strong></p><div class="actions"><button class="soft" type="button" data-action="update-app"${checkingUpdate?' disabled':''}>Check for updates</button><button class="subtle" type="button" data-action="jump-agame">Go to My A-game ↓</button></div><p id="update-status" class="muted small" role="status" aria-live="polite">${html(updateStatus)}</p></section>
 <section class="card"><h2>My Game</h2><p class="muted space">Personalize your card. Details are stored only in this browser.</p><div class="layout space">${heightFields()}<label class="input">Weight (lb)<input data-input="myWeight" type="number" min="1" max="999" step=".1" value="${html(state.myWeight)}"></label></div><label class="input space">Physical attributes and strengths<textarea data-input="attributes" maxlength="300" rows="2" placeholder="e.g., strong hand fighting and head position">${html(state.attributes)}</textarea></label><label class="input space">Favorite moves<textarea data-input="moves" maxlength="500" rows="2" placeholder="e.g., weave pass, scarf hold, half butterfly">${html(state.moves)}</textarea><span>The first move is surfaced as a reminder on your default Mat Card.</span></label><label class="label-inline space"><input id="useMyGame" type="checkbox"${checked(state.useMyGame)}> Use the seated / lockdown example game on my default card</label></section>
 ${aGameEditor()}
 <section class="card"><h3>Keep a backup</h3><p class="muted space">Export the matchup, your profile, and rounds before clearing browser data. Import appends rounds and restores your saved setup.</p><div class="actions"><button class="soft" data-action="export">Export JSON</button><button class="soft" data-action="import">Import JSON</button><input type="file" id="importfile" accept=".json,application/json" hidden></div></section>
 <details class="card"><summary>Sources and scope</summary><p class="muted">The 36 no-gi plans are practical starting hypotheses synthesized from these coaches’ instructionals. The sources do not establish a winning plan by body type.</p><ul class="detail-list">${sources.map(([coach,name,desc,url])=>`<li><a href="${url}" target="_blank" rel="noopener noreferrer">${coach}: ${name}</a><br><span class="muted small">${desc}</span></li>`).join('')}</ul></details>`;
}
function render(){const wasOpen=$('#matchup-details')?.open;document.querySelectorAll('.tabs [data-view], .settings-gear').forEach(b=>{if(b.dataset.view===state.view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});content.innerHTML=({matchup,positions:positionLibrary,flow,journal,settings}[state.view])();if(wasOpen&&$('#matchup-details'))$('#matchup-details').open=true;}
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
function commitReaction(chosen){
 const start=planStart(), steps=planSteps();
 if(draft?.start!==start||timelineFinish(steps)||steps.length>=MAX_EXCHANGES||draft.from!==currentPosition(start,steps))return;
 const choices=responseChoices(draft.from,draft,state.selected);
 const step={from:draft.from,label:draft.label,intent:draft.intent,responseId:chosen};
 const manual=chosen.startsWith('success-manual:')&&!choices.successes.length&&savedResponse(step);
 const valid=chosen==='position:stay'||manual||[...choices.successes,...choices.counters,...choices.outcomes].some(x=>x.id===chosen);
 if(valid&&storeTimeline(start,[...steps,step],activeRestart()?fullPlanSteps():null)){restart=null;draft=null;render();$('#turn-heading')?.focus();}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.view){if(b.dataset.view==='flow'&&state.view!=='flow'){chosenNode=state.start;if(state.view==='matchup'||state.view==='positions')flowStart=state.position;}if(b.dataset.view==='positions'&&state.view!=='positions'){positionNode=state.position;positionTrail=[];}goto(b.dataset.view);return;}
 if(b.dataset.editPlan&&positionFor(b.dataset.editPlan)){editorPosition=b.dataset.editPlan;goto('settings',false);$('#editor-heading')?.focus();return;}
 if(b.dataset.planFinish){
  const start=planStart(), steps=planSteps(), from=currentPosition(start,steps);
  const choice=submissionOptions(from).find(x=>x.id===b.dataset.planFinish);
  if(choice&&!timelineFinish(steps)&&steps.length<MAX_EXCHANGES){
   const step={from,label:choice.label,intent:'offense',responseId:choice.id};
   if(storeTimeline(start,[...steps,step],activeRestart()?fullPlanSteps():null)){restart=null;draft=null;render();$('#turn-heading')?.focus();}
  }
  return;
 }
 if(b.dataset.planMove&&!timelineFinish(planSteps())&&planSteps().length<MAX_EXCHANGES){const start=planStart(),from=currentPosition(start,planSteps()),move=moveOptions(from,state.aGame).find(x=>x.key===b.dataset.planMove);if(move){draft={...move,start,from};render();$('#reaction-heading')?.focus();}return;}
 if(b.dataset.planReaction!==undefined){commitReaction(b.dataset.planReaction);return;}
 if(b.dataset.positionLog){openPositionLog(b.dataset.positionLog);return;}
 if(b.dataset.positionRoute){positionTrail.push(positionNode);positionNode=b.dataset.positionRoute;render();$('#position-title')?.focus();return;}
 if(b.dataset.node){chosenNode=b.dataset.node;render();$('#node-title')?.focus();return;}
 if(b.dataset.cue){const k=b.dataset.cue;update('selected',state.selected.includes(k)?state.selected.filter(x=>x!==k):[...state.selected,k]);refreshFocus('[data-cue="'+k+'"]');return;}
 switch(b.dataset.action){
 case 'jump-timeline':$('#timeline-heading')?.focus();break;
 case 'confirm-landing':{const to=$('[data-success-landing]')?.value;if(positionFor(to))commitReaction('success-manual:'+to);break;}
 case 'jump-agame':$('#editor-heading')?.focus();break;
 case 'editor-flow':{
  if($('#agame-form')?.dataset.dirty==='true'){
   $('#editor-status').textContent='Save your changes before opening the flow.';
   $('#agame-form').querySelector('[type=submit]')?.focus();
   break;
  }
  flowStart=editorPosition;draft=null;goto('flow',false);$('#timeline-heading')?.focus();break;
 }
 case 'timeline-back':restartAt(planSteps().length-1);break;
 case 'timeline-cancel-move':draft=null;render();$('#turn-heading')?.focus();break;
 case 'timeline-cancel-restart':restart=null;draft=null;render();$('#turn-heading')?.focus();break;
 case 'position-back':{const previous=positionTrail.pop();if(previous){positionNode=previous;render();$('#position-title')?.focus();}break;}
 case 'swap':{[state.my,state.them]=[state.them,state.my];[state.myWeight,state.theirWeight]=[state.theirWeight,state.myWeight];state.weight=reverseWeight[state.weight]??'unknown';state.selected=[];state.opponentStyle='';const {my,them,myWeight,theirWeight,weight,selected,opponentStyle}=state;persist({my,them,myWeight,theirWeight,weight,selected,opponentStyle});refreshFocus('[data-action=swap]');notice('Sides swapped; choose cues for the new opponent.');break;}
 case 'no-cues': update('selected',[]);refreshFocus('[data-action=no-cues]');break;
 case 'apply-weight':{const a=Number(state.myWeight),b=Number(state.theirWeight);if(a<1||a>999||b<1||b>999){notice('Enter both weights from 1 to 999 lb.');return;}update('weight',Math.abs(a-b)<=5?'same':a>b?'heavier':'lighter');refreshFocus('[data-pick=weight]');notice('Applied relative weight. Within 5 lb counts as about the same.');break;}
 case 'log':openLog();break;
 case 'update-app':void updateApp();break;
 case 'export':{
  try{
   const {backup,unreadable}=backupSnapshot(localStorage,defaults,version,state.view);
   const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
   const a=document.createElement('a');a.href=url;a.download='counterweight-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   if(unreadable)notice('Some saved rounds could not be read. Keep your older backup too.');
  }catch{notice('Could not read your saved settings. No backup was exported.');}
  break;
 }
 case 'import':$('#importfile').click();break;
 }
});
content.addEventListener('change',async e=>{
 const t=e.target, k=t.dataset.pick;
 if(t.matches('[data-restart-step]')){if(t.value!=='')restartAt(Number(t.value));return;}
 if(t.matches('[data-success-landing]')){const b=$('[data-action="confirm-landing"]');if(b)b.disabled=!positionFor(t.value);return;}
 if(t.matches('[data-library-move]')){
  const start=planStart(),from=currentPosition(start,planSteps());
  const group=libraryMoves(from).find(({intent,moves})=>moves.some(label=>t.value===intent+':'+label));
  if(group){draft={key:'library',label:t.value.slice(group.intent.length+1),intent:group.intent,start,from};render();$('#reaction-heading')?.focus();}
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
 if(k){if(k==='position'){draft=null;restart=null;positionTrail=[];pickPosition(t.value);positionNode=state.position;}else update(k,t.value);refreshFocus('[data-pick="'+k+'"]');return;}
 if(t.id==='useMyGame'){update('useMyGame',t.checked);return;}
 if(t.id==='importfile'){
  const f=t.files?.[0];if(!f)return;
  try{
   if(f.size>5*1024*1024)throw Error();
   const data=JSON.parse(await f.text());if(data?.format!=='counterweight'||!Array.isArray(data.entries))throw Error();
   if(!refreshRounds())return;
   const next={}, imported=[];const known=new Set(state.entries.map(x=>x.id));
   for(const x of data.entries){
    if(!x||typeof x.id!=='string'||x.id.length>120||known.has(x.id)||!Number.isFinite(Date.parse(x.at)))continue;
    if(positionFor(x.position)&&Object.hasOwn(positionOutcomes,x.positionResult)){
     imported.push({id:x.id,at:x.at,position:x.position,positionResult:x.positionResult,my:ids.includes(x.my)?x.my:'',them:ids.includes(x.them)?x.them:'',weight:Object.hasOwn(weights,x.weight)?x.weight:'unknown',version:typeof x.version==='string'?x.version.slice(0,20):'unknown'});known.add(x.id);continue;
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
   if(typeof data.useMyGame==='boolean')next.useMyGame=data.useMyGame;
   try {appendRounds(localStorage,imported);}catch{notice('Not enough browser storage to import these rounds. Existing data is unchanged.');return;}
   if(!persist(next)){
    refreshRounds();
    if(imported.length)notice('Rounds imported, but the saved setup could not be restored.');
    return;
   }
   Object.assign(state,next);draft=null;restart=null;refreshRounds();positionNode=state.position;positionTrail=[];render();notice('Backup imported. Duplicate rounds were skipped.');
  }catch{notice('That file is not a valid Counterweight backup.');}finally{t.value='';}
 }
});
content.addEventListener('submit',e=>{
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
 const aGame=sanitizeFavorites({...latest,[editorPosition]:patch});
 if(!persist({aGame}))return;
 state.aGame=aGame;draft=null;savedEditorPosition=editorPosition;render();$('#editor-status')?.scrollIntoView({block:'nearest'});$('#agame-form [type=submit]')?.focus({preventScroll:true});
});
function previewFavorite(form,intent){
 const option=form.elements[intent].value;
 const custom=option==='__custom';
 const value=custom?cleanMove(form.elements[intent+'Custom'].value):option.slice(5);
 const picker=form.querySelector('[data-reference-picker="'+intent+'"]');
 const show=!!option&&!defenseReference(editorPosition,value);
 picker.hidden=!show;
 form.elements[intent+'Reference'].disabled=!show;
 form.querySelector('[data-preview-kind="'+intent+'"]').textContent=option?'Your pick':'Suggested';
 form.querySelector('[data-preview-value="'+intent+'"]').textContent=value||(custom?'Enter a move name':positionMoves(editorPosition)[intent]);
 form.dataset.dirty='true';
 $('#editor-status').textContent='Unsaved changes.';
 savedEditorPosition='';
}
content.addEventListener('input',e=>{
 const t=e.target;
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
render();connection();if(!readable)notice('Saved data could not be read. Export or re-import your backup if you have one.');
