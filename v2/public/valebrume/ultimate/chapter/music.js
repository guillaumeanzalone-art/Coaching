(function(root){
'use strict';
const track=(id,name,file,category,where,volume,loop=true,unlock=null)=>({id,name,path:'../../'+file+'.mp3',category,where,volume,loop,unlock});
const catalog=Object.fromEntries([
 track('amore','Amore','main-menu','exploration','Refuge',.66),
 track('forest','Sentier des Malices','boss-1-9','exploration','Forêt',.53),
 track('crypt','Ossements','boss-10-19','exploration','Catacombes',.55),
 track('ash','Basalte','boss-40-49','exploration','Cendres',.45),
 track('void','Profondeurs du Néant','boss-50-59','exploration','Néant',.49),
 track('combat','Combats','combat-normal','combat','Archives',.57),
 track('elite','Élites','mobs-epiques','combat','Archives',.58),
 track('rest','Répit','test-degats','calme','Repos et entraînement',.47),
 track('event','Rencontres','casino','événement','Salle événement',.46),
 track('twins','Les Jumeaux','boss-20-29','boss','Crypte des Jumeaux',.61),
 track('jonathan','Jonathan','boss-30-39','boss','Sanctuaire du Gwerotaur',.59),
 track('portier','Fournaise de Portier','sweatiershop-boss-theme','mini-boss','Étage 38',.70),
 track('violet','Blop Violet','mobs-epiques','mini-boss','Étage 8',.59),
 track('rouge','Roi Blop','combat-normal','boss','Étage 15',.63),
 track('yannick','Yannick','Abyssal (1)','boss','Étage 45',.49),
 track('flop','Honeypixel','theme-noah','boss','Étage 85',.58),
 track('louis','Louis','boss-60-69','boss','Étage 95',.57),
 track('boss','Boss','boss-100','boss','Rencontre majeure',.56),
 track('solar','Il est midi','boss-100','transformation','Yannick solaire',.65),
 track('celia','Rébellion du Vide','theme-kali','mini-boss','Étage 55',.67),
 track('sixtyseven','Six-Seven','palier-67','cinématique','Étage 67',.64),
 track('maxence','Le faux Roi Démon','theme-val','boss','Étage 110',.59),
 track('jester','Couronne du bouffon','casino','cinématique','Vol de la couronne',.58),
 track('won','Victoire','jackpot','résultat','Victoire',.52,false),
 track('lost','Fin d’expédition','Abyssal','résultat','Défaite',.43,false),
].map(t=>[t.id,Object.freeze(t)]));
const bossCues={violet:'violet',rouge:'rouge',twins:'twins',legacyJonathan:'jonathan',jonathan:'jonathan',portier:'portier',yannick:'yannick',celia:'celia',flop:'flop',louis:'louis',jester:'maxence'};
const eventRoutes=new Set(['event','biome-event','pact','secret','treasure']);
function cue({mode,floor,route,clear,boss,solar,crown,success,training}){
 if(mode==='town')return 'amore';
 if(mode==='result')return success?'won':'lost';
 if(mode!=='dungeon')return null;
 if(training)return 'rest';
 if(crown)return 'jester';
 if(boss==='nameless')return clear?null:'sixtyseven';
 if(boss)return clear?'won':solar?'solar':bossCues[boss]||'boss';
 if(eventRoutes.has(route))return 'event';
 return floor<=15?'forest':floor<=30?'crypt':floor<=45?'ash':'void';
}
root.VBMusicCatalog={catalog,cue};
})(globalThis);
