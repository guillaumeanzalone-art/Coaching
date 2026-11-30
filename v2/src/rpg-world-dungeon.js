// Solo dungeon instance, stored in the same local game save as the hero.
export const DUNGEON_IDS=['dungeon-arkane-1','dungeon-arkane-2','dungeon-arkane-3']
export const DUNGEON_REWARD={xp:250,coins:80,item:'arkane_seal'}
const rect=(x,y,w,h,kind='ruin')=>({x,y,w,h,kind})
const palette={grass:[80,77,91],road:[143,130,124],fog:[.30,.32,.42]}
const mob=(id,name,kind,x,y,maxHp,damage,extra={})=>({id,name,kind,x,y,maxHp,damage,color:'#c4b8db',reward:0,coins:0,...extra})
const encounters=[
 [mob('crypt-warden','Gardien des seuils','golem',10,8,90,10),mob('crypt-shade','Ombre du seuil','wolf',13,12,70,9),mob('crypt-shade','Ombre du seuil','wolf',16,9,70,9)],
 [mob('crypt-warden','Sentinelle de la crypte','golem',9,8,125,14),mob('crypt-shade','Spectre runique','wolf',12,12,105,12),mob('crypt-warden','Sentinelle de la crypte','golem',16,9,125,14)],
 [mob('crypt-archon','Archonte d’Arkane','golem',15,10,360,20,{boss:true,dungeonBoss:true,magic:true,aoeRadius:2,aoeDamage:25,aoeDelay:1250,aoeCooldown:4500,color:'#e6b67a'})]
]
export const DUNGEON_REGIONS=Object.fromEntries(DUNGEON_IDS.map((id,i)=>[id,{
 title:['Le seuil des gardiens','Galerie des runes','Sanctuaire de l’Archonte'][i],displayName:['Le seuil des gardiens','Galerie des runes','Sanctuaire de l’Archonte'][i],
 subtitle:'Donjon d’Arkane · salle '+(i+1)+'/3',theme:'crypt',biome:'crypt',palette,landmark:'Sanctuaire d’Arkane',recommendedLevel:[8,13],spawn:{x:2,y:10},trees:[],npcs:[],creatures:[],difficulty:4,
 features:[rect(5,3,2,3),rect(5,14,2,3),rect(10,4,1,2),rect(10,14,1,2),rect(17,4,2,3),rect(17,14,2,3),...(i===1?[rect(11,7,1,1,'altar'),rect(14,13,1,1,'altar')]:i===2?[rect(15,4,3,2,'altar')]:[])],
 portals:[{x:1,y:10,to:'ruins',arrival:{x:11,y:16},label:'Quitter le donjon'},...(i<2?[{x:21,y:10,to:DUNGEON_IDS[i+1],arrival:{x:2,y:10},label:'Salle suivante',dungeonGate:true}]:[{x:21,y:10,to:'ruins',arrival:{x:11,y:16},label:'Sortie de victoire',dungeonGate:true}])]
}]))
export const isDungeon=id=>DUNGEON_IDS.includes(id)
export function dungeonState(p){
 if(!p.dungeon||typeof p.dungeon!=='object'||Array.isArray(p.dungeon))p.dungeon={active:false,room:0,cleared:[],completions:0}
 const d=p.dungeon
 if(!Array.isArray(d.cleared))d.cleared=[]
 d.completions=Math.max(0,Math.floor(Number(d.completions)||0))
 return d
}
export function beginDungeon(p,root){
 const d=dungeonState(p)
 for(const id of DUNGEON_IDS)delete root.maps[id]
 Object.assign(d,{active:true,room:0,cleared:[],rewarded:false})
 return d
}
export function enterDungeonRoom(p,root,id,map,spawn){
 const d=dungeonState(p),i=DUNGEON_IDS.indexOf(id)
 if(i<0)return false
 if(!d.active){d.active=true;d.cleared=[];d.rewarded=false}
 d.room=i
 if(!map.dungeonInitialized){map.dungeonInitialized=true;map.actors.push(...encounters[i].map(m=>spawn(root,m,{x:m.x,y:m.y},{dungeonActor:true})))}
 return true
}
export function dungeonPortals(p,id,portals){
 if(!isDungeon(id))return portals
 const d=dungeonState(p)
 return portals.filter(portal=>!portal.dungeonGate||d.cleared.includes(id))
}
export function canEnterDungeon(p,from,to){
 if(!isDungeon(to))return true
 if(!isDungeon(from))return from==='ruins'&&to===DUNGEON_IDS[0]
 const d=dungeonState(p)
 return d.active&&d.cleared.includes(from)&&DUNGEON_IDS.indexOf(to)===DUNGEON_IDS.indexOf(from)+1
}
export function clearDungeonRoom(p,id,map){
 const d=dungeonState(p)
 if(!isDungeon(id)||!d.active||map.actors.some(a=>a.hp>0)||d.cleared.includes(id))return null
 d.cleared.push(id)
 if(id!==DUNGEON_IDS.at(-1))return {finished:false}
 if(d.rewarded)return null
 const first=d.completions===0;d.rewarded=true;d.completions++
 return {finished:true,first,xp:DUNGEON_REWARD.xp,coins:DUNGEON_REWARD.coins,item:first?DUNGEON_REWARD.item:null}
}
export function leaveDungeon(p,root){const d=dungeonState(p);d.active=false;d.cleared=[];d.room=0;d.rewarded=false;for(const id of DUNGEON_IDS)delete root.maps[id]}
export function dungeonObjective(p,id,mobs){
 if(!isDungeon(id))return null
 const d=dungeonState(p),n=mobs.filter(m=>m.hp>0).length
 return 'Donjon '+(DUNGEON_IDS.indexOf(id)+1)+'/3 · '+(n?n+' ennemi(s) restant(s)':d.rewarded?'Victoire ! Récompense dans le sac.':'Salle libérée · portail ouvert')
}
