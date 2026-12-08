/* Permanent Parangon — independent of spendable essence and legacy ranks. */
(function createParagon(root){
'use strict';
const thresholds=[1,5,12,22,35,50,70,95,125,160,200,245,295,350,410,480,520,560,605,650,700,750,805,860,920,980,1045,1110,1180,1250,1325,1400,1480,1560,1645,1730,1820,1910,2005,2100];
const legacyThresholds=[1,33,65,110,175,260,375,530,730,990,1320,1740,2270,2930,3750,4800];
const safeInt=(n,cap=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)?Math.min(cap,Math.max(0,n)):0;
const offset=s=>thresholds[s.legacyPoints-1]||0;
const nextTarget=s=>{const t=thresholds[earned(s)];return t===undefined?null:t-offset(s)};
const branches=[
['braise','Braise · Attaque','✷','damage','Contrecoup','Première attaque réussie après une esquive : +20 % de dégâts. Recharge 8 s.'],
['roche','Roche · Défense','⬟','hp','Dernier Rempart','Une fois par salle, réduit de moitié le premier coup qui ferait passer sous 30 % de PV.'],
['brume','Brume · Mobilité','≋','speed','Pas fantôme','Après un coup subi : +20 % de vitesse pendant 1,5 s. Recharge 10 s.'],
['lanterne','Lanterne · Survie','✧','heal','Répit','Récupère 3 % des PV max après chaque salle de combat vidée.']
];
const nodes=[{id:'core',name:'Cœur des conquêtes',x:400,y:400,cost:0,links:[],symbol:'✦',desc:'Point de départ gratuit.'}];
for(const [k,b] of branches.entries()){
const [id,label,symbol,stat,major,desc]=b;
const coords=[[0,102],[-78,175],[78,175],[-78,245],[78,245],[0,310]];
const names=['Éveil','Sentier gauche','Sentier droit','Maîtrise gauche','Maîtrise droite',major];
const links=[['core'],[id+'0'],[id+'0'],[id+'1'],[id+'2'],[id+'3',id+'4']];
for(let i=0;i<6;i++){const [x,y]=coords[i],ang=k*Math.PI/2;nodes.push({id:id+i,branch:label,name:i===5?major:label.split(' · ')[0]+' — '+names[i],x:400+.57*(x*Math.cos(ang)+y*Math.sin(ang)),y:400+.57*(x*Math.sin(ang)-y*Math.cos(ang)),cost:i===5?2:1,major:i===5,links:links[i],symbol:i===5?['⟐','⛨','⟡','✺'][k]:symbol,stat:i===5?null:stat,value:i===0||i===3||i===4?.02:.01,desc:i===5?desc:'+'+(i===0||i===3||i===4?2:1)+' % '+({damage:'dégâts',hp:'PV max',speed:'vitesse',heal:'soins reçus'}[stat])});}
}
const statNames={damage:'dégâts',hp:'PV max',speed:'vitesse',heal:'soins reçus',crit:'chance critique',haste:'cadence',reduce:'réduction des dégâts',steal:'vol de vie'};
const outer=[['braise','Flamme souveraine','damage','✷','#e19b64'],['roche','Citadelle','hp','⬟','#dbbd83'],['brume','Vent souverain','speed','≋','#a2c6de'],['lanterne','Aube éternelle','heal','✧','#a9ce9e']];
const diagonal=[['foudre','Foudre','crit','ϟ','#e8c46d'],['acier','Acier','reduce','⛨','#abbacb'],['sang','Sang','steal','♦','#e08a9c'],['astre','Astres','haste','✶','#c2a8ef']];
function addBranch(def,ang,coords,parents,outerPath=false){const [id,label,stat,symbol,tone]=def;for(let i=0;i<coords.length;i++){const [x,y]=coords[i],major=i===coords.length-1,rank=outerPath?'ext':'',value=major?(stat==='heal'?.06:stat==='steal'?.02:.04):stat==='steal'?.005:.01;nodes.push({id:id+rank+i,branch:label,name:major?label+' · Couronne':label+' · Rune '+(i+1),x:400+x*Math.cos(ang)+y*Math.sin(ang),y:400+x*Math.sin(ang)-y*Math.cos(ang),cost:major?2:1,major,links:parents[i].map(k=>typeof k==='number'?id+rank+k:k),symbol:major?'✺':symbol,stat,value,tone,desc:'+'+Math.round(value*1000)/10+' % '+statNames[stat]})}}
for(let i=0;i<4;i++){const id=outer[i][0];addBranch(outer[i],i*Math.PI/2,[[0,224],[-36,266],[36,266],[-37,314],[37,314],[0,355]],[[id+'5'],[0],[0],[1],[2],[3,4]],true);addBranch(diagonal[i],i*Math.PI/2+Math.PI/4,[[0,62],[0,112],[-28,163],[28,163],[-28,218],[28,218],[0,272],[0,342]],[['core'],[0],[1],[1],[2],[3],[4,5],[6]])}
const byId=id=>nodes.find(n=>n.id===id);
const earned=s=>thresholds.filter(t=>offset(s)+s.rooms>=t).length;
const spent=s=>s.owned.reduce((v,id)=>v+(byId(id)?.cost||0),0);
const points=s=>earned(s)-spent(s);
const neighbors=n=>[...new Set([...n.links,...nodes.filter(v=>v.links.includes(n.id)).map(v=>v.id)])];
const canBuy=(s,id)=>{const n=byId(id);return !!n&&n.cost>0&&!s.owned.includes(id)&&neighbors(n).some(x=>x==='core'||s.owned.includes(x))&&points(s)>=n.cost};
function normalize(raw){const legacyPoints=raw?.version===4?safeInt(raw.legacyPoints,16):legacyThresholds.filter(t=>safeInt(raw?.total)>=t).length;let s={version:4,rooms:raw?.version===4?safeInt(raw.rooms):0,legacyPoints,owned:[],resets:safeInt(raw?.resets)};let pending=Array.isArray(raw?.owned)?raw.owned.filter(id=>typeof id==='string'):[];for(let i=0;i<nodes.length;i++){let before=s.owned.length;for(const id of pending)if(canBuy(s,id))s.owned.push(id);if(s.owned.length===before)break}return s}
function gain(s,n=1){if(!Number.isSafeInteger(n)||n<=0)return 0;const before=earned(s);s.rooms=Math.min(Number.MAX_SAFE_INTEGER,s.rooms+n);return earned(s)-before}
function buy(s,id){if(!canBuy(s,id))return false;s.owned.push(id);return true}
const resetCost=s=>Math.min(5,s.resets);
function reset(s,wallet){const price=resetCost(s);if(!s.owned.length||(price>0&&(!wallet||!Number.isSafeInteger(wallet.seals)||wallet.seals<price)))return false;if(price)wallet.seals-=price;s.owned=[];s.resets=Math.min(Number.MAX_SAFE_INTEGER,s.resets+1);return true}
function stats(s){const out={damage:0,hp:0,speed:0,heal:0,crit:0,haste:0,reduce:0,steal:0,counter:false,rempart:false,ghost:false,rest:false};for(const id of s.owned){const n=byId(id);if(n?.stat)out[n.stat]+=n.value}for(const [key,id] of [['counter','braise5'],['rempart','roche5'],['ghost','brume5'],['rest','lanterne5']])out[key]=s.owned.includes(id);return out}
function mount(page,s,{editable,onClose,onBuy,onReset,canReset=()=>true}){
page.replaceChildren();page.classList.add('vb-constellation');
const el=(tag,cls,label)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(label!==undefined)a.textContent=label;return a};
const header=el('div','pg-header'),heading=el('div','pg-heading');heading.append(el('small','pg-eyebrow','VALEBRUME · LES HUIT VOIES'),el('h2','pg-title','Parangon'));const close=el('button','pg-close','✕ Fermer');close.onclick=onClose;header.append(heading,close);page.append(header);
const status=el('div','pg-status'),balance=el('strong','pg-balance'),progress=el('span','pg-progress');status.append(balance,progress);page.append(status);
const controls=el('div','pg-controls'),minus=el('button','pg-zoom','−'),plus=el('button','pg-zoom','+'),fit=el('button','pg-fit','Recentrer'),resetBtn=el('button','pg-fit','Réinitialiser');resetBtn.hidden=!editable;controls.append(minus,fit,plus,resetBtn);page.append(controls);
const view=el('div','pg-view'),board=el('div','pg-board'),svg=el('div','pg-lines');view.append(board);board.append(svg);page.append(view);
const detail=el('section','pg-detail'),title=el('h3','pg-detail-title'),desc=el('p','pg-detail-desc'),buyBtn=el('button','pg-buy','Débloquer');detail.append(title,desc,buyBtn);page.append(detail);
let selected='core',zoom=1,tx=0,ty=0;const buttons=new Map();
for(const n of nodes){const b=el('button','pg-node',n.symbol);b.style.left=n.x/8+'%';b.style.top=n.y/8+'%';b.dataset.rune=n.id;b.style.setProperty('--rune-tone',n.tone||'#d9a475');b.onclick=e=>{if(e.detail===0){selected=n.id;refresh()}};board.append(b);buttons.set(n.id,b)}
const owned=id=>id==='core'||s.owned.includes(id),linked=n=>neighbors(n).some(owned);
function refresh(){
balance.textContent=points(s)+' point(s) disponible(s) · '+earned(s)+'/'+thresholds.length;const next=nextTarget(s);progress.textContent='Salles de combat conquises : '+s.rooms.toLocaleString('fr-FR')+(next!==null?' / '+next.toLocaleString('fr-FR'):' · maximum atteint')+(s.legacyPoints?' · '+s.legacyPoints+' point(s) historique(s) conservé(s)':'');
svg.innerHTML='<svg viewBox="0 0 800 800" aria-hidden="true"><defs><radialGradient id="disk"><stop stop-color="#402023"/><stop offset=".65" stop-color="#241a1c"/><stop offset="1" stop-color="#120e12"/></radialGradient></defs><circle cx="400" cy="400" r="382" fill="url(#disk)" stroke="#916039" stroke-width="2"/><path d="M400 18 L782 400 400 782 18 400 Z" fill="none" stroke="#b08355" stroke-opacity=".55" stroke-width="2"/><circle cx="400" cy="400" r="349" fill="none" stroke="#57302b" stroke-dasharray="3 8"/><circle cx="400" cy="400" r="270" fill="none" stroke="#633830" stroke-width="1"/><circle cx="400" cy="400" r="185" fill="none" stroke="#633830" stroke-dasharray="2 8"/>'+Array.from({length:64},(_,i)=>{const a=i*2.39996323,r=120+(i*53%238);return '<circle class="pg-ember" cx="'+(400+Math.cos(a)*r)+'" cy="'+(400+Math.sin(a)*r)+'" r="'+(i%3+1)+'" fill="#d15b3d" opacity=".55"/>'}).join('')+nodes.flatMap(n=>n.links.map(id=>{const a=byId(id);return '<path d="M'+a.x+' '+a.y+' L'+n.x+' '+n.y+'" fill="none" stroke="'+(owned(id)&&owned(n.id)?'#edaa63':linked(n)?(n.tone||'#b6553f'):'#59332d')+'" stroke-width="'+(owned(id)&&owned(n.id)?5:3)+'"/>'})).join('')+'<g font-family="Georgia" font-size="16" letter-spacing="2" fill="#d9b786" text-anchor="middle"><text x="400" y="14">BRAISE</text><text x="400" y="795">BRUME</text><text x="400" y="14" transform="rotate(90 400 400)">ROCHE</text><text x="400" y="14" transform="rotate(-90 400 400)">LANTERNE</text><text x="703" y="84" fill="#e8c46d">FOUDRE</text><text x="703" y="730" fill="#abbacb">ACIER</text><text x="97" y="730" fill="#e08a9c">SANG</text><text x="97" y="84" fill="#c2a8ef">ASTRES</text></g></svg>';
for(const n of nodes){const b=buttons.get(n.id);b.className='pg-node '+(n.major?'major ':'')+(n.id==='core'?'heart ':'')+(owned(n.id)?'acquired':linked(n)?'available':'locked')+(selected===n.id?' selected':'');b.setAttribute('aria-label',n.name+(owned(n.id)?' · acquise':linked(n)?' · reliée':' · verrouillée'));b.setAttribute('aria-pressed',String(selected===n.id))}
const n=byId(selected);title.textContent=n.name;desc.textContent=n.desc+(n.cost?' · Coût : '+n.cost+' point(s) · Prérequis : '+neighbors(n).map(id=>byId(id).name).join(' ou '):'');buyBtn.disabled=!editable||!canBuy(s,n.id);buyBtn.textContent=owned(n.id)?'Rune acquise':!editable?'Lecture seule pendant la run':!linked(n)?'Prérequis non acquis':points(s)<n.cost?'Points insuffisants':'Débloquer · '+n.cost+' point(s)';resetBtn.textContent='Reset · '+(resetCost(s)?resetCost(s)+' sceau(x)':'gratuit');resetBtn.disabled=!s.owned.length||!canReset();resetBtn.title=canReset()?'Réinitialiser les points':'Sceaux royaux insuffisants';
}
function paint(){const size=Math.max(1,Math.min(view.clientWidth,view.clientHeight)-8);const limitX=Math.max(0,(size*zoom-view.clientWidth)/2),limitY=Math.max(0,(size*zoom-view.clientHeight)/2);tx=Math.max(-limitX,Math.min(limitX,tx));ty=Math.max(-limitY,Math.min(limitY,ty));board.style.width=size+'px';board.style.height=size+'px';board.style.transform='translate('+tx+'px,'+ty+'px) scale('+zoom+')';}
function center(){zoom=1;tx=ty=0;paint()}
minus.onclick=()=>{zoom=Math.max(1,zoom-.5);if(zoom===1)tx=ty=0;paint()};plus.onclick=()=>{zoom=Math.min(7,zoom+.5);paint()};fit.onclick=center;
buyBtn.onclick=()=>{if(editable&&onBuy(selected))refresh()};resetBtn.onclick=()=>{if(editable&&onReset())refresh()};
const ptr=new Map();let start=null,drag=false,prevDistance=0;
function distance(){const a=[...ptr.values()];return a.length>=2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0}
view.onpointerdown=e=>{if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});view.setPointerCapture(e.pointerId);if(ptr.size===1){start={x:e.clientX,y:e.clientY,id:e.target.closest('[data-rune]')?.dataset.rune};drag=false}else{drag=true;prevDistance=distance()}};
view.onpointermove=e=>{const old=ptr.get(e.pointerId);if(!old)return;ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptr.size>=2){const d=distance();if(prevDistance>0)zoom=Math.max(1,Math.min(7,zoom*d/prevDistance));prevDistance=d;drag=true;paint()}else if(start){if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>6)drag=true;if(drag){tx+=e.clientX-old.x;ty+=e.clientY-old.y;paint()}}};
function end(e){if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(!ptr.size){if(e.type==='pointerup'&&!drag&&start?.id){selected=start.id;refresh()}start=null;prevDistance=0}else drag=true}
view.onpointerup=end;view.onpointercancel=end;view.onlostpointercapture=end;view.onwheel=e=>{e.preventDefault();zoom=Math.max(1,Math.min(7,zoom+(e.deltaY<0?.25:-.25)));paint()};
const ro=typeof ResizeObserver==='function'?new ResizeObserver(paint):null;ro?.observe(view);center();refresh();return()=>ro?.disconnect();
}
root.VBParagon={thresholds,nextTarget,nodes,normalize,gain,buy,reset,resetCost,points,earned,spent,stats,canBuy,mount};
})(globalThis);
