(function(root){
'use strict';
const waves={
 forest:[
  {id:'roots',label:'Racines vivantes',radius:28,warning:1.04,damage:12,art:'gas'},
 ],
 catacomb:[
  {id:'spikes',label:'Pointes funéraires',radius:26,warning:.96,damage:16,art:'rock'},
  {id:'dart',label:'Trait du mur',width:12,warning:1.06,damage:17,art:'rock'},
  {id:'hands',label:'Mains de la crypte',radius:34,warning:1.12,damage:14,art:'gas',slow:true,dark:true},
  {id:'apparition',label:'Apparition spectrale',radius:29,warning:1.18,damage:13,art:'summon',dark:true},
 ],
 lava:[
  {id:'geyser',label:'Geyser de flammes',radius:26,warning:.91,damage:19,art:'blast',burn:true},
  {id:'fissure',label:'Fissure volcanique',width:15,warning:1.08,damage:21,art:'blast',burn:true},
  {id:'magma',label:'Nappe de magma',radius:31,warning:1.06,damage:18,art:'gas',field:1.9,burn:true},
  {id:'meteor',label:'Pluie de météores',radius:37,warning:1.21,damage:24,art:'blast',heavy:true,repeats:1},
 ],
 void:[
  {id:'rift',label:'Faille du Néant',width:13,warning:1.10,damage:21,art:'gas',dark:true},
  {id:'rune',label:'Rune maudite',radius:36,warning:1.04,damage:22,art:'gas',field:1.6,dark:true},
 ],
};
const colors={forest:'#b4e896',catacomb:'#d4b8ff',lava:'#ffc486',void:'#e4a5ff'};
const gap={forest:8.6,catacomb:7.6,lava:7,void:7.3};
const tau=2*Math.PI;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const offset=(p,a,r)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
function family(floor){
 if(floor>=46)return 'void';
 if(floor>=31)return 'lava';
 if(floor>=16)return 'catacomb';
 return floor>=6?'forest':null;
}
function hits(q,p){
 return q.end?root.VBChapterCombat.lineDistance(p,q,q.end)<q.width+p.r:dist(q,p)<q.radius+p.r;
}
function path(a,p,to){
 const length=dist(p,to);
 for(let d=5;d<length;d+=5)if(!a.free(p.x+(to.x-p.x)*d/length,p.y+(to.y-p.y)*d/length,p.r))return false;
 return a.free(to.x,to.y,p.r);
}
function escape(q,p,a){
 if(!hits(q,p))return true;
 const budget=Math.min(84,Math.max(32,(p.speed||100)*.70*(q.warning-.13)));
 for(const length of [budget*.68,budget]){
  for(let i=0;i<12;i++){
   const at=offset(p,tau*i/12,length);
   at.r=p.r;
   if(!hits(q,at)&&path(a,p,at))return true;
  }
 }
 return false;
}
function trace(a,p,dir,range,r){
 let end=p;
 for(let d=4;d<=range;d+=4){
  const q=offset(p,dir,d);if(!a.free(q.x,q.y,r))break;end=q;
 }
 return end;
}
function plan(kind,index,floor,focus,a,now){
 const list=waves[kind];if(!list)return null;
 const def=list[index%list.length],angle=(floor*1.07+index*2.39)%tau;
 for(let i=0;i<4;i++){
  const center=offset(focus,angle+i*1.57,i*12);
  if(!a.free(center.x,center.y,5))continue;
  let shape=center;
  if(def.width){
   const dir=angle+i*.78,back=trace(a,center,dir+Math.PI,def.id==='dart'?170:97,3),end=trace(a,center,dir,113,3);
   if(dist(back,end)<55)continue;
   shape={...back,end,dir};
  }
  const q={...def,...shape,kind,at:now,impact:now+def.warning,done:false,touched:[]};
  if(a.targets.every(p=>escape(q,p,a)))return q;
 }
 return null;
}
function tick(state,input,a,now){
 const q=state.active;
 if(q){
  if(!q.done&&now>=q.impact){
   q.done=true;q.until=now+(q.field||(q.id==='dart'?.85:.30));
   a.impact(q);
   if(q.id==='dart')a.dart(q);
   else {
    damage(q,a);
    if(q.id==='apparition')a.apparition?.(q);
   }
  }else if(q.done&&now>=q.until){
   const next=q.repeats&&a.targets.length&&plan(q.kind,state.turn-1+waves[q.kind].length,input.floor,a.targets[0],a,now);
   if(next){next.repeats=q.repeats-1;state.active=next;a.cue?.(next);}
   else{state.active=null;state.next=now+gap[input.kind]*(input.elite?.79:1);}
  }else if(q.done&&q.field)damage(q,a);
  return;
 }
 if(input.blocked||now<state.next)return;
 const focus=a.targets[state.turn%a.targets.length];if(!focus)return;
 const attack=plan(input.kind,state.turn++,input.floor,focus,a,now);
 if(attack){state.active=attack;a.cue?.(attack);}
 else state.next=now+1.15;
}
function damage(q,a){
 for(const p of a.targets){
  const key=a.key(p);
  const first=!q.touched.includes(key);
  if((first||q.field&&a.clock()>=(q.nextHit[key]||0))&&hits(q,p)&&a.line(q.end?midpoint(q):q,p)){
   if(first)q.touched.push(key);
   if(q.field){q.nextHit=q.nextHit||{};q.nextHit[key]=a.clock()+.92;}
   a.damage(p,q,first?1:.46);
  }
 }
}
function midpoint(q){return {x:(q.x+q.end.x)/2,y:(q.y+q.end.y)/2}}
function engaged(state,now){return !!state?.active&&(!state.active.done||now<state.active.until)}
function render(g,q,now,animations){
 if(!q)return;
 const color=colors[q.kind],t=Math.min(1,Math.max(0,(now-q.at)/q.warning));
 g.save();
 g.strokeStyle=color;g.fillStyle=q.dark?'#633b9e66':q.kind==='lava'?'#9c382766':'#65424466';
 g.lineWidth=q.done?1.4:2;
 if(q.done)g.globalAlpha=q.field?.74:.50;
 g.beginPath();
 if(q.end){
  const dx=-Math.sin(q.dir)*q.width,dy=Math.cos(q.dir)*q.width;
  g.moveTo(q.x+dx,q.y+dy);g.lineTo(q.end.x+dx,q.end.y+dy);
  g.lineTo(q.end.x-dx,q.end.y-dy);g.lineTo(q.x-dx,q.y-dy);g.closePath();
 }else g.arc(q.x,q.y,q.radius,0,tau);
 g.fill();g.stroke();
 if(!q.done){
  g.beginPath();g.lineWidth=1.6;
  if(q.end){g.moveTo(q.x,q.y);g.lineTo(q.x+(q.end.x-q.x)*t,q.y+(q.end.y-q.y)*t);}
  else g.arc(q.x,q.y,Math.max(3,(1-t)*q.radius),0,tau);
  g.stroke();
 }else if(q.field){
  root.VBChapterArt.fx(g,q.art,q.x,q.y,q.radius*1.65,animations?now*.18:0,.52);
 }
 g.restore();
}
function ambient(g,kind,b,clock,density,options){
 if(!kind||kind==='forest'||density<=0)return;
 const a=root.VBChapterArt;
 for(let i=0;i<Math.ceil(density*3);i++){
  const x=b.x+b.w*(.14+i*.34),y=b.y+b.h*(.28+(i*3%5)*.11);
  const wave=options?Math.sin(clock*.74+i*2):0;
  a.fx(g,kind==='lava'?'smoke':'gas',x+wave*13,y-wave*8,68+i*8,0,.12+density*.04);
 }
}
root.VBRoomThreats={family,plan,tick,engaged,render,ambient,hits,escape};
})(globalThis);
