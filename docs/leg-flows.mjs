// Sport-planning vocabulary and original reaction scenarios. The linked syllabi
// support the positional connections, not claims that a reaction is inevitable.
export const legSources={
 legDanaher:['John Danaher · Leglocks: Enter the System','https://bjjfanatics.com/products/leglocks-enter-the-system-by-john-danaher'],
 legJones:['Craig Jones · Down Under Leg Attacks','https://bjjfanatics.com/products/down-under-leg-attacks-by-craig-jones'],
 legK:['Lachlan Giles · Shallow K-Guard','https://submeta.io/@lachlangiles/courses/shallow-k-guard'],
 legSLX:['Lachlan Giles · Single Leg X and Butterfly Ashi','https://submeta.io/@lachlangiles/courses/single-leg-x-and-butterfly-ashi'],
 legPass:['Lachlan Giles · Passing Single X, X, Butterfly Ashi','https://submeta.io/@lachlangiles/courses/passing-single-x--x--butterfly-ashi'],
 legOutside:['Lachlan Giles · Outside Ashi','https://submeta.io/@lachlangiles/courses/outside-ashi'],
 legInside:['Lachlan Giles · Inside Ashi','https://submeta.io/watch/i52cNNj17G-SX8GN4ExlCA'],
 legFifty:['Lachlan Giles · 50/50 and 90/10 Seated','https://submeta.io/@lachlangiles/courses/50-50-and-90-10-seated'],
 legFiftyTop:['Lachlan Giles · 50/50 Top','https://submeta.io/@lachlangiles/courses/50-50-top'],
 legLive:['Lachlan Giles · Heel Hooks Live','https://submeta.io/watch/wAhav6EXA9-ndASt_dc8LQ'],
};
export const legRules=[
 ['IBJJF · Rules and technical fouls','https://ibjjf.com/books-videos/'],
 ['ADCC · Rules and divisions','https://adcombat.com/adcc-rules-regulations/'],
];
export const legSafety='Coach-supervised sport planning only. Agree on the rules and intensity first. If a submission grip is secured, stop and reset the drill; release immediately on any tap. Never force a rotation with a trapped knee.';
const pair=(label,to)=>({label,to});
const move=(key,intent,label,to,success,a,b)=>({key,intent,label,success:pair(success,to),counters:[a,b]});

