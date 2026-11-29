// Original village tree models in world units. Collision is the trunk cell only.
export const TOWN_TREES=[
 [3,4,'oak'],[5,3,'tall'],[4,6,'young'],[18,3,'oak'],[20,3,'tall'],[19,5,'young'],
 [4,14,'oak'],[3,16,'tall'],[6,16,'young'],[19,16,'oak'],[17,16,'young'],
 [2,8,'tall'],[2,11,'young'],[20,5,'tall'],[8,12,'young'],[13,10,'young']
]
export const TREE_MODELS={
 oak:{trunk:[[0,0,0,.29],[.03,.85,.02,.24],[-.08,1.65,.04,.17],[.02,2.55,0,.09]],branches:[[[0,1.35,0,.16],[-.7,2.05,.15,.10],[-1.1,2.7,.3,.035]],[[0,1.65,0,.15],[.72,2.2,-.2,.09],[1.05,2.85,-.45,.035]],[[0,1.9,0,.12],[.15,2.5,.75,.07],[.35,2.95,1,.025]]],crowns:[[-.82,2.85,.22,.95,.79,.85],[.85,2.95,-.25,1,.87,.91],[.05,3.48,0,1.14,.89,1.02],[.25,2.86,.88,.75,.72,.76],[-.25,3.03,-.78,.8,.66,.78]]},
 tall:{trunk:[[0,0,0,.24],[-.13,1.12,0,.18],[-.05,2.18,.09,.12],[.38,3.35,.18,.045]],branches:[[[0,1.85,.07,.10],[-.6,2.65,-.18,.065],[-.82,3.05,-.25,.025]],[[.10,2.4,.1,.08],[.65,2.85,.48,.045],[.85,3.24,.63,.02]]],crowns:[[-.58,3.12,-.18,.72,.87,.65],[.38,3.75,.17,.76,1,.72],[.77,3.37,.58,.66,.72,.62],[.04,3.15,-.55,.65,.73,.60]]},
 young:{trunk:[[0,0,0,.16],[.08,.84,0,.12],[.02,1.62,.03,.075],[.13,2.32,0,.028]],branches:[[[.05,1.14,0,.09],[-.43,1.68,.13,.055],[-.65,2.04,.18,.02]],[[.03,1.56,0,.07],[.52,1.93,-.19,.04],[.68,2.25,-.28,.018]]],crowns:[[-.53,2.11,.18,.48,.48,.43],[.17,2.57,0,.56,.64,.51],[.6,2.34,-.25,.43,.45,.42]]}
}
export function townTree(x,z,type='young',seed=0){
 const model=TREE_MODELS[type]||TREE_MODELS.young,angle=(seed*2.399963)% (Math.PI*2),c=Math.cos(angle),s=Math.sin(angle),scale=.91+(seed%5)*.045
 const point=([a,y,b,r])=>[x+(a*c-b*s)*scale,y*scale,z+(a*s+b*c)*scale,r*scale]
 return {x,z,type,paths:[model.trunk,...model.branches].map(p=>p.map(point)),crowns:model.crowns.map(([a,y,b,rx,ry,rz])=>{const q=point([a,y,b,0]);return {center:q.slice(0,3),radii:[rx*scale,ry*scale,rz*scale]}})}
}
// Exact ray vs ellipsoid interval, evaluated from camera to ground/head.
export function crownBlocks(eye,end,crown){
 const a=eye.map((v,i)=>(v-crown.center[i])/crown.radii[i]),d=end.map((v,i)=>(v-eye[i])/crown.radii[i])
 const A=d.reduce((s,v)=>s+v*v,0),B=2*a.reduce((s,v,i)=>s+v*d[i],0),C=a.reduce((s,v)=>s+v*v,0)-1,disc=B*B-4*A*C
 if(A<1e-8||disc<0)return false
 const t1=(-B-Math.sqrt(disc))/(2*A),t2=(-B+Math.sqrt(disc))/(2*A)
 return t2>0&&t1<.995
}
export function canopyObstructs(eye,points,crowns){return points.some(p=>crowns.some(c=>crownBlocks(eye,p,c)))}
export const TOWN_CAMERA={offset:[8.9,9.15,8.9],fov:36,mobileFov:47,lead:1.05,smoothing:175}
