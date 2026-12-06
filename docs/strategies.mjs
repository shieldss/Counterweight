import {builds, weights} from './data.mjs';
import {positionFor, positionLabel} from './positions.mjs';

const buildById=new Map(builds.map(([id,label])=>[id,{label,reach:id.split('-')[0],frame:id.split('-')[1]}]));
const reachScore={compact:0,balanced:1,long:2};
const reachPrinciples={
 longer:['Work inside their reach','Make a useful connection before you commit. If their frames or hooks reappear, clear the first barrier rather than pushing through it.'],
 shorter:['Keep useful distance','Make them cross a layer of contact before they can close the gap. If they get inside, recover your position instead of reaching farther.'],
 similar:['Win the first useful connection','With similar reach, read the first grip, post, or hook rather than assuming either person owns the distance.'],
 unknown:['Read the distance','Notice who makes useful contact first and where the exchange stalls. Start with that observation, not an assumed reach advantage.'],
};
const framePrinciples={
 heavy:['Check how they handle pressure','A heavier frame is not proof of strength. If they keep a stable base, make them shift before committing.'],
 light:['Watch how quickly they reset','Don’t assume a lighter frame is weak or fast. If they re-square quickly, settle each transition before following.'],
 unknown:['Watch what they actually do','Record a cue you can see, such as a strong frame, a posted foot, or a quick guard recovery.'],
};
const weightPrinciples={
 lighter:['You’re lighter','Favor angle changes and early resets over lifting or pushing a settled partner.'],
 heavier:['You’re heavier','Use the weight advantage only after clearing frames and hooks. Keep a base you can recover.'],
 same:['Similar weight','Use the first change in posture or base to decide when to commit.'],
 unknown:['Weight difference unknown','Keep the first exchange about balance and connections. Change the plan only when you can see what is working.'],
};

