// Original, editable indexed pixel art. 64×80 cells, ground at y=77.
// Every point is on the integer grid; body and near arm are independent layers.
export const ACTOR_CELL=[64,80]
export const ACTOR_PALETTE=['#000000','#302c34','#754c3e','#d9a47c','#ffe2b0','#41312e','#6c432c','#96654a','#273f38','#3b614c','#68864b','#94ac68','#b8c791','#e0c08a','#ebd99d','#36414f','#53667c','#8193a5','#bac3d0','#e7e8de','#682f34','#9e423e','#c36b50','#f0c27b','#5a4138','#b68c5a']
export const ACTOR_ACTIONS=[['idle',2],['walk',4],['attack',4]]
export function newActorPose(role,dir,step,action){
 const archer=role==='archer',rear=dir>=3&&dir<=5,side=dir===2||dir===6,flip=dir>=5
 const quarter=dir===1||dir===3||dir===5||dir===7,shift=side?-3:quarter?-1:0,stride=action==='walk'?[-6,-2,6,2][step]||0:0
 const bob=action==='idle'&&step?-1:action==='walk'&&step%2===1?-2:0
 const attack=action==='attack',lean=attack?(archer?[0,2,-2,0]:[1,4,-5,-1])[step]||0:0
 const cx=32+shift+lean,shoulderY=(archer?33:34)+bob
 const turn=attack?(archer?[0,2,-1,0]:[0,4,-3,0])[step]:0
 const shoulderX=cx-(side?6:archer?9:12)+turn,farX=cx+(side?4:archer?6:11)-turn
 const hand=attack?(archer?[[cx-13,43],[cx-20,39],[cx-21,39],[cx-12,45]]:[[cx-11,48],[cx+6,27],[cx-20,49],[cx-12,51]])[step]:
 [cx-(archer?12:15),49+Math.round(stride*.65)+bob]
 const drawHand=attack&&archer?[[cx+4,44],[cx-4,39],[cx+5,39],[cx+8,46]][step]:[farX+3,47-Math.round(stride*.55)+bob]
 return {archer,rear,side,quarter,flip,cx,shoulderX,shoulderY,farX,handX:hand[0],handY:hand[1],drawX:drawHand[0],drawY:drawHand[1],stride,bob,lean,turn}
}
export function actorPixels(role,dir,step,action,layer='body'){
 const p=newActorPose(role,dir,step,action),{cx,archer,rear,side,flip,stride,bob,lean}=p
 const [w,h]=ACTOR_CELL,data=new Uint8Array(w*h)
 const put=(x,y,k)=>{x=Math.round(x);y=Math.round(y);if(flip)x=w-1-x;if(x>=0&&x<w&&y>=0&&y<h)data[y*w+x]=k}
 const rect=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,k)}
 const line=(pts,k,width=1)=>{for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],n=Math.max(Math.abs(c-a),Math.abs(d-b),1);for(let j=0;j<=n;j++)rect(Math.round(a+(c-a)*j/n)-Math.floor(width/2),Math.round(b+(d-b)*j/n)-Math.floor(width/2),width,width,k)}}
 const poly=(pts,k,edge=true)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){let yes=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[c,d]=pts[j];if((b>y+.5)!==(d>y+.5)&&x+.5<(c-a)*(y+.5-b)/(d-b)+a)yes=!yes}if(yes)put(x,y,k)}if(edge)line([...pts,pts[0]],1)}
 const sleeve=archer?9:16,highlight=archer?11:18
 function limb(sx,sy,hx,hy,near){
  const ex=Math.round((sx+hx)/2+(near?-2:2)),ey=Math.round((sy+hy)/2+2),thick=archer?5:8
  line([[sx,sy],[ex,ey],[hx,hy]],1,thick+2);line([[sx,sy],[ex,ey],[hx,hy]],sleeve,thick)
  line([[sx,sy],[ex,ey]],highlight,2)
  rect(hx-2,hy-2,5,5,1);rect(hx-1,hy-1,3,3,3);put(hx-1,hy-1,4)
 }
 if(layer==='near'){limb(p.shoulderX,p.shoulderY,p.handX,p.handY,true);return data}
 limb(p.farX,p.shoulderY+1,p.drawX,p.drawY,false)
 // The grounded foot is always at 76; the other rises during the stride.
 const spread=side?4:archer?5:8,hipY=51+bob,low=action==='attack'&&!archer?2:0
 for(const [sign,dx] of [[1,stride],[-1,-stride]]){
  const x=32+(side?-3:0)+sign*spread+Math.round(lean*.45),stepOffset=action==='attack'?(archer?[0,0,-2,0]:[0,2,-5,-1])[step]*(sign===-1?1:0):0,knee=x+Math.round(dx*.65)+stepOffset,foot=x+dx+stepOffset+(archer?0:sign*2),bottom=76-(action==='walk'&&dx>0?3:sign===1&&action!=='walk'?3:0)
  poly([[x-4,hipY],[x+4,hipY],[knee+4,64+low],[foot+4,bottom-7],[foot-4,bottom-7],[knee-4,64+low]],archer?8:15)
  line([[x-2,hipY+3],[knee-2,63+low],[foot-2,bottom-8]],archer?10:17,2)
  poly([[foot-4,bottom-10],[foot+4,bottom-10],[foot+5,bottom-4],[foot+6,bottom],[foot-6,bottom],[foot-6,bottom-3]],24)
  line([[foot-3,bottom-8],[foot+3,bottom-8]],25);line([[foot-3,bottom-5],[foot-1,bottom-3],[foot+4,bottom-3]],25);line([[foot-5,bottom-1],[foot+5,bottom-1]],1)
 }
 const sh=side?(archer?6:9):archer?9:13,waist=side?6:archer?6:10,top=30+bob
 poly([[cx-sh,top+4],[cx-5,top],[cx+6,top],[cx+sh,top+4],[cx+waist,49+bob],[cx+waist+2,55+bob],[cx-waist-2,55+bob],[cx-waist,49+bob]],archer?10:20)
 poly([[cx-sh+2,top+5],[cx+sh-2,top+5],[cx+waist-1,47+bob],[cx-waist+1,47+bob]],archer?9:16)
 if(archer){const s=p.rear?-1:1;line([[cx-6*s,top+6],[cx+5*s,46+bob]],13,3);line([[cx-5*s,top+7],[cx+5*s,45+bob]],14);line([[cx-4,42+bob],[cx-5,48+bob]],8);line([[cx+3,43+bob],[cx+4,49+bob]],11);line([[cx-waist,51+bob],[cx+waist,51+bob]],24,3);poly([[cx-waist,53+bob],[cx-1,54+bob],[cx-2,59+bob],[cx-waist-2,57+bob]],9);poly([[cx+1,54+bob],[cx+waist,53+bob],[cx+waist+2,57+bob],[cx+2,59+bob]],10)}
 else{const a=side?6:9;poly([[cx-a,top+6],[cx+a,top+6],[cx+a-2,44+bob],[cx,48+bob],[cx-a+2,44+bob]],p.rear?17:18);if(p.rear){line([[cx-a+1,top+8],[cx,top+13],[cx+a-1,top+8]],18,2);line([[cx,top+13],[cx,45+bob]],15,2)}else{line([[cx-a+2,top+8],[cx+a-2,top+8]],19,2);line([[cx+p.turn,top+11],[cx,45+bob]],17,2)}line([[cx-waist,51+bob],[cx+waist,51+bob]],24,4);for(const s of [-1,1])poly([[cx+s*2,53+bob],[cx+s*waist,52+bob],[cx+s*(waist+1),58+bob],[cx+s*3,60+bob]],17)}
 rect(cx-2,49+bob,5,4,1);rect(cx-1,50+bob,3,2,archer?14:23)
 // Shoulder line is clothing, not a fixed mantle or weapon.
 if(!archer){poly([[cx-15,top+4],[cx-8,top+1],[cx-5,top+7],[cx-8,top+12],[cx-15,top+10]],18);poly([[cx+7,top+1],[cx+14,top+4],[cx+15,top+10],[cx+7,top+12]],17)}
 // Anzalone: retain the swept brown hair, skin palette, eyes and compact head.
 const head=cx+(side?-4:p.quarter?-2:0),hy=17+bob
 poly([[head-9,hy-9],[head-5,hy-13],[head+5,hy-13],[head+10,hy-8],[head+11,hy+5],[head+6,hy+13],[head-6,hy+13],[head-11,hy+5]],archer?6:5)
 if(!rear){
  poly([[head-8,hy-3],[head+6,hy-4],[head+9,hy+2],[head+7,hy+10],[head+2,hy+13],[head-6,hy+10],[head-9,hy+4]],3)
  line([[head-7,hy+1],[head-7,hy+6],[head-3,hy+10]],4,1)
  rect(head-6,hy+1,2,3,1);put(head-6,hy+1,4)
  if(!side&&!p.quarter){rect(head+3,hy+1,2,3,1);put(head+3,hy+1,4)}else if(p.quarter&&!side){put(head+1,hy+1,1);put(head+1,hy+2,2)}
  if(side){line([[head-8,hy+3],[head-11,hy+5],[head-8,hy+6]],3,2);rect(head+5,hy+4,3,4,2);put(head+6,hy+5,3)}
  line([[head-2,hy+8],[head+2,hy+8]],2)
  poly([[head-10,hy-2],[head-10,hy-8],[head-5,hy-12],[head+5,hy-11],[head+10,hy-7],[head+7,hy-1],[head+2,hy-7],[head-4,hy-4],[head-8,hy+1]],archer?6:5)
 }else{line([[head-7,hy-7],[head,hy-10],[head+7,hy-5]],7,2);line([[head-4,hy-4],[head-3,hy+8]],7);line([[head+2,hy-6],[head+5,hy+4],[head+3,hy+10]],6,2);rect(head-5,hy+10,11,3,2)}
 if(archer){line([[head-10,hy-6],[head+8,hy-6]],9,3);line([[head-9,hy-7],[head+7,hy-7]],11);put(head+8,hy-8,14)}
 else{line([[head-10,hy-5],[head-8,hy-10],[head+5,hy-11],[head+10,hy-5]],17,3);line([[head-8,hy-9],[head+5,hy-10]],18);rect(head+8,hy-4,2,7,16)}
 return data
}
export function actorAtlas(role,layer){
 const [w,h]=ACTOR_CELL,width=w*8,height=h*10,data=new Uint8Array(width*height)
 let row=0
 for(const [action,count] of ACTOR_ACTIONS)for(let step=0;step<count;step++,row++)for(let dir=0;dir<8;dir++){
  const frame=actorPixels(role,dir,step,action,layer)
  for(let y=0;y<h;y++)data.set(frame.subarray(y*w,(y+1)*w),(row*h+y)*width+dir*w)
 }
 return {width,height,data}
}
