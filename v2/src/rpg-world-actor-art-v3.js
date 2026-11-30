// Original Valebrume character art. No reference pixels. 64×80, ground at 77.
// Independent body and foreground arm, with gear anchors in each pose.
export const ACTOR_CELL=[64,80]
export const ACTOR_ACTIONS=[['idle',4],['walk',8],['attack',6]]
export const ACTOR_ART_VERSION='silhouettes-v3'
export const ACTOR_PALETTE=['#000000','#302833','#513039','#82464b','#b46561','#cb876d','#eab99a','#f7d9b2','#80534f','#ad7c60','#c9a17b','#e4c39a','#f6dfb6','#353c4c','#505c70','#798da3','#b1bdc9','#e1d9cb','#4c2936','#773646','#a34e5b','#cb7074','#deaf85','#543c39','#795346','#a47758','#c79a6a','#eed0a0','#323f3d','#4e5c4c','#748168','#98a184','#bac0a0','#34313b','#53505a','#77717a','#443631','#62493c','#977052','#b49370','#e6ceae','#eee2c8','#5f3e32','#8d5943','#bd825b','#dba571','#4d5c46','#76916a','#a4bd86','#27282d','#a27069','#d5a3a0','#f7e5cc','#66584a','#8b8c79','#c0ad85','#d6b38c','#e7ba88','#505468','#aa9aa5','#78545e','#b98987']
const rows=Object.fromEntries(ACTOR_ACTIONS)
export function actorFrameIndex(action,elapsed,distance=0,now=0){
 if(action==='attack')return Math.max(0,Math.min(5,Math.floor(elapsed/70)))
 if(action==='walk')return Math.floor(Math.max(0,distance)*5.6)%8
 return Math.floor(Math.max(0,now)/280)%4
}
export function newActorPose(role,dir,step,action){
 dir=((dir%8)+8)%8;step=Math.max(0,Math.min((rows[action]||4)-1,step|0))
 const archer=role==='archer',rear=dir>=3&&dir<=5,side=dir===2||dir===6,quarter=dir%2===1,flip=dir>=5
 const gait=action==='walk'?[-1,-.72,0,.72,1,.72,0,-.72][step]:0
 const lift=action==='walk'?[0,1,3,2,0,1,3,2][step]:0
 const bob=action==='idle'?[0,-1,-1,0][step]:action==='walk'?[0,-1,-2,-1,0,-1,-2,-1][step]:0
 const attack=action==='attack',lean=attack?(archer?[0,1,2,-1,-1,0]:[0,3,4,-5,-3,0])[step]:0
 const turn=attack?(archer?[0,1,2,-2,-1,0]:[0,3,5,-4,-2,0])[step]:0
 const cx=32+(side?-3:quarter?-1:0)+lean,shoulderY=(archer?30:32)+bob
 const shoulderX=cx-(side?(archer?5:7):archer?8:13)+turn,farX=cx+(side?4:archer?6:11)-turn
 const hand=attack?(archer?[[cx-10,45],[cx-16,38],[cx-20,35],[cx-20,35],[cx-14,40],[cx-10,45]]:[[cx-13,47],[cx-5,33],[cx+5,26],[cx-18,46],[cx-15,52],[cx-13,47]])[step]:[cx-(archer?10:13)+Math.round(gait*3),47+Math.round(gait*(archer?4:3))+bob]
 const draw=attack&&archer?[[cx+6,45],[cx+1,38],[cx-4,35],[cx+7,36],[cx+8,43],[cx+6,45]][step]:[farX+(archer?2:3)-Math.round(gait*3),47-Math.round(gait*4)+bob]
 const headX=cx-(side?4:quarter?2:0)+(archer?-1:1),headY=(archer?15:17)+bob
 return {archer,rear,side,quarter,flip,cx,shoulderX,shoulderY,farX,handX:hand[0],handY:hand[1],drawX:draw[0],drawY:draw[1],headX,headY,stride:gait*7,bob,lean,turn,gait,lift,step}
}
function painter(data,flip){
 const put=(x,y,k)=>{x=Math.round(x);y=Math.round(y);if(flip)x=63-x;if(x>=0&&x<64&&y>=0&&y<80)data[y*64+x]=k}
 const rect=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,k)}
 const line=(pts,k,width=1)=>{for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],n=Math.max(Math.abs(c-a),Math.abs(d-b),1);for(let j=0;j<=n;j++)rect(Math.round(a+(c-a)*j/n)-Math.floor(width/2),Math.round(b+(d-b)*j/n)-Math.floor(width/2),width,width,k)}}
 const poly=(pts,k,edge=1)=>{const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<=Math.min(79,Math.ceil(Math.max(...ys)));y++)for(let x=Math.max(0,Math.floor(Math.min(...xs)));x<=Math.min(63,Math.ceil(Math.max(...xs)));x++){let yes=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[c,d]=pts[j];if((b>y+.5)!==(d>y+.5)&&x+.5<(c-a)*(y+.5-b)/(d-b)+a)yes=!yes}if(yes)put(x,y,k)}if(edge)line([...pts,pts[0]],edge)}
 const shape=(x,y,pts,k,e=1)=>poly(pts.map(([a,b])=>[x+a,y+b]),k,e)
 return {put,rect,line,poly,shape}
}
export function actorPixels(role,dir,step,action,layer='body'){
 const p=newActorPose(role,dir,step,action),{archer,rear,side,quarter,flip,cx,bob,lean,gait,lift}=p
 const data=new Uint8Array(5120),{put,rect,line,poly,shape}=painter(data,flip),W=archer?3:4
 function arm(sx,sy,hx,hy,near){
  const ex=Math.round((sx+hx)/2+(near?-2:2)),ey=Math.round((sy+hy)/2+2),r=archer?3:4
  poly([[sx-r,sy-2],[sx+r,sy-1],[ex+r-1,ey],[ex-2,ey+3],[ex-r-1,ey]],archer?40:5)
  line([[sx-r+1,sy],[ex-r+1,ey-1]],archer?41:7,2)
  line([[sx+r-1,sy+1],[ex+1,ey+1]],archer?9:50)
  poly([[ex-r,ey-1],[ex+r,ey-1],[hx+r,hy-2],[hx+2,hy+2],[hx-3,hy+2],[hx-r,hy-2]],near?24:23)
  line([[ex-r+1,ey],[hx-r+1,hy-2]],25,2)
  line([[ex-r,ey+2],[ex+r-1,ey+2]],26);line([[hx-3,hy-3],[hx+2,hy-3]],26)
  put(ex+1,ey+2,27);put(hx+1,hy-3,27)
  shape(hx,hy,[[-3,-1],[2,-2],[4,0],[3,3],[0,4],[-3,2]],6)
  line([[hx-2,hy],[hx-1,hy+2]],8);put(hx+1,hy+2,8);put(hx-2,hy-1,7)
  if(!archer){shape(sx,sy,[[-6,0],[-5,-5],[-1,-7],[4,-6],[7,-2],[6,3],[1,5],[-5,3]],14);shape(sx,sy,[[-4,-2],[-2,-5],[2,-5],[5,-2],[3,1],[-3,2]],15,0);line([[sx-4,sy-2],[sx-2,sy-4],[sx+1,sy-4]],16);line([[sx-5,sy+3],[sx+4,sy+3]],26);put(sx+3,sy+1,17)}
 }
 if(layer==='near'){arm(p.shoulderX,p.shoulderY,p.handX,p.handY,true);return data}
 const hx=p.headX,hy=p.headY
 if(archer){const tail=Math.round(gait*2+lean*.25);shape(hx,hy,[[5,-8],[10,-12],[15,-10],[17,-5],[15,1],[18,7+tail],[13,11+tail],[9,8],[9,0],[5,-3]],42);shape(hx,hy,[[8,-9],[13,-10],[15,-5],[12,0],[15,7+tail],[12,8+tail],[10,3]],44,0);line([[hx+10,hy-8],[hx+13,hy-5],[hx+11,hy-1]],45);line([[hx+12,hy+1],[hx+14,hy+6+tail]],11)}
 arm(p.farX,p.shoulderY+1,p.drawX,p.drawY,false)
 const spread=side?(archer?4:6):archer?5:9,hipY=(archer?46:49)+bob
 for(const sign of [1,-1]){
  const far=sign===1,base=32+(side?-3:quarter?-1:0)+sign*spread
  const shift=action==='attack'?(archer?[0,0,1,-1,-1,0]:[0,1,2,-5,-3,0])[p.step]*(far?.2:1):0
  const stride=gait*(far?-1:1)*(archer?7:6),foot=base+Math.round(stride+shift)+(far?2:-2),bottom=76-(action==='walk'?((far?gait<0:gait>0)?lift:0):far?4:0)
  const hip=base+Math.round(lean*.4)+(archer&&far?1:0),knee=hip+Math.round(stride*.60+shift*.45)+(far?1:-1),ky=archer?59:60
  const dark=archer?33:13,mid=archer?34:14,light=archer?35:15
  poly([[hip-W-1,hipY],[hip+W+1,hipY],[knee+W,ky],[foot+W,bottom-9],[foot-W,bottom-8],[knee-W-1,ky+2]],far?dark:mid)
  poly([[hip-W+1,hipY+2],[hip-1,hipY+1],[knee+1,ky-1],[knee-2,ky+3],[foot-2,bottom-10],[foot-W+1,bottom-10],[knee-W+1,ky]],far?mid:light,0)
  line([[hip+1,hipY+5],[knee+1,ky-1],[foot+1,bottom-10]],dark)
  if(!archer){shape(knee,ky,[[-5,-2],[-3,-5],[3,-5],[5,-2],[4,3],[0,5],[-4,3]],14);shape(knee,ky,[[-3,-2],[-1,-4],[2,-3],[3,0],[0,2],[-3,1]],16,0);put(knee-2,ky-2,17)}
  const bw=archer?4:5,toe=side||quarter?-3:-1
  shape(foot,bottom,[[-bw,-12],[bw,-12],[bw+1,-5],[bw+toe+3,-3],[bw+toe+3,0],[-bw-3,0],[-bw-3,-3],[-bw-1,-6]],far?36:37)
  shape(foot,bottom,[[-bw+1,-11],[-1,-11],[0,-6],[-bw-1,-3],[-bw-1,-1],[-bw-2,-3]],far?37:38,0)
  line([[foot-bw,bottom-10],[foot+bw,bottom-10]],39,2);line([[foot-bw+1,bottom-7],[foot+1,bottom-7]],26);line([[foot-bw+1,bottom-5],[foot+1,bottom-5]],25)
  line([[foot-bw-2,bottom],[foot+bw+toe+2,bottom]],1)
  if(!archer){shape(foot,bottom,[[-bw-2,-3],[-bw+1,-5],[bw-1,-5],[bw+2,-3],[bw+2,-1],[-bw-2,-1]],15,0);line([[foot-bw,bottom-3],[foot-1,bottom-4],[foot+bw,bottom-3]],17)}
 }
 const sy=p.shoulderY,cw=side?(archer?6:9):archer?9:13,waist=archer?(side?5:7):(side?7:10)
 if(archer){
  shape(cx,sy,[[-cw,-3],[-4,-5],[4,-5],[cw,-1],[waist,12],[waist+1,19],[-waist-1,19],[-waist,11]],40)
  shape(cx,sy,[[-cw+1,0],[-2,-2],[-3,9],[-waist+1,13],[-waist,3]],41,0);shape(cx,sy,[[1,-2],[cw-1,0],[waist-1,11],[1,13],[-1,6]],9,0)
  line([[cx-4,sy+4],[cx-2,sy+9],[cx-5,sy+12]],10)
  shape(cx,sy,[[-waist,14],[waist,14],[waist+3,24],[2,25],[0,20],[-2,24],[-waist-4,22]],29)
  shape(cx,sy,[[-waist+1,16],[-2,16],[-3,22],[-waist-2,21]],31,0);shape(cx,sy,[[2,16],[waist-1,16],[waist+1,22],[3,23]],30,0)
  shape(cx,sy,[[-cw-1,-5],[-4,-8],[3,-7],[cw+1,-3],[cw+3,2],[3,4],[-3,2],[-cw-2,0]],29)
  line([[cx-cw,sy-4],[cx-3,sy-6],[cx+4,sy-4],[cx+cw,sy]],31,2);line([[cx-5,sy],[cx+2,sy+2],[cx+cw,sy+1]],28)
  if(rear||side){shape(cx,sy,[[3,-3],[cw+1,-1],[cw+5,13],[cw+3,22],[cw,19],[cw-2,7]],29);line([[cx+cw,sy+1],[cx+cw+2,sy+12],[cx+cw+2,sy+18]],31)}
 }else{
  shape(cx,sy,[[-cw,-4],[-6,-7],[5,-6],[cw,-3],[cw-2,6],[waist,15],[waist+2,23],[1,25],[-1,21],[-waist-3,23],[-waist,14],[-cw+1,5]],18)
  shape(cx,sy,[[-cw+2,-2],[-5,-5],[-1,-1],[-3,13],[-waist+1,16],[-waist-1,20],[-2,21],[-1,15]],20,0)
  shape(cx,sy,[[1,-3],[cw-2,-2],[cw-4,5],[waist-1,15],[waist+1,21],[3,23],[1,16]],19,0)
  line([[cx-cw+3,sy+2],[cx-5,sy+7],[cx-4,sy+13]],21,2);line([[cx+2,sy+4],[cx+4,sy+9],[cx+3,sy+14]],18,2)
  line([[cx-waist-2,sy+21],[cx-3,sy+23]],22,2);line([[cx+3,sy+23],[cx+waist+1,sy+21]],22,2)
  shape(cx,sy,[[-7,-6],[-4,-9],[4,-9],[8,-5],[4,0],[-2,1],[-7,-2]],39);line([[cx-5,sy-6],[cx,sy-4],[cx+5,sy-5]],41,2)
 }
 const belt=sy+15;line([[cx-waist-1,belt],[cx+waist+1,belt]],23,4);line([[cx-waist,belt-1],[cx+waist,belt-1]],26)
 if(!rear){rect(cx-2,belt-2,5,4,27);rect(cx-1,belt-1,3,2,23)}
 const strap=rear?-1:1;line([[cx-strap*(cw-3),sy],[cx+strap*(waist-2),belt]],23,3);line([[cx-strap*(cw-3),sy],[cx+strap*(waist-2),belt]],26)
 const px=cx+(archer?waist-1:-waist+1),py=belt+4;shape(px,py,[[-3,-3],[3,-3],[4,3],[2,6],[-3,5],[-4,0]],24);line([[px-3,py-1],[px+3,py-1]],26);put(px,py+1,27)
 if(archer){
  shape(hx,hy,[[-9,-4],[-7,-10],[-2,-13],[5,-12],[10,-8],[11,-2],[9,7],[4,12],[-3,12],[-8,7]],42)
  if(!rear){
   shape(hx,hy,[[-7,-3],[-2,-6],[5,-5],[8,-1],[7,7],[2,11],[-3,10],[-7,5]],6);shape(hx,hy,[[-6,0],[-1,-3],[2,-2],[1,6],[-3,8],[-6,5]],7,0)
   if(side){shape(hx,hy,[[-6,1],[-9,4],[-6,5]],6);put(hx-6,hy+1,49);put(hx-6,hy+2,47)}
   else{line([[hx-5,hy],[hx-2,hy]],42);rect(hx-5,hy+1,3,2,46);put(hx-4,hy+1,52);if(!quarter){rect(hx+2,hy+1,2,2,46);put(hx+2,hy+1,52)}else put(hx+2,hy+1,46)}
   put(hx-1,hy+5,5);line([[hx-2,hy+8],[hx+1,hy+8]],50)
   shape(hx,hy,[[-9,-5],[-6,-10],[-1,-12],[6,-10],[9,-6],[5,-4],[2,-8],[-1,-3],[-3,2],[-5,-2],[-7,4],[-9,1]],44)
   line([[hx-6,hy-7],[hx-2,hy-10],[hx+1,hy-9]],11,2);line([[hx+3,hy-9],[hx+6,hy-6]],45)
  }else{shape(hx,hy,[[-8,-5],[-6,-9],[1,-11],[8,-7],[9,0],[6,8],[1,10],[-6,7]],44,0);line([[hx-6,hy-7],[hx-1,hy-10],[hx+5,hy-7]],11,2);line([[hx-4,hy-4],[hx-5,hy+4],[hx-1,hy+8]],43,2);line([[hx+2,hy-6],[hx+4,hy+4]],45)}
  line([[hx+7,hy-7],[hx+10,hy-8]],29,2)
 }else{
  shape(hx,hy,[[-12,-5],[-9,-8],[-12,-10],[-6,-10],[-7,-14],[-2,-12],[2,-15],[4,-12],[10,-13],[9,-9],[13,-8],[10,-4],[12,0],[9,4],[8,10],[3,13],[-4,12],[-9,7],[-10,1]],2)
  if(!rear){
   shape(hx,hy,[[-8,-3],[-4,-5],[4,-6],[8,-2],[8,6],[4,11],[-3,11],[-7,7],[-9,2]],6);shape(hx,hy,[[-7,-1],[-2,-3],[1,-1],[-1,6],[-4,8],[-7,5]],7,0)
   line([[hx-6,hy-1],[hx-2,hy]],2,2);rect(hx-6,hy+1,3,2,49);put(hx-5,hy+1,52)
   if(!side){line([[hx+2,hy],[hx+5,hy-1]],2);put(hx+3,hy+1,49);if(!quarter)put(hx+4,hy+1,52)}else shape(hx,hy,[[-7,1],[-10,4],[-7,5]],6)
   line([[hx-2,hy+5],[hx,hy+6]],5);line([[hx-2,hy+8],[hx+2,hy+8]],50)
   shape(hx,hy,[[-11,-5],[-9,-9],[-5,-8],[-5,-12],[-1,-11],[2,-13],[6,-10],[10,-10],[8,-6],[10,-4],[6,-2],[4,-7],[1,-3],[-1,0],[-2,-6],[-5,-3],[-8,1]],3)
   line([[hx-8,hy-6],[hx-4,hy-8],[hx-2,hy-9]],4,2);line([[hx+1,hy-10],[hx+5,hy-8]],4,2);put(hx+7,hy-6,60)
  }else{shape(hx,hy,[[-10,-5],[-8,-9],[-3,-10],[2,-12],[8,-9],[10,-5],[8,4],[5,9],[-3,10],[-8,6]],3,0);line([[hx-7,hy-6],[hx-3,hy-9],[hx+1,hy-9]],4,2);line([[hx+3,hy-9],[hx+7,hy-5],[hx+5,hy+4]],4);line([[hx-4,hy-5],[hx-6,hy+2],[hx-2,hy+8]],2,2)}
 }
 return data
}
export function actorAtlas(role,layer){
 const [w,h]=ACTOR_CELL,width=w*8,height=h*ACTOR_ACTIONS.reduce((n,[,count])=>n+count,0),data=new Uint8Array(width*height)
 let row=0
 for(const [action,count] of ACTOR_ACTIONS)for(let step=0;step<count;step++,row++)for(let dir=0;dir<8;dir++){
  const frame=actorPixels(role,dir,step,action,layer)
  for(let y=0;y<h;y++)data.set(frame.subarray(y*w,(y+1)*w),(row*h+y)*width+dir*w)
 }
 return {width,height,data}
}
