(function(root){
'use strict';
const tuning=Object.freeze({
 max:100, enter:10, exit:35, movePenalty:.25, attackPenalty:.15,
 recoveryDelay:.85, recoveryFight:10, recoveryPeace:21, recoverySanctuary:36,
 sustainedAfter:19, sustainedDrain:.85, dashCost:5, repeatDashCost:3, techniqueCost:10, ultimateCost:22,
 buffer:.21, chainIdle:.52, hitstop:.036, shake:.065, shakeAmplitude:1.55,
});
const thoughts=[
 "Mes mouvements deviennent lourds… J'ai accumulé trop de stress.",
 'Mon corps ne parvient plus à suivre le rythme que je lui impose.',
 'Je dois reprendre le contrôle de ma respiration. La force ne sert à rien si je ne sais pas la maîtriser.',
 'Il doit exister un moyen de mieux contrôler cette énergie…',
];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const capacity=p=>Number.isFinite(p.masteryMax)&&p.masteryMax>0?p.masteryMax:tuning.max;
function normalize(p){
 const max=capacity(p);
 if(!Number.isFinite(p.mastery))p.mastery=max;
 p.mastery=clamp(p.mastery,0,max);
 if(!Number.isFinite(p.effortAt))p.effortAt=-1000;
 if(!Number.isFinite(p.pressure))p.pressure=0;
 p.overshoot=p.mastery<max*tuning.enter/tuning.max||(p.overshoot===true&&p.mastery<=max*tuning.exit/tuning.max);
}
function setMastery(p,value){
 const was=p.overshoot,max=capacity(p);
 p.mastery=clamp(value,0,max);
 if(p.mastery<max*tuning.enter/tuning.max)p.overshoot=true;
 else if(p.mastery>max*tuning.exit/tuning.max)p.overshoot=false;
 return !was&&p.overshoot;
}
function spend(p,amount,now){
 normalize(p);
 p.effortAt=now;
 return setMastery(p,p.mastery-amount*(p.masteryCost||1));
}
function recover(p,dt,now,{combat=false,sanctuary=false}={}){
 normalize(p);
 const exerting=combat&&now-p.effortAt<tuning.recoveryDelay;
 p.pressure=Math.max(0,p.pressure+dt*(exerting?1:-2.2));
 if(exerting)return p.pressure>tuning.sustainedAfter&&setMastery(p,p.mastery-tuning.sustainedDrain*dt*(p.masteryCost||1));
 const rate=sanctuary?tuning.recoverySanctuary:combat?tuning.recoveryFight:tuning.recoveryPeace;
 return setMastery(p,p.mastery+dt*rate*(p.masteryRecovery||1)*(p.moving&&combat?.72:1));
}
function restore(p,amount){normalize(p);return setMastery(p,p.mastery+amount)}
const moveScale=p=>p.overshoot?1-tuning.movePenalty:1;
const attackScale=p=>p.overshoot?1-tuning.attackPenalty:1;
const strike=(name,anim,start,windup,recovery,mult,range,arc,cost,knock,limit=1,frames=null)=>
 ({name,anim,start,windup,recovery,mult,range,arc,cost,knock,limit,frames});
const sword=[
 strike('Entaille horizontale','sword',.27,.17,.27,1,44,.39,1.4,6,2,[0,1,2,3,4,5,7,8]),
 strike('Coup de retour','sword',.33,.16,.25,1.12,46,.24,2.1,7,2,[8,7,6,5,4,3,1]),
 strike('Entaille ascendante','sword',.38,.19,.28,1.24,46,.37,3,10,2,[0,2,3,5,6,7,8]),
 strike('Rotation offensive','sword',.35,.20,.31,1.12,53,-1,4.2,12,5,[2,3,4,5,6,7,8]),
 strike('Frappe dévastatrice','sword',.40,.26,.38,1.77,55,.24,6,18,3,[0,1,2,3,5,6,8]),
];
const fists=[
 strike('Jab','punch',.36,.095,.17,.85,30,.47,1.1,3,1,[0,1,2,3,4,5]),
 strike('Direct','punch',.35,.12,.19,1.08,32,.48,1.7,6,1,[0,1,2,3,3,4,5]),
 strike('Crochet','hook',.38,.145,.20,1.23,35,.05,2.5,8,2),
 strike('Uppercut','uppercut',.40,.17,.22,1.45,34,.38,3.3,11,1),
 strike('Coup de pied final','kick',.40,.205,.28,1.76,43,.30,4.6,17,2),
];
const intermediateSword=[
 sword[0],
 strike('Entaille verticale','sword',.33,.18,.26,1.15,45,.51,2.1,8,1,[0,1,3,4,5,6,8]),
 sword[2],
 strike('Frappe finale','sword',.38,.22,.32,1.55,49,.31,4.4,14,2,[0,2,3,4,6,8]),
];
const charged=strike('Coup chargé','sword',.37,.32,.38,1.88,52,.24,7,18,3);
const lunge=strike('Entaille en sortie de roulade','sword',.32,.12,.25,1.24,53,.28,2.8,11,2);
const dashKick=strike('Coup de pied volant','kick',.37,.09,.26,1.35,48,.35,2.5,12,1);
function comboLimit(has){
 if(!has('reverse'))return 1;
 if(!has('whirl'))return 2;
 if(!has('seismic'))return 3;
 return has('forceUltimate')?5:4;
}
function startSwing(p,now,{style,limit,variant='',speed=1}){
 const chain=p.flowChain;
 const step=variant?0:chain?.style===style&&now<=chain.until?(chain.step+1)%limit:0;
 const list=style==='sword'?(limit===4?intermediateSword:sword):fists;
 const move=variant==='charged'?(style==='sword'?charged:{...charged,anim:'uppercut',range:39})
  :variant==='lunge'?lunge:variant==='kick'?dashKick:list[step];
 const windup=move.windup/speed,recovery=move.recovery/speed,impact=now+windup,end=impact+recovery;
 p.flowSwing={style,step,variant,move,at:now,impact,end,face:p.face,fx:p.fx,fy:p.fy,done:false};
 p.flowChain={style,step,until:end+tuning.chainIdle};
 p.flowQueue=null;
 p.attack=end-now;
 p.animAttack={kind:move.anim,face:p.face,at:now,duration:end-now,impact:windup,activeFrame:move.start,frames:move.frames,
  spin:style==='sword'&&limit===5&&step===3,rising:style==='sword'&&step===2,vertical:style==='sword'&&limit===4&&step===1};
 return p.flowSwing;
}
function cancel(p,keepChain=false,now=0){
 if(p.flowSwing)p.attack=0;
 p.flowSwing=null;p.flowQueue=null;p.animAttack=null;
 if(!keepChain||p.flowChain?.until<now)p.flowChain=null;
 else if(p.flowChain)p.flowChain.until=now+.9;
}
root.VBCombatFlow={tuning,thoughts,normalize,capacity,spend,recover,restore,moveScale,attackScale,comboLimit,startSwing,cancel};
})(globalThis);