// Each profile is a positional goal plus an explicit reset, from the user's side.
const positions={
 standing:['Create a usable angle before committing to a takedown or guard entry.','Re-square and recover your stance if they get past your lead side.'],
 'russian-tie':['Use the two-on-one to make them step before choosing an entry.','If they clear the tie and square up, release and return to neutral.'],
 seated:['Establish one useful connection before choosing between playing guard and coming up.','If they circle past your feet, bring your legs back between you before reaching again.'],
 'closed-bottom':['Make them post or shift posture before committing to a sweep.','If the guard opens, recover active feet and knees instead of hanging on to closed guard.'],
 'closed-top':['Open the guard from a stable base and pause before committing to a pass.','If their pull breaks your posture, reestablish balance before trying to open again.'],
 'open-bottom':['Use inside contact to make them shift, then choose a sweep or a seated reset.','If they clear your first leg, recover an inside knee before attacking.'],
 'open-top':['Clear their first leg line and settle your landing before advancing.','If their feet or grips move your base, reset beyond their useful contact.'],
 'butterfly-bottom':['Look for weight coming forward; if their hips back away, sit up rather than forcing elevation.','If they flatten your hips, rebuild an active seated angle before attacking.'],
 'butterfly-top':['Clear the first active hook before moving in to pass.','If their hook starts taking your balance, pause and recover your base instead of driving forward.'],
 bottom:['Use the opening they give you: an inside hook, space to sit up, or room to get an active shield back.','If they post the leg you wanted to trap, don’t force lockdown. Keep your leg connection or recover a shield.'],
 top:['Clear the trapped leg and finish in a stable side pin before moving again.','If their shield or underhook comes back, reestablish your base in top half before recommitting.'],
 'shield-bottom':['If the shield holds space, use it to rebuild an angle or sit up.','If the shield folds, recover an inside knee before trying to move their weight.'],
 'shield-top':['Change your angle to take the shield out of the exchange before closing distance.','If both knees come inside, treat it as open guard and reset your pass.'],
 'half-butterfly-bottom':['If their weight comes forward, test your existing hook; if their hips retreat, look to sit up.','If the hook stops moving their balance, keep half guard or recover your shield instead of forcing it.'],
 'half-butterfly-top':['Clear the inside hook first, then work on opening the trapped leg.','If their hook starts to lift your weight, regain base before transferring pressure.'],
 'x-bottom':['Use the position to create an off-balance or come back to a familiar guard.','If you lose your connection, recover an open guard. Keep the rep free of finishes.'],
 'x-top':['Regain balance and choose a clean disengagement before looking to pass.','If your foot is trapped, stop and reset rather than turning against the joint.'],
 side:['Settle after the pass; choose scarf hold or north–south only while you still have control.','If a frame moves you away, follow early toward north–south only with clear contact. If their knee is already inside, settle in top half and re-pass.'],
 'side-bottom':['Use the first usable space to put a knee back inside and rebuild guard.','Avoid pushing straight against settled weight. If they circle, keep your defensive structure and track where they go.'],
 'scarf-top':['Settle your base, then stay or return to another pin if they turn.','If a bridge pulls you off your base, let go of the hold and stabilize the position you land in.'],
 'scarf-bottom':['Use a moment of slack to angle back toward a guard recovery.','Do not force your neck or trapped shoulder through a tight pin. Reset or tap when needed.'],
 'north-top':['Maintain the pin while choosing whether to change sides.','If you lose contact, prioritize a stable side pin over following a turn you no longer control.'],
 'north-bottom':['Use the gap created as they circle to recover guard or an active base.','Keep your arms close rather than trying to follow their whole body with extended frames.'],
 'knee-top':['Use the position as a checkpoint; switch to a stable pin when it opens.','If their bridge shifts your balance, step off safely and retake a base.'],
 'knee-bottom':['Use an available gap to bring an inside knee or foot back between you.','Keep your arms close and avoid taking pressure just to insist on the first escape.'],
 'mount-top':['Keep a balanced mount and follow only the turn you can control.','If they win an inside knee, settle the half-guard landing rather than trying to force mount back.'],
 'mount-bottom':['Look for room to recover one leg or an actual loss of their base before trying to reverse.','If the first escape stalls, protect your arms and rebuild your frame before trying again.'],
 'back-top':['Keep chest-to-back control while you decide which stable position comes next.','If they turn free, follow only to a position where your base is still sound.'],
 'back-bottom':['Work for a safe turn to face them and recover a guard.','Protect yourself before trying to turn; stop on any tap and don’t force a late escape.'],
 'turtle-top':['Follow toward stable top control if your partner stays connected.','If they sit back to guard or stand, take the new position instead of reaching after them.'],
 'turtle-bottom':['Choose a safe guard recovery or a return to standing before they settle.','If they secure the back before you can move, defend first and stop the drill if needed.'],
 'front-top':['Use the position to move to stable top control or disengage.','If they regain posture, release and reset. Keep this drill free of choke finishes.'],
 'front-bottom':['Recover posture, seated guard, or a safe standing reset.','Do not wrench your neck or force your way out of a secured grip. Tap and reset.'],
 'ashi-top':['Regain balance and clear the entanglement before playing a pass.','Do not rotate against a trapped knee. Stop the drill if you cannot exit safely.'],
 'ashi-bottom':['Use a controlled off-balance to come on top, or recover guard.','If the leg connection becomes unsafe, stop the rep instead of chasing an escape.'],
 'lockdown-bottom':['Use the connection while it is stable; if the leg posts, switch to a familiar half-guard recovery.','Release and reset rather than adding force against a posted foot or a strained knee.'],
 'rubber-bottom':['Use only a comfortable, coach-approved guard checkpoint and recover guard when it opens.','Do not force hip or knee range to keep a lost connection.'],
 'truck-top':['Treat back control or a stable side pin as your next checkpoint.','If your partner turns free, release and recover balance rather than hanging on to a limb.'],
};

