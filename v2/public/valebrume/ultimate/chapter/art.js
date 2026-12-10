(function(root){
'use strict';
const assets=root.VBChapterArtData;
const images=new Map();
function image(path){
 if(!images.has(path)&&typeof root.Image==='function')images.set(path,Object.assign(new root.Image(),{src:'chapter/'+path}));
 return images.get(path);
}
const ready=img=>img?.complete&&img.naturalWidth;
function preload(kind){
 const data=assets[kind];if(!data)return;
 image(kind+'/base.png');
 for(const key of Object.keys(data.clips))image(kind+'/'+key+'.png');
}
function direction(angle){
 return ['east','south-east','south','south-west','west','north-west','north','north-east'][(Math.round(angle/(Math.PI/4))+8)%8];
}
const mirrored={'east':'west','south-east':'south-west','north-east':'north-west','west':'east','south-west':'south-east','north-west':'north-east'};
function cell(kind,key,face,frame){
 const data=assets[kind];if(!data)return;
 const [w,h]=data.cell,c=data.clips[key];
 if(c){
  let row=c.rows.findIndex(v=>v.direction===face),flip=false;
  if(row<0&&mirrored[face]){row=c.rows.findIndex(v=>v.direction===mirrored[face]);flip=row>=0;}
  if(row<0&&c.nearest&&face.includes('-')){
   row=c.rows.findIndex(v=>v.direction==='east');flip=row>=0&&face.endsWith('west');
  }
  if(row<0&&key==='death')row=c.rows.findIndex(v=>v.direction==='south');
  const img=image(kind+'/'+key+'.png');
  if(row>=0&&ready(img))return {img,w,h,sx:Math.min(c.rows[row].frames-1,Math.max(0,frame))*w,sy:row*h,flip};
 }
 const img=image(kind+'/base.png');
 if(ready(img))return {img,w,h,sx:Math.max(0,data.directions.indexOf(face))*w,sy:0,flip:false};
}
function draw(g,kind,key,face,frame,x,y,scale=1,ground=null){
 const c=cell(kind,key,face,frame);if(!c)return false;
 g.save();g.imageSmoothingEnabled=false;
 const foot=ground||root.VBFeet.anchor(c.img,c.sx,c.sy,c.w,c.h);
 g.translate(Math.round(x),Math.round(y));if(c.flip)g.scale(-1,1);
 g.drawImage(c.img,c.sx,c.sy,c.w,c.h,Math.round(-foot.x*scale),Math.round(-foot.y*scale),c.w*scale,c.h*scale);
 g.restore();return true;
}
function sequence(kind,key,age,loop=false){
 const clip=assets[kind]?.clips[key];
 if(!clip)return 0;
 const length=clip.rows[0].frames,f=Math.max(0,Math.floor(age*1000/clip.frameMs+1e-6));
 return loop?f%length:Math.min(length-1,f);
}
function fx(g,name,x,y,width,angle=0,alpha=1){
 const img=image('fx/'+name+'.png');if(!ready(img))return false;
 const h=width*img.naturalHeight/img.naturalWidth;
 g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=alpha;g.translate(Math.round(x),Math.round(y));g.rotate(angle);
 g.drawImage(img,-Math.round(width/2),-Math.round(h/2),width,h);g.restore();return true;
}
function preloadEffects(){for(const key of ['lighter','gas','blast','cone','smoke','trail','summon','crown'])image('fx/'+key+'.png');}
root.VBChapterArt={assets,preload,preloadEffects,image,ready,direction,draw,sequence,fx};
})(globalThis);
