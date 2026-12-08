(function(root){
'use strict';
const create=(tag,cls='',label)=>{
 const element=root.document.createElement(tag);
 if(cls)element.className=cls;
 if(label!==undefined)element.textContent=label;
 return element;
};
const pixels={
 settings:['....##....','..#.##.#..','.########.','..##..##..','###....###','###....###','..##..##..','.########.','..#.##.#..','....##....'],
 stats:['.........#','.#.......#','.#.....###','.#.....#.#','.#..##.#.#','.#..##.#.#','.#..##.#.#','.#..##.#.#','.#.###.###','.#########'],
 close:['#........#','##......##','.##....##.','..##..##..','...####...','...####...','..##..##..','.##....##.','##......##','#........#'],
 turn:['...####...','..##..###.','..#.....##','......####','..........','.####.....','##..#..#..','.##...##..','..#####...','..........'],
 exit:['.######...','.#....#...','.#....#..#','.#..#...##','.#..######','.#......##','.#....#..#','.#....#...','.#....#...','.######...'],
 sound:['....##....','...###.#..','..####..#.','###.##.#.#','##..##.#.#','###.##.#.#','..####..#.','...###.#..','....##....','..........'],
 play:['...#......','...##.....','...###....','...####...','...#####..','...#####..','...####...','...###....','...##.....','...#......'],
 portal:['...####...','..##..##..','.##....##.','.##....##.','.##.#..##.','.##..#.##.','.##.#..##.','.##....##.','.########.','##########'],
 map:['..###..###','.##..####.','.#...#..#.','.#...#..#.','.#..##..#.','.#...#.##.','.#.###.##.','.#.#.####.','.###..##..','..........']
};
function icon(id){
 if(id.startsWith('hud-')){
  const image=create('span','vb-hud-icon');
  image.dataset.icon=id.slice(4);
  image.setAttribute('aria-hidden','true');
  return image;
 }
 if(!pixels[id])return root.VBArsenalUI.icon(id);
 const c=create('canvas','vb-pixel-icon');c.width=c.height=12;c.setAttribute('aria-hidden','true');
 const g=c.getContext('2d');g.fillStyle='#f6d590';
 pixels[id].forEach((row,y)=>[...row].forEach((p,x)=>{if(p==='#')g.fillRect(x+1,y+1,1,1)}));
 return c;
}
function animateAttack(image,style){
 if(root.document.documentElement?.dataset?.uiMotion==='off'||root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
 image.getAnimations?.().forEach(animation=>animation.cancel());
 const motion=style==='sword'
  ?[{transform:'rotate(-18deg)'},{transform:'rotate(14deg) scale(1.12)',offset:.42},{transform:'none'}]
  :[{transform:'translate(-2px, 2px)'},{transform:'translate(3px, -3px) scale(1.12)',offset:.42},{transform:'none'}];
 image.animate?.(motion,{duration:220,easing:'ease-out'});
}
function button(label,fn,glyph){
 const b=create('button','vb-button');b.type='button';b.onclick=fn;
 if(glyph)b.append(icon(glyph));
 if(label)b.append(create('span','',label));
 return b;
}
function closeClick(label,fn,glyph='close'){
 const b=button('',fn,glyph);b.classList.add('vb-close');b.title=label;b.setAttribute('aria-label',label);
 return b;
}
function card(action,title,sub,art,glyph,fn){
 const b=button('',fn);b.dataset.action=action;b.classList.add('vb-portal-card');
 const img=create('img');img.src='ui/'+art+'.png';img.alt='';
 const copy=create('span','vb-card-copy');
 copy.append(icon(glyph),create('strong','',title),create('small','',sub));b.append(img,copy);
 return b;
}
let portalSheet;
function previewPortal(canvas,visual){
 if(!portalSheet&&typeof root.Image==='function')portalSheet=Object.assign(new root.Image(),{src:'town/portal-animated.png'});
 const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
 let last=-100;
 function frame(now){
  if(!canvas.isConnected)return;
  const active=visual()&&!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if(now-last>50){
   last=now;g.clearRect(0,0,124,152);
   const clock=active?now/1000:0;
   root.VBSaintCyr.drawPortal(g,portalSheet,{x:62,y:148},clock,!active);
   if(active)for(let i=0;i<13;i++){
    const r=(1-(clock*.57+i*.17)%1)*50;
    g.fillStyle=i%2?'#a2cdff':'#bc92fa';g.globalAlpha=Math.min(1,r*.04);
    g.fillRect(Math.round(62+Math.sin(i*3.81+clock)*r),Math.round(75+Math.cos(i*3.81+clock)*r),i%4?1:2,i%4?1:2);
   }
   g.globalAlpha=1;
  }
  if(root.requestAnimationFrame)root.requestAnimationFrame(frame);
 }
 root.requestAnimationFrame?.(frame);
}
function portal(panel,ctx,special=false){
 const shell=create('div','vb-portal'),art=create('aside','vb-portal-art'),copy=create('section','vb-portal-copy'),cards=create('div','vb-portal-cards');
 const canvas=create('canvas');canvas.width=124;canvas.height=152;canvas.setAttribute('aria-hidden','true');
 art.append(canvas);
 const title=create('h2','',special?'Expéditions et défis':'Le Donjon Ultime');
 copy.append(title);
 if(special){
  const list=create('div','vb-portal-trials');
  for(const entry of ctx.trials){
   const b=button(entry.title,entry.run,entry.icon||'equipment');
   b.disabled=!!entry.disabled;
   if(entry.note)b.append(create('small','',entry.note));
   list.append(b);
  }
  copy.append(list,button('Retour au portail',()=>portal(panel,ctx),'turn'));
 }else{
  copy.append(create('p','','Les profondeurs t’attendent.'));
  cards.append(card('portal-start','Nouvelle expédition','Étage 1 · Record '+(ctx.record||'—'),'expedition-entry','portal',ctx.start));
  cards.append(card('portal-trials','Expéditions et défis','Défis quotidiens, contrats et donjons','expedition-trials','map',()=>portal(panel,ctx,true)));
  copy.append(cards);
 }
 shell.append(art,copy,closeClick('Fermer le portail',ctx.close));panel.replaceChildren(shell);previewPortal(canvas,ctx.motion);
}
const settingsTabs=[['audio','Audio'],['display','Affichage'],['controls','Contrôles'],['game','Jeu']];
function field(label,control){
 const line=create('label','vb-setting-row');line.append(create('span','',label),control);return line;
}
function settings(panel,ctx,tab){
 const heading=create('header','vb-interface-head');heading.append(create('h2','','Paramètres'),closeClick('Fermer les paramètres',ctx.close));
 const layout=create('div','vb-settings-layout'),nav=create('nav','vb-panel-tabs'),content=create('section','vb-settings-body');
 nav.setAttribute('aria-label','Paramètres de Valebrume');
 for(const [id,title] of settingsTabs){
  const b=button(title,()=>settings(panel,ctx,id));b.setAttribute('aria-pressed',String(tab===id));nav.append(b);
 }
 function toggle(key,label){
  const input=create('input');input.type='checkbox';input.checked=ctx.values()[key];
  input.onchange=()=>ctx.set(key,input.checked);
  content.append(field(label,input));
 }
 function range(key,label,min=0,max=100){
  const box=create('span','vb-range'),input=create('input'),value=create('output','',ctx.values()[key]+' %');
  input.type='range';input.min=min;input.max=max;input.value=ctx.values()[key];
  input.oninput=()=>{value.textContent=input.value+' %';ctx.set(key,Number(input.value))};
  box.append(input,value);content.append(field(label,box));
 }
 function select(key,label,choices){
  const input=create('select');
  for(const [id,title] of choices){const option=create('option','',title);option.value=id;input.append(option)}
  input.value=ctx.values()[key];input.onchange=()=>ctx.set(key,input.value);
  content.append(field(label,input));
 }
 if(tab==='audio'){
  range('master','Volume général');toggle('music','Musique');range('musicVolume','Volume de la musique');
  toggle('sfx','Effets sonores');range('sfxVolume','Volume des effets');
 }else if(tab==='display'){
  content.append(button('Plein écran',ctx.fullscreen,'turn'));
  range('particles','Intensité des particules');toggle('shake','Secousses de caméra');
  toggle('animations','Animations des interfaces');toggle('damage','Nombres de dégâts');
  select('quality','Qualité des effets',[['low','Faible'],['normal','Normale'],['high','Élevée']]);
 }else if(tab==='controls'){
  range('stickSize','Taille du joystick',75,125);range('buttons','Taille des boutons',80,115);
  range('opacity','Opacité des contrôles',35,100);
  select('stickPosition','Position du joystick',[['corner','Coin gauche'],['inset','Décalé vers le centre']]);
  content.append(button('Réinitialiser la disposition',()=>{ctx.resetControls();settings(panel,ctx,'controls')},'turn'));
 }else{
  content.append(button('Reprendre',ctx.close,'play'),button('Statistiques d’Anzalone',ctx.stats,'stats'));
  for(const [text,fn,glyph] of ctx.links)content.append(button(text,fn,glyph));
  content.append(button('Quitter Valebrume',ctx.quit,'exit'));
 }
 layout.append(nav,content);panel.replaceChildren(heading,layout);
}
function stats(panel,ctx){
 const heading=create('header','vb-interface-head');heading.append(create('h2','','Statistiques d’Anzalone'),closeClick('Fermer les statistiques',ctx.close));
 const layout=create('div','vb-stats-layout'),stand=create('aside','vb-stats-hero'),tabs=create('nav','vb-stat-tabs'),values=create('div','vb-stat-values');
 const canvas=create('canvas','arsenal-portrait');canvas.width=canvas.height=112;canvas.setAttribute('aria-label','Anzalone');
 stand.append(canvas);
 const data=ctx.data();
 function pick(id){
  const page=data.find(g=>g.id===id)||data[0];
  const list=create('dl','vb-stat-grid');
  for(const [label,value] of page.rows){list.append(create('dt','',label),create('dd','',String(value)))}
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.stats===page.id));
  values.replaceChildren(list);
 }
 for(const category of data){
  const btn=button(category.name,()=>pick(category.id));btn.dataset.stats=category.id;tabs.append(btn);
 }
 const right=create('section','vb-stat-pages');right.append(tabs,values);layout.append(stand,right);
 panel.replaceChildren(heading,layout);pick(data[0].id);
 let last=-100;
 function draw(t){
  if(!canvas.isConnected)return;
  if(t-last>90){last=t;ctx.preview(canvas,ctx.motion()?t/1000:0)}
  root.requestAnimationFrame?.(draw);
 }
 root.requestAnimationFrame?.(draw);
}
root.VBPresentationUI={portal,settings,stats,button,icon,animateAttack,installButton:(b,name,glyph,fn)=>{
 b.replaceChildren(icon(glyph));b.title=name;b.setAttribute('aria-label',name);b.onclick=fn;
}};
})(globalThis);
