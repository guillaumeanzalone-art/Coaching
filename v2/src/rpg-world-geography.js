import {DUNGEON_REGIONS} from './rpg-world-dungeon.js'
import {prairieSafe} from './rpg-world-prairie.js'
import {EXPANSION_MOBS as M} from './rpg-world-expansion.js'
// World geography is independent of the renderer and save format. Each link has two physical exits.
const palettes={
 meadow:{grass:[111,150,81],road:[190,170,123],fog:[.64,.74,.56]},
 woodland:{grass:[65,105,69],road:[157,143,104],fog:[.46,.65,.49]},
 sand:{grass:[190,153,96],road:[224,191,139],fog:[.79,.67,.45]},
 coast:{grass:[88,139,123],road:[191,180,139],fog:[.48,.68,.70]},
 mountain:{grass:[114,131,143],road:[165,164,155],fog:[.60,.68,.75]},
 crypt:{grass:[95,91,104],road:[137,132,139],fog:[.38,.41,.49]},
 city:{grass:[125,139,103],road:[187,178,153],fog:[.65,.72,.62]}
}
const rect=(x,y,w,h,kind)=>({x,y,w,h,kind})
const base={
 slime:{id:'slime',kind:'slime',name:'Mousselet',color:'#69d7a8',maxHp:42},
 wolf:{id:'wolf',kind:'wolf',name:'Louvebrume',color:'#adabf2',maxHp:58},
 golem:{id:'golem',kind:'golem',name:'Roclin',color:'#e0af78',maxHp:74},...M
}
const wood=[[3,4],[5,5],[17,4],[19,5],[4,14],[18,14],[20,16]]
const rock=[[4,4],[7,4],[15,4],[19,5],[5,14],[16,14],[20,15]]
const water=(x,y,w,h)=>rect(x,y,w,h,'water')
const city=(title,subtitle,landmark,map,features,trees=[])=>zone(title,subtitle,'city',landmark,map,[],features,trees,true)
function zone(title,subtitle,biome,landmark,map,species,features=[],trees=[],safe=false){
 return {title,subtitle,theme:biome,biome,landmark,map,safe,spawn:{x:11,y:10},portals:[],trees,npcs:safe?[{id:'local-guide',x:11,y:8,name:'Guide de route',job:'Voyageur',lines:['Bienvenue à '+title+'. Consulte la carte du monde pour choisir ta route.']}]:[],creatures:species.map(id=>base[id]),features,palette:palettes[biome],difficulty:safe?0:biome==='meadow'?1:biome==='woodland'?2:biome==='sand'||biome==='coast'?3:4}
}
export const NEW_REGIONS={
 ...DUNGEON_REGIONS,
 capital:city('Valebrume — cité','Capitale · refuge sûr','Place du marché',[380,290],[rect(5,5,3,3,'house'),rect(15,5,3,3,'house'),rect(5,13,3,2,'stall'),rect(15,13,3,2,'stall'),rect(10,6,2,1,'fountain')],[[3,3],[19,3],[3,15],[19,15]]),
 fields:zone('Champs de Sureau','Centre · route agricole','meadow','Champs cultivés',[395,190],['slime','wolf'],[rect(3,4,5,3,'field'),rect(15,12,5,4,'field'),rect(17,4,3,3,'hay')],[[5,13],[19,7]]),
 bridge:zone('Pont de l’Aube','Centre · passage de rivière','meadow','Pont de pierre',[505,210],['slime','golem'],[water(1,7,9,3),water(13,7,9,3),rect(10,7,3,3,'bridge')],[[4,4],[18,5],[4,15],[19,15]]),
 clearing:zone('Clairière d’Écorce','Ouest · clairière','woodland','Cercle de souches',[245,145],['scarab','slime'],[rect(8,6,1,1,'stump'),rect(14,6,1,1,'stump'),rect(8,13,1,1,'stump'),rect(14,13,1,1,'stump')],wood),
 ronce:city('Bourg de Ronce','Ouest · halte sûre','Maisons de bûcherons',[105,170],[rect(4,4,3,3,'house'),rect(16,4,3,3,'house'),rect(5,13,3,2,'stall'),rect(16,13,2,2,'hay')],[[3,8],[20,14]]),
 watchers:zone('Bois des Veilleurs','Ouest · forêt profonde','woodland','Menhirs des Veilleurs',[140,285],['scarab','fox'],[rect(6,6,1,1,'monolith'),rect(16,6,1,1,'monolith'),rect(6,13,1,1,'monolith'),rect(16,13,1,1,'monolith')],wood),
 sands:zone('Route des Sables','Sud · dunes','sand','Dunes et cairns',[310,410],['wolf','golem'],[rect(4,4,4,3,'dune'),rect(16,12,4,3,'dune'),rect(17,5,1,1,'monolith')],[]),
 oasis:zone('Oasis de Verre','Sud · sources','sand','Bassin de l’oasis',[450,445],['frog','wolf'],[water(6,4,4,4),water(14,12,4,4),rect(5,12,2,2,'stall')],[[5,5],[10,5],[13,14],[19,13]]),
 sable:city('Cité de Sablécendre','Sud · halte sûre','Marché des caravanes',[590,420],[rect(4,4,4,3,'house'),rect(15,4,4,3,'house'),rect(5,13,3,2,'stall'),rect(15,13,3,2,'stall')],[]),
 dunes:zone('Crypte des Dunes','Sud · donjon en retrait','crypt','Sarcophages et piliers',[585,530],['sentinel','wisp'],[rect(5,4,2,4,'ruin'),rect(16,4,2,4,'ruin'),rect(5,12,2,4,'ruin'),rect(16,12,2,4,'ruin'),rect(10,5,3,2,'altar')],[]),
 levee:zone('Levée des Roseaux','Est · digue','coast','Digue de bois',[665,245],['frog','mire'],[water(4,3,5,5),water(14,12,6,5),rect(4,9,16,3,'bridge')],[[3,13],[20,6]]),
 port:city('Port de Selbrume','Est · halte sûre','Quais et entrepôts',[795,320],[water(15,2,6,6),rect(14,8,7,2,'bridge'),rect(4,4,4,3,'house'),rect(5,13,3,3,'house'),rect(16,13,3,2,'stall')],[]),
 tide:zone('Grottes de la Marée','Est · donjon en retrait','crypt','Bassins souterrains',[805,445],['mire','wisp'],[water(4,4,4,4),water(15,12,5,4),rect(5,12,2,3,'ruin'),rect(16,4,2,3,'ruin')],[]),
 highroad:zone('Route des Hautes-Pierres','Nord · contreforts','mountain','Éboulis de montagne',[480,105],['golem','fox'],[rect(3,4,5,3,'cliff'),rect(15,12,5,4,'cliff')],[]),
 pass:zone('Col du Vent','Nord · passage étroit','mountain','Deux falaises et un col',[590,45],['fox','sentinel'],[rect(3,3,5,5,'cliff'),rect(15,3,5,5,'cliff'),rect(3,12,5,4,'cliff'),rect(15,12,5,4,'cliff')],[]),
 frost:city('Bastion de Givre','Nord · forteresse sûre','Tours de la forteresse',[730,55],[rect(4,4,3,3,'ruin'),rect(16,4,3,3,'ruin'),rect(4,13,3,3,'ruin'),rect(16,13,3,3,'ruin')],[]),
}
export const EXISTING_GEOGRAPHY={
 town:{map:[290,250],landmark:'Prairie de l’Aube · maison et forge',difficulty:1,biome:'meadow'},
 forest:{map:[230,235],landmark:'Forêt de Brumefeuille',difficulty:2,biome:'woodland'},
 marsh:{map:[620,325],landmark:'Marais des Lanternes',difficulty:3,biome:'coast'},
 stonewatch:{map:[745,155],landmark:'Ruines de Pierreveille',difficulty:4,biome:'mountain'},
 ruins:{map:[175,370],landmark:'Cryptes d’Arkane',difficulty:4,biome:'crypt'}
}
const W=[1,10],E=[21,10],N=[11,1],S=[11,17]
const link=(a,ap,b,bp,aa,ba)=>({a,ap,b,bp,aa,ba})
// aa / ba override inward landing where an existing map has an irregular shoreline.
export const WORLD_LINKS=[
 link('town',S,'capital',N),link('town',N,'fields',S),link('town',W,'bridge',S),
 link('capital',S,'sands',N),link('capital',E,'fields',E),link('fields',N,'bridge',W),
 link('fields',W,'clearing',E),link('forest',N,'clearing',S),link('forest',S,'watchers',E),
 link('clearing',W,'ronce',E),link('ronce',S,'watchers',N),link('watchers',S,'sands',W),
 link('sands',E,'oasis',W),link('oasis',E,'sable',W),link('sable',S,'dunes',N),
 link('sable',N,'port',W),link('bridge',E,'levee',W),link('marsh',[19,16],'levee',S,[19,15]),
 link('levee',E,'port',N),link('port',S,'tide',N),
 link('bridge',N,'highroad',S),link('highroad',N,'pass',S),link('pass',E,'frost',W),link('frost',S,'stonewatch',N)
]
function inward([x,y]){return {x:x===1?2:x===21?20:x,y:y===1?2:y===17?16:y}}
export function attachWorldLinks(maps){
 for(const [id,meta] of Object.entries(EXISTING_GEOGRAPHY))Object.assign(maps[id],meta)
 for(const {a,ap,b,bp,aa,ba} of WORLD_LINKS){
  const pa={x:ap[0],y:ap[1],to:b,arrival:ba?{x:ba[0],y:ba[1]}:inward(bp),label:maps[b].title}
  const pb={x:bp[0],y:bp[1],to:a,arrival:aa?{x:aa[0],y:aa[1]}:inward(ap),label:maps[a].title}
  if(maps[a].portals.some(p=>p.x===pa.x&&p.y===pa.y)||maps[b].portals.some(p=>p.x===pb.x&&p.y===pb.y))throw Error('Portail en double '+a+' / '+b)
  maps[a].portals.push(pa);maps[b].portals.push(pb)
 }
 return maps
}
export function worldSafeArrival(id,point,portals){
 return !!NEW_REGIONS[id]?.safe||(id==='town'&&point.x>23&&prairieSafe(point.x,point.y))||portals.some(p=>Math.hypot(point.x-p.x,point.y-p.y)<=(id==='town'?2.1:3.2))
}
export function featureAt(zone,x,y){return zone?.features?.find(f=>x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h)}
export const SOLID_FEATURES=new Set(['water','house','stall','fountain','hay','stump','monolith','dune','ruin','altar','cliff'])
export function featureBlocks(zone,x,y){return zone?.features?.some(f=>SOLID_FEATURES.has(f.kind)&&x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h)&&!zone.features.some(f=>f.kind==='bridge'&&x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h)}
const box=(x1,y1,x2,y2)=>({x1,y1,x2,y2})
export const WORLD_POP=Object.fromEntries(Object.entries(NEW_REGIONS).map(([id,z])=>[id,Object.fromEntries(z.creatures.map((m,i)=>[m.id,{min:i?2:3,max:i?3:5,zones:[box(4,4,10,9),box(12,4,18,9),box(4,11,10,15),box(12,11,18,15)],respawn:i?[16000,30000]:[10000,22000],extra:[35000,70000]}]))]))
export function worldEdges(maps){return Object.entries(maps).filter(([,z])=>z.map).flatMap(([id,z])=>z.portals.filter(p=>maps[p.to]?.map&&id<p.to).map(p=>({a:id,b:p.to})))}
