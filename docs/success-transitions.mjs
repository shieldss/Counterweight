import {legMove} from './leg-flows.mjs';
import {isRussianTie} from './russian-tie.mjs';
// Positional landings for sport practice. A recorded success is conditioned on
// where the exchange actually settles; it is not a prediction or a scoring rule.
// Positional taxonomy: https://www.grapplearts.com/a-roadmap-for-grappling/
// Standing finish families: https://submeta.io/@lachlangiles/courses/wrestling-foundations-i-offense
// Distinguishing retained top half from a finished pass: https://submeta.io/@lachlangiles/courses/passing-half-guard
import {normalizeMove} from './counters.mjs';
import {positionCatalog} from './position-catalog.mjs';
import {positionFor,positionLabel} from './positions.mjs';

const routes={
 'russian-tie':`
 open-top,top,side,turtle-top:Single-leg takedown from Russian tie|Ankle pick from Russian tie
 turtle-top:Go-behind to top turtle
 standing:Recover standing stance|Release and square up|Disengage to neutral standing
 `,
 'lockdown-bottom':`
 open-top,top,side:Come on top from Lockdown|Electric Chair sweep|Plan B sweep
 bottom:Release to regular half guard|Return to regular half guard
 shield-bottom:Recover knee-shield half guard
 lockdown-bottom:Come up to Dogfight
 `,
 'rubber-bottom':`
 rubber-bottom:Establish Mission Control
 closed-bottom,open-bottom:Reset to a familiar guard
 closed-bottom:Return to closed guard
 open-bottom:Reset to open guard
 `,
 'truck-top':`
 back-top:Advance to the back|Transition to back control
 side:Transition to side control
 turtle-top,open-top:Reset without forcing control
 turtle-top:Release to top turtle
 open-top:Reset to top open guard
 `,
 standing:`
 standing:Single-leg entry|Double-leg entry|Angle to a takedown entry|Reset your stance and distance
 open-top,top,side,turtle-top:Single-leg takedown|Single leg|Double-leg takedown|Double leg|Ankle pick
 turtle-top:Go-behind
 front-top:Snap-down to front control|Snap-down
 `,
 seated:`
 seated:Recover your inside position
 bottom:Connect into half guard|Seated half guard|Enter underhook half guard
 lockdown-bottom:Lockdown|Enter Lockdown
 butterfly-bottom:Seated butterfly|Pummel back to butterfly
 x-bottom:Shin-to-shin to single-leg X
 open-top,top,side:Sit-up wrestle-up|Enter a butterfly sweep
 back-top:Arm drag to back exposure
 open-bottom:Supine open guard|Recover feet inside
 shield-bottom:Knee shield recovery
 standing:Technical stand-up to neutral
 `,
 'closed-bottom':`
 rubber-bottom:Enter Rubber Guard
 closed-bottom:Create an angle for a sweep|Recover an active guard
 mount-top,open-top,top:Hip-bump sweep|Scissor sweep|Pendulum sweep
 back-top:Arm-drag back exposure
 butterfly-bottom:Sit up to butterfly|Recover butterfly hooks
 open-bottom:Open to K-guard|Knees inside after opening|Switch to feet-on-hips guard
 bottom:Recover half guard on the side
 seated:Return to seated guard
 `,
 'closed-top':`
 closed-top:Rebuild posture and base
 open-top:Open the guard with balance|Headquarters passing stance|Stand to open guard|Kneeling guard opening|Open to headquarters|Open to knee-cut approach|Disengage to standing open guard
 top:Open to half-guard pass
 `,
 'open-bottom':`
 open-bottom:Recover your knee line
 butterfly-bottom,x-bottom:Establish inside hooks
 butterfly-bottom:Butterfly guard|Recover butterfly from supine
 x-bottom:Single-leg X|Shin-to-shin to single-leg X|Reverse de la Riva to X-guard
 ashi-bottom:K-guard to a positional leg entanglement
 open-top,top,side:De la Riva sweep to top
 seated:Arm drag to sit-up guard
 standing:Technical stand-up
 shield-bottom:Knee shield
 bottom:Recover half guard when both feet cannot return
 open-bottom,turtle-bottom:Turn to turtle and re-guard
 `,
 'open-top':`
 open-top:Stabilize before committing
 side:Pass around the legs|Toreando pass|Knee-cut pass|Leg-drag pass|Double-under pass|Smash pass|Body-lock pass
 top:Switch to tight half-guard passing
 `,
 'butterfly-bottom':`
 open-top,top,side:Hook sweep|Butterfly hook sweep|Sit up to a wrestle-up
 back-top:Arm drag to the back
 seated:Return to an active seated guard|Switch to shin-to-shin|Return to neutral seated distance
 x-bottom:Elevate to X-guard
 half-butterfly-bottom:Recover one hook into half butterfly|Recover half butterfly after one hook is cleared
 open-bottom:Switch to supine open guard
 `,
 'butterfly-top':`
 butterfly-top:Widen your base and reset
 side:Clear the hooks and pass|Body-lock pass|Force half butterfly and pass|Leg drag from standing|Circle to the open side
 top:Clear one hook to top half guard
 open-top:Stand clear of both hooks|Free inside foot to headquarters|Return to open guard passing
 `,
 bottom:`
 lockdown-bottom:Lockdown
 shield-bottom:Knee-shield half guard|Z-guard (low knee shield)|Recover knee shield|Far-knee shield|Recover knee shield when flattened
 half-butterfly-bottom:Half butterfly
 open-top,top,side:Find a sweep from half guard|Dogfight wrestle-up|Knee-tap sweep|Plan B sweep|Roll-under sweep|Deep-half waiter sweep
 x-bottom:Transition to single-leg X
 butterfly-bottom:Pummel back to butterfly
 seated:Switch to sit-up guard
 closed-bottom:Recover closed guard
 open-bottom:Recover open guard
 `,
 top:`
 top:Rebuild your base in top half|Free the knee and reset
 side:Weave pass|Leg-weave pass|Knee-cut pass|Backstep pass|Tripod half-guard pass|Smash pass
 shield-top:Reset facing the knee shield
 open-bottom:Recover open guard after a reversal
 `,
 'shield-bottom':`
 shield-bottom:Keep the shield and recover space
 bottom,shield-bottom:Sit up to attack the balance
 bottom:Knee shield to dogfight|Knee shield to deep half|Recover regular half guard
 half-butterfly-bottom:Knee shield to half butterfly|Trade shield for butterfly hook
 open-bottom:Knee shield to K-guard|Recover both knees to open guard
 open-top,top,side:Knee shield wrestle-up
 `,
 'shield-top':`
 shield-top:Change angle around the shield|Reset your base outside the shield
 side:Weave pass from knee shield|Long step around shield|Knee cut after shield clearance
 top:Flatten to regular top half|Reset to top half guard
 open-top:Outside circle to leg drag|Disengage to headquarters
 `,
 'half-butterfly-bottom':`
 open-top,top,side:Hook sweep|Half-butterfly hook sweep|Wrestle-up to top
 x-bottom:Half butterfly to single-leg X|Half butterfly to X-guard
 butterfly-bottom:Double butterfly recovery|Switch to two butterfly hooks|Recover seated butterfly
 bottom:Recover regular half guard|Recover normal half guard
 shield-bottom:Recover knee shield when flattened
 open-bottom:Recover open guard if trapped leg clears
 `,
 'half-butterfly-top':`
 half-butterfly-top:Keep your base against the sweep
 top:Clear the inside hook|Clear hook to regular top half|Switch to a tight half-guard pass
 side:Pass around the hook from distance|Smash pass after clearing hook
 open-top:Withdraw to open guard passing
 bottom:Recover half guard after a sweep
 `,
 'x-bottom':`
 open-top,top,side:Off-balance into a sweep|Technical stand-up sweep|Off-balance to a top position|Come up to a single-leg wrestle-up
 open-bottom:Recover open guard|Return to De la Riva|Recover reverse de la Riva|Recover feet-on-hips guard
 butterfly-bottom:Return to butterfly
 standing:Release to a standing reset
 `,
 'x-top':`
 side,open-top:Free your hooks and look to pass
 open-top:Clear a hook to headquarters|Move to a leg drag after disengagement|Re-enter open guard passing|Square up facing open guard
 side:Clear both hooks and pass
 top:Settle top half after freeing both feet
 standing:Regain base and disengage|Disengage to neutral standing
 open-bottom:Recover open guard if swept
 `,
 side:`
 truck-top:Enter the Truck from side control
 side:Stay connected against frames
 mount-top:Advance toward mount|Step over to mount
 scarf-top:Scarf hold (kesa gatame)|Scarf hold|Modified scarf hold|Pillow scarf hold|Reverse scarf hold|Switch to scarf hold
 north-top:North–south control|Circle to north–south|North–south
 knee-top:Knee-on-belly|Transition through knee-on-belly
 back-top:Follow a turn to back control
 top:Retreat to top half if a knee returns
 turtle-top:Follow a turn to top turtle
 `,
 'side-bottom':`
 side-bottom:Protect your arms and build space
 bottom,open-bottom,turtle-bottom:Recover a knee or turn to base
 shield-bottom:Knee-shield recovery position
 turtle-bottom:Turtle escape position|Turn safely to turtle
 bottom,open-bottom:Bridge and recover guard
 top,side:Underhook come-up|Turn to turtle and wrestle up
 butterfly-bottom:Recover butterfly and sit up
 bottom:Recover half guard to start a sweep|Recover near knee to half guard
 open-bottom:Recover both knees to open guard
 closed-bottom:Recover full guard
 north-bottom:Reset frames if they circle to north–south
 `,
 'scarf-top':`
 scarf-top:Rebalance and retain scarf hold
 side,north-top:Transition to another pin
 side:Conventional side control|Switch from scarf to side control|Release to side control before reversal|Return to regular side control
 north-top:Rotate to north–south
 knee-top:Transition to knee-on-belly
 mount-top:Advance to mount through side control
 turtle-top:Follow to top turtle if they turn away
 `,
 'scarf-bottom':`
 scarf-bottom:Create space without forcing the escape
 bottom,open-bottom:Work back toward guard
 bottom:Recovery to half guard|Recover a leg and work from half guard|Recover a knee inside|Recover half guard
 side:Come up using a bridge-and-roll escape
 open-bottom:Recover both legs to open guard
 side-bottom:Turn to regular side-control escape
 `,
 'north-top':`
 north-top:Maintain the pin
 side:Change sides under control|Far-side side control|Circle to either side control|Switch sides and settle|Return to side control when frames build
 scarf-top:Reverse scarf transition
 mount-top:Transition through reverse scarf to mount
 turtle-top:Follow a turn to top turtle|Follow to top turtle without overcommitting
 open-top:Reset if they recover guard
 `,
 'north-bottom':`
 north-bottom:Protect your arms while they circle
 open-bottom,turtle-bottom:Recover guard or return to knees
 open-bottom:Open guard recovery position|Turn in and recover guard
 turtle-bottom:Turtle recovery|Return to knees and build a base|Return to knees without forcing the turn
 seated:Recover guard into sit-up position
 standing:Come up after a clean disengagement
 side-bottom:Return to side-control escape position
 bottom:Recover an inside knee
 `,
 'knee-top':`
 mount-top:Transition to mount|Step across to mount
 north-top:Switch sides through north–south
 side:Keep base and return to a pin|Return to side control with balance|Step back to side control
 turtle-top:Follow a turn to top turtle
 open-top:Disengage to guard passing
 `,
 'knee-bottom':`
 knee-bottom:Make space and stay balanced
 bottom:Recover an inside leg|Half-guard recovery position|Recover a leg to half guard|Recover half guard below knee ride
 bottom,open-bottom:Turn in to recover guard
 standing:Come up after the knee clears
 open-bottom:Hip escape to open guard
 side-bottom:Return to side-control escape
 mount-bottom:Restore frames if mount settles
 `,
 'mount-top':`
 mount-top:Retain mount against a bridge
 back-top:Follow a turn to back control|Follow a turn to the back
 knee-top:Switch to knee-on-belly
 side:Return to side control before a reversal
 top:Regain top half when a leg is trapped
 `,
 'mount-bottom':`
 mount-bottom:Protect your arms and rebuild frames
 bottom,closed-top:Recover half guard or reverse
 closed-top:Bridge and roll (upa)|Bridge and roll|Upa|Come on top into closed guard
 bottom:Half-guard recovery position|Elbow-knee escape|Recover half guard with a knee insert
 butterfly-bottom,open-bottom:Recover butterfly or open guard
 closed-bottom:Recover the second knee to full guard
 back-bottom:Switch to back defense if they follow the turn
 `,
 'back-top':`
 truck-top:Enter the Truck
 back-top:Retain back control
 mount-top:Follow a turn into mount|Transition to technical mount
 turtle-top:Follow the opponent into top turtle|Follow safely to top turtle
 standing:Release and stand if connection is lost
 `,
 'back-bottom':`
 back-bottom:Defensive hand fighting
 bottom,open-bottom,closed-bottom:Turn in and recover a guard|Turn-in guard recovery|Recover a leg and build a guard
 bottom:Turn in to recover half guard
 closed-bottom:Turn in and recover closed guard
 turtle-bottom:Turtle recovery position|Recover turtle before both hooks enter
 standing:Get knees under you and stand|Disengage to standing
 mount-bottom:Switch to mount defense if they follow
 `,
 'turtle-top':`
 truck-top:Enter the Truck
 turtle-top:Stay balanced as they move
 back-top:Follow to back control|Follow to one-hook back control|Progress to two-hook back control
 side:Break down to side control|Follow to side control after a breakdown
 front-top:Switch to a front-control angle
 standing:Release to neutral standing
 open-top:Transition to top open guard when they sit
 `,
 'turtle-bottom':`
 turtle-bottom:Defend the back first
 open-bottom,standing:Sit back to guard or stand
 seated:Seated guard recovery position|Sit-through to face the opponent
 butterfly-bottom:Sit back to butterfly guard
 standing:Stand up to neutral|Clear connection to standing
 open-top:Recover guard into a wrestle-up
 open-bottom:Recover open guard
 bottom:Recover half guard on the side
 back-bottom:Switch to back defense if hooks enter
 `,
 'front-top':`
 turtle-top,side:Circle to stable top control
 turtle-top:Go-behind to top turtle|Follow to tight-waist top turtle
 side:Transition to stable side control when they turn
 standing:Release and reset|Disengage to standing|Reset distance before returning to ties|Release if control breaks
 open-top:Follow a sit-back to top open guard
 `,
 'front-bottom':`
 seated,standing:Recover posture or guard|Protect yourself and reset
 seated:Seated guard recovery position|Sit back to seated guard|Recover seated guard
 standing:Recover stance and re-enter a tie|Back out to neutral standing|Release and reset with a partner
 open-bottom:Recover open guard into a sit-up
 turtle-bottom:Switch to turtle defense if they circle behind
 `,
 'ashi-top':`
 open-top:Clear before looking to pass|Clear the knee line to a passing stance|Transition to headquarters after release|Return to top open guard passing|Come on top after a neutral disentanglement|Recover top open guard
 standing:Balance and disengage|Safe positional release|Disengage to standing
 seated:Reset to seated distance
 open-bottom:Recover open guard if swept
 `,
 'ashi-bottom':`
 open-top,open-bottom:Sweep or recover guard
 open-top,top:Off-balance to come on top
 x-bottom:Single-leg X with inside hook|Switch to X-guard
 open-bottom:Return to reverse de la Riva|Recover feet-on-hips guard
 standing:Come up to standing after clearing both legs|Release safely to standing
 open-bottom,standing:Release to a safer position
 seated:Disengage to seated open guard
 butterfly-bottom:Recover butterfly hooks
 `,
};

