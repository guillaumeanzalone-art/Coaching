(function(root){'use strict';
const mk=(id,name,icon,levels,rarity=0,extra={})=>({id:'w_'+id,name,icon,desc:levels[0],levels,rarity,role:'warrior',mods:{},...extra});
const powers=[
mk('blade','Maîtrise des lames','⚔',['Troisième coup : +40 % dégâts.','Le troisième coup projette une lame d’énergie.','Une frappe supplémentaire conclut le Tourbillon débloqué.'],0),
mk('rage','Rage du berserker','♨',['Chaque attaque réussie accumule 20 rage. À 100, +20 % cadence pendant 5 s.','Rage maximale : +35 % cadence.','Les éliminations prolongent la rage de 1 s (max 8 s restantes).'],1),
mk('guard','Rempart vivant','⛨',['Bloque un coup toutes les 12 s.','Le blocage riposte sur un ennemi proche.','Le blocage frappe tous les ennemis proches.'],1),
mk('quake','Briseur de terre','⊙',['Le troisième coup crée un séisme (35 % dégâts de base).','Le séisme ralentit 2 s.','Trois fissures supplémentaires frappent les alentours.'],0),
mk('execute','Sentence du bourreau','†',['Exécute les ennemis ordinaires sous 8 % PV.','Une exécution crée une explosion (30 % dégâts).','Deux exécutions en moins de 5 s rechargent la technique (recharge interne 8 s).'],2),
mk('dash','Danse des lames','➤',['L’esquive frappe les ennemis traversés (40 % dégâts).','Une rémanence frappe derrière toi.','La prochaine attaque après esquive déclenche un double coup.'],1),
mk('god','Dieu de la guerre','✵',['Chaque troisième coup produit deux rotations de zone.'],4),
mk('survivor','Le dernier survivant','✚',['Une fois par expédition, un coup fatal te rend 50 % PV et crée une explosion dorée.'],4),
mk('orbit','Lames du destin','✦',['Deux lames spectrales frappent les ennemis proches toutes les 1,4 s.'],4),
mk('blood','Pacte sanguinaire','♦',['−30 % PV maximum, +50 % dégâts, +8 % vol de vie.'],4,{mods:{hp:-.30,damage:.50,steal:.08}}),
mk('cataclysm','Cataclysme','☄',['L’ultime déclenche trois séismes successifs.'],4),
mk('storm','Tempête sanguinaire','✺',['En fin de combo, une tornade inflige 60 % dégâts de base.'],3,{requires:['w_blade','w_rage'],requireRank:3}),
mk('titan','Titan de Saint Cyr','▣',['Chaque blocage déclenche un séisme puissant.'],3,{requires:['w_guard','w_quake'],requireRank:3}),
mk('reaper','Faucheur des ombres','☽',['Une exécution recharge l’esquive et frappe les ennemis proches.'],3,{requires:['w_execute','w_dash'],requireRank:3}),
mk('awake_rage','Berserker écarlate','♨',['+20 % cadence, +4 % vol de vie ; éliminer un ennemi alimente la rage.'],4,{awakening:true,mods:{haste:.20,steal:.04}}),
mk('awake_guard','Paladin immortel','⛨',['+15 % PV, −12 % dégâts reçus ; blocage toutes les 12 s.'],4,{awakening:true,mods:{hp:.15,reduce:.12}}),
mk('awake_blade','Maître des mille lames','⚔',['+15 % cadence ; deux lames spectrales frappent les ennemis proches.'],4,{awakening:true,mods:{haste:.15}}),
mk('awake_quake','Titan tellurique','⊙',['+20 % portée de technique ; chaque technique provoque un séisme.'],4,{awakening:true,mods:{radius:.20}})
];
const names=['Commun','Peu commun','Rare','Épique','Légendaire'],colors=['#aebac7','#83ce8b','#79aff4','#cf94f4','#f3c567'];
const rank=(run,id)=>Math.max(0,run?.ranks?.[id]||0);
const cap=v=>v.levels.length;
const valid=(v,run,role,awakening)=>v.role===role&&!!v.awakening===awakening&&rank(run,v.id)<cap(v)&&(!v.requires||v.requires.every(k=>rank(run,k)>=(v.requireRank||1)));
const weights=f=>f<=10?[50,28,15,6,1]:f<=25?[35,32,21,9,3]:[25,30,27,13,5];
function rarity(f,rng){let n=rng()*100;return weights(f).findIndex(w=>(n-=w)<0)}
function isAwakening(run,role){const level=run.level-run.pending+1;return role==='warrior'&&level>=10&&level%10===0&&powers.some(v=>valid(v,run,role,true))}
function offers(all,run,role,floor,awakening,ordinary,rng=Math.random){
 const pool=all.filter(v=>v.role?valid(v,run,role,awakening):!awakening),out=[];
 const pick=a=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
 if(awakening){const a=pool.slice();while(a.length&&out.length<3){const v=pick(a);out.push(v);a.splice(a.indexOf(v),1)}return out}
 if(role!=='warrior')return ordinary(pool,run,rng);
 const available=pool.filter(v=>v.role||((run.ranks[v.id]||0)<(v.requires?1:5)&&(!v.requires||v.requires.every(k=>run.powers.has(k)))));
 for(let i=0;i<3;i++){let rest=available.filter(v=>!out.includes(v));if(!rest.length)break;const r=rarity(floor,rng);let choices=rest.filter(v=>(v.rarity??(v.requires?3:0))===r);
 if(!choices.length){const diff=Math.min(...rest.map(v=>Math.abs((v.rarity??(v.requires?3:0))-r)));choices=rest.filter(v=>Math.abs((v.rarity??(v.requires?3:0))-r)===diff)}
 const upgrades=choices.filter(v=>v.role&&rank(run,v.id)>0);const exclusive=choices.filter(v=>v.role);
 const v=pick(upgrades.length&&rng()<.35?upgrades:exclusive.length&&rng()<.65?exclusive:choices);if(v)out.push(v)}
 return out;
}
function mods(run,role,clock){const out={};if(role!=='warrior')return out;for(const v of powers)if(rank(run,v.id))for(const [k,n] of Object.entries(v.mods))out[k]=(out[k]||0)+n;if(clock<(run.warrior?.rageUntil||0))out.haste=(out.haste||0)+(rank(run,'w_rage')>=2?.35:.20);return out}
function state(run){return run.warrior||(run.warrior={rage:0,rageUntil:0,combo:0,comboAt:-100,blockAt:0,orbitAt:0,revived:false,executeAt:-100,executeReadyAt:0,afterDash:false,quakes:[]})}
function strike(run,clock,cap=3){const s=state(run),max=Math.max(1,Math.min(cap,rank(run,'w_blade')>=3?4:3));s.combo=clock-s.comboAt>2?1:s.combo%max+1;s.comboAt=clock;return s.combo}
function rageHit(run,clock,amount=20){if(!rank(run,'w_rage')&&!rank(run,'w_awake_rage'))return false;const s=state(run);if(clock<s.rageUntil)return false;s.rage=Math.min(100,(s.rage||0)+amount);if(s.rage<100)return false;s.rage=0;s.rageUntil=clock+5;return true}
root.VBWarrior={powers,names,colors,rank,cap,valid,weights,rarity,isAwakening,offers,mods,state,strike,rageHit};
})(globalThis);