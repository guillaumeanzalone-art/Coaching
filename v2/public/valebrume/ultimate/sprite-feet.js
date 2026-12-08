(function(root){
'use strict';
const known=new WeakMap();

// Measure the load-bearing band of the opaque body, ignoring detached sparks and print margins.
function measure(alpha,w,h,axis=w/2){
 const min=Math.max(0,Math.floor(axis-w*.28)),max=Math.min(w,Math.ceil(axis+w*.28));
 const mask=new Uint8Array(w*h),scan=(x,y)=>alpha[(y*w+x)*4+3]>=150;
 for(let y=0;y<h;y++)for(let x=min;x<max;x++)if(scan(x,y))mask[y*w+x]=1;
 let main=[];
 for(let i=0;i<mask.length;i++){
  if(mask[i]!==1)continue;
  const group=[i];mask[i]=2;
  for(let k=0;k<group.length;k++){
   const j=group[k],x=j%w;
   for(const at of [x>min?j-1:-1,x+1<max?j+1:-1,j-w,j+w]){
    if(mask[at]===1){mask[at]=2;group.push(at);}
   }
  }
  if(group.length>main.length)main=group;
 }
 const rows=new Uint16Array(h);
 for(const i of main)rows[Math.floor(i/w)]++;
 let floor=h-1;
 while(floor>0&&rows[floor]<2)floor--;
 if(!rows[floor])return {x:Math.round(axis),y:h};
 let left=w,right=0;
 for(const i of main){
  if(Math.floor(i/w)<floor-3)continue;
  left=Math.min(left,i%w);right=Math.max(right,i%w);
 }
 return {x:(left+right+1)/2,y:floor+1};
}
function anchor(image,sx,sy,w,h,axis=w/2){
 if(!image?.naturalWidth||!root.document)return {x:axis,y:h};
 if(!known.has(image))known.set(image,new Map());
 const cache=known.get(image),key=[sx,sy,w,h,axis].join(':');
 if(!cache.has(key)){
  const canvas=root.document.createElement('canvas');canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  if(!g||!g.getImageData)return {x:axis,y:h};
  g.drawImage(image,sx,sy,w,h,0,0,w,h);
  cache.set(key,measure(g.getImageData(0,0,w,h).data,w,h,axis));
 }
 return cache.get(key);
}
function draw(g,image,sx,sy,w,h,x,y,scale=1,axis=w/2){
 const foot=anchor(image,sx,sy,w,h,axis);
 g.drawImage(image,sx,sy,w,h,Math.round(x-foot.x*scale),Math.round(y-foot.y*scale),w*scale,h*scale);
 return foot;
}
function shadow(g,x,y,w=12,h=3){
 g.fillStyle='#19202155';g.beginPath();g.ellipse(x,y-1,w,h,0,0,Math.PI*2);g.fill();
}
root.VBFeet={measure,anchor,draw,shadow};
})(globalThis);

