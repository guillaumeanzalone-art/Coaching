(function(root){
'use strict';

const sprites={
 fist:[32,32,.22,5],sword:[65,65,.24,5],dash:[54,30,.25,5],crit:[35,35,.30,1],
 riposte:[42,34,.25,1],perfect:[48,44,.33,1],finisher:[72,72,.30,1],steal:[28,28,.32,1],overshoot:[36,36,.55,1],
 fire:[49,49,.33,1],ice:[34,34,.30,1],corruption:[34,34,.31,1],chain:[72,19,.20,1],fusion:[83,83,.41,1],
};
const images=new Map();
if(typeof root.Image==='function')for(const [id,[,,,frames]] of Object.entries(sprites)){
 const image=new root.Image();
 image.src='ui/run-art/fx-'+id+(frames>1?'-motion':'')+'.png';
 images.set(id,image);
}
function create(id,x,y,{angle=0,width,height}={}){
 const [w,h,duration]=sprites[id];
 return {kind:'run-sprite',id,x,y,angle,width:width??w,height:height??h,t:duration,max:duration};
}
function draw(context,e,staticFrame=false){
 const image=images.get(e.id);
 if(!image?.complete||!image.naturalWidth)return;
 const frames=sprites[e.id][3];
 const elapsed=Math.max(0,Math.min(.999,1-e.t/e.max));
 const index=staticFrame?0:Math.floor(elapsed*frames);
 const width=image.naturalWidth/frames;
 context.save();
 context.translate(Math.round(e.x),Math.round(e.y));
 if(e.angle)context.rotate(e.angle);
 context.drawImage(image,width*index,0,width,image.naturalHeight,Math.round(-e.width/2),Math.round(-e.height/2),Math.round(e.width),Math.round(e.height));
 context.restore();
}
root.VBRunEffects={create,draw};
})(globalThis);
