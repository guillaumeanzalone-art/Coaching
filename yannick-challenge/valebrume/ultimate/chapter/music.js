(function(root){
'use strict';
const track=(id,name,file,category,where,volume,loop=true,unlock=null)=>({id,name,path:'../../'+file+'.mp3',category,where,volume,loop,unlock});
const catalog=Object.fromEntries([
 track('amore','Amore','main-menu','exploration','Refuge',.66),
 track('forest','Sentier des Malices','boss-1-9','exploration','Forêt',.53),
 track('crypt','Ossements','boss-10-19','exploration','Catacombes',.55),
 track('ash','Basalte','sweatiershop-boss-theme','exploration','Cendres',.45),
 track('void','Profondeurs du Néant','boss-50-59','exploration','Néant',.49),
 track('combat','Combats','combat-normal','combat','Salle de combat',.57),
 track('elite','Élites','mobs-epiques','combat','Salle élite',.58),
 track('rest','Répit','test-degats','calme','Repos et entraînement',.47),
 track('event','Rencontres','casino','événement','Salle événement',.46),
 track('twins','Les Jumeaux','boss-20-29','boss','Crypte des Jumeaux',.61),
 track('jonathan','Jonathan','boss-30-39','boss','Sanctuaire du Gwerotaur',.59),
 track('portier','Fournaise de Portier','sweatiershop-boss-theme','mini-boss','Étage 38',.70),
 track('boss','Boss','boss-40-49','boss','Roi Blop et boss',.63),
 track('solar','Il est midi','boss-100','transformation','Yannick solaire',.65),
 track('celia','Rébellion du Vide','boss-50-59','mini-boss','Étage 55',.67),
 track('sixtyseven','Six-Seven','palier-67','cinématique','Étage 67',.64),
 track('jester','Couronne du bouffon','casino','cinématique','Vol de la couronne',.58),
 track('won','Victoire','jackpot','résultat','Victoire',.52,false),
 track('lost','Fin d’expédition','Abyssal','résultat','Défaite',.43,false),
].map(t=>[t.id,Object.freeze(t)]));
function cue({mode,floor,route,clear,boss,solar,crown,success,cinematic,active=false,bossMode=false}){
 if(mode==='town')return 'amore';
 if(mode==='result')return success?'won':'lost';
 if(mode!=='dungeon')return null;
 if(crown)return 'jester';
 if(boss==='nameless')return clear?null:'sixtyseven';
 if(clear&&bossMode)return 'won';
 if(clear)return floor<=15?'forest':floor<=30?'crypt':floor<=45?'ash':'void';
 if(solar)return 'solar';
 if(boss==='jonathan'||boss==='legacyJonathan')return 'jonathan';
 if(boss==='portier')return 'portier';
 if(boss==='celia')return 'celia';
 if(boss==='twins')return 'twins';
 if(boss||cinematic)return 'boss';
 if(route==='elite')return 'elite';
 if(['rest','camille'].includes(route))return 'rest';
 if(['event','biome-event','pact','secret','treasure'].includes(route))return 'event';
 if(active)return 'combat';
 return floor<=15?'forest':floor<=30?'crypt':floor<=45?'ash':'void';
}
root.VBMusicCatalog={catalog,cue};
})(globalThis);
