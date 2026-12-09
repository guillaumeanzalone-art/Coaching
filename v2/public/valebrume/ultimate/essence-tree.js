(function(root){'use strict';
const C=root.VBTreeConfig,L=root.VBParagon,P=root.VBProgression,Skills=root.VBSkillLoadout;
const center={id:'core',name:'Cœur de Valebrume',desc:'Point de départ gratuit.',x:0,y:0,tone:'#ebc784',icon:'✦',type:'core',cost:0,links:[]};
const nodes=[center],size=3800,step=42;
const names={damage:'dégâts',crit:'chance critique',hp:'PV max',heal:'soins reçus',reduce:'réduction des dégâts',armor:'armure',speed:'vitesse',haste:'cadence',steal:'vol de vie',essence:'essences'};
function statText(m){return Object.entries(m).map(([k,v])=>'+'+(k==='armor'?v:Math.round(v*1000)/10+' %')+' '+names[k]).join(' · ')}
for(const [i,p] of C.paths.entries())for(let j=1;j<=C.length;j++){
 const angle=i*Math.PI/3-Math.PI/2,ring=Math.ceil(j/C.nodesPerRing),major=j%C.majorEvery===0,skill=p.skills[j],ultimate=j===C.length,entry=ultimate?p.ultimate:skill;
 const r=j*step,w=Math.sin(j*.72)*Math.min(22,j*3),[stat,value]=p.pattern[(j-1)%p.pattern.length],mods=ultimate?entry[3]:skill?{}:{[stat]:value*(major?3:1)};
 const links=[j===1?'core':p.id+'-'+(j-1)];if(C.bridges.includes(j))links.push(C.paths[(i+5)%6].id+'-'+j);
 nodes.push({id:p.id+'-'+j,branch:p.id,name:entry?entry[1]:p.name+' · '+(major?'Maîtrise ':'Rune ')+j,desc:entry?entry[2]:statText(mods),skill:entry?.[0],mods,ring,cost:C.costs[Math.min(ring-1,C.costs.length-1)],type:ultimate?'ultimate':skill?'skill':major?'major':'minor',tone:p.tone,icon:entry?'✦':p.icon,x:Math.cos(angle)*r-Math.sin(angle)*w,y:Math.sin(angle)*r+Math.cos(angle)*w,links});
}
const byId=new Map(nodes.map(n=>[n.id,n])),adj=new Map(nodes.map(n=>[n.id,[]]));
for(const n of nodes)for(const id of n.links){adj.get(id).push(n.id);adj.get(n.id).push(id)}
const int=(n)=>Number.isSafeInteger(n)&&n>=0?n:0,owned=(s,id)=>id==='core'||s.owned.includes(id),linked=(s,id)=>adj.get(id)?.some(v=>owned(s,v)),spent=s=>s.owned.reduce((a,id)=>a+int(s.paid[id]),0);
function normalize(raw){const s={version:4,treeVersion:1,rooms:int(raw?.rooms),legacyPoints:0,owned:[],paid:{},resets:int(raw?.resets),loadout:{primary:null},lesson:0};
 if(raw?.treeVersion!==1)return s;
 const remaining=new Set(Array.isArray(raw.owned)?raw.owned.filter(id=>byId.has(id)&&id!=='core'):[]);
 for(let i=0;i<nodes.length&&remaining.size;i++){let count=0;for(const id of remaining){if(!linked(s,id))continue;s.owned.push(id);s.paid[id]=Number.isSafeInteger(raw.paid?.[id])&&raw.paid[id]>0?raw.paid[id]:byId.get(id).cost;remaining.delete(id);count++}if(!count)break}
 if(Skills){const {assignments,lesson}=Skills.normalize(raw,id=>has(s,id));s.loadout=assignments;s.lesson=lesson}
 return s;
}
function migrate(save,raw){if(raw?.treeVersion===1){save.paragonV3=normalize(raw);return 0}
 const old=L.normalize(raw),legacy=L.spent(old)*C.legacyPointEssence;let refund=legacy;
 for(const path of P.paths)for(let i=0;i<(save.paragon?.ranks?.[path.id]||0);i++)refund+=P.nodeCost(path.id,i);
 save.paragon=P.normalize({});save.paragonV3=normalize({rooms:old.rooms,resets:0});save.essence=Math.min(P.CAP,int(save.essence)+refund);return refund;
}
const priorSkill=(s,id)=>{const n=byId.get(id);return !n?.skill||nodes.filter(v=>v.branch===n.branch&&v.skill&&v.ring<=n.ring&&Number(v.id.split('-').at(-1))<Number(id.split('-').at(-1))).every(v=>owned(s,v.id))};
const canBuy=(s,id,wallet)=>!!byId.get(id)?.cost&&!owned(s,id)&&linked(s,id)&&priorSkill(s,id)&&int(wallet?.essence)>=byId.get(id).cost;
function buy(s,id,wallet){if(!canBuy(s,id,wallet))return false;const cost=byId.get(id).cost;wallet.essence-=cost;s.owned.push(id);s.paid[id]=cost;return true}
const resetCost=s=>s.resets?C.resetBase+(s.resets-1)*C.resetStep:0;
function canReset(s,w){return s.owned.length>0&&w.essence>=resetCost(s)&&w.essence-resetCost(s)+spent(s)<=P.CAP}
function reset(s,w){if(!canReset(s,w))return false;w.essence+=spent(s)-resetCost(s);s.owned=[];s.paid={};s.resets++;if(s.loadout)for(const slot of Object.keys(s.loadout))s.loadout[slot]=null;return true}
function stats(s){const out={damage:0,hp:0,speed:0,heal:0,crit:0,haste:0,reduce:0,steal:0,armor:0,essence:0,skills:{}};for(const id of s.owned){const n=byId.get(id);if(!n)continue;for(const [k,v] of Object.entries(n.mods||{}))out[k]=(out[k]||0)+v;if(n.skill)out.skills[n.skill]=true}return out}
const has=(s,id)=>s.owned.some(k=>byId.get(k)?.skill===id);
const comboLength=s=>has(s,'reverse')?(has(s,'whirl')?3:2):1;
function visibility(s){const known=new Set(['core',...s.owned]);for(const id of [...known])for(const v of adj.get(id)||[])known.add(v);const silhouettes=new Set();for(const p of C.paths){const n=nodes.find(n=>n.branch===p.id&&n.type==='skill'&&!owned(s,n.id));if(n&&!known.has(n.id))silhouettes.add(n.id)}return {known,silhouettes}}
function mount(page,s,{editable,wallet,onClose,onBuy,onReset,guide,onSkills}){
 const el=(tag,cls,label)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(label!==undefined)a.textContent=label;return a},button=(cls,label,fn)=>{const b=el('button',cls,label);b.onclick=fn;return b};
 page.replaceChildren();page.className='vb-essence-tree';
 const head=el('div','et-head'),title=el('strong','','Parangon · Les six voies'),balance=el('span','et-balance'),close=button('et-close','✕',onClose);head.append(title,balance,close);
 const tools=el('div','et-tools'),view=el('div','et-view'),board=el('div','et-board'),mini=el('div','et-mini'),detail=el('div','et-detail'),name=el('h3'),desc=el('p'),buyBtn=button('et-buy','Débloquer',()=>{if(editable&&onBuy(selected)){const n=byId.get(selected);refresh();if(n.skill){notice.textContent='Nouvelle compétence · '+n.name+' — '+n.desc;notice.hidden=false;clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,3200)}}}),notice=el('div','et-notice');
 let selected='core',zoom=1,tx=0,ty=0,timer=0;notice.hidden=true;
 const fit=button('','Recentrer',()=>{zoom=1;tx=ty=0;paint()}),minus=button('','−',()=>{zoom=Math.max(.15,zoom*.8);paint()}),plus=button('','+',()=>{zoom=Math.min(2.5,zoom*1.25);paint()}),resetBtn=button('','Réinitialiser',()=>{if(editable&&onReset()){selected='core';refresh()}});resetBtn.hidden=!editable||!!guide;tools.append(minus,fit,plus,resetBtn);
 if(onSkills)tools.append(button('et-skills','Compétences',onSkills));
 detail.append(name,desc,buyBtn);view.append(board,mini,notice);page.append(head,tools,view,detail);
 const coord=n=>[n.x+size/2,n.y+size/2];
 function paint(){board.style.transform='translate('+tx+'px,'+ty+'px) scale('+zoom+')';const vw=view.clientWidth||300,vh=view.clientHeight||300;mini.style.setProperty('--mini-x',50-tx/zoom/size*100+'%');mini.style.setProperty('--mini-y',50-ty/zoom/size*100+'%');mini.style.setProperty('--mini-w',Math.min(100,vw/zoom/size*100)+'%');mini.style.setProperty('--mini-h',Math.min(100,vh/zoom/size*100)+'%')}
 function refresh(){balance.textContent='◆ '+wallet.essence.toLocaleString('fr-FR');const {known,silhouettes}=visibility(s),suggested=guide?.();
 if(suggested){selected=suggested;const n=byId.get(selected);tx=-n.x*zoom;ty=-n.y*zoom}
 const visible=nodes.filter(n=>known.has(n.id)||silhouettes.has(n.id));
 const links=nodes.flatMap(n=>n.links.filter(id=>known.has(id)&&known.has(n.id)).map(id=>{const a=byId.get(id),[x,y]=coord(a),[xx,yy]=coord(n),lit=owned(s,id)&&owned(s,n.id);return '<path d="M'+x+' '+y+' L'+xx+' '+yy+'" stroke="'+(lit?n.tone:'#4c4658')+'" stroke-width="'+(lit?5:2)+'" fill="none"/>'})).join('');
 board.replaceChildren();const lines=el('div','et-lines');lines.innerHTML='<svg viewBox="0 0 '+size+' '+size+'">'+links+'</svg>';board.append(lines);
 for(const n of visible){const [x,y]=coord(n),fog=silhouettes.has(n.id),b=button('et-node '+n.type+(owned(s,n.id)?' owned':fog?' fog':' available')+(selected===n.id?' selected':'')+(suggested===n.id?' lesson-focus':''),fog?'?':n.icon,()=>{selected=n.id;refresh()});b.dataset.node=n.id;b.style.left=x+'px';b.style.top=y+'px';b.style.setProperty('--tone',n.tone);b.setAttribute('aria-label',fog?'Compétence inconnue':n.name);board.append(b)}
 const n=byId.get(selected),fog=!known.has(selected);name.textContent=fog?'Compétence inconnue':n.name;desc.textContent=fog?'Poursuis cette voie pour la découvrir.':n.desc+(n.cost?' · '+n.cost+' essences':'');buyBtn.disabled=!editable||!canBuy(s,selected,wallet);buyBtn.textContent=owned(s,selected)?'Acquis':!editable?'Lecture seule':fog||!linked(s,selected)?'Non relié':!priorSkill(s,selected)?'Compétence précédente requise':wallet.essence<n.cost?'Essences insuffisantes':'Débloquer · '+n.cost+' ◆';
 resetBtn.textContent='Reset · '+(resetCost(s)?resetCost(s)+' ◆':'gratuit');resetBtn.disabled=!canReset(s,wallet);
 mini.innerHTML='<svg viewBox="0 0 100 100">'+visible.map(n=>'<circle cx="'+(50+n.x/size*100)+'" cy="'+(50+n.y/size*100)+'" r="1.1" fill="'+n.tone+'" opacity="'+(owned(s,n.id)?1:.5)+'"/>').join('')+'</svg><i></i>';paint();
 }
 const pointers=new Map();let start=null,drag=false,prev=0;
 const distance=()=>{const a=[...pointers.values()];return a.length>1?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0};
 view.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});view.setPointerCapture(e.pointerId);if(pointers.size===1){start={x:e.clientX,y:e.clientY,id:e.target.closest('[data-node]')?.dataset.node};drag=false}else{drag=true;prev=distance()}};
 view.onpointermove=e=>{const old=pointers.get(e.pointerId);if(!old)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>1){const d=distance();if(prev)zoom=Math.max(.15,Math.min(2.5,zoom*d/prev));prev=d;drag=true;paint()}else if(start){if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>6)drag=true;if(drag){tx+=e.clientX-old.x;ty+=e.clientY-old.y;paint()}}};
 const end=e=>{if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(!pointers.size){if(e.type==='pointerup'&&!drag&&start?.id){selected=start.id;refresh()}start=null;prev=0}else drag=true};
 view.onpointerup=end;view.onpointercancel=end;view.onlostpointercapture=end;view.onwheel=e=>{e.preventDefault();zoom=Math.max(.15,Math.min(2.5,zoom*(e.deltaY<0?1.12:.89)));paint()};refresh();return()=>clearTimeout(timer);
}
root.VBParagon={nodes,normalize,migrate,buy,reset,resetCost,canReset,canBuy,spent,stats,has,comboLength,visibility,mount,gain:(s,n=1)=>{s.rooms+=int(n);return 0},earned:s=>1+s.owned.length,points:s=>s.owned.length};
})(globalThis);