const moveKey=value=>normalizeMove(value).replace(/single[ -]leg/g,'single-leg').replace(/double[ -]leg/g,'double-leg');
const table=new Map(Object.entries(routes).map(([from,rules])=>[from,new Map(
 rules.trim().split('\n').flatMap(rule=>{
  const [targets,labels]=rule.trim().split(':');
  return labels.split('|').map(label=>[moveKey(label),targets.split(',')]);
 })
)]));
const catalogLabels=new Map(Object.entries(positionCatalog).map(([from,record])=>[
 from,new Set(['offense','defense'].flatMap(intent=>record[intent].flatMap(([,labels])=>labels.map(moveKey)))),
]));
const specificSuccess={
 'lockdown-bottom':{'come up to dogfight':'You reach the Dogfight position within the half-guard family.'},
 'rubber-bottom':{
  'mission control':'You reach Mission Control.',
  'establish mission control':'You reach Mission Control.',
  'new york':'You reach New York.',
  'chill dog':'You reach Chill Dog.',
  'invisible collar control':'You reach Invisible Collar control.',
 },
 standing:{
  'single-leg entry':'You secure the single-leg entry and are still standing.',
  'double-leg entry':'You reach the double-leg entry without completing the takedown.',
  'angle to a takedown entry':'You establish a usable standing angle and are ready to enter.',
  'arm drag to rear body lock':'You get behind them and establish the body lock while standing.',
 },
 top:{'free knee to three-quarter mount':'You free the knee, but one foot is still trapped.'},
 'half-butterfly-top':{'free knee to three-quarter mount':'You free the knee, but one foot is still trapped.'},
 'x-bottom':{'switch from single-leg x to full x':'You reach full X-guard, in the same position family.'},
};
const samePosition=(from,key)=>specificSuccess[from]?.[key]??
 (from==='standing'?'You establish or recover your preferred standing position.':
  from==='seated'?'You establish or recover your seated connection.':
  'You get the intended control or reset without changing positions.');

/** Return supported success branches. Unknown labels have no inferred landing. */
export function successChoices(from,label){
 if(!positionFor(from))return [];
 const leg=legMove(from,label);
 if(leg)return [{id:'success:'+leg.success.to,...leg.success}];
 if(from==='standing'&&isRussianTie(label))return [{id:'success:russian-tie',to:'russian-tie',label:'You establish the Russian tie and retain the standing two-on-one.'}];
 const key=moveKey(label);
 const targets=table.get(from)?.get(key);
 // Untabled catalog controls, frames and internal variants can succeed without
 // changing the major position. Do not extrapolate this to a custom label.
 if(!targets)return catalogLabels.get(from)?.has(key)?[{id:'success:'+from,to:from,label:samePosition(from,key)}]:[];
 return targets.map(to=>({id:'success:'+to,to,label:to===from?samePosition(from,key):from==='standing'&&targets.length>1?
  ({'open-top':'You complete the takedown and they recover open guard.','top':'You complete the takedown and they trap one leg.','side':'You complete the takedown and settle past their legs.','turtle-top':'You complete the takedown and stay on top as they turtle.'})[to]:
  'You reach '+positionLabel(to)+'.'}));
}
