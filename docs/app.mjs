import {LEGACY_KEY,SETUP_KEY,VIEW_KEY,ROUND_PREFIX,readSetup,writeSetup,readRounds,appendRounds,archiveLegacyRounds} from './storage.mjs';
import {checkForAppUpdate} from './updates.mjs';
import {builds, weights, starts, cues, match, reverseWeight, statuses, game, sources, summarize, version} from './data.mjs';
import {positionGroups, positions, positionFor, positionLabel, positionOutcomes, positionSources} from './positions.mjs';
const defaults={my:'balanced-light',them:'',weight:'unknown',start:'seated',selected:[],myWeight:'',theirWeight:'',attributes:'',opponentStyle:'',moves:'',useMyGame:true,position:'',view:'matchup',entries:[]};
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
function matchup(){
 const m=match(state.my,state.them), w=weights[state.weight]??weights.unknown;
 const p=positionFor(state.position);
 const fallback={seated:'Start with a familiar seated entry and see how they react.',top:'Keep a familiar top-half pass; settle before looking for the next control.',bottom:'Retain a usable bottom guard before forcing a sweep.',side:'Settle side control, then choose a transition that is actually open.'}[state.start]??'Start with a familiar entry.';
 return `<section class="card"><div class="section-head"><h2 tabindex="-1">Set the matchup</h2><button class="soft" data-action="swap" ${state.my===state.them&&state.weight==='unknown'&&!state.myWeight&&!state.theirWeight?'disabled':''}>⇄ Swap sides</button></div>
 <div class="layout setup">${field('My build','my',buildOptions(state.my))}${field('Opponent’s build','them',buildOptions(state.them))}</div>
 <div class="layout setup position-setup space">${field('Relative weight','weight',options(weights,state.weight))}${field('Starting position','position',positionOptions(p.id))}</div>${weightText()}
 <details class="space"><summary>Optional weights and opponent notes</summary><div class="layout"><label class="input">My weight (lb)<input data-input="myWeight" type="number" inputmode="decimal" min="1" max="999" step=".1" value="${html(state.myWeight)}"></label><label class="input">Their weight (lb)<input data-input="theirWeight" type="number" inputmode="decimal" min="1" max="999" step=".1" value="${html(state.theirWeight)}"></label></div><label class="input space">Observed attributes<input data-input="opponentStyle" maxlength="120" placeholder="e.g., flexible hips, strong frames" value="${html(state.opponentStyle)}"></label><button type="button" class="soft space" data-action="apply-weight">Use entered weights</button></details>
 </section>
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
 return `<section class="card"><span class="eyebrow">No-gi · interactive playbook</span><h2 tabindex="-1">A-game flow</h2><p class="muted space">Pick an A-game starting point or follow a reaction to the next node. The same side-control card serves both your pass and sweep routes.</p><div class="chips">${Object.entries(starts).map(([k,label])=>`<button class="toggle" aria-pressed="${active.id===k}" data-node="${k}">${label}</button>`).join('')}</div></section>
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
function settings(){
 return `<section class="card"><span class="eyebrow">Counterweight</span><h2 tabindex="-1">Settings</h2><p class="muted space">App version <strong id="app-version">${html(version)}</strong></p><div class="actions"><button class="soft" type="button" data-action="update-app"${checkingUpdate?' disabled':''}>Check for updates</button></div><p id="update-status" class="muted small" role="status" aria-live="polite">${html(updateStatus)}</p></section>
 <section class="card"><h2>My Game</h2><p class="muted space">Personalize your card. Details are stored only in this browser.</p><div class="layout space"><label class="input">Height<input data-input="height" maxlength="28" placeholder="e.g., 5 ft 7 in" value="${html(state.height)}"></label><label class="input">Weight (lb)<input data-input="myWeight" type="number" min="1" max="999" step=".1" value="${html(state.myWeight)}"></label></div><label class="input space">Physical attributes and strengths<textarea data-input="attributes" maxlength="300" rows="2" placeholder="e.g., strong hand fighting and head position">${html(state.attributes)}</textarea></label><label class="input space">Favorite moves<textarea data-input="moves" maxlength="500" rows="2" placeholder="e.g., weave pass, scarf hold, half butterfly">${html(state.moves)}</textarea><span>The first move is surfaced as a reminder on your default Mat Card.</span></label><label class="label-inline space"><input id="useMyGame" type="checkbox"${checked(state.useMyGame)}> Use the seated / lockdown example game on my default card</label></section>
 <section class="card"><h3>Keep a backup</h3><p class="muted space">Export the matchup, your profile, and rounds before clearing browser data. Import appends rounds and restores your saved setup.</p><div class="actions"><button class="soft" data-action="export">Export JSON</button><button class="soft" data-action="import">Import JSON</button><input type="file" id="importfile" accept=".json,application/json" hidden></div></section>
 <details class="card"><summary>Sources and scope</summary><p class="muted">The 36 no-gi plans are practical starting hypotheses synthesized from these coaches’ instructionals. The sources do not establish a winning plan by body type.</p><ul class="detail-list">${sources.map(([coach,name,desc,url])=>`<li><a href="${url}" target="_blank" rel="noopener noreferrer">${coach}: ${name}</a><br><span class="muted small">${desc}</span></li>`).join('')}</ul></details>`;
}
function render(){document.querySelectorAll('nav [data-view]').forEach(b=>{if(b.dataset.view===state.view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});content.innerHTML=({matchup,positions:positionLibrary,flow,journal,settings}[state.view])();}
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
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.view){if(b.dataset.view==='flow'&&state.view!=='flow')chosenNode=state.start;if(b.dataset.view==='positions'&&state.view!=='positions'){positionNode=state.position;positionTrail=[];}goto(b.dataset.view);return;}
 if(b.dataset.positionLog){openPositionLog(b.dataset.positionLog);return;}
 if(b.dataset.positionRoute){positionTrail.push(positionNode);positionNode=b.dataset.positionRoute;render();$('#position-title')?.focus();return;}
 if(b.dataset.node){chosenNode=b.dataset.node;render();$('#node-title')?.focus();return;}
 if(b.dataset.cue){const k=b.dataset.cue;update('selected',state.selected.includes(k)?state.selected.filter(x=>x!==k):[...state.selected,k]);refreshFocus('[data-cue="'+k+'"]');return;}
 switch(b.dataset.action){
 case 'position-back':{const previous=positionTrail.pop();if(previous){positionNode=previous;render();$('#position-title')?.focus();}break;}
 case 'swap':{[state.my,state.them]=[state.them,state.my];[state.myWeight,state.theirWeight]=[state.theirWeight,state.myWeight];state.weight=reverseWeight[state.weight]??'unknown';state.selected=[];state.opponentStyle='';const {my,them,myWeight,theirWeight,weight,selected,opponentStyle}=state;persist({my,them,myWeight,theirWeight,weight,selected,opponentStyle});refreshFocus('[data-action=swap]');notice('Sides swapped; choose cues for the new opponent.');break;}
 case 'no-cues': update('selected',[]);refreshFocus('[data-action=no-cues]');break;
 case 'apply-weight':{const a=Number(state.myWeight),b=Number(state.theirWeight);if(a<1||a>999||b<1||b>999){notice('Enter both weights from 1 to 999 lb.');return;}update('weight',Math.abs(a-b)<=5?'same':a>b?'heavier':'lighter');refreshFocus('[data-pick=weight]');notice('Applied relative weight. Within 5 lb counts as about the same.');break;}
 case 'log':openLog();break;
 case 'update-app':void updateApp();break;
 case 'export':{if(!refreshRounds())break;const url=URL.createObjectURL(new Blob([JSON.stringify({format:'counterweight',version,...state},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='counterweight-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break;}
 case 'import':$('#importfile').click();break;
 }
});
content.addEventListener('change',async e=>{
 const t=e.target, k=t.dataset.pick;
 if(k){if(k==='position'){positionTrail=[];pickPosition(t.value);positionNode=state.position;}else update(k,t.value);refreshFocus('[data-pick="'+k+'"]');return;}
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
   if(typeof data.useMyGame==='boolean')next.useMyGame=data.useMyGame;
   try {appendRounds(localStorage,imported);}catch{notice('Not enough browser storage to import these rounds. Existing data is unchanged.');return;}
   if(!persist(next)){
    refreshRounds();
    if(imported.length)notice('Rounds imported, but the saved setup could not be restored.');
    return;
   }
   Object.assign(state,next);refreshRounds();positionNode=state.position;positionTrail=[];render();notice('Backup imported. Duplicate rounds were skipped.');
  }catch{notice('That file is not a valid Counterweight backup.');}finally{t.value='';}
 }
});
content.addEventListener('input',e=>{const t=e.target;if(t.dataset.input)update(t.dataset.input,t.value);});
function connection(){const connected=navigator.onLine;$('#connection').textContent=connected?'No-gi':'No-gi · Offline';}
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