// One primary change, one contrasting change, and separate defensive
// checkpoints per family. "Guard" and grounded straight ashi intentionally
// differ; the legacy X-guard and ashi IDs stay unchanged for saved plans.
const families=[
 {id:'kguard',title:'K-guard',roles:['Guard player','Passing'],refs:['legK','legLive'],
  cue:'Their near leg stays available and you still have an angle.', altCue:'They square up but leave standing space for X-guard.', defenseCue:'They follow your angle or start coming behind the leg line.',
  primary:['Connect to backside 50/50','backside-attack','They close the backside lane but leave X-guard available.','x-bottom','They flatten the angle and pressure you back to open guard.','open-bottom'],
  alternate:['Switch to X-guard','x-bottom','They back away and you return to seated guard.','seated','They pin the inside connection and you keep open guard.','open-bottom'],
  defend:['Square up and recover top open guard','open-top','They reach backside 50/50 before you can square up.','backside-defend','They redirect underneath into single-leg X.','slx-defend'],
  finish:[]},
 {id:'slx',title:'Single-leg X',roles:['Guard player','Passing'],refs:['legSLX','legPass'],
  cue:'They post or their weight drops back enough for a sweep.',altCue:'They stay upright and you can retain the leg connection.',defenseCue:'The guard player brings your weight forward or makes you post.',
  primary:['Sweep and settle on top','open-top','They post and keep enough balance to stay in single-leg X.',null,'They back their leg out and you retain open guard.','open-bottom'],
  alternate:['Settle grounded straight ashi','straight-attack','They remain standing and the exchange stays in single-leg X.',null,'They peel the inside connection and both return to open guard.','open-bottom'],
  defend:['Clear the hooks to top open guard','open-top','They off-balance you and you land in bottom open guard.','open-bottom','They follow the retreat and settle grounded straight ashi.','straight-defend'],
  finish:['straightAnkle']},
 {id:'straight',title:'Straight ashi',roles:['Controlling','Defending'],refs:['legDanaher','legSLX'],
  cue:'They keep close contact while the knee line is retained.',altCue:'Their heel is hidden and a safe top route opens.',defenseCue:'They can still track your leg as you try to regain space.',
  primary:['Switch to butterfly ashi','butterflyashi-attack','They keep their weight close and the original ashi holds.',null,'They free the knee and you recover open guard.','open-bottom'],
  alternate:['Come on top after the off-balance','open-top','They post and keep the exchange seated.',null,'They clear both legs and stand away.','standing'],
  defend:['Clear to a balanced open-guard stance','open-top','They switch the leg connection to butterfly ashi.','butterflyashi-defend','They stay attached and deny the clearance.',null],
  finish:['straightAnkle','outsideHeel']},
 {id:'butterflyashi',title:'Butterfly ashi',roles:['Controlling','Defending'],refs:['legSLX','legPass'],
  cue:'The butterfly connection stays in and you can off-balance them.',altCue:'They stand back up while you retain the original guard-side connection.',defenseCue:'They keep an inside hook or follow you as you square up.',
  primary:['Use the off-balance to come on top','open-top','They post and retain the entanglement.',null,'They clear the hook and you reset to open guard.','open-bottom'],
  alternate:['Recover single-leg X','slx-attack','They stay grounded and butterfly ashi holds.',null,'They clear both contacts as they back away.','open-bottom'],
  defend:['Recover top position once the hook clears','open-top','They follow your rise and re-establish single-leg X.','slx-defend','They off-balance you and come up.','open-bottom'],
  finish:['straightAnkle']},
 {id:'outside',title:'Outside ashi',roles:['Controlling','Defending'],refs:['legOutside','legJones'],
  cue:'They square back in and the cross-ashi connection is available.',altCue:'They deny the saddle lane but the mutual 50/50 position opens.',defenseCue:'They try to follow the leg line as you square up for a pass.',
  primary:['Switch outside ashi to saddle','saddle-attack','They keep their far leg away and outside ashi holds.',null,'They clear the knee and you both separate.','standing'],
  alternate:['Switch outside ashi to seated 50/50','fifty-attack','They keep the original alignment and block the switch.',null,'They clear both legs and restore open guard.','open-top'],
  defend:['Clear and settle in top open guard','open-top','They follow into saddle before the leg clears.','saddle-defend','They keep the leg entanglement and check your pass.',null],
  finish:['outsideHeel','straightAnkle']},
 {id:'inside',title:'Inside ashi',roles:['Controlling','Defending'],refs:['legInside','legLive'],
  cue:'They deny the current angle but you still have a clean outside connection.',altCue:'They start escaping the knee line and the top route is open.',defenseCue:'They follow your knee line or switch to outside ashi.',
  primary:['Switch inside ashi to outside ashi','outside-attack','They check the change of angle and you retain inside ashi.',null,'They clear the knee line and you retain open guard.','open-bottom'],
  alternate:['Release the entanglement and come on top','open-top','They re-square while the original entanglement stays in place.',null,'They disengage completely before you can come up.','standing'],
  defend:['Clear the knee line and recover top open guard','open-top','They follow your retreat with an outside ashi switch.','outside-defend','They deny the clearance and retain inside ashi.',null],
  finish:['outsideHeel','straightAnkle']},
 {id:'saddle',title:'Saddle / cross ashi',roles:['Controlling','Defending'],refs:['legDanaher','legJones','legLive'],
  cue:'Their free leg is available; settle two-leg control before choosing another branch.',altCue:'They hide the heel and the supported seated 50/50 switch opens.',defenseCue:'They follow the secondary leg or retain the entanglement as you square up.',
  primary:['Settle two-leg control (double trouble)',null,'They withdraw the free leg but the near leg stays caught.',null,'They clear the near knee and you release to open guard.','open-bottom'],
  alternate:['Switch saddle to 50/50','fifty-attack','They deny the switch and you retain saddle.',null,'They free the knee as the switch starts; the exchange resets.','open-bottom'],
  defend:['Return to open guard once your knee is free','open-top','They restore two-leg control and stall the clearance.',null,'They keep contact and follow to seated 50/50.','fifty-defend'],
  finish:['insideHeel']},
 {id:'fifty',title:'50/50',roles:['Initiating','Responding'],refs:['legFifty','legFiftyTop','legLive'],
  cue:'Both legs are still connected but you have a positional angle to consolidate.',altCue:'They protect their foot and a balanced come-up is available.',defenseCue:'They improve their angle or stand before you can clear.',
  primary:['Establish the 80/20 angle','eighty-attack','They square their hips and keep 50/50 symmetric.',null,'They clear the knee and turn to open guard.','open-bottom'],
  alternate:['Come up after the leg clears','open-top','They follow your rise and the seated 50/50 stays connected.',null,'They come up first and you recover open guard.','open-bottom'],
  defend:['Disentangle and re-establish open guard','open-bottom','They come up first while the legs are still connected.',null,'They improve their angle and reach 80/20.','eighty-defend'],
  finish:['insideHeel','kneebar','toeHold']},
 {id:'eighty',title:'80/20',roles:['Controlling','Defending'],refs:['legFifty','legLive'],
  cue:'You keep the asymmetric angle, but they begin to turn to face you.',altCue:'They close off the leg attack and the angle opens a stable come-up.',defenseCue:'Your partner retains the angle as you try to square.',
  primary:['Settle back to square 50/50','fifty-attack','They stay on an angle and the position is still 80/20.',null,'They free the leg as you reset, leaving open guard.','open-bottom'],
  alternate:['Come up to top open guard after release','open-top','They retain contact and pull you toward square 50/50.','fifty-attack','They come on top before you can rise.','open-bottom'],
  defend:['Square to seated 50/50','fifty-defend','They preserve the angled alignment and you stay defending 80/20.',null,'They disengage and you are back in open guard.','open-bottom'],
  finish:['insideHeel']},
 {id:'backside',title:'Backside 50/50',roles:['Controlling','Defending'],refs:['legK','legFiftyTop','legLive'],
  cue:'They turn to face you but the leg connection is still there.',altCue:'They clear the knee line and a safe come-up is available.',defenseCue:'They follow your turn, or your leg is trapped and the drill should stop.',
  primary:['Follow the turn to seated 50/50','fifty-attack','They remain turned away and backside 50/50 holds.',null,'They clear the knee during the turn and open guard returns.','open-bottom'],
  alternate:['Release and come on top','open-top','They face you before you can come up and retain open guard.','open-bottom','They keep 50/50 after the turn.','fifty-attack'],
  defend:['Face your partner and return to 50/50','fifty-defend','They maintain the backside alignment and follow your movement.',null,'They release the entanglement as you turn to face.','open-bottom'],
  finish:['insideHeel']},
];

