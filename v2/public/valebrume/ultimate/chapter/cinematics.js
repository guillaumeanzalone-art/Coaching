(function(root){
'use strict';
const clips={
 intro:[1,'Introduction'],forest:[2,'La Forêt des Malices'],violet:[3,'Le Blop Violet'],king:[4,'Le Roi Blop'],
 crown:[5,'Le Bouffon Maxence'],twins:[6,'Les Jumeaux de la Crypte'],twinsWon:[7,'Les Jumeaux vaincus'],
 jonathan:[8,'Jonathan, le Gwerotaur'],jonathanWon:[9,'La défaite du Gwerotaur'],
 portier:[10,'Alexandre Portier, le Pyromane fou'],portierWon:[11,'La dernière étincelle de Portier'],
 yannick:[12,'Yannick'],solar:[13,'Le Démon du Soleil'],solarWon:[14,'Les cendres de Yannick'],
};
const floors=new Set([1,8,15,20,30,38,45]);
function available(floor,clear,solar){
 if(floor===1&&!clear)return ['intro','forest'];
 if(floor===8&&!clear)return ['violet'];
 if(floor===15)return [clear?'crown':'king'];
 if(floor===20)return [clear?'twinsWon':'twins'];
 if(floor===30)return [clear?'jonathanWon':'jonathan'];
 if(floor===38)return [clear?'portierWon':'portier'];
 if(floor===45)return [clear?'solarWon':solar?'solar':'yannick'];
 return [];
}
function clip(id){
 const entry=Object.hasOwnProperty.call(clips,id)?clips[id]:null;if(!entry)return null;
 const [number,title]=entry;
 return {title,file:'chapter/cinematics/clip-'+String(number).padStart(2,'0')+'.mp4'};
}
function unseen(ids,seen){
 return ids.filter(id=>!Array.isArray(seen)||!seen.includes(id));
}
root.VBCinematics={available,clip,unseen,hasFloor:floor=>floors.has(floor)};
})(globalThis);