const situational={
 neutral:[
  ['If their shorter reach brings them close, use the connection to create an angle before committing.','Re-square if they close distance faster than you expected.'],
  ['Use the first clean angle after you get useful contact.','If they win inside position first, reset your stance and start the exchange again.'],
  ['If they catch you at long range, clear the first contact before stepping deeper.','Don’t reach past a long grip or frame when your feet aren’t underneath you.'],
 ],
 guardTop:[
  ['If they keep their knees tight and sit up quickly, clear one leg line at a time rather than diving over both.','If they get underneath your hips, rebuild your base before stepping farther in.'],
  ['Clear whichever hook is controlling your balance first.','If you lose knee position while entering, back off far enough to see both legs.'],
  ['If long knees or feet keep reappearing, clear the near barrier and change the passing angle before closing.','If a long hook reconnects, don’t continue adding weight. Re-square and clear it first.'],
 ],
 guardBottom:[
  ['If they close distance early, use the first contact to make a decision before they settle.','If they compress the space, recover a useful knee frame before trying to move them.'],
  ['Use the direction of their weight shift to pick between progressing and resetting.','If both your knees are beaten, recover a guard before trying to reverse.'],
  ['If they can stay out of range, use the space to sit up or rebuild a useful connection instead of reaching.','Track their longer passing step and recover between you as soon as it clears your first leg.'],
 ],
 pinTop:[
  ['If they tuck their elbows and make a compact base, settle your pin before chasing the next position.','If a quick bridge shifts you, widen or reset your base rather than holding the position at any cost.'],
  ['Advance when their turn creates a clear opening, not before it.','Treat a recovered inside knee as a real guard recovery and stabilize the new position.'],
  ['If a long frame holds you off, change angle while contact is still available instead of pressing straight into it.','If their long knee gets inside first, acknowledge the recovery and reset to your pass.'],
 ],
 pinBottom:[
  ['If they move into a tight pin, work with the first small gap rather than trying for a big push.','Recover your inside position before they close the space again.'],
  ['Use the first pressure shift to make a small recovery toward guard.','If their hips stay settled, protect your arms and rebuild space before trying again.'],
  ['If their reach follows your first turn, use the gap created by their weight shift rather than extending farther.','Recover your elbows and knees inside instead of trading long frames from a flat position.'],
 ],
 scramble:[
  ['If they stay compact and close, pick the first stable position available rather than chasing a bigger transition.','Reset before their close connection takes away your balance.'],
  ['Pick a stable landing you can hold, not just the next move you can reach.','If the landing disappears, recover posture and reset.'],
  ['If their limbs reconnect as you move, confirm the new landing before calling it settled.','If a long connection blocks a clean transition, recover posture or disengage instead of forcing it.'],
 ],
 legs:[
  ['If they stay compact, make your drill goal a stable checkpoint or a clean release.','If a joint feels trapped, stop; don’t use size or speed to force an exit.'],
  ['Rehearse a clean reset as often as a stable control checkpoint.','Stop rather than forcing rotation against a captured leg.'],
  ['If their longer legs can reconnect after a release, confirm both players are clear before advancing.','If their connection reappears, pause and reset under your coach’s rules instead of rushing the exit.'],
 ],
};

function family(p){
 if(p.group==='legs'||p.id.startsWith('ashi-')||p.id.startsWith('x-'))return 'legs';
 if(p.group==='neutral')return 'neutral';
 if(p.group==='guard'||p.id==='lockdown-bottom'||p.id==='rubber-bottom')return p.perspective==='Top'?'guardTop':'guardBottom';
 if(p.group==='pin'||p.id==='truck-top')return ['Top','Controlling'].includes(p.perspective)?'pinTop':'pinBottom';
 return 'scramble';
}

const frameCues={
 neutral:['If they disengage quickly, keep your stance and reconnect rather than chasing a tie.','If they stay planted, change your angle before testing their base.'],
 guardTop:['If they recover quickly, pause long enough to settle each clearance.','If their base stays planted, change passing direction before adding pressure.'],
 guardBottom:['If they pull away quickly, rebuild the connection rather than hanging on past your range.','If their weight settles early, score a small angle or guard recovery before testing a sweep.'],
 pinTop:['If they turn quickly, follow only while you can keep a stable pin.','If a strong bridge moves you, switch to a stable landing rather than holding the original pin.'],
 pinBottom:['If they switch pins quickly, focus on keeping one route back to guard open.','If their weight stays settled, wait for the shift before trying to recover space.'],
 scramble:['If they slip free quickly, take the stable landing that remains.','If their base stays planted, stabilize or reset rather than trying to force movement.'],
 legs:['If they reconnect quickly, pause and confirm a clean exit before advancing.','If they hold a firm connection, agree on a release rather than forcing your way out.'],
};