export const legPositions=[];
export const legPlaybooks=Object.create(null);
export const legFinishes=Object.create(null);
const book=(id,refs,moves,dilemma)=>{
 legPlaybooks[id]={refs,moves,dilemma};
};

for(const f of families){
 const attack=f.id+'-attack', defend=f.id+'-defend';
 for(const [id,index] of [[attack,0],[defend,1]]){
  const controlling=index===0;
  const retreat=controlling?'open-bottom':f.id==='fifty'||f.id==='backside'?'open-bottom':'open-top';
  const opposite=controlling?defend:attack;
  const step=(key,intent,[label,to,a,toA,b,toB])=>move(key,intent,label,to??id,'You confirm '+(to?'the intended transition.':'the intended control checkpoint.'),pair(a,toA??id),pair(b,toB??id));
  const hold=move('hold','offense',controlling?'Maintain the positional connection':'Rebuild a stable base before clearing',id,'You stabilize without changing position.',
   pair(controlling?'They recover a square alignment.':'They keep your leg connected as you rebuild base.',controlling&&f.id!=='fifty'&&retreat==='open-bottom'?'open-bottom':id),
   pair(controlling?'They create distance and clear the entanglement.':'They off-balance you but you recover open guard.',retreat));
  const exit=move('reset','defense','Agree to release and reset',retreat,'Both athletes release; the drill restarts safely.',
   pair('They agree to restart from seated guard.','seated'),
   pair('They agree to separate fully and restart standing.','standing'));
  const protect=move('protect','defense',controlling?'Abandon the attack and recover guard':'Protect alignment and wait for a clean release',retreat,'The leg is free and you recover a stable position.',
   pair(controlling?'They keep distance and both athletes reset standing.':'They retain the knee line; stop and reset rather than force the exit.',controlling?'standing':id),
   pair(controlling?'They take top after the release.':'They withdraw and you are both free to stand.',controlling?'open-bottom':'standing'));
  const moves=controlling?
   [step('main','offense',f.primary),step('alternate','offense',f.alternate),hold,exit,protect,
    move('recenter','defense','Recheck your own leg before continuing',id,'You confirm alignment and neither athlete advances.',
    pair('They gain the attacking angle; you switch to defense.',opposite),pair('They remove both connections and you recover open guard.',retreat))]:
   [step('clear','offense',f.defend),hold,
    move('top','offense','Advance only after both legs are free',retreat,'The entanglement is gone and you face your partner.',
     pair('They reconnect before you can advance.',id),pair('They back away completely.','standing')),
    exit,protect,move('safety','defense','Stop the rep before a late escape',retreat,'Both athletes agree to release and reset.',
     pair('They release and you come back to seated guard.','seated'),pair('They release and you both stand.','standing'))];
  const dilemma=controlling?[[f.cue,'main'],[f.altCue,'alternate'],['They win the leg angle, you lose the knee line, or a safe move is no longer clear.','reset']]:
   [[f.defenseCue,'hold'],['The knee line and the other leg are both clear.','clear'],['The joint is trapped or the submission grip is secured.','safety']];
  book(id,f.refs,moves,dilemma);
  const routes=[...new Map([
   ...moves.filter(m=>m.success.to!==id).map(m=>[m.success.to,[m.label,m.success.to]]),
   ['standing',['Both separate fully and reset standing','standing']],
   ['seated',['Both restart at seated distance','seated']],
  ]).values()].slice(0,4);
  legPositions.push({id,group:'legs',title:f.title,perspective:f.roles[index],
   objective:controlling?f.cue:'Stay balanced and look for a clean release before advancing.',
   risk:controlling?'A lost knee line or counter-entry changes the plan; do not chase a finish.':'Do not try to twist out of secured control. Stop the rep when necessary.',
   drill:'Alternate the first two cues as positional sparring. Score a named control or clean exit, not finishing pressure.',
   routes});
  if(controlling&&f.finish.length)legFinishes[id]=f.finish;
 }
}

