import {legPositions} from './leg-flows.mjs';
// Original positional sparring prompts. These are decision points, not a rules engine.
export const positionGroups = [
 ['neutral','Neutral starts'], ['guard','Guards'], ['pin','Pins and control'], ['scramble','Scrambles and leg positions'], ['planet','10th Planet positions'], ['legs','Leg locks & entanglements'],
];
const p=(id,group,title,perspective,objective,risk,drill,routes)=>({id,group,title,perspective,objective,risk,drill,routes});
export const positions=[
 p('standing','neutral','Standing','Neutral','Win a usable tie or angle before choosing a takedown or guard entry.','Don’t chase a moving opponent with your feet crossed or your posture folded.','Start with no grips. Score the first stable angle or controlled guard entry.',[
  ['You follow a takedown into open guard','open-top'],['You sit into guard with a connection','seated'],['Your partner is already seated','open-top'],['You establish the Russian tie','russian-tie']]),
 p('russian-tie','neutral','Russian tie','Controlling','Keep the standing two-on-one and choose an opening for a takedown, or disengage with balance.','If the grip breaks and both square up, treat it as standing neutral.','Start with the two-on-one already in place and decide whether the tie holds, the takedown settles, or both return to neutral.',[
  ['Takedown settles and they retain open guard','open-top'],['Takedown settles with one leg trapped','top'],['They turtle and you secure top control','turtle-top'],['Both disengage to standing neutral','standing']]),
 p('seated','neutral','Seated start','Guard player','Make a connection before choosing between sitting up and bringing your partner into your guard.','If they step past your feet, recover your defensive line instead of reaching after them.','Alternate a standing and seated partner. Score a stable first connection, then reset.',[
  ['You establish butterfly hooks','butterfly-bottom'],['You establish a half guard connection','bottom'],['They make you play from your back','open-bottom']]),

 p('closed-bottom','guard','Closed guard','Bottom','Make them post or change their posture before trying to come on top.','If your ankles open, treat it as an open-guard exchange rather than trying to squeeze them shut.','Start with them upright. Score a forced post or a stable transition.',[
  ['You come up and they retain open guard','open-top'],['They stand and your guard opens','open-bottom'],['You sit up and establish hooks','butterfly-bottom']]),
 p('closed-top','guard','Closed guard','Top','Reach a balanced opening before trying to pass.','Posture and base come before speed. Reset your balance if they pull you forward.','Start inside closed guard. You win the rep by opening it and staying balanced.',[
  ['Their legs open and both knees are free','open-top'],['They trap one of your legs','top'],['They sweep you into open guard','open-bottom']]),
 p('open-bottom','guard','Open guard','Bottom','Keep your feet or knees between you and their hips, then choose an angle.','If they beat both knees, prioritize guard recovery over an attack.','Start supine with no grips. Score a stable guard connection or a return to seated.',[
  ['You come back to a seated base','seated'],['You connect both butterfly hooks','butterfly-bottom'],['They settle past your legs','side-bottom']]),
 p('open-top','guard','Open guard','Top','Clear a leg line and settle your landing before advancing.','Avoid committing when their feet still control your balance.','Start at leg distance. Score a stable pass or a controlled transition into top half.',[
  ['One leg stays trapped','top'],['You clear both legs and settle','side'],['They establish seated hooks','butterfly-top']]),
 p('butterfly-bottom','guard','Butterfly guard','Bottom','Use the direction of their weight to choose a sweep or a reset.','If they flatten you, get back to an active guard rather than forcing elevation.','Have your partner alternate forward pressure and backing away. Call the cue before moving.',[
  ['You come up and they retain open guard','open-top'],['They back away and you return to seated','seated'],['One leg becomes trapped and one hook remains','half-butterfly-bottom']]),
 p('butterfly-top','guard','Butterfly guard','Top','Manage their hooks before you commit your weight.','A forward lean without a stable base gives their sweep a head start.','Start kneeling against two hooks. Score clearing one hook while staying balanced.',[
  ['You clear both hooks and they retain open guard','open-top'],['They keep one hook and trap your other leg','half-butterfly-top'],['You establish settled side control','side']]),
 p('bottom','guard','Half guard','Bottom','Recover an active angle first; look for a sweep when you can move freely.','If you get flattened, prioritize getting a frame back over forcing your usual sweep.','Start with one leg trapped. Alternate a free upper body and a flattened start.',[
  ['You recover a knee shield','shield-bottom'],['You establish a butterfly hook','half-butterfly-bottom'],['They clear your legs and settle','side-bottom']]),
 p('top','guard','Half guard','Top','Free the trapped leg without giving up your balance.','Don’t chase the pass while they already have a strong sit-up angle.','Start with your leg caught. Score the pass only if you stabilize afterward.',[
  ['You clear the trapped leg and settle','side'],['Their knee shield blocks your approach','shield-top'],['They come up and you recover half guard','bottom']]),
 p('shield-bottom','guard','Knee-shield half guard','Bottom','Use the shield to keep space until you can recover guard or sit up.','If they collapse the shield, switch to recovery instead of trying to lift their weight.','Start with the shield in place. Score an active recovery or a clean sit-up, then reset.',[
  ['You recover both legs inside','open-bottom'],['The shield clears but half guard remains','bottom'],['You replace the shield with a hook','half-butterfly-bottom']]),
 p('shield-top','guard','Knee-shield half guard','Top','Remove the barrier or change direction before committing to pressure.','Do not drive straight into a shield that’s holding you at distance.','Start with a firm shield. Score a stable clearance, not just contact with their upper body.',[
  ['You clear the shield but your leg is still caught','top'],['They recover both legs','open-top'],['You clear their legs and settle','side']]),
 p('half-butterfly-bottom','guard','Half butterfly','Bottom','Use the hook when you can read their balance; build height when they back away.','If you are flat without a useful angle, recover first.','Start with the hook already in. Alternate forward weight and hips back; record which cue you got.',[
  ['You come on top and they retain open guard','open-top'],['You recover both hooks','butterfly-bottom'],['Your hook is cleared but half guard remains','bottom']]),
 p('half-butterfly-top','guard','Half butterfly','Top','Keep a stable base while clearing the inside hook.','Don’t move both knees forward into a loaded hook.','Start with one leg trapped and one hook in. Score getting to regular top half while balanced.',[
  ['You clear the hook but one leg stays trapped','top'],['They sweep and you recover half guard','bottom'],['You clear both legs and settle','side']]),
 p('x-bottom','guard','Single-leg X / X-guard','Bottom','Use the position to off-balance or return to a familiar guard.','Use a coach-approved configuration; stop if there’s knee pain or a tap.','Start in a coach-set position. Score a controlled sweep or guard recovery; no submissions.',[
  ['You come on top and they retain open guard','open-top'],['They clear your hook and you recover open guard','open-bottom'],['Both players stand and disconnect','standing']]),
 p('x-top','guard','Single-leg X / X-guard','Top','Regain your base and clear the hooks before passing.','Don’t spin or wrench your knee if your foot is trapped.','Start in a coach-set position. Score a balanced disengagement; no submissions.',[
  ['You clear their hooks but they retain guard','open-top'],['They sweep you into open guard','open-bottom'],['You disengage and both stand','standing']]),

 p('side','pin','Side control','Top','Settle the pass; then advance only if they give you the space.','If a knee returns inside, treat it as guard recovery rather than a secured pin.','Start just after the pass. Have the bottom player alternate framing and turning away.',[
  ['They frame and you circle while keeping control','north-top'],['You advance and stabilize mount','mount-top'],['They recover half guard','top'],['You settle into scarf hold','scarf-top']]),
 p('side-bottom','pin','Side control','Bottom','Make enough room to recover a knee or return to an active base.','Protect your arms and avoid relying on a big push against settled weight.','Start pinned. Score a stable guard recovery or a safe turn to turtle.',[
  ['You recover one leg inside','bottom'],['You recover both legs inside','open-bottom'],['You get to knees but they stay attached','turtle-bottom'],['They circle around your head','north-bottom']]),
 p('scarf-top','pin','Scarf hold','Top','Keep your base before deciding to stay or transition.','Don’t insist on the hold if your balance breaks or your partner signals discomfort.','Start settled. Have your partner vary whether they turn in or bridge; score control or a safe transition.',[
  ['You change back to conventional side control','side'],['You circle to north–south and stabilize','north-top'],['You’re reversed and they establish side control','side-bottom']]),
 p('scarf-bottom','pin','Scarf hold','Bottom','Create slack and recover a usable angle before trying to escape.','Avoid wrenching your neck or trapped arm; tap early if you cannot move safely.','Start with light pressure. Score enough room to turn or put a knee back inside.',[
  ['You regain a leg inside','bottom'],['You come up and establish side control','side'],['They switch to conventional side control','side-bottom']]),
 p('north-top','pin','North–south','Top','Keep the pin or change sides when their movement gives you a clear path.','If you lose contact, expect them to turn or recover guard.','Start in north–south. Score a stable hold or a controlled return to either side.',[
  ['You settle conventional side control','side'],['They turn to knees before you settle','turtle-top'],['They recover their legs inside','open-top']]),
 p('north-bottom','pin','North–south','Bottom','Make a small angle to recover guard or return to your knees.','Keep your arms protected while they move around your head.','Start pinned with light pressure. Score a guard connection or a safe turn to knees.',[
  ['You recover open guard','open-bottom'],['You reach knees with them still attached','turtle-bottom'],['They return to side control','side-bottom']]),
 p('knee-top','pin','Knee-on-belly','Top','Stay balanced and choose a stable pin when they move.','If they turn or bridge, move with the exchange rather than forcing the knee position.','Use light, agreed pressure. Score maintaining balance while transitioning.',[
  ['You step into stable mount','mount-top'],['You settle back to side control','side'],['They recover open guard','open-top']]),
 p('knee-bottom','pin','Knee-on-belly','Bottom','Create space to put a knee or foot back between you.','Avoid both arms reaching while your hips stay flat.','Use light pressure. Score getting an inside leg back or safely returning to knees.',[
  ['You recover both legs inside','open-bottom'],['They settle back to side control','side-bottom'],['They move and settle in mount','mount-bottom']]),
 p('mount-top','pin','Mount','Top','Keep a balanced mount while reading whether they bridge, turn, or recover a leg.','Don’t give away your base to chase the next position.','Start in mount. Score retaining mount or transitioning under control; no submissions.',[
  ['They turn and you establish back control','back-top'],['They catch a leg','top'],['They reverse you into closed guard','closed-bottom']]),
 p('mount-bottom','pin','Mount','Bottom','Protect your arms and recover one leg or come on top.','If an escape stalls, rebuild your defensive position rather than extending both arms.','Start under mount. Score half guard or a balanced reversal; no submissions.',[
  ['You trap one leg','bottom'],['You reverse into their closed guard','closed-top'],['They secure back control as you turn','back-bottom']]),
 p('back-top','pin','Back control','Controlling','Maintain chest-to-back connection before deciding whether to follow or release.','If they rotate free, transition to the top position that’s actually available.','Start with a coach-approved back-control setup. Practice retention only; reset after escape.',[
  ['They turn and you land in mount','mount-top'],['They get knees under them but you keep top position','turtle-top'],['You lose control and both stand','standing']]),
 p('back-bottom','pin','Back control','Escaping','Prioritize defensive hand fighting, then work toward bringing a shoulder to the mat.','If a submission is secured or you can’t safely defend, tap; don’t force the escape.','Begin with no submission grips. Score turning to face your partner and recovering a stable position.',[
  ['You turn in and recover half guard','bottom'],['They follow your turn into mount','mount-bottom'],['You clear control and both stand','standing']]),

 p('turtle-top','scramble','Turtle','Controlling','Stay connected and wait for a stable route to a pin or the back.','If they stand or roll free, don’t hang on to a collapsing position.','Start beside turtle; have your partner alternate sitting back to guard and standing.',[
  ['You establish back control','back-top'],['They sit back and recover open guard','open-top'],['Both players come up and disengage','standing']]),
 p('turtle-bottom','scramble','Turtle','Escaping','Choose a safe route back to guard or to standing before they settle.','Watch for established back control; switch to defense when it happens.','Start on hands and knees. Score guard recovery or standing safely; no submissions.',[
  ['You sit back into open guard','open-bottom'],['You stand and both disengage','standing'],['They establish back control','back-bottom']]),
 p('front-top','scramble','Front headlock position','Controlling','In positional rounds, use the exchange to find top control or disengage.','Keep pressure light and stop immediately on a tap; no neck finishing in this drill.','Start in a coach-set front position. Score a controlled transition to top turtle or a clean release.',[
  ['You circle behind and control turtle','turtle-top'],['Your partner sits to guard','open-top'],['You release and both stand','standing']]),
 p('front-bottom','scramble','Front headlock position','Escaping','Defend first and work toward posture or a stable guard recovery.','Tap if caught; do not wrench your neck or force a stand.','Use a coach-set start, no choke finishing, and light resistance. Score posture or guard recovery.',[
  ['You recover seated guard','seated'],['They circle behind and control turtle','turtle-bottom'],['You clear the position and both stand','standing']]),
 p('ashi-top','scramble','Leg entanglement / ashi','Managing from above','Work toward a balanced release rather than trying to pass while trapped.','Keep the knee safe; no twisting escapes or submissions in this round.','Start in a coach-approved entanglement. Score safe disengagement and reset.',[
  ['You clear the entanglement and they retain guard','open-top'],['They sweep you into open guard','open-bottom'],['You both disengage and stand','standing']]),
 p('ashi-bottom','scramble','Leg entanglement / ashi','Managing from below','Use the exchange to recover guard or come on top without forcing a finish.','Pause if a joint is trapped or uncomfortable; agree on the setup with your coach.','Try a sweep-or-release round; stop and reset when either player clears the entanglement.',[
  ['You sweep into top open guard','open-top'],['They clear the legs and you retain a guard','open-bottom'],['You both disengage and stand','standing']]),
 p('lockdown-bottom','planet','Lockdown','Bottom','Establish your half-guard connection before deciding whether to sweep or recover.','Switch to a reset if your partner clears the connection.','Agree on a positional start with your coach; score coming on top or recovering your guard.',[
  ['You come up and they recover open guard','open-top'],['You come up past the legs and settle','side'],['You release and return to half guard','bottom']]),
 p('rubber-bottom','planet','Rubber guard','Bottom','Choose a named control checkpoint or return to a familiar guard.','Do not force range if the connection is lost or your knee feels strained.','Use a coach-approved positional round. Score the named checkpoint or a controlled reset.',[
  ['You return to closed guard','closed-bottom'],['The guard opens and you recover your legs inside','open-bottom'],['They clear both legs and settle','side-bottom']]),
 p('truck-top','planet','The Truck','Controlling','Confirm control and decide whether to keep it or transition.','Release immediately on a tap; follow your gym or event rules.','Use coach-supervised positional rounds with back control or a clean reset as the goal.',[
  ['You secure back control','back-top'],['You transition and settle side control','side'],['They turn in and recover open guard','open-top']]),
];
positions.push(...legPositions);
const byId=new Map(positions.map(position=>[position.id,position]));
export const positionFor=id=>byId.get(id);
export const positionLabel=id=>{const x=positionFor(id);return x?`${x.title} · ${x.perspective}`:'';};
export const positionOutcomes={notReached:'Didn’t test it',reset:'Reset / lost the position',progress:'Improved position',goal:'Reached the drill goal'};
export const positionSources=[
 ['Fundamental positions: Stephan Kesting’s A Roadmap for Grappling','https://www.grapplearts.com/a-roadmap-for-grappling/'],
 ['Guard families: Stephan Kesting’s open guard glossary','https://www.grapplearts.com/a-glossary-of-guards-part-2-the-open-guard/'],
 ['Competition rules and technique restrictions: IBJJF','https://ibjjf.com/books-videos/'],
];
