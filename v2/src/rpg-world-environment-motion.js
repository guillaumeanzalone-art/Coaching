// Deterministic decorative animation. No gameplay RNG, collision or save changes.
export const ENVIRONMENT_LIMITS=Object.freeze({grass:24,water:16,smoke:6})
const hash=(x,z)=>{let n=Math.imul(x+6151,374761393)+Math.imul(z+831,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
export function environmentSites(x,z,surface,visible=()=>true){
 const grass=[],water=[],cx=Math.floor(x/2),cz=Math.floor(z/2)
 const cells=[]
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)cells.push([cx+i,cz+j,i*i+j*j])
 cells.sort((a,b)=>a[2]-b[2])
 for(const [a,b] of cells){
  const seed=hash(a,b),px=a*2+.25+seed*1.35,pz=b*2+.25+hash(b,a)*1.35
  const kind=surface(px,pz)
  if(!kind||!visible(px,pz))continue
  if(kind==='water'&&water.length<ENVIRONMENT_LIMITS.water)water.push({x:px,z:pz,seed})
  if((kind==='grass'||kind==='bank')&&grass.length<ENVIRONMENT_LIMITS.grass&&seed>.25)grass.push({x:px,z:pz,seed,reed:kind==='bank'})
 }
 return {grass,water}
}
export function environmentMotion(sites,now,reduced=false){
 if(reduced)return {grass:[],water:[]}
 const t=now*.001
 return {
  grass:sites.grass.map(s=>({...s,bend:Math.sin(t*1.8+s.seed*6.28+s.x*.22)*.085,height:s.reed?.34:.17+s.seed*.11})),
  water:sites.water.map(s=>{const p=((t*.42+s.seed)%1+1)%1;return {...s,offset:(p-.5)*.24,width:.18+Math.sin(p*Math.PI)*.34,brightness:.1+Math.sin(p*Math.PI)*.13}})
 }
}
export function chimneyPuffs(cottages,now,reduced=false){
 if(reduced)return []
 const out=[]
 for(const h of cottages){
  const x=h.x+(h.w-1)/2+h.w*.97*.24,z=h.y+(h.h-1)/2-.15
  for(let i=0;i<3;i++){
   const p=((now/2700+i/3+h.x*.19)%1+1)%1
   out.push({x:x+p*.53,z:z+Math.sin(p*3+h.x)*.11,height:3.72+p*1.3,size:.14+p*.36,opacity:Math.sin(p*Math.PI)*.24,frame:Math.min(3,Math.floor(p*4))})
   if(out.length>=ENVIRONMENT_LIMITS.smoke)return out
  }
 }
 return out
}
export function lanternFlicker(now,seed,reduced=false){
 return reduced?1:.91+.06*Math.sin(now*.006+seed*2)+.03*Math.sin(now*.017+seed*3)
}
export function smokeImage(canvas,frame){
 const c=canvas(32,32),g=c.getContext('2d')
 // Four alpha-cutout silhouettes; transparency is applied in the renderer.
 g.fillStyle='#b8c2c3'
 for(const [x,y,r] of [[15,18,8],[9,17,5],[21,12,6],[17,8,5],[24,18,4]]){
  g.beginPath();g.ellipse(x+(frame%2?1:-1),y,r,r*.75,0,0,Math.PI*2);g.fill()
 }
 g.fillStyle='#d5dad6';g.beginPath();g.ellipse(14,12,6,4,0,0,Math.PI*2);g.fill()
 return c
}