// Explicit entry labels leave all older catalog and saved transition IDs intact.
const entries={
 'open-bottom':['legK','Connect from open guard to shallow K-guard','kguard-attack','They flatten the angle and you retain open guard.','open-bottom','They step clear and you recover a seated base.','seated'],
 seated:['legSLX','Use shin-to-shin to establish single-leg X','slx-attack','They move their lead leg back and you stay seated.','seated','They pressure forward and you recover butterfly.','butterfly-bottom'],
 'half-butterfly-bottom':['legSLX','Switch the inside hook to butterfly ashi','butterflyashi-attack','They keep their weight close and the half butterfly stays.','half-butterfly-bottom','They withdraw the leg and you recover open guard.','open-bottom'],
 'x-bottom':['legSLX','Settle a leg connection in single-leg X','slx-attack','They stay wide and you remain in X-guard.','x-bottom','They clear the hooks and you recover open guard.','open-bottom'],
 'ashi-bottom':['legDanaher','Identify and settle grounded straight ashi','straight-attack','They stay upright and you reach single-leg X.','slx-attack','They free the knee and you recover open guard.','open-bottom'],
 'ashi-top':['legOutside','Identify outside ashi before attempting to clear','outside-defend','They switch to saddle as you identify the position.','saddle-defend','They release and you regain top open guard.','open-top'],
};
for(const [from,[src,label,to,a,toA,b,toB]] of Object.entries(entries))book(from,[src],[move('entry','offense',label,to,'You reach the named positional checkpoint.',pair(a,toA),pair(b,toB))],[[label,'entry']]);

const normalize=s=>typeof s==='string'?s.toLowerCase().trim().replace(/[–—‑]/g,'-').replace(/\s+/g,' '):'';
export const legMove=(from,label)=>legPlaybooks[from]?.moves.find(m=>normalize(m.label)===normalize(label));
export const legMoveByKey=(from,key)=>legPlaybooks[from]?.moves.find(m=>m.key===key);
export function legCounter(from,id){
 const [,position,key,index]=typeof id==='string'?id.match(/^counter:leg:([a-z0-9-]+):([a-z]+):([01])$/)??[]:[];
 const m=position===from?legMoveByKey(from,key):null;
 return m?{id,...m.counters[Number(index)],source:legSources[legPlaybooks[from].refs[0]]}:null;
}
export function legCounters(from,label){
 const m=legMove(from,label);
 return m?[0,1].map(i=>legCounter(from,`counter:leg:${from}:${m.key}:${i}`)):[];
}

// A checked move can leave the position unchanged. Bring the complementary
// choice forward instead of presenting the original move as the default again.
export function legFollowUp(from,responseId){
 const match=typeof responseId==='string'&&responseId.match(/^counter:leg:([a-z0-9-]+):([a-z]+):([01])$/);
 if(!match||match[1]!==from)return null;
 const reaction=legCounter(from,responseId);
 if(!reaction||reaction.to!==from)return null;
 const key={main:'alternate',alternate:'main',clear:'protect',hold:'protect',top:'clear',protect:'reset',recenter:'reset'}[match[2]];
 return key?legMoveByKey(from,key):null;
}
