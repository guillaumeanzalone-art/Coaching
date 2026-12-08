(function(root){
'use strict';
const products={
 protein:{name:'Protein Shake',price:12,cap:2,label:'+15 % PV max et PV correspondants',quote:'Avec ça, tu vas enfin commencer à remplir ton armure !',mods:{hp:.15}},
 creatine:{name:'Créatine du Minotaure',price:12,cap:2,label:'+15 % de maîtrise maximum',quote:'Ton corps doit apprendre à supporter davantage de stress.',mods:{mastery:.15}},
 caffeine:{name:'Caféine enchantée',price:10,cap:2,label:'+12 % cadence · +6 % déplacement',quote:"Tu n'as pas besoin de dormir. Tu as besoin de frapper plus vite !",mods:{haste:.12,speed:.06}},
 infernal:{name:'Pré-workout infernal',price:15,cap:2,label:'+20 % dégâts · +10 % coût de maîtrise',quote:"Celui-là, je l'ai préparé spécialement pour les gens qui ne savent pas quand s'arrêter.",mods:{damage:.20,cost:.10}},
 forbidden:{name:'Stéroïde alchimique interdit',price:25,cap:1,label:'+30 % dégâts · +10 % PV max · −15 % récupération de maîtrise',quote:"Ne demande pas ce qu'il y a dedans. Même moi, je préfère ne pas savoir.",mods:{damage:.30,hp:.10,recovery:-.15}},
 recovery:{name:'Formule de récupération de Camille',price:15,cap:2,label:'+20 % récupération de maîtrise · +10 % soins reçus',quote:"Être fort, c'est bien. Être capable de recommencer demain, c'est mieux.",mods:{recovery:.20,heal:.10}},
};
const rules={firstFloor:3,roomChance:.28,minSpacing:4,rareChance:.22,minStock:3,maxStock:5,
 massage:{price:8,hp:.50,mastery:.30,duration:1.75},
 limits:{hp:.40,mastery:.30,haste:.24,speed:.12,damage:.70,cost:.20,recovery:.40,heal:.20}};
const dialogue={
 intro:[
  "Oh ! Regarde-moi ce grand gaillard ! Tu as l'air complètement épuisé.",
  "J'ai tout ce qu'il te faut pour devenir encore plus fort. Des protéines, de la créatine et quelques petites préparations dont tu ferais mieux de ne pas connaître la composition…",
  "Je m'occupais autrefois d'un Minotaure. Un sacré spécimen, celui-là.",
  'Il me demandait constamment de lui masser les pieds. Il était incapable de récupérer correctement tout seul.',
  "Puis la magie noire l'a transformé… Maintenant, tout le monde l'appelle Gwer.",
  "Enfin bref ! Qu'est-ce qu'on fait de toi aujourd'hui ?",
 ],
 greetings:[
  'Te revoilà ! Toujours aussi grand, toujours aussi fatigué.',
  "J'ai fait un peu de tri dans les fioles. Enfin… dans celles qui n'ont pas explosé.",
  'Entre donc. Tu bloques tout le courant d’air avec tes épaules.',
  'Encore toi ! Au moins, tes chaussures tiennent mieux que celles du Minotaure.',
 ],
 massage:[
  'Un massage des pieds ? Décidément, vous êtes tous les mêmes !',
  'Gwer me demandait exactement la même chose avant de devenir complètement fou.',
  "Allez, installe-toi. Mais ne commence pas à prendre l'habitude !",
 ],
 afterMassage:'Voilà ! Tu devrais pouvoir retourner te faire massacrer tranquillement.',
 poor:"Tu es peut-être énorme, mais ton portefeuille, lui, ne l'est pas.",
 gwer:[
  "Avant, il n'était pas comme ça.",
  "C'était un Minotaure incroyablement puissant. Il pouvait s'entraîner pendant des heures sans jamais se plaindre. Enfin… sauf quand il avait mal aux pieds.",
  "Un jour, quelque chose a changé. Une magie noire s'est emparée de lui.",
  'Il est devenu plus fort, mais il ne reconnaissait plus personne.',
  'Si jamais tu le rencontres… fais attention à toi.',
 ],
 met:['Tu l’as affronté ? Et il est toujours debout… Voilà bien Gwer.', 'Si tu le revois, regarde ses yeux. J’espère qu’il reste quelque chose de lui derrière cette malédiction.'],
 beaten:['Tu as vaincu Gwer… J’ai attendu si longtemps d’entendre ces mots.', 'Merci de m’avoir prévenue. J’espère que, pour une fois, il va pouvoir se reposer.'],
};
const geometry={
 spawn:{x:180,y:330},desk:{x:180,y:251},talk:{x:180,y:281},chair:{x:254,y:309},exit:{x:180,y:362},
 blocks:[{x:113,y:245,w:134,h:22},{x:52,y:150,w:100,h:91},{x:198,y:150,w:100,h:91},
  {x:62,y:252,w:34,h:38},{x:270,y:251,w:27,h:43},{x:66,y:326,w:52,h:26},
  {x:258,y:331,w:32,h:23},{x:236,y:295,w:36,h:23}],
};
function seeded(seed){
 let state=seed>>>0;
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
}
function stock(seed,floor){
 const rng=seeded((seed^Math.imul(floor,0x45d9f3b))>>>0);
 const length=rules.minStock+Math.floor(rng()*(rules.maxStock-rules.minStock+1));
 const rare=rng()<rules.rareChance,pool=Object.keys(products).filter(id=>id!=='forbidden');
 const selected=rare?['forbidden']:[];
 while(selected.length<length)selected.push(pool.splice(Math.floor(rng()*pool.length),1)[0]);
 return selected;
}
function offer(floor,seed,previous){
 if(floor<rules.firstFloor||previous&&floor-previous<rules.minSpacing)return false;
 if(floor===rules.firstFloor&&!previous)return true;
 return seeded(seed^Math.imul(floor,0x9e3779b1))()<rules.roomChance;
}
function validShop(raw,seed,floor){
 const offered=stock(seed,floor);
 return {
  bought:[...new Set(Array.isArray(raw?.bought)?raw.bought.filter(id=>offered.includes(id)):[])],
  massage:['pending','done'].includes(raw?.massage)?raw.massage:'',
  greeted:raw?.greeted===true,
 };
}
function normalizeRun(run){
 const shops={};
 for(const [key,value] of Object.entries(run.camilleShops||{})){
  const floor=Number(key);
  if(Number.isSafeInteger(floor)&&floor>0&&floor<=100000&&String(floor)===key)shops[floor]=validShop(value,run.seed,floor);
 }
 run.camilleShops=shops;
 run.lastCamilleFloor=Math.max(0,...Object.keys(shops).map(Number));
}
function getShop(run,floor){
 if(!run.camilleShops)run.camilleShops={};
 if(!run.camilleShops[floor])run.camilleShops[floor]=validShop(null,run.seed,floor);
 return run.camilleShops[floor];
}
function purchased(run,id){
 let count=0;
 for(const v of Object.values(run?.camilleShops||{}))if(v.bought?.includes(id))count++;
 return Math.min(products[id]?.cap||0,count);
}
function modifiers(run){
 const out={hp:0,mastery:0,haste:0,speed:0,damage:0,cost:0,recovery:0,heal:0};
 for(const [id,p] of Object.entries(products)){
  const count=purchased(run,id);
  for(const [k,v] of Object.entries(p.mods))out[k]=Math.min(rules.limits[k],out[k]+v*count);
 }
 return out;
}
function apply(p,mods,{addHealth=false}={}){
 const old=p.camilleFactors||{},newHP=1+mods.hp,oldHP=Number(old.hp)||1;
 if(newHP!==oldHP){
  const before=p.max;
  p.max=Math.max(1,Math.round((p.baseMax&&Number.isFinite(mods.powerHP)?p.baseMax*(1+mods.powerHP):p.max/oldHP)*newHP));
  p.hp=Math.min(p.max,Math.max(1,p.hp+(addHealth?p.max-before:0)));
 }
 const next={hp:newHP,speed:1+mods.speed,damage:1+mods.damage};
 for(const stat of ['speed','damage'])p[stat]=p[stat]/(Number(old[stat])||1)*next[stat];
 p.camilleFactors=next;
 p.camilleHaste=mods.haste;
 p.camilleHeal=mods.heal;
 p.masteryMax=Math.round(root.VBCombatFlow.tuning.max*(1+(p.statueMastery||0)+mods.mastery));
 p.masteryCost=1+mods.cost;
 p.masteryRecovery=1+mods.recovery;
 root.VBCombatFlow.normalize(p);
}
function buy(save,run,floor,id){
 const product=products[id],shop=getShop(run,floor);
 if(!Object.hasOwn(products,id)||!stock(run.seed,floor).includes(id)||shop.bought.includes(id)||purchased(run,id)>=product.cap)return 'unavailable';
 if(save.essence<product.price)return 'poor';
 save.essence-=product.price;shop.bought.push(id);return 'ok';
}
function bookMassage(save,shop){
 if(shop.massage)return 'unavailable';
 if(save.essence<rules.massage.price)return 'poor';
 save.essence-=rules.massage.price;shop.massage='pending';return 'ok';
}
function completeMassage(p,shop){
 if(shop.massage!=='pending')return false;
 shop.massage='done';
 p.hp=Math.min(p.max,p.hp+p.max*rules.massage.hp);
 const flow=root.VBCombatFlow;
 flow.restore(p,flow.capacity(p)*rules.massage.mastery);
 return true;
}
function lore(raw){
 return {intro:Math.min(dialogue.intro.length,Math.max(0,Number.isInteger(raw?.intro)?raw.intro:0)),
  visits:Math.min(99999,Math.max(0,Number.isInteger(raw?.visits)?raw.visits:0)),
  gwer:['met','beaten'].includes(raw?.gwer)?raw.gwer:''};
}
function isGwer(enemy){return enemy?.gwer===true||['gwer','minotaur-gwer'].includes(enemy?.species||enemy?.bossId)}
function noteGwer(state,stage){if(stage==='beaten'||state.gwer!=='beaten')state.gwer=stage}
const image=src=>typeof root.Image==='function'?Object.assign(new root.Image(),{src:'camille/'+src}):null;
const backdrop=image('room.png'),sprite=image('camille.webp'),chair=image('chair.png');
const icons=Object.fromEntries(Object.keys(products).map(id=>[id,image(id+'.png')]));
const loaded=i=>i?.complete&&i.naturalWidth;
function drawCamille(g,x,y,t){
 if(!loaded(sprite))return;
 const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const frame=reduced?0:Math.floor(Math.max(0,t)*9)%13;
 if(root.VBFeet)root.VBFeet.draw(g,sprite,frame*88,0,88,88,x,y);
 else g.drawImage(sprite,frame*88,0,88,88,Math.round(x)-44,Math.round(y)-76,88,88);
}
function draw(g,clock,run,floor,p){
 g.imageSmoothingEnabled=false;
 g.fillStyle='#171118';g.fillRect(0,0,360,500);
 if(loaded(backdrop))g.drawImage(backdrop,20,107,320,288);
 else{g.fillStyle='#58463f';g.fillRect(44,134,272,236)}
 g.fillStyle='#2e202a';g.fillRect(152,315,56,30);
 g.fillStyle='#b78458';g.fillRect(155,317,50,25);
 g.fillStyle='#783e4f';g.fillRect(158,320,44,19);
 g.fillStyle='#d2a471';
 for(let x=162;x<=198;x+=9){g.fillRect(x-1,326,3,7);g.fillRect(x-3,328,7,3)}
 g.fillStyle='#30282e';g.fillRect(281,327,16,4);g.fillRect(279,323,4,11);g.fillRect(295,323,4,11);
 g.fillStyle='#a49c97';g.fillRect(283,327,12,2);
 const resting=p.camilleScene,at=resting?{x:geometry.chair.x-35,y:geometry.chair.y+3}:geometry.desk;
 const glow=(x,y,n)=>{
  const gr=g.createRadialGradient(x,y,1,x,y,n);
  if(!gr?.addColorStop)return;
  gr.addColorStop(0,'#ffb25a38');gr.addColorStop(1,'#ffb25a00');
  g.fillStyle=gr;g.fillRect(x-n,y-n,n*2,n*2);
 };
 if(loaded(chair))g.drawImage(chair,geometry.chair.x-24,geometry.chair.y-37,48,48);
 if(!resting)drawCamille(g,at.x,at.y,clock);
 const stockIds=stock(run.seed,floor),shop=getShop(run,floor);
 g.fillStyle='#352230';g.fillRect(114,244,132,27);
 g.fillStyle='#89543d';g.fillRect(116,246,128,22);
 g.fillStyle='#d29a5b';g.fillRect(116,246,128,4);
 g.fillStyle='#513234';g.fillRect(120,260,120,4);
 stockIds.forEach((id,i)=>{
  if(!shop.bought.includes(id)&&loaded(icons[id]))g.drawImage(icons[id],123+i*23,230,21,21);
 });
 if(resting)drawCamille(g,at.x,at.y,clock);
 glow(74,172,26);glow(286,170,27);
 g.fillStyle='#b79869';g.fillRect(160,366,40,4);
 g.font='bold 11px Georgia';g.textAlign='center';g.fillStyle='#f9dca4';
 g.fillText('CAMILLE',180,190);
 g.fillText('Sortie',geometry.exit.x,geometry.exit.y-7);
}
root.VBCamille={products,rules,dialogue,geometry,stock,offer,normalizeRun,getShop,purchased,modifiers,apply,buy,bookMassage,completeMassage,lore,isGwer,noteGwer,draw};
})(globalThis);
