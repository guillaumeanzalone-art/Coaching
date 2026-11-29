// Directional combat geometry. Grid cells are centered on integer coordinates.
const D=[[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0]]
export function facingVector(face){const [x,y]=D[((Math.trunc(face)||0)%8+8)%8],n=Math.hypot(x,y);return {x:x/n,y:y/n}}
const EPS=1e-8
// Exact supercover traversal: a corner cannot be used to shoot between solid cells.
export function wallDistance(origin,dir,range,walkable){
 let x=Math.floor(origin.x+.5),y=Math.floor(origin.y+.5)
 const sx=Math.sign(dir.x),sy=Math.sign(dir.y),dx=sx?1/Math.abs(dir.x):Infinity,dy=sy?1/Math.abs(dir.y):Infinity
 let tx=sx?(x+sx*.5-origin.x)/dir.x:Infinity,ty=sy?(y+sy*.5-origin.y)/dir.y:Infinity
 while(Math.min(tx,ty)<=range+EPS){
  if(Math.abs(tx-ty)<EPS){const t=tx;if(!walkable(x+sx,y)||!walkable(x,y+sy)||!walkable(x+sx,y+sy))return Math.max(0,t);x+=sx;y+=sy;tx+=dx;ty+=dy}
  else if(tx<ty){const t=tx;x+=sx;if(!walkable(x,y))return Math.max(0,t);tx+=dx}
  else {const t=ty;y+=sy;if(!walkable(x,y))return Math.max(0,t);ty+=dy}
 }
 return Infinity
}
const pos=m=>({x:m.drawX??m.x,y:m.drawY??m.y})
export function meleeTarget(origin,dir,range,mobs,walkable){
 let nearest=null,best=Infinity
 for(const m of mobs){if(m.hp<=0)continue;const p=pos(m),x=p.x-origin.x,y=p.y-origin.y,d=Math.hypot(x,y)
  if(d< EPS||d>range+EPS||x*dir.x+y*dir.y<d*Math.cos(Math.PI*55/180)||d>=best)continue
  if(wallDistance(origin,{x:x/d,y:y/d},d,walkable)<=d)continue
  nearest=m;best=d
 }
 return nearest
}
// Segment/circle entry distance, using the current monster position, not a selected id.
export function projectileContact(origin,dir,range,mobs,walkable){
 const wall=wallDistance(origin,dir,range,walkable);let distance=Math.min(wall,range),mob=null
 for(const m of mobs){if(m.hp<=0)continue;const p=pos(m),x=p.x-origin.x,y=p.y-origin.y,r=m.species==='king'?.58:m.boss?.46:.34
  const along=x*dir.x+y*dir.y,perp=x*x+y*y-along*along,disc=r*r-perp
  if(along<0||disc<0)continue
  const t=Math.max(0,along-Math.sqrt(disc))
  if(t>range+EPS||t>=wall-EPS||t>distance+EPS||(mob&&t>=distance-EPS))continue
  distance=t;mob=m
 }
 return {distance,mob,blocked:!mob&&wall<=range}
}
export function validAttackKey(key){const k=String(key||'').toLowerCase();return /^[a-z]$/.test(k)?k:'a'}

// Joystick displacement is measured in screen pixels, then projected onto
// the actual ground plane. The resulting normalized vector is never quantized.
export function normalizeAim(x,y){
 const n=Math.hypot(x,y);return Number.isFinite(n)&&n>1e-7?{x:x/n,y:y/n}:null
}
export function joystickAim(dx,dy,origin,project,pick){
 const n=Math.hypot(dx,dy);if(!Number.isFinite(n)||n<6)return null
 const foot=project(origin.x,origin.y,0),q=pick(foot.x+dx/n*32,foot.y+dy/n*32)
 return q?normalizeAim(q.x-origin.x,q.y-origin.y):null
}
