// Original 64×80 indexed pixels, feet at y=76, same anchor as the hero.
export const NPC_IDS=['merchant','guide','forge']
export const NPC_PALETTE=['#000000','#302b30','#624039','#a96c50','#dda382','#ffdbab','#3b302e','#72543a','#aa8250','#d4b078','#314d49','#527973','#88a799','#e0dfbd','#f8eccf','#a47a6a','#764347','#b96d58','#3d4652','#75818b','#b6c3c7','#7b624b','#ce9c62','#eac381']
export function npcPixels(id){
 const data=new Uint8Array(64*80)
 const put=(x,y,k)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<64&&y>=0&&y<80)data[y*64+x]=k}
 const rect=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,k)}
 const line=(p,k,w=1)=>{for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],n=Math.max(Math.abs(c-a),Math.abs(d-b),1);for(let j=0;j<=n;j++)rect(Math.round(a+(c-a)*j/n)-Math.floor(w/2),Math.round(b+(d-b)*j/n)-Math.floor(w/2),w,w,k)}}
 const poly=(p,k)=>{for(let y=0;y<80;y++)for(let x=0;x<64;x++){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>y+.5)!==(d>y+.5)&&x+.5<(c-a)*(y+.5-b)/(d-b)+a)inside=!inside}if(inside)put(x,y,k)}line([...p,p[0]],1)}
 const oval=(cx,cy,rx,ry,k)=>{for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){const q=x*x/(rx*rx)+y*y/(ry*ry);if(q<=1)put(cx+x,cy+y,q>.85?1:k)}}
 const boots=(spread)=>{for(const x of [32-spread,32+spread]){poly([[x-4,61],[x+4,61],[x+4,71],[x+7,74],[x+6,76],[x-6,76],[x-6,72]],7);line([[x-4,73],[x+4,73]],8)}}
 const face=(cx,cy,rx)=>{oval(cx,cy,rx,11,4);line([[cx-rx+2,cy-3],[cx-rx+2,cy+3],[cx-4,cy+7]],5);rect(cx-5,cy-1,2,3,1);rect(cx+3,cy-1,2,3,1);put(cx-5,cy-1,5);put(cx+3,cy-1,5);line([[cx-2,cy+6],[cx+2,cy+6]],3)}
 if(id==='merchant'){
  boots(6);poly([[20,31],[31,27],[43,33],[45,55],[37,58],[23,55],[18,45]],10)
  poly([[24,34],[37,34],[40,50],[38,65],[24,65],[24,50]],18);line([[28,55],[28,67]],19,2)
  poly([[19,33],[26,30],[31,39],[26,48],[17,47]],11);poly([[36,30],[44,34],[48,46],[38,48],[33,38]],11);line([[20,35],[25,32],[29,39]],12,2)
  line([[24,35],[43,56]],8,3);poly([[40,49],[51,50],[53,61],[43,64],[38,59]],7);poly([[40,51],[50,51],[51,56],[45,58],[40,55]],9);rect(45,55,3,3,23)
  line([[20,40],[17,52],[21,55]],10,6);oval(20,55,3,4,4)
  oval(32,19,11,14,6);face(31,22,9);poly([[20,19],[20,9],[27,5],[39,8],[43,17],[39,25],[36,14],[30,12],[24,20]],7);line([[23,11],[29,8],[36,10]],8,2)
 }else if(id==='guide'){
  boots(7);poly([[17,32],[26,28],[39,28],[48,35],[46,49],[51,63],[46,68],[17,68],[12,64],[17,48]],16)
  poly([[22,33],[38,33],[40,45],[45,63],[39,67],[20,66],[18,60],[23,46]],13);line([[23,35],[26,47],[21,62]],14,2);line([[32,48],[32,64]],14,2)
  line([[17,35],[12,46],[18,51]],17,7);oval(19,51,4,4,4);line([[45,35],[49,46],[43,52]],17,7);oval(43,52,4,4,4)
  oval(32,19,12,13,7);face(31,21,10);poly([[18,18],[21,8],[30,5],[41,8],[45,18],[38,15],[31,11],[25,15]],13);line([[21,12],[30,8],[39,11]],14,2)
  poly([[8,53],[21,52],[24,59],[20,67],[10,66],[6,59]],8);line([[10,53],[11,47],[17,47],[21,53]],7,2);line([[9,58],[22,58]],9,2);line([[10,62],[20,62]],9);rect(11,50,4,4,12);rect(16,49,3,5,23)
 }else{
  boots(11);poly([[12,32],[23,27],[41,27],[52,32],[55,43],[47,47],[45,63],[18,63],[16,47],[9,43]],18)
  poly([[20,31],[29,32],[35,32],[44,31],[43,60],[38,69],[24,69],[19,60]],7);line([[22,33],[26,43],[23,64]],8,3);line([[42,33],[37,43],[40,65]],8,2);rect(24,51,16,4,21);rect(30,52,4,3,23)
  line([[13,37],[10,48],[16,54]],3,10);oval(16,53,5,5,4);line([[51,36],[54,47],[48,54]],3,10);oval(48,53,5,5,4)
  oval(32,17,13,13,6);face(31,21,11);poly([[18,21],[22,19],[25,26],[33,27],[39,23],[44,21],[43,30],[37,37],[27,36],[21,29]],6);line([[24,28],[30,34],[36,33],[40,27]],7,2);line([[21,11],[25,7],[35,6],[41,10]],8,2)
  rect(46,47,3,15,7);poly([[42,46],[42,40],[53,40],[55,44],[54,47]],19);line([[43,41],[52,41]],20,2)
 }
 return data
}
export function npcAtlas(){const width=192,height=80,data=new Uint8Array(width*height);NPC_IDS.forEach((id,i)=>{const p=npcPixels(id);for(let y=0;y<80;y++)data.set(p.subarray(y*64,(y+1)*64),y*width+i*64)});return {width,height,data}}