function weightCue(weight,kind){
 if(weight==='lighter'){
  if(kind==='pinTop'||kind==='guardTop')return 'As the lighter grappler, prioritize control that lets you change angles before their weight shifts you.';
  if(kind==='guardBottom'||kind==='pinBottom')return 'As the lighter grappler, move before their weight settles. Make a small recovery count rather than trying to lift a stable partner.';
  return 'As the lighter grappler, prioritize a clean angle or reset rather than matching force.';
 }
 if(weight==='heavier'){
  if(kind==='pinTop'||kind==='guardTop')return 'As the heavier grappler, add pressure after you regain base and clear the active frame or hook.';
  if(kind==='guardBottom'||kind==='pinBottom')return 'Your weight advantage matters more once you regain your base. Don’t rely on it from a flat position.';
  return 'Use your weight advantage once you have balance, not while the position is changing.';
 }
 if(weight==='same')return 'With similar weight, make the first visible change in their balance the deciding cue.';
 return 'Without a known weight difference, compare which action leaves you in balance during a light round.';
}

export function strategyPlan({my,them,weight,position}={}){
 const p=positionFor(position);
 if(!p)return null;
 const you=buildById.get(my),opponent=buildById.get(them);
 const reach=you&&opponent?(reachScore[opponent.reach]>reachScore[you.reach]?'longer':reachScore[opponent.reach]<reachScore[you.reach]?'shorter':'similar'):'unknown';
 const relative=Object.hasOwn(weightPrinciples,weight)?weight:'unknown';
 const kind=family(p);
 const cueIndex=opponent?(you?(reach==='longer'?2:reach==='shorter'?0:1):reachScore[opponent.reach]):1;
 const [offense,defense]=Object.hasOwn(positions,p.id)?positions[p.id]:[
  'Use '+p.title+' as a checkpoint for a controlled positional transition or a clean disengagement.',
  'If the connection is lost or no safe next step is clear, release and reset. Keep the drill free of finishing pressure.',
 ];
 const [attackCue,defenseCue]=situational[kind][cueIndex];
 return {
  position:p.id,label:positionLabel(p.id),you:you?.label??'Not specified',opponent:opponent?.label??'Not specified',
  weight:weights[relative][0],
  principles:[reachPrinciples[reach],framePrinciples[opponent?.frame??'unknown'],weightPrinciples[relative]],
  offense:{goal:offense,cue:attackCue},defense:{goal:defense,cue:defenseCue},
  frameCue:opponent?frameCues[kind][opponent.frame==='heavy'?1:0]:'Use a light round to see whether they hold position or move to recover.',
  adjustment:weightCue(relative,kind),drill:p.drill,
 };
}

export function strategyPrompt(setup){
 const plan=strategyPlan(setup);
 if(!plan)return '';
 const notes=typeof setup.opponentStyle==='string'?setup.opponentStyle.trim().replace(/\s+/g,' ').slice(0,120):'';
 return [
  'Help me build a no-gi Brazilian jiu-jitsu positional sparring plan for this matchup. Keep it focused on sport, with consent and normal gym rules.',
  '',
  'Starting position (my perspective): '+plan.label,
  'My build: '+plan.you,
  'Opponent’s build: '+plan.opponent,
  'Relative weight: '+plan.weight+(plan.weight==='Not sure'?' (unknown)':''),
  ...(notes?['My observations of this training partner: '+notes]:[]),
  '',
  'My first offensive objective: '+plan.offense.goal,
  'My first defensive objective: '+plan.defense.goal,
  '',
  'Give me two offensive options and two defensive options. For each, name the observable cue, the positional goal, and when to reset. Explain what changes with our reach and relative weight without assuming body type predicts behavior. Suggest one short partner drill with an objective and a clear stopping point. Keep it to positional control, scoring, and recovery, not submission mechanics. Ask for any essential missing context before assuming it.',
  '',
  'Look up relevant instruction or competition examples from experienced jiu-jitsu coaches and athletes such as John Danaher, Gordon Ryan, Craig Jones, Mikey Musumeci, Bernardo Faria, or Lachlan Giles. Choose the most relevant sources for this position and no-gi context; don’t force every name into the answer. Prefer their original instruction, seminar clips, or official match footage. Link the exact sources and include timestamps when you can verify them. Explain what each example illustrates, distinguish the coach’s advice from your own inference, and say if you can’t verify a source or example.',
 ].join('\n');
}
