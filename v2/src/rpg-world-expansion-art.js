// Hand-authored indexed pixel art; original 48×48 cells, same 4/6/4/1/3 animation format.
export const MOB_CELL=48
export const MOB_IDS=['scarab','fox','frog','mire','sentinel','wisp']
export const MOB_PALETTE=['#000000','#292e30','#4d5940','#788953','#a5bc69','#d2dc91','#684d49','#b66a54','#e5a476','#f7dfba','#354b55','#668893','#a9c2c4','#e4eadd','#465d38','#799d52','#bfdc64','#f1ec85','#55413a','#86694e','#ad9670','#d6c4a0','#3d3657','#7963a5','#b6a0e9','#e8d7ff','#8e3437','#d86950','#fff4bd']
const counts=[4,6,4,1,3]
export function monsterAtlas(id){
 const width=288,height=240,data=new Uint8Array(width*height)
 for(let row=0;row<5;row++)for(let frame=0;frame<counts[row];frame++){
 const moving=row===1,attack=row===2,hurt=row===3,dead=row===4
 const step=moving?[0,2,3,0,-2,-3][frame]:0
 const lift=dead?0:attack?(id==='fox'?[0,0,-7,0][frame]:0):moving?Math.abs(step)%3:frame%2
 const compress=dead?[.76,.48,.22][frame]:1
 const shift=attack&&id==='fox'?[0,-3,5,0][frame]:hurt?2:0
 const put=(x,y,k)=>{x=Math.round(x+shift);y=Math.round(45+(y-45)*compress-lift);if(x>=0&&x<48&&y>=0&&y<48)data[(row*48+y)*width+frame*48+x]=k}
 const rect=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,k)}
 const line=(pts,k,w=1)=>{for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],n=Math.max(Math.abs(c-a),Math.abs(d-b),1);for(let j=0;j<=n;j++)rect(Math.round(a+(c-a)*j/n)-Math.floor(w/2),Math.round(b+(d-b)*j/n)-Math.floor(w/2),w,w,k)}}
 const poly=(pts,k)=>{for(let y=0;y<48;y++)for(let x=0;x<48;x++){let yes=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[c,d]=pts[j];if((b>y+.5)!==(d>y+.5)&&x+.5<(c-a)*(y+.5-b)/(d-b)+a)yes=!yes}if(yes)put(x,y,k)}line([...pts,pts[0]],1)}
 const oval=(cx,cy,rx,ry,k)=>{for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){const v=x*x/(rx*rx)+y*y/(ry*ry);if(v<=1)put(cx+x,cy+y,v>.80?1:k)}}
 const eye=(x,y,k=28)=>{rect(x,y,3,3,1);put(x,y,k)}
 if(id==='scarab'){
  for(let i=0;i<3;i++)for(const sign of [-1,1])line([[24+sign*9,28+i*3],[24+sign*(16+i),34+i*2],[24+sign*(17+i),41+step*(i%2?1:-1)]],2,3)
  oval(24,28,15,12,3);poly([[12,23],[17,15],[25,13],[36,21],[38,31],[31,37],[15,34]],4)
  line([[24,15],[24,35]],2,2);line([[13,26],[23,19],[34,24]],5,2)
  const open=attack&&frame>=2
  if(open){poly([[11,23],[5,11],[17,14],[24,28]],3);poly([[25,26],[33,13],[43,10],[38,27]],3);oval(24,29,9,8,6)}
  oval(24,35,8,6,2);line([[19,31],[12,26],[10,21]],1,2);line([[29,31],[35,25],[38,20]],1,2);eye(20,35);eye(27,35)
 }else if(id==='fox'){
  poly([[12,32],[5,25],[2,15],[10,18],[18,24],[23,30]],7);poly([[2,15],[10,18],[11,24],[5,25]],9)
  for(const [x,y,s] of [[17,33,1],[29,33,-1]]){line([[x,y],[x+s*step,39],[x+s*step+2,44]],6,5);line([[x+s*step,43],[x+s*step+4,44]],1,2)}
  oval(23,30,13,9,7);poly([[15,28],[24,23],[32,26],[30,35],[19,36]],8)
  poly([[26,24],[27,10],[34,18],[40,10],[42,26],[46,30],[39,35],[30,31]],7)
  poly([[29,14],[33,20],[29,22]],9);poly([[40,14],[40,22],[36,20]],9);poly([[32,27],[39,25],[46,30],[39,34],[33,32]],9);eye(36,24);rect(43,29,3,2,1)
 }else if(id==='frog'){
  oval(12,36,10,7,14);oval(36,36,10,7,14);line([[7,40],[4,44],[13,44]],15,3);line([[40,40],[44,44],[35,44]],15,3)
  oval(24,28,17,14,15);oval(24,32,11,10,attack&&frame<3?17:16);if(attack&&frame<3)oval(24,32,6,6,28)
  oval(13,17,6,7,15);oval(35,17,6,7,15);eye(12,16);eye(34,16);line([[13,25],[24,28],[35,25]],2,2);rect(18,20,3,2,17);rect(29,21,3,2,17)
 }else if(id==='mire'){
  poly([[4,40],[6,32],[11,27],[12,20],[22,16],[28,18],[34,14],[38,25],[43,29],[46,40],[38,45],[10,45]],19)
  poly([[9,37],[15,25],[23,22],[30,24],[35,20],[39,34],[33,42],[17,42]],20);line([[7,40],[15,43],[29,40],[40,42]],18,3)
  for(const [x,y] of [[14,27],[33,22],[38,33]])oval(x,y,3,2,21)
  poly([[16,31],[30,29],[35,34],[30,38],[18,38],[12,34]],18);for(let x=17;x<=30;x+=4)rect(x,31,2,3,21)
  eye(14,28);eye(32,26);line([[9,30],[5,34+step],[3,40]],19,5)
  if(attack&&frame>=2)oval(39,43,7,2,18)
 }else if(id==='sentinel'){
  for(const [x,s] of [[17,1],[28,-1]]){poly([[x-4,29],[x+5,29],[x+5+s*step,40],[x+7+s*step,45],[x-5+s*step,45]],10);line([[x-2,33],[x-2+s*step,42]],12,2)}
  poly([[12,16],[23,12],[34,17],[32,30],[25,35],[15,30]],11);poly([[16,18],[30,18],[28,28],[23,31],[17,27]],12)
  line([[23,17],[20,22],[25,25],[21,31]],22,2);poly([[15,5],[29,4],[34,11],[29,18],[16,17],[11,12]],10);line([[16,8],[29,7]],12,2);rect(17,11,12,3,22);rect(19,11,3,2,24);rect(26,11,3,2,24)
  poly([[9,17],[15,17],[16,27],[8,29],[5,23]],11)
  const hx=attack?[36,34,42,35][frame]:36,hy=attack?[29,11,27,32][frame]:31
  line([[32,20],[hx,hy]],10,7);line([[32,20],[hx,hy]],12,3)
  const tip=attack?[[42,7],[38,1],[46,36],[43,17]][frame]:[43,9]
  line([[hx,hy],tip],1,6);line([[hx,hy],tip],12,4);line([[hx,hy],tip],13);rect(hx-4,hy-2,7,3,21)
 }else if(id==='wisp'){
  const y=dead?35:22
  poly([[24,y-19],[30,y-12],[35,y-15],[36,y-5],[43,y+3],[37,y+14],[24,y+20],[11,y+12],[6,y+2],[12,y-7],[17,y-15],[18,y-5]],23)
  poly([[24,y-12],[30,y-5],[36,y+2],[30,y+12],[24,y+15],[15,y+9],[13,y+1],[20,y-4]],attack&&frame<3?25:24)
  oval(24,y+2,7,8,25);eye(21,y+1,22);eye(26,y+1,22)
  line([[18,y-2],[24,y-8],[30,y-2],[24,y+8],[18,y-2]],22,2)
  if(attack){for(const [x,z] of [[6,8],[39,12],[7,35],[39,36]]){line([[x-2,z],[x+2,z],[x,z+4],[x-2,z]],28)}}
 }
 if(hurt){line([[4,7],[8,3],[12,7]],27,2);line([[37,7],[42,3],[45,8]],27,2)}
 }
 return {width,height,data}
}
