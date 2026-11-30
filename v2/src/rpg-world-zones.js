import {PRAIRIE_WIDTH,PRAIRIE_HEIGHT,PRAIRIE_EXIT,PRAIRIE_LANDING} from './rpg-world-prairie.js'
import {NEW_REGIONS,attachWorldLinks,featureBlocks} from './rpg-world-geography.js'
import {EXPANSION_MOBS as M,marshLand,marshBridge,STONE_WALLS} from './rpg-world-expansion.js'
// Original maps. A shared 23×19 navigation grid with discrete MMORPG map transitions.
// Advisory ranges estimated from ordinary encounter HP and damage, not optional bosses.
const recommendations={"town":["Prairie de l’Aube",1,5],"home":["Ma maison"],"farm":["Ma ferme"],"forest":["Brumefeuille",4,9],"marsh":["Marais des Lanternes",7,12],"stonewatch":["Pierreveille",12,18],"ruins":["Cryptes d’Arkane",8,13],"capital":["Valebrume"],"fields":["Champs de Sureau",1,4],"bridge":["Pont de l’Aube",1,5],"clearing":["Clairière d’Écorce",2,6],"ronce":["Bourg de Ronce"],"watchers":["Bois des Veilleurs",4,8],"sands":["Route des Sables",2,5],"oasis":["Oasis de Verre",3,9],"sable":["Cité de Sablécendre"],"dunes":["Crypte des Dunes",12,18],"levee":["Levée des Roseaux",7,12],"port":["Port de Selbrume"],"tide":["Grottes de la Marée",10,18],"highroad":["Route des Hautes-Pierres",3,8],"pass":["Col du Vent",6,15],"frost":["Bastion de Givre"]}
const maps=attachWorldLinks({
  ...NEW_REGIONS,
  town: {
    title:'VALEBRUME', subtitle:'Prairie de l’Aube · terrain ouvert',width:PRAIRIE_WIDTH,height:PRAIRIE_HEIGHT, spawn:{x:11,y:11},
    portals:[{...PRAIRIE_EXIT,to:'forest',arrival:{x:2,y:10},label:'Forêt de Brumefeuille'},{x:16,y:8,to:'home',arrival:{x:11,y:12},label:'Maison du joueur'},{x:18,y:8,to:'farm',arrival:{x:11,y:13},label:'Ferme'}],
    theme:'town'
  },
  home:{title:'MA MAISON',subtitle:'Refuge personnel · zone sûre',spawn:{x:11,y:12},theme:'home',trees:[],npcs:[],creatures:[],portals:[{x:11,y:15,to:'town',arrival:{x:16,y:9},label:'Sortie de la maison'},{x:14,y:12,to:'farm',arrival:{x:11,y:13},label:'Ferme'}]},
  farm:{title:'MA FERME',subtitle:'Métier Paysan · zone sûre',spawn:{x:11,y:13},theme:'farm',trees:[[4,5],[17,5],[5,15],[18,15]],npcs:[],creatures:[],portals:[{x:11,y:16,to:'town',arrival:{x:16,y:9},label:'Retour devant la maison'}]},
  forest: {
    title:'BRUMEFEUILLE',subtitle:'Forêt des murmures · zone 2',spawn:{x:2,y:10},theme:'forest',
    trees:[[4,3],[5,3],[5,4],[8,4],[9,4],[10,4],[12,3],[14,4],[15,4],[18,3],[19,3],[4,7],[5,7],[7,7],[10,8],[11,8],[13,7],[17,7],[18,7],[20,7],[3,13],[4,13],[7,14],[8,14],[11,13],[12,14],[15,15],[16,14],[19,13],[20,14],[5,16],[10,16]],
    portals:[{x:1,y:10,to:'town',arrival:{...PRAIRIE_LANDING},label:'Valebrume'},{x:21,y:15,to:'ruins',arrival:{x:2,y:10},label:'Cryptes d’Arkane'},{x:21,y:10,to:'marsh',arrival:{x:2,y:10},label:'Marais des Lanternes'}],
    npcs:[{id:'ranger',x:5,y:10,name:'Sylvan',job:'Éclaireur',lines:['Les louves chassent les voyageurs. Le chemin est mène aux Lanternes ; le sud-est mène aux cryptes.']}],
    creatures:[{id:'forest-slime',kind:'slime',x:8,y:10,name:'Mousselet ancien',color:'#96b86b',maxHp:66,reward:34,damage:12,coins:10},{id:'forest-wolf',kind:'wolf',x:15,y:9,name:'Louve des ronces',color:'#c2b58d',maxHp:105,reward:65,damage:18,coins:18},{id:'wolf-chief',kind:'wolf-chief',boss:true,x:16,y:12,name:'Chef de meute des Louves',color:'#c3b1fa',maxHp:190,reward:130,damage:26,coins:40},{id:'forest-golem',kind:'golem',x:17,y:12,name:'Gardien sylvestre',color:'#8eb891',maxHp:140,reward:88,damage:20,coins:26},M.scarab,M.fox]
  },
  marsh:{title:'MARAIS DES LANTERNES',subtitle:'Passerelles et îlots · zone 3',spawn:{x:2,y:10},theme:'marsh',trees:[[7,5],[9,7],[15,5],[16,8],[12,12],[17,15],[20,16]],npcs:[],creatures:[M.frog,M.mire],portals:[{x:1,y:10,to:'forest',arrival:{x:20,y:10},label:'Brumefeuille'},{x:21,y:14,to:'stonewatch',arrival:{x:2,y:10},label:'Ruines de Pierreveille'}]},
  stonewatch:{title:'PIERREVEILLE',subtitle:'Ruines de Pierreveille · zone 4',spawn:{x:2,y:10},theme:'ruins',trees:STONE_WALLS,npcs:[],creatures:[M.sentinel,M.wisp],portals:[{x:1,y:10,to:'marsh',arrival:{x:20,y:14},label:'Marais des Lanternes'}]},
  ruins: {
    title:'ARKANE',subtitle:'Cryptes oubliées · zone 3',spawn:{x:2,y:10},theme:'ruins',
    trees:[[5,3],[6,3],[9,4],[14,4],[18,3],[19,3],[4,7],[9,7],[13,7],[17,7],[20,7],[5,13],[8,13],[12,13],[16,13],[19,14],[20,14],[9,16],[14,16]],
    portals:[{x:1,y:10,to:'forest',arrival:{x:20,y:15},label:'Brumefeuille'}],
    npcs:[{id:'keeper',x:4,y:10,name:'Veilleur',job:'Gardien des cryptes',lines:['Le colosse protège le cœur des cryptes. Garde des potions avant de l’affronter.']}],
    creatures:[{id:'ruin-golem',kind:'golem',x:9,y:10,name:'Sentinelle de basalte',color:'#8696b0',maxHp:145,reward:105,damage:22,coins:31},{id:'ruin-wolf',kind:'wolf',x:14,y:9,name:'Spectre de cendre',color:'#c2a3e9',maxHp:125,reward:100,damage:20,coins:27},{id:'ruin-boss',kind:'golem',boss:true,x:18,y:11,name:'COLOSSE D’ARKANE',color:'#f2b970',maxHp:380,reward:300,damage:32,coins:100}]
  }
})
maps.ruins.portals.push({x:11,y:17,to:'dungeon-arkane-1',arrival:{x:2,y:10},label:'Sanctuaire d’Arkane · Donjon'})
for(const [id,z] of Object.entries(maps)){if(!recommendations[id])continue;const [displayName,min,max]=recommendations[id];Object.assign(z,{displayName,recommendedLevel:min===undefined?null:[min,max]})}
export const REGION_MAPS=Object.freeze(maps)
export const regionDifficulty=z=>z.recommendedLevel?'Niveau conseillé '+z.recommendedLevel[0]+' à '+z.recommendedLevel[1]:'Zone sûre'
export const worldRegion=id=>REGION_MAPS[id]||REGION_MAPS.town
export function regionBlocks(id){
  const blocks=new Set((worldRegion(id).trees||[]).map(([x,y])=>x+','+y));if(id==='home'){for(let y=1;y<18;y++)for(let x=1;x<22;x++)if(x<8||x>14||y<7||y>15||y===8&&(x===9||x===13)||x===11&&y===10)blocks.add(x+','+y)}if(id==='marsh')for(let y=1;y<18;y++)for(let x=1;x<22;x++)if(!marshLand(x,y)&&!marshBridge(x,y))blocks.add(x+','+y);for(let y=1;y<18;y++)for(let x=1;x<22;x++)if(featureBlocks(worldRegion(id),x,y))blocks.add(x+','+y);return blocks
}
export function worldPortalAt(id,x,y){return worldRegion(id).portals.find(p=>p.x===x&&p.y===y)}
