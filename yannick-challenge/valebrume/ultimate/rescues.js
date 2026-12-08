(function(root){
'use strict';
const people={
 lucine:{floor:8,species:'violet',name:'Lucine Béthune',portrait:'town/rescues/lucine-portrait.png',
  lines:[
   'ARIA SUN ?!', "ARIA SUN, T'ES OÙ ?!", 'NON, NON, NON ! MON CHAT ! IL A AVALÉ MON CHAT !', 'ARIA SUN !!!',
   null,'MON BÉBÉÉÉÉÉÉ !!!', "MAIS T'ES VIVANT !!!", "Attends… C'est toi qui nous as sauvés ?", 'Oh mon Dieu… Je crois que je suis amoureuse de toi.',
   "T'es mon héros !", "Écoute, j'ai une maison en ville. Tu peux venir me voir quand tu veux.", 'Pour un date, pour boire un thé…',
   'OU MÊME POUR APPRENDRE DES COMPÉTENCES ET DEVENIR ENCORE PLUS FORT !!!', 'Enfin… personnellement, je préfère le date.',
  ]},
 hugo:{floor:15,species:'rouge',name:'Hugo',portrait:'town/hugo-town.png',
  lines:[
   "Mais… qu'est-ce que je fous là ?", "J'étais juste venu chercher des minerais pour améliorer mes équipements, moi !",
   "Je savais que c'était dangereux ici, mais alors là…", "C'est beaucoup trop dangereux, votre truc.",
   'Bon. Au moins, mon marteau est encore là.', "Je viens du Bord de l'Eau, à l'origine. J'avais une forge là-bas.",
   'Une vraie forge, tranquille. Avec des minerais qui ne cherchaient pas à me manger.', "Je crois que je vais retourner m'installer en ville.",
   'Par contre, fais-moi voir ce que tu portes…', 'Ah ouais. Y a du boulot.', 'Viens me voir à la forge quand tu rentreras. Je vais te fabriquer quelque chose de correct.',
   "Et merci de m'avoir sorti de ce machin, quand même.",
  ]},
 lou:{floor:20,name:'Lou',portrait:'lou/portrait.webp',
  lines:[
   'BORDEL !', 'Je déteste les hommes, et encore plus ces deux guignols !', "J'étais censée me battre avec eux, mais ils ont ENCORE oublié de me prévenir !",
   "Ils sont vraiment nuls en communication, c'est insupportable.", "Et moi, je veux pas finir à masser des pieds comme Camille avec son Gwerotaur ou je sais pas quoi.",
   "Bon, toi. T'as des chats ?", null, "Bon, parfait. T'as des chats et des clopes, ça me suffit.", "T'façon, le reste, je me débrouille.",
   "Je serai en ville. J'ai une astuce pour toi, je connais ce donjon comme ma poche.", "Mais tu devras payer, évidemment. J'suis pas une pigeonne non plus.",
   'Allez, ciao le naze.',
  ],
  answers:{yes:{option:'Oui.',line:'Ah ! Enfin quelqu’un de fréquentable dans ce donjon.'},
   lucine:{option:"En fait, c'est celui de Lucine, mais…",line:'Ouais, bon, un chat reste un chat. Je vais pas commencer à faire une enquête de propriété non plus.'}}},
};
function normalize(raw,save){
 const next={};
 for(const [id,p] of Object.entries(people)){
  const entry=raw?.[id];
  const previous=id!=='lou'&&!raw&&(save.expansion.bosses.includes(p.floor)||(save.expansion.codex[p.species]?.kills||0)>0||save.expansion.lifetimeCleared>=p.floor||
   (id==='lucine'?save.paragonV3?.owned?.length||save.paragon?.owned?.length:save.blops.gear.some(e=>e.enchant>0)||save.expansion.professions.forge));
  if(entry?.done===true||previous)next[id]={done:true};
  else if(Number.isFinite(entry?.x)&&Number.isFinite(entry?.y)){
   next[id]={x:entry.x,y:entry.y,step:Math.max(0,Math.min(p.lines.length,Number.isSafeInteger(entry.step)?entry.step:0))};
   if(id==='lou'){
    if(Object.hasOwn(p.answers,entry.answer))next[id].answer=entry.answer;
    else next[id].step=Math.min(next[id].step,5);
   }
  }
 }
 return next;
}
const unlocked=(saved,id)=>saved?.[id]?.done===true;
function discover(saved,floor,boss){
 const id=Object.keys(people).find(k=>people[k].floor===floor&&people[k].species&&people[k].species===boss?.blop);
 if(!id||unlocked(saved,id))return null;
 saved[id]={x:boss.x,y:boss.y,step:saved[id]?.step||0};return id;
}
function discoverLou(rescues,floor,defeated){
 if(floor!==people.lou.floor||unlocked(rescues,'lou')||!defeated?.jole||!defeated?.noan)return null;
 rescues.lou={x:180,y:392,step:0,...rescues.lou};return 'lou';
}
function complete(save,id){
 if(!Object.hasOwn(people,id)||unlocked(save.rescues,id))return false;
 save.rescues[id]={done:true};
 if(id==='hugo')save.forgeOre=Math.min(9999,save.forgeOre+4);
 return true;
}
const image=src=>typeof root.Image==='function'?Object.assign(new root.Image(),{src:'town/rescues/'+src}):null;
const lucineArt=image('lucine-alone.png'),catArt=image('aria-sun.png'),hugoArt=typeof root.Image==='function'?Object.assign(new root.Image(),{src:'town/hugo-idle.png'}):null;
const ready=i=>i?.complete&&i.naturalWidth;
function lucine(g,x,y,t,cry=false){
 if(!ready(lucineArt))return;
 const f=Math.floor(t*5)%4,bob=cry?Math.sin(t*37)*1:0;
 g.drawImage(lucineArt,f*64,0,64,64,Math.round(x)-32,Math.round(y-56+bob),64,64);
 if(cry){g.fillStyle='#87b9de';for(let i=0;i<5;i++){const j=(t*25+i*5)%15;g.fillRect(Math.round(x-8+i*4+(i%2?j*.38:-j*.38)),Math.round(y-31+j*.55),2,2)}}
}
function cat(g,x,y,t,v=0){
 if(!ready(catArt))return;
 const f=v?Math.floor(t*12)%4:0;
 g.save();g.translate(Math.round(x),Math.round(y+(v?Math.sin(t*21)*2:0)));if(v>0)g.scale(-1,1);
 g.drawImage(catArt,f*20,0,20,24,-10,-20,20,24);g.restore();
}
function catPath(scene,p,age){
 const clamp=(val,min,max)=>Math.min(max,Math.max(min,val));
 const safe=(x,y)=>[clamp(x,40,320),clamp(y,127,372)];
 const trail=[safe(scene.x,scene.y),safe(304,scene.y-12),safe(87,scene.y+4),safe(scene.x-18,scene.y+26),safe(p.x-33,p.y+5),safe(p.x,p.y-31),safe(p.x+32,p.y+1),safe(p.x+5,p.y+21)];
 const position=Math.min(trail.length-1,Math.max(0,age/3.5*(trail.length-1))),i=Math.min(trail.length-2,Math.floor(position)),f=position-i;
 const [x,y]=trail[i],[tx,ty]=trail[i+1];
 return {x:x+(tx-x)*f,y:y+(ty-y)*f,v:age>=3.5?0:tx>=x?1:-1};
}
function louPath(scene,p,age){
 const x=Math.min(302,Math.max(57,p.x+(p.x>180?-44:44))),y=Math.min(329,Math.max(165,p.y+5));
 const entrance={x:180,y:463};
 const mix=(a,b,f)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});
 const near={x,y};
 if(scene.step===0){
  if(age<1.6)return null;
  const f=Math.min(1,(age-1.6)/1.55),at=mix(entrance,near,f);
  return {...at,moving:f<1,vertical:-1,direction:x>=180?1:-1};
 }
 if(scene.step===people.lou.lines.length){
  const f=Math.min(1,age/1.7),at=mix(near,entrance,f);
  return {...at,moving:f<1,vertical:1,direction:x>=180?-1:1};
 }
 const observe=scene.step===4?Math.sin(Math.PI*Math.min(1,age/.8)):0;
 return {...near,x:x+observe*5,vertical:1,direction:p.x<x?-1:1};
}
function draw(g,scene,p,t){
 if(!scene)return;
 const {id,x,y,age,step}=scene,ghost=root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?0:t;
 let parts=[];
 if(step===0&&age<.8){
  const time=.8-age;
  root.VBBlopArt?.drawFrame(g,people[id].species,0,4+Math.min(8,Math.floor(age/.8*9)),x+(ghost?Math.round(Math.sin(age*66)*3*time):0),y,id==='hugo'?100:80);
  if(age<.36)return;
 }
 g.fillStyle=id==='lucine'?'#503164':'#64323c';
 for(let i=0;i<25;i++){
  const a=i*2.4,r=7+(i*11)%41;g.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r*.55),2+i%4,2+i%2);
 }
 const leap=step===0?Math.max(0,(.8-age)*28):0;
 const side=x>p.x?1:-1,stagingX=Math.min(305,Math.max(55,x+side*36));
 if(id==='lucine'){
  const c=step===4?catPath(scene,p,age):step>4?catPath(scene,p,3.5):null;
  const meetup=step===5?Math.min(1,age/.85):step>5?1:0;
  const lx=stagingX+(p.x-27-stagingX)*meetup,ly=y+15+(p.y+14-y-15)*meetup;
  parts.push({y:ly,draw:()=>lucine(g,lx,ly-leap,ghost,step<5)});
  if(c)parts.push({y:c.y,draw:()=>cat(g,c.x,c.y,ghost,c.v)});
 }else{
  const approach=step===8?Math.min(1,age/.8):step>8?1:0;
  if(ready(hugoArt))root.VBSaintCyr.drawHugoIdle(g,hugoArt,{x:stagingX+(p.x+28-stagingX)*approach,y:y+14-leap+(p.y-y)*approach},ghost,step!==4);
  for(let i=0;i<5;i++){
   const xx=x-25+i*11,yy=y+13+(i%3)*7;
   g.fillStyle='#8c8499';g.fillRect(xx,yy,7,5);g.fillStyle='#c1a17f';g.fillRect(xx+2,yy-2,4,3);
  }
  g.fillStyle='#5e382c';g.fillRect(x+27,y+2,3,13);g.fillStyle='#a9a09c';g.fillRect(x+24,y+1,9,4);
 }
 parts.sort((a,b)=>a.y-b.y).forEach(part=>part.draw());
}
root.VBRescues={people,normalize,unlocked,discover,discoverLou,complete,draw,louPath};
})(globalThis);
