// Extension data: all coordinates use the existing 23×19 world grid.
const mob=(id,name,color,maxHp,damage,reward,coins,aggro,moveMs,attack)=>({id,kind:id,name,color,maxHp,damage,reward,coins,aggro,moveMs,attack})
export const EXPANSION_MOBS={
 scarab:mob('scarab','Scarabronce','#a5b96f',76,16,42,12,0,650,{type:'shell',range:1.8,radius:1.2,delay:1050,cooldown:3400,recovery:950,magic:false}),
 fox:mob('fox','Renardbrume','#d9a3a0',105,23,65,18,4,350,{type:'pounce',range:4,radius:1.2,delay:950,cooldown:3600,recovery:750,magic:false}),
 frog:mob('frog','Crapalume','#e1db81',112,22,72,22,0,520,{type:'globe',range:5,radius:1.1,delay:1350,cooldown:3900,recovery:600,magic:true}),
 mire:mob('mire','Vasecroque','#9f9271',156,27,98,28,4,820,{type:'mud',range:2.8,radius:1.5,delay:1050,cooldown:4400,recovery:850,magic:false}),
 sentinel:mob('sentinel','Sentinelle fendue','#b2c3d2',178,34,125,36,0,610,{type:'arc',range:2.2,radius:2.2,delay:1250,cooldown:4100,recovery:950,magic:false}),
 wisp:mob('wisp','Feu follet runique','#c5a3f3',192,42,155,45,5,420,{type:'rune',range:5,radius:2,delay:1500,cooldown:4700,recovery:1800,magic:true})
}
export const EXPANSION_GROUPS={forest:['scarab','fox'],marsh:['frog','mire'],stonewatch:['sentinel','wisp']}
const box=(x1,y1,x2,y2)=>({x1,y1,x2,y2})
const group=(min,max,zones,respawn,aggro)=>({min,max,zones,respawn,extra:[35000,70000],aggro})
export const EXPANSION_POP={
 forest:{scarab:group(3,5,[box(7,5,10,7),box(7,11,11,13)], [10000,22000],0),fox:group(2,3,[box(14,5,19,6),box(14,11,17,13)],[15000,30000],4)},
 marsh:{frog:group(3,5,[box(6,5,8,8),box(12,9,14,12),box(15,13,17,15)],[12000,25000],0),mire:group(2,3,[box(12,5,15,7),box(15,12,18,15)],[18000,33000],4)},
 stonewatch:{sentinel:group(3,5,[box(7,5,10,8),box(10,11,13,14)],[15000,30000],0),wisp:group(2,3,[box(14,5,18,8),box(15,12,18,15)],[20000,38000],5)}
}
// Marsh dry islands and continuous plank route. Water blocks the existing navigation grid.
export function marshLand(x,y){return (x>=1&&x<=5&&y>=7&&y<=13)||(x>=6&&x<=9&&y>=4&&y<=9)||(x>=12&&x<=16&&y>=4&&y<=8)||(x>=11&&x<=15&&y>=9&&y<=12)||(x>=15&&x<=21&&y>=12&&y<=16)}
export function marshBridge(x,y){return (x>=4&&x<=12&&y>=9&&y<=10)||(x>=13&&x<=14&&y>=7&&y<=13)||(x>=14&&x<=19&&y>=11&&y<=12)}
export const STONE_WALLS=[[7,3],[8,3],[9,3],[10,3],[7,4],[10,4],[7,9],[8,9],[9,9],[10,9],[14,3],[14,4],[14,9],[15,9],[16,9],[17,9],[18,9],[18,10],[18,11],[8,15],[9,15],[10,15],[11,15],[12,15],[13,15],[17,16],[18,16]]
export const isExpansion=id=>Object.hasOwn(EXPANSION_GROUPS,id)
export function safeArrival(region,point,portals){return isExpansion(region)&&portals.some(p=>Math.hypot(point.x-p.x,point.y-p.y)<=4.2)}
export const EXPANSION_LOOT=[
 ['scarab','Plaque de ronce','thorn_plate',.65,8],['fox','Fourrure de brume','mist_fur',.55,12],
 ['frog','Glande lumineuse','glow_gland',.60,13],['mire','Gel de tourbe','peat_gel',.55,15],
 ['sentinel','Fragment de garde','guard_fragment',.60,18],['wisp','Poussière runique','rune_dust',.45,23]
]
export const EXPANSION_RECIPES=[
 ['forest_bow','Arc de Brumefeuille','archer','🏹',{mist_fur:3,flax:2},18],
 ['marsh_staff','Bâton des Lanternes','mage','✦',{glow_gland:3,flax:2},22],
 ['stone_sword','Épée de Pierreveille','warrior','⚔',{guard_fragment:3,rune_root:1},28]
]
