// This is practice prioritization, not a frequency model. Tags describe what each
// move-specific counter uses, not what a particular opponent will do. Counter
// IDs and outcomes are untouched so saved exchanges stay readable.
const mechanics={
 F:'Frames, hooks, or posts at reach',
 I:'Tight inside position',
 B:'Base and balance',
 M:'Angle changes and disengagement',
 P:'Pressure and close contact',
};
const byFamily={
 russianEntry:'IM',russianSingle:'MI',russianRetain:'BI',rubberGuard:'BI',rubberRecovery:'PM',truckEntry:'IM',truckRetain:'MI',
 whizzerDef:'IM',dlrClear:'FM',rdlrClear:'FM',kClear:'IM',slxClear:'FM',
 reverseHalf:'MI',hookSweepDef:'MF',coverShield:'MF',standGuard:'FM',
 closedRecover:'BM',recoverSit:'PM',shoulderHold:'IM',scarfPillow:'IF',
 reverseScarf:'IM',nearHip:'MF',standFromTurtle:'PI',mountFrame:'MI',
 leadPost:'MI',armClear:'IM',single:'MB',double:'BF',ankle:'MI',
 dragArm:'IM',tie:'IM',twoOne:'MI',collar:'MF',underhook:'IB',
 overhook:'IB',clinch:'IF',rearLock:'IB',snap:'BM',behind:'MB',
 sprawl:'IM',stand:'PF',gripClear:'IM',shin:'MI',dlr:'MB',rdlr:'IM',
 kguard:'MI',feetHips:'IM',closed:'IB',highClosed:'IM',openClosed:'PM',
 standOpen:'IF',hipbump:'BP',scissor:'BP',pendulum:'MB',butterfly:'MB',
 flatten:'PI',xguard:'MB',slx:'MB',legPummel:'FI',kneeLine:'FI',fifty:'IB',
 weaves:'MF',slice:'FI',backstep:'MI',tripod:'FI',smash:'FI',
 longstep:'FF',toreando:'FM',legdrag:'IF',underlegs:'BF',bodypass:'FM',
 headquarters:'FB',camp:'FM',halfTop:'II',shieldClear:'MF',shield:'PM',
 dogfight:'IB',kneetap:'MB',rollunder:'BM',deepHalf:'MB',lockdown:'BP',
 hipFrames:'PM',shoulderFrames:'IM',elbowKnee:'IP',guardRecover:'IM',
 hipEscape:'PM',bridgeEscape:'BB',hipPin:'IM',scarf:'IF',scarfEscape:'BP',
 north:'MI',northEscape:'MP',knee:'FM',kneeEscape:'PM',mountEntry:'II',
 mountHold:'BI',highMount:'IB',technicalMount:'MI',backTake:'MI',
 seatbelt:'IM',hookBack:'IM',bodyTriangle:'IM',backEscape:'PM',
 handDefense:'MP',crab:'IM',ride:'MM',turtleEscape:'PI',turtleDef:'MP',
 frontControl:'BI',frontEscape:'MP',kneeRetention:'PM',wrist:'IB',post:'MI',
 square:'MI',disengage:'FM',release:'IB',
};
// Lower-confidence hypotheses for rehearsal; leverage and decisions matter
// more than build. Relative weight is independent from the build presets.
const profiles={
 'compact-light':{I:3,M:2,B:1},
 'compact-heavy':{I:3,B:3,P:2},
 'balanced-light':{M:3,I:1,B:1,F:1},
 'balanced-heavy':{B:3,P:2,I:1},
 'long-light':{F:4,M:2},
 'long-heavy':{F:3,B:2,P:2},
};
const weightAdjust={lighter:{B:1,P:1},heavier:{M:1}};
export function counterMechanic(id){
 const match=typeof id==='string'?id.match(/^counter:([a-zA-Z]+):([01])$/):null;
 return match&&Object.hasOwn(byFamily,match[1])?byFamily[match[1]][Number(match[2])]:null;
}
export function prioritizeCounters(counters,opponent){
 const build=opponent?.build, relativeWeight=opponent?.relativeWeight;
 if(counters.length<2||!Object.hasOwn(profiles,build))return counters;
 const weights=profiles[build], adjustment=Object.hasOwn(weightAdjust,relativeWeight)?weightAdjust[relativeWeight]:{};
 const tagged=counters.map(counter=>{
  const tag=counterMechanic(counter.id);
  return {counter,tag,score:tag?(weights[tag]??0)+(adjustment[tag]??0):0};
 });
 if(tagged.some(x=>!x.tag))return counters;
 tagged.sort((a,b)=>b.score-a.score);
 if(tagged[0].score===tagged[1].score)return counters;
 return tagged.map(({counter,tag},i)=>i?counter:{...counter,rehearseFirst:true,mechanic:mechanics[tag]});
}
