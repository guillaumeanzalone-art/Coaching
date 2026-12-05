/* The Crypt — four supplied 48×48 walking/fl floating sprites. */
(function(root){
 const catalogue={
  squelette:{name:'Squelette',type:'slime',row:0,hp:64,speed:44,r:12,damage:15,scale:48},
  goule:{name:'Goule',type:'wolf',row:1,hp:79,speed:65,r:13,damage:17,scale:52},
  spectre:{name:'Spectre',type:'wisp',row:2,hp:56,speed:37,r:11,damage:14,scale:48},
  revenant:{name:'Revenant',type:'wolf',row:3,hp:108,speed:28,r:15,damage:22,scale:58}
 };
 const waves={11:['squelette','squelette','goule'],12:['squelette','goule','spectre'],13:['squelette','spectre','goule','revenant'],14:['revenant','squelette','goule','spectre'],16:['squelette','squelette','goule'],17:['squelette','goule','spectre'],18:['squelette','spectre','spectre','goule'],19:['revenant','squelette','goule','spectre'],21:['revenant','goule','goule','spectre'],22:['squelette','spectre','revenant','spectre'],23:['goule','goule','revenant','squelette','spectre'],24:['revenant','revenant','spectre','goule'],26:['squelette','goule','revenant','spectre','spectre'],27:['revenant','goule','goule','spectre','squelette'],28:['revenant','revenant','spectre','goule','squelette'],29:['revenant','revenant','spectre','spectre','goule']};
 function create(kind,id,x,y,floor,coop=false){const d=catalogue[kind],factor=(1+Math.max(0,floor-16)*.025)*(coop?1.35:1);return {id,type:d.type,undead:kind,x,y,r:d.r,hp:Math.round(d.hp*factor),max:Math.round(d.hp*factor),speed:d.speed,damage:d.damage,cd:.7+(id%5)*.17,slow:0,cast:null,phase:0,flash:0,walk:0,back:false,flip:false}}
 function frame(e){const d=catalogue[e.undead];return {sx:(e.cast?0:Math.floor(e.walk||0)%4)*48,sy:(d.row*2+(e.back?1:0))*48,scale:d.scale,flip:!!e.flip}}
 root.VBUndead={catalogue,waves,create,frame};
})(globalThis);
