import {preloadAnzalone,anzaloneArtKey,anzaloneReady,supportsAnzalone} from './rpg-world-anzalone.js'
import {environmentSites,environmentMotion,chimneyPuffs,lanternFlicker,smokeImage} from './rpg-world-environment-motion.js'
import {MONSTER_ART_VERSION,CUSTOM_MONSTERS,customMonsterKey,customMonsterFrame} from './rpg-world-monster-art.js'
import {paintMaterial,regionStyle,paintGroundDetails,houseTrim} from './rpg-world-environment-art.js'
import {renderPixelRatio,growCapacity,visibleSprite,createTextureCache,MAX_SPRITE_TEXTURES} from './rpg-world-render-budget.js'
import {regionLighting,villageLights} from './rpg-world-daylight.js'
import {lootAppearance,lootSprite} from './rpg-world-loot-fx.js'
import {hitTint} from './rpg-world-combat-fx.js'
import {actorFrameIndex,ACTOR_ART_VERSION} from './rpg-world-actor-art.js'
import {PRAIRIE_WIDTH,PRAIRIE_HEIGHT,SECTOR_SIZE,PRAIRIE_TREES,PRAIRIE_ROCKS,PRAIRIE_HILLS,PRAIRIE_MARKS,prairieSurface,prairieSectors,prairieSectorDecor,prairieSectorVisible,roadDistance,riverCenter} from './rpg-world-prairie.js'
import {careerFor} from './rpg-world-careers.js'
import {NEW_REGIONS,featureAt} from './rpg-world-geography.js'
import {marshLand,marshBridge} from './rpg-world-expansion.js'
import {monsterRank} from './rpg-world-monster-hud.js'
import {NPC_IDS,NPC_PALETTE,npcPixels} from './rpg-world-npc-art.js'
import {townTree,canopyObstructs,crownBlocks,TOWN_CAMERA} from './rpg-world-town-art.js'
import {equipmentAppearance,appearanceKey} from './rpg-world-equipment.js'
import {MONSTER_SHEETS,monsterSheet,monsterFrame,sheetFrame,preloadMonsterSheets} from './rpg-world-monster-sprites.js'
/**
 * Valebrume 3D — original WebGL renderer. No RO game assets, no dependency, no server.
 * Coordinates: x,z ground; y altitude. Perspective camera, depth-buffered world and alpha-cutout billboards.
 */
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s)
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>mul(a,1/Math.hypot(...a))
export function cameraBasis(x,z,w,h,region='town'){
  const cfg=region==='town'?TOWN_CAMERA:{offset:[7.8,7.15,7.8],fov:35,mobileFov:43}
  const focus=[x,.62,z],eye=add(focus,cfg.offset),forward=unit(sub(focus,eye)),right=unit(cross(forward,[0,1,0])),up=cross(right,forward)
  return {eye,forward,right,up,w,h,tan:Math.tan((w/h<.85?cfg.mobileFov:cfg.fov)*Math.PI/360),aspect:w/Math.max(h,1)}
}
export function projectWorld(camera,x,y,z){
  const {eye,forward,right,up,tan,aspect,w,h}=camera,d=sub([x,y,z],eye),depth=dot(d,forward)
  return {x:w*(.5+dot(d,right)/(2*depth*tan*aspect)),y:h*(.5-dot(d,up)/(2*depth*tan)),depth}
}
export function pickWorldGround(camera,sx,sy){
  const {eye,forward,right,up,tan,aspect,w,h}=camera
  const ray=add(add(forward,mul(right,(sx/w*2-1)*tan*aspect)),mul(up,(1-sy/h*2)*tan))
  if(ray[1]>=-.00001)return null
  const p=add(eye,mul(ray,-eye[1]/ray[1]));return {x:p[0],y:p[2]}
}
const rng=(seed)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const rgb=(r,g,b)=>[r/255,g/255,b/255]
const noise=(x,y)=>Math.sin(x*1.7+y*.57)*.55+Math.sin(x*.41-y*1.3)*.45
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function surface(kind){const c=canvas(256,256);paintMaterial(c.getContext('2d'),kind,256);return c}
// Continuous, original terrain texture: one world-space atlas, not grid tiles.
function groundAtlas(region,trees=[]){
  const n=region==='town'?2048:1024,c=canvas(n,n),g=c.getContext('2d'),r=rng(710),zone=NEW_REGIONS[region],isRuin=region==='ruins'||region==='stonewatch'||zone?.biome==='crypt'
  const im=g.createImageData(n,n),d=im.data
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=-12+i/n*48,z=-12+j/n*48
    const bend=10.4+1.25*Math.sin(x*.28)+.42*Math.sin(x*1.2)
    const vertical=10.9+.85*Math.sin(z*.43)
    const path=Math.min(Math.abs(z-bend)-1.18,Math.abs(x-vertical)-1.12,Math.hypot(x-11,z-10.5)-2.6)
    const blend=isRuin?1:Math.max(0,Math.min(1,.5-path*1.8+noise(x*3,z*3)*.28))
    const variation=noise(x*.7,z*.7)*14+noise(x*3.8,z*3.8)*6+(r()-.5)*13
    const grass=zone?.palette.grass||(region==='forest'?[73,108,65]:[112,140,78]),road=zone?.palette.road||(isRuin?[115,119,129]:[184,166,128])
    const k=(j*n+i)*4
    for(let a=0;a<3;a++)d[k+a]=Math.max(0,Math.min(255,grass[a]*(1-blend)+road[a]*blend+variation))
    const f=zone&&featureAt(zone,Math.round(x),Math.round(z));if(f?.kind==='water'||region==='marsh'&&!marshLand(Math.round(x),Math.round(z))&&!marshBridge(Math.round(x),Math.round(z))){d[k]=49+variation*.4;d[k+1]=105+variation*.6;d[k+2]=118+variation*.7}d[k+3]=255
  }
  g.putImageData(im,0,0)
  const style=regionStyle(region,zone?.biome)
  if(region!=='tide')paintGroundDetails(g,n,style)
  for(let i=0;i<(region==='town'?30000:14000);i++){
    const x=r()*n,y=r()*n,wx=-12+x/n*48,wz=-12+y/n*48
    const road=Math.abs(wz-10.4-1.25*Math.sin(wx*.28))<1.2||Math.abs(wx-10.9-.85*Math.sin(wz*.43))<1.15||Math.hypot(wx-11,wz-10.5)<2.5
    if(road||isRuin){const size=region==='town'?1.7:1;g.fillStyle=r()<.5?'#e8d8b477':'#78684c55';g.beginPath();g.ellipse(x,y,size*(1+r()*3),size*(.7+r()*1.6),r()*3,0,Math.PI*2);g.fill()}
    else{g.strokeStyle=r()<.5?'#d2d8a14a':'#345e3a66';g.beginPath();g.moveTo(x,y);g.lineTo(x-1-r()*2,y-2-r()*4);g.stroke();if(i%90===0){g.fillStyle='#e3d7a8';g.fillRect(x,y,2,2)}}
  }
  if(region==='town'){
    const at=(x,z)=>[(x+12)/48*n,(z+12)/48*n]
    // Paint irregular dappled tree shadows, clumps of grass and stones on the world atlas.
    for(const [x,z] of trees){
      const [px,py]=at(x-.26,z-.18),radius=n/48*1.45
      const shade=g.createRadialGradient(px,py,0,px,py,radius);shade.addColorStop(0,'#39492b42');shade.addColorStop(.48,'#39492b26');shade.addColorStop(1,'#39492b00')
      g.fillStyle=shade;g.fillRect(px-radius,py-radius,2*radius,2*radius)
    }
    const rr=rng(819)
    for(let i=0;i<620;i++){
      const x=5+rr()*13,z=5+rr()*12,edge=Math.abs(z-10.4-1.25*Math.sin(x*.28))
      if(edge<1.25||Math.hypot(x-11,z-10.5)<2.6)continue
      const [px,py]=at(x,z),scale=.6+rr()*1.4
      for(let j=0;j<5;j++){const dx=(j-2)*2.2*scale;g.strokeStyle=['#415d34aa','#7b984ed0','#abc170b0'][j%3];g.lineWidth=1.5*scale;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+dx*.5,py-4*scale,px+dx,py-(4+rr()*6)*scale);g.stroke()}
      if(i%9===0){g.fillStyle='#e4d8a9';g.fillRect(px-2,py-9,3,3)}
    }
    for(let i=0;i<72;i++){
      const x=6+rr()*11,z=7+rr()*8,[px,py]=at(x,z),sz=2+rr()*5
      g.fillStyle='#716a575b';g.beginPath();g.ellipse(px+1,py+1,sz,sz*.52,.2,0,Math.PI*2);g.fill()
      g.fillStyle='#c4bda299';g.beginPath();g.ellipse(px,py-1,sz*.83,sz*.39,.2,0,Math.PI*2);g.fill()
    }
  }
  return c
}
function foliageImage(){
  const c=canvas(256,256),g=c.getContext('2d'),r=rng(301)
  // Irregular painted foliage silhouette with branch-shaped gaps, no faceted balls.
  const masses=[[116,88,54,54],[71,110,48,46],[179,96,49,45],[91,153,55,40],[158,147,57,47],[132,188,47,36],[130,45,39,33],[202,139,35,33],[46,143,29,28]]
  for(const [x,y,rx,ry] of masses){
    const grad=g.createLinearGradient(x-rx,y-ry,x+rx,y+ry);grad.addColorStop(0,'#92ad57');grad.addColorStop(.5,'#527f40');grad.addColorStop(1,'#304f31')
    g.fillStyle=grad;g.beginPath()
    for(let i=0;i<36;i++){const a=i*Math.PI/18,k=.86+r()*.24,px=x+rx*Math.cos(a)*k,py=y+ry*Math.sin(a)*k;i?g.lineTo(px,py):g.moveTo(px,py)}
    g.closePath();g.fill()
  }
  const palette=['#304f31','#416638','#527f40','#70964a','#92aa58','#b3bf72']
  for(let i=0;i<3100;i++){
    const [x,y,rx,ry]=masses[Math.floor(r()*masses.length)],a=r()*Math.PI*2,k=Math.sqrt(r())*.94
    const px=x+Math.cos(a)*rx*k,py=y+Math.sin(a)*ry*k
    const shade=Math.max(0,Math.min(5,Math.floor(4.5-py/66+(r()-.3)*2.5)))
    g.fillStyle=palette[shade];g.globalAlpha=.35+r()*.55
    g.beginPath();g.ellipse(px,py,2+r()*5,1.2+r()*2.5,a,0,Math.PI*2);g.fill()
  }
  g.globalAlpha=1;return c
}
function signImage(){
  const c=canvas(192,80),g=c.getContext('2d')
  g.fillStyle='#50382a';g.fillRect(4,7,184,66);g.strokeStyle='#cba36b';g.lineWidth=4;g.strokeRect(8,11,176,58)
  g.fillStyle='#f8e3b3';g.textAlign='center';g.font='bold 24px Georgia';g.fillText('CHEZ ELYA',96,47);g.fillStyle='#d8b47a';g.font='11px Georgia';g.fillText('MARCHANDE',96,62)
  return c
}
function shader(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const VS='attribute vec3 p;attribute vec2 uv;attribute vec3 col;uniform vec3 eye,forward,right,up;uniform vec2 scale;varying vec2 vUv;varying vec3 vCol;varying float vDepth;void main(){vec3 d=p-eye;float z=dot(d,forward);gl_Position=vec4(dot(d,right)*scale.x,dot(d,up)*scale.y,1.00334*z-.200334,z);vUv=uv;vCol=col;vDepth=z;}'
const FS='precision mediump float;uniform sampler2D tex;uniform vec3 fog;uniform vec3 light;uniform float opacity;varying vec2 vUv;varying vec3 vCol;varying float vDepth;void main(){vec4 t=texture2D(tex,vUv);if(t.a<.46)discard;vec3 c=t.rgb*vCol*light;gl_FragColor=vec4(mix(c,fog,smoothstep(19.0,40.0,vDepth)),opacity);}'
function texture(gl,img,repeat=false){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,repeat?gl.LINEAR:gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
  if(repeat)gl.generateMipmap(gl.TEXTURE_2D)
  return t
}
const white=[1,1,1]
function vert(out,p,u,v,c){out.push(...p,u,v,...c)}
function tri(out,a,b,c,color,uv=[[0,0],[1,0],[1,1]]){[a,b,c].forEach((p,i)=>vert(out,p,...uv[i],color))}
function quad(out,a,b,c,d,color=white,uv=[[0,0],[1,0],[1,1],[0,1]]){tri(out,a,b,c,color,uv.slice(0,3));tri(out,a,c,d,color,[uv[0],uv[2],uv[3]])}
function box(out,x,y,z,w,h,d,tint=white){
  const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],A=add(a,[0,h,0]),B=add(b,[0,h,0]),C=add(c,[0,h,0]),E=add(e,[0,h,0])
  quad(out,a,b,B,A,mul(tint,.78));quad(out,b,c,C,B,mul(tint,.7));quad(out,c,e,E,C,tint);quad(out,e,a,A,E,mul(tint,.88));quad(out,A,B,C,E,mul(tint,1.03))
}
function ellipsoid(out,x,y,z,rx,ry,rz,tint,seed=0){
  const r=rng(81+seed),rings=8,sides=12
  function pos(i,j){const a=Math.PI*i/rings,b=2*Math.PI*j/sides;return [x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)]}
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
    const light=.76+.23*(1-i/rings)+.13*Math.cos(j/sides*Math.PI*2)+r()*.12
    quad(out,pos(i,j),pos(i+1,j),pos(i+1,j+1),pos(i,j+1),mul(tint,light))
  }
}
function cylinder(out,x,z,h,r,tint){
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,b=(i+1)*Math.PI/5,p=[x+Math.cos(a)*r,0,z+Math.sin(a)*r],q=[x+Math.cos(b)*r,0,z+Math.sin(b)*r]
    quad(out,p,q,[x+Math.cos(b)*r*.67,h,z+Math.sin(b)*r*.67],[x+Math.cos(a)*r*.67,h,z+Math.sin(a)*r*.67],mul(tint,.8+.19*Math.sin(a)))
  }
}
// Tapered tubes between shared branch joints, not vertical cylinders.
function branchTube(out,path){
 for(let k=1;k<path.length;k++){
  const a=path[k-1].slice(0,3),b=path[k].slice(0,3),axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u)
  const point=(p,r,t)=>add(p,add(mul(u,Math.cos(t)*r),mul(v,Math.sin(t)*r)))
  for(let j=0;j<10;j++){const t=j*Math.PI/5,q=(j+1)*Math.PI/5;quad(out,point(a,path[k-1][3],t),point(a,path[k-1][3],q),point(b,path[k][3],q),point(b,path[k][3],t),mul([.95,.86,.76],.82+.18*Math.sin(t)))}
 }
}
function buildScene(region,trees,cottages,sector=null){
  const scene={ground:[],grass:[],stone:[],wall:[],roof:[],wood:[],leaf:[],foliage:[],sign:[],ruins:[],flat:[]}
  if(!sector)quad(scene.ground,[-12,0,36],[36,0,36],[36,0,-12],[-12,0,-12],white,[[0,0],[1,0],[1,1],[0,1]])
  const rand=rng(137),canopies=[]
  const tree=(x,z,seed,type)=>{
    if(region==='town'){
      const model=townTree(x,z,type||['oak','tall','young'][seed%3],seed),vertices=[]
      for(const p of model.paths)branchTube(scene.wood,p)
      model.crowns.forEach(({center,radii},i)=>{ellipsoid(vertices,...center,...radii,[.84+(i%3)*.065,.92+(i%2)*.09,.70+(i%3)*.075],seed*11+i);if(sector){const [cx,cy,cz]=center,[rx,ry,rz]=radii;for(let k=0;k<2;k++){const a=seed*.7+i*2.4+k*2.5;ellipsoid(vertices,cx+Math.cos(a)*rx*.62,cy+ry*.25,cz+Math.sin(a)*rz*.58,rx*.48,ry*.46,rz*.52,[.96,.99,.78+k*.08],seed+i+k)}}})
      // Small golden fruit makes the orchard visually distinct without extra colliders.
      if(sector&&x>=106&&x<=147&&z>=15&&z<=33){
        for(const [i,crown] of model.crowns.entries()){
          const [cx,cy,cz]=crown.center,[rx,ry,rz]=crown.radii
          for(let j=0;j<3;j++){const angle=(i*1.71+j*2.1);const a=cx+Math.cos(angle)*rx*.86,b=cy-ry*.30,d=cz+Math.sin(angle)*rz*.86;box(vertices,a,b,d,.10,.12,.10,[1.6,1.28,.48])}
        }
      }
      canopies.push({...model,vertices,alpha:1,fade:false});return
    }
    if(region==='ruins'||region==='stonewatch'){box(scene.ruins,x,0,z,.68,2.6,.68);box(scene.stone,x,2.6,z,.86,.22,.86);return}
    const height=2.4+rand()*.8
    cylinder(scene.wood,x,z,height,.22,[.95,.85,.76])
    const clusters=[[0,height+.45,0,.94,1.03,.91],[-.62,height+.05,.1,.72,.74,.69],[.55,height+.05,.34,.74,.78,.74],[.15,height+.1,-.59,.79,.77,.74]]
    if(region==='town'){
      // Original alpha-cutout foliage cards intersect in 3D, sharing the same depth buffer as the trunk and actors.
      const low=height*.36,high=height+1.2,wide=1.55+rand()*.19
      for(const angle of [Math.PI/4,-Math.PI/4]){
        const dx=Math.cos(angle)*wide,dz=Math.sin(angle)*wide
        quad(scene.foliage,[x-dx,low,z-dz],[x+dx,low,z+dz],[x+dx,high,z+dz],[x-dx,high,z-dz],[1,1,1])
      }
    }else{
      clusters.forEach(([dx,y,dz,rx,ry,rz],i)=>ellipsoid(scene.leaf,x+dx,y,z+dz,rx,ry,rz,[.84+rand()*.13,.94+rand()*.06,.76+rand()*.12],seed*7+i))
    }
  }
  trees.forEach(([x,z,type],i)=>tree(x,z,i,type))
  const zone=NEW_REGIONS[region],style=regionStyle(region,zone?.biome)
  const trim=(dimensions,variant)=>{for(const t of houseTrim(dimensions,style,variant))box(scene[t.material],t.x,t.y,t.z,t.w,t.h,t.d,t.tint)}
  if(zone)for(const f of zone.features){
    const x=f.x+(f.w-1)/2,z=f.y+(f.h-1)/2,w=f.w*.96,d=f.h*.96
    if(f.kind==='water'){quad(scene.flat,[x-w/2,.01,z-d/2],[x+w/2,.01,z-d/2],[x+w/2,.01,z+d/2],[x-w/2,.01,z+d/2],[.18,.38,.44]);for(let i=0;i<5;i++)box(scene.flat,x,.014,z-d/2+(i+.5)*d/5,w*.77,.004,.035,[.31,.53,.57])}
    else if(f.kind==='bridge'){for(let i=0;i<f.h*3;i++)box(scene.wood,x,.035,z-d/2+(i+.5)*d/(f.h*3),w,.025,d/(f.h*3)*.94,[1,.95,.82])}
    else if(f.kind==='house'){box(scene.stone,x,0,z,w,.24,d);box(scene.wall,x,.24,z,w,1.9,d);const y=2.14,a=[x-w/2-.12,y,z-d/2-.15],b=[x+w/2+.12,y,z-d/2-.15],c=[x+w/2+.12,y,z+d/2+.15],e=[x-w/2-.12,y,z+d/2+.15],r=[x-w/2-.12,y+.92,z],t=[x+w/2+.12,y+.92,z];quad(scene.roof,a,b,t,r);quad(scene.roof,e,r,t,c);tri(scene.wall,a,r,e,white);tri(scene.wall,b,c,t,white);box(scene.wood,x,0,z+d/2+.02,.56,1.35,.04);for(const dx of [-w*.32,w*.32]){box(scene.wood,x+dx,.98,z+d/2+.04,.61,.69,.07);box(scene.flat,x+dx,1.05,z+d/2+.083,.44,.52,.018,[.22,.32,.34])}trim({x,z,w,d,height:y,roofRise:.92},f.x+f.y)}
    else if(f.kind==='stall'){box(scene.wood,x,0,z,w,.8,d);for(const dx of [-w*.42,w*.42])for(const dz of [-d*.4,d*.4])box(scene.wood,x+dx,0,z+dz,.12,1.7,.12);for(let i=0;i<6;i++)box(scene.roof,x-w/2+(i+.5)*w/6,1.65,z,w/6,.10,d+.22,i%2?[1.3,1.1,.7]:[.65,.8,.75])}
    else if(f.kind==='field'){box(scene.flat,x,0,z,w,.025,d,[.35,.23,.13]);for(let i=0;i<f.w*3;i++)for(let j=0;j<f.h*2;j++)box(scene.flat,x-w/2+(i+.5)*w/(f.w*3),.02,z-d/2+(j+.5)*d/(f.h*2),.08,.18,.08,[.54,.64,.22])}
    else if(f.kind==='fountain'){box(scene.stone,x,0,z,w,.38,d);box(scene.flat,x,.39,z,w*.72,.012,d*.67,[.25,.53,.63]);box(scene.stone,x,.39,z,.18,.55,.18)}
    else if(f.kind==='hay'){box(scene.wood,x,0,z,w,.8,d,[1.2,1.16,.62]);box(scene.wood,x,.8,z,w*.74,.4,d*.72,[1.2,1.16,.62])}
    else if(f.kind==='stump'){cylinder(scene.wood,x,z,.45,.36,[1,1,1]);box(scene.wood,x,.45,z,.55,.05,.55,[1.2,1.2,1.2])}
    else if(f.kind==='dune'||f.kind==='cliff'){const tint=f.kind==='dune'?[1.2,1.06,.73]:[.83,.89,1.02];for(let i=0;i<3;i++)ellipsoid(scene.stone,x+(i-1)*w*.23,.4,z+(i%2-.5)*d*.2,w*.28,(f.kind==='dune'?1.0:2.3)+i*.13,d*.48,tint,i+17)}
    else {const H=f.kind==='monolith'?2.1:f.kind==='altar'?.85:1.65;box(scene.ruins,x,0,z,w,H,d);box(scene.stone,x,H,z,w*.86,.18,d*.86);box(scene.stone,x,.13,z,w,.16,d,[.76,.79,.86]);if(f.kind==='altar'){box(scene.flat,x,H+.185,z,w*.36,.015,d*.42,[.54,.39,.69]);box(scene.stone,x,H+.185,z,w*.44,.04,.06,[1.15,1.05,.82])}else{for(const dx of [-w*.28,w*.28])box(scene.stone,x+dx,.33,z+d/2-.025,.11,H-.45,.07,[.85,.88,.95]);box(scene.flat,x,H*.57,z+d/2+.016,.13,.28,.018,[.48,.57,.67])}}
  }
  if(region==='marsh')for(let y=1;y<18;y++)for(let x=1;x<22;x++)if(marshBridge(x,y)&&!marshLand(x,y))for(let k=0;k<3;k++)box(scene.wood,x,.012,y-.5+(k+.5)/3,.98,.025,.31)

  if(!sector&&!zone&&region!=='town'&&region!=='ruins'&&region!=='stonewatch'&&region!=='marsh')for(let i=0;i<18;i++){const x=i%2?-3-rand()*4:27+rand()*4,z=-3+rand()*29;tree(x,z,90+i)}
  for(const h of cottages){
    const x=h.x+(h.w-1)/2,z=h.y+(h.h-1)/2,w=h.w*.97,d=h.h*.98,H=2.15
    box(scene.stone,x,0,z,w+.16,.29,d+.16)
    box(scene.wall,x,.29,z,w,H-.29,d)
    const e=.22,A=[x-w/2-e,H,z-d/2-e],B=[x+w/2+e,H,z-d/2-e],C=[x+w/2+e,H,z+d/2+e],D=[x-w/2-e,H,z+d/2+e],R=[x-w/2-e,H+1.22,z],S=[x+w/2+e,H+1.22,z]
    quad(scene.roof,A,B,S,R,[.84,.87,.9]);quad(scene.roof,D,R,S,C,[1.05,1,1]);tri(scene.wall,A,R,D,[.85,.83,.78]);tri(scene.wall,B,C,S,[.8,.77,.72])
    box(scene.stone,x+w*.24,H+.52,z-.15,.38,1.03,.43)
    box(scene.wood,x,0,z+d/2+.035,.65,1.45,.065,[.74,.74,.72])
    for(const dx of [-w*.32,w*.32]){box(scene.wood,x+dx,.98,z+d/2+.045,.61,.69,.07);box(scene.flat,x+dx,1.05,z+d/2+.088,.44,.52,.018,[.22,.32,.34]);box(scene.wood,x+dx,1.05,z+d/2+.108,.055,.52,.015);box(scene.wood,x+dx,1.29,z+d/2+.11,.44,.055,.015)}
    for(const dx of [-w/2+.04,w/2-.04])box(scene.wood,x+dx,.29,z+d/2+.047,.12,1.86,.09)
    box(scene.wood,x,1.99,z+d/2+.045,w,.13,.1)
    box(scene.stone,x,0,z+d/2+.28,.92,.13,.52)
    trim({x,z,w,d,height:H,chimney:true},h.x)
    if(region==='town'&&h.x===7){const q=z+d/2+.13;quad(scene.sign,[x-.64,1.56,q],[x+.64,1.56,q],[x+.64,2.09,q],[x-.64,2.09,q]);box(scene.wood,x+1.05,0,z+d/2+.19,.32,.35,.32,[.8,.95,.8])}
  }
  if(region==='town'&&!sector){
    // Village details: well, low fences, barrels, garden flowers.
    const x=13.9,z=7.8
    for(let i=0;i<14;i++){const a=i*Math.PI/7,b=(i+1)*Math.PI/7,p=[x+.68*Math.cos(a),0,z+.68*Math.sin(a)],q=[x+.68*Math.cos(b),0,z+.68*Math.sin(b)];quad(scene.stone,p,q,add(q,[0,.65,0]),add(p,[0,.65,0]),white);quad(scene.stone,add(p,[0,.65,0]),add(q,[0,.65,0]),[x+.45*Math.cos(b),.65,z+.45*Math.sin(b)],[x+.45*Math.cos(a),.65,z+.45*Math.sin(a)],white)}
    disk(scene.flat,x,z,.48,.2,[.19,.32,.36])
    for(const dx of [-.6,.6])box(scene.wood,x+dx,0,z,.11,1.7,.11)
    box(scene.roof,x,1.7,z,1.55,.14,.95)
    for(const [bx,bz] of [[7.5,7.2],[8.15,7.2],[15.8,8.3]]){cylinder(scene.wood,bx,bz,.58,.24,[1,1,1]);box(scene.wood,bx,.56,bz,.41,.05,.41)}
    for(let i=0;i<5;i++){const px=10.55+i*.48;box(scene.wood,px,0,10,.13,.84,.14);if(i<4){box(scene.wood,px+.24,.26,10,.48,.10,.09);box(scene.wood,px+.24,.57,10,.48,.10,.09)}}
  }
  if(region==='home'){box(scene.wood,11,0,10,8,.07,8,[1,1,1]);box(scene.wall,11,0,6,8,2.7,.25);box(scene.wall,7,0,10,.25,2.7,8);box(scene.wood,9,0,8,1.5,.5,.8);box(scene.wood,13,0,8,1.4,.65,1.0);box(scene.roof,9,.5,8,1.35,.16,.75);box(scene.wood,11,0,10,1,.55,.7)}
  if(region==='farm'){for(const x of [8,11,14]){box(scene.wood,x,0,10,1.5,.13,1.5,[.8,.8,.8]);box(scene.stone,x,0,9.15,1.65,.12,.15)}}
  if(sector)buildPrairieSector(scene,sector)
  return {scene,canopies}
}
// Ground sampled continuously in world coordinates: no UV reset, visible tile edges or enlarged textures.
function prairieTint(x,z){
 const surface=prairieSurface(x,z),n=noise(x*.36,z*.36)*.07+noise(x*2.7,z*2.7)*.035
 const palettes={grass:[.43,.58,.29],road:[.72,.62,.43],bank:[.48,.56,.37],water:[.22,.45,.52],bridge:[.66,.57,.40],ford:[.43,.56,.51]}
 let c=palettes[surface]
 if(surface==='grass'||surface==='road'){const edge=1.45+noise(x*1.1,z*1.1)*.32+noise(x*.32,z*.32)*.24,t=Math.max(0,Math.min(1,(edge+.5-roadDistance(x,z))/.85));c=palettes.grass.map((v,i)=>v*(1-t)+palettes.road[i]*t)}
 return c.map(v=>Math.max(0,Math.min(1,v+n)))
}
function buildPrairieSector(scene,{sx,sy}){
 const x0=sx*SECTOR_SIZE-.5,z0=sy*SECTOR_SIZE-.5,x1=x0+SECTOR_SIZE,z1=z0+SECTOR_SIZE
 const decor=prairieSectorDecor(sx,sy),tints=Array.from({length:SECTOR_SIZE+1},(_,j)=>Array.from({length:SECTOR_SIZE+1},(_,i)=>prairieTint(x0+i,z0+j)))
 for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){
  const points=[[x,0,z],[x+1,0,z],[x+1,0,z+1],[x,0,z+1]],i=x-x0,j=z-z0,colors=[tints[j][i],tints[j][i+1],tints[j+1][i+1],tints[j+1][i]]
  for(const i of [0,1,2,0,2,3])vert(scene.ground,points[i],points[i][0]/3,points[i][2]/3,colors[i])
  const cx=x+.5,cz=z+.5,surface=prairieSurface(cx,cz),n=noise(cx*12.3,cz*9.7)
  if(surface==='water'&&n>.35){const a=[cx-.32,.008,cz+.11],b=[cx+.32,.008,cz+.14];quad(scene.flat,a,b,[b[0],.008,b[2]+.035],[a[0],.008,a[2]+.035],[.37,.62,.66])}
  if(surface==='grass'&&n>.38){for(let k=0;k<3;k++){const dx=(k-1)*.09;tri(scene.flat,[cx+dx-.027,.01,cz],[cx+dx+.027,.01,cz],[cx+dx+.035,.10+Math.abs(n)*.14,cz-.07],[.34+k*.075,.49+k*.085,.23+k*.025])}if(n>.82){for(let k=0;k<2;k++){const x=cx+.13*k,z=cz-.14,ht=.12+k*.025;tri(scene.flat,[x-.035,ht,z],[x+.035,ht,z],[x,ht+.055,z],[.92,.81,.48])}}}
  if(surface==='road'&&n>.45){const x=cx+(n-.5)*.55,z=cz-.25;quad(scene.flat,[x-.08,.006,z],[x+.08,.006,z+.03],[x+.07,.006,z+.08],[x-.07,.006,z+.05],[.58,.49,.34])}
  if(surface==='bank'&&n>.22&&Math.abs(cz-54)>3&&Math.abs(cz-92)>3){for(let j=0;j<3;j++){const x=cx+(j-1)*.11,z=cz+.14,ht=.28+.09*j;tri(scene.flat,[x-.023,.01,z],[x+.023,.01,z],[x+.08,ht,z],[.37,.49,.21]);quad(scene.flat,[x+.04,ht-.065,z],[x+.10,ht-.065,z],[x+.10,ht+.018,z],[x+.04,ht+.018,z],[.57,.42,.22])}}
  if(surface==='ford'){for(let i=0;i<2;i++)box(scene.stone,cx+(i-.5)*.32,.005,cz,.29,.015,.34,[.75,.89,.83])}
  if(surface==='bridge'){box(scene.wood,cx,.002,cz,.98,.016,.98,[1.12,1.06,.86]);if(Math.abs(cz-54)>.9){const edge=cz+Math.sign(cz-54)*.43;box(scene.wood,cx,0,edge,.14,.5,.14);box(scene.wood,cx,.42,edge,.98,.12,.10)}}
 }
 for(const [x,z,rx,rz] of decor.hills)ellipsoid(scene.grass,x,-.12,z,rx,.78,rz,[.9,1.02,.82],x+z)
 for(const [x,z,r] of decor.rocks)ellipsoid(scene.stone,x,.22,z,r,r*.55,r*.75,[.85,.91,.79],x+z)
 // Local landmarks are original geometry, not invisible collision fences.
 for(const m of decor.marks){const x=m.x,z=m.y-2.5;
  if(m.id==='ridge'){for(let j=0;j<3;j++)ellipsoid(scene.stone,x+j*.65,.16,z,.4,.36+j*.13,.48,[.94,.92,.84],j+9)}
  else if(m.id==='king'){for(let j=0;j<5;j++){const a=j*Math.PI*2/5;ellipsoid(scene.stone,x+Math.cos(a)*2,.20,z+Math.sin(a)*2,.45,.36,.48,[.66,.82,.59],j)}}
  else{box(scene.wood,x,0,z,.13,1.55,.13);box(scene.wood,x,1.13,z,1.36,.39,.12,[1.05,.95,.76]);box(scene.wood,x+.49,1.27,z+.075,.26,.12,.04,[1.3,1.22,.86])}
 }
}
function prairieGrain(){
 const c=canvas(128,128),g=c.getContext('2d'),im=g.createImageData(128,128),r=rng(538)
 for(let i=0;i<128*128;i++){const x=i%128,y=Math.floor(i/128),n=Math.max(170,Math.min(255,220+Math.floor(r()*25)+Math.round(noise(x*.12,y*.12)*18+noise(x*.48,y*.48)*9)));im.data.set([n,n,n,255],i*4)}g.putImageData(im,0,0);return c
}
function disk(out,x,z,r,y,color,ratio=1){for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;tri(out,[x,y,z],[x+r*Math.cos(a),y,z+r*ratio*Math.sin(a)],[x+r*Math.cos(b),y,z+r*ratio*Math.sin(b)],color)}}
function ring(out,x,z,r,y,color){for(let i=0;i<32;i++){const a=i*Math.PI/16,b=(i+1)*Math.PI/16;quad(out,[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x+(r-.045)*Math.cos(b),y,z+(r-.045)*Math.sin(b)],[x+(r-.045)*Math.cos(a),y,z+(r-.045)*Math.sin(a)],color)}}
function actorImage(draw,role,dir,step,action,appearance={},careerId=null){
  const c=canvas(96,100),g=c.getContext('2d')
  draw(g,48,98,{role,dir,step,action,scale:1.8,appearance,careerId})
  return c
}
function npcImage(id){
 const c=canvas(64,80),g=c.getContext('2d'),im=g.createImageData(64,80),pixels=npcPixels(id),palette=NPC_PALETTE.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)))
 for(let i=0;i<pixels.length;i++)if(pixels[i])im.data.set([...palette[pixels[i]],255],i*4)
 g.putImageData(im,0,0)
 const out=canvas(96,100),ctx=out.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(c,11,9,74,92)
 return out
}
function mobImage(kind,step,attack){
  const c=canvas(96,80),g=c.getContext('2d'),bounce=[0,3,0,-2][step]||0
  g.translate(48,75+(kind==='slime'?0:bounce))
  const ellipse=(x,y,rx,ry,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
  const poly=(points,color)=>{g.fillStyle=color;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
  if(['slime','king','ancient'].includes(kind)){
    ellipse(0,-14,29,18,'#294f47');ellipse(0,-16,27,17,'#68bb98');ellipse(-5,-20,22,13,'#8ed5a9');ellipse(-10,-26,9,5,'#d1f2c0');ellipse(-9,-13,3,5,'#293f43');ellipse(9,-13,3,5,'#293f43');ellipse(0,-5,5,2,'#488c73');if(kind!=='slime'){poly([[-17,-29],[-23,-43],[-8,-37],[0,-51],[9,-37],[22,-43],[17,-29]],kind==='king'?'#cbb268':'#648345');ellipse(0,-36,4,5,'#e7d390')}
  }else if(kind==='wolf'){
    const stride=step%2?6:-4
    poly([[-32,-16],[-40,-35],[-27,-28],[-12,-42],[13,-37],[23,-50],[33,-44],[40,-25],[29,-12],[15,-13],[12,1],[4,1],[1,-17],[-13,-12],[-17,1],[-24,1],[-24,-12]],'#323744')
    ellipse(-8,-24,26,15,'#777b98');ellipse(17,-28,18,15,'#a3a3b7');poly([[9,-35],[12,-52],[23,-38]],'#a7a5bb');poly([[25,-38],[34,-52],[36,-32]],'#777b98');ellipse(32,-23,10,6,'#b8b6c4');ellipse(37,-24,4,3,'#242b36');ellipse(23,-31,3,3,'#edca77');poly([[-25,-18],[-16,-15],[-18+stride,0],[-26+stride,0]],'#686d85')
  }else{
    const d=attack?9:0
    poly([[-20,-58],[17,-58],[24,-38],[30,-30],[34,-11],[24,-4],[19,-23],[13,-7],[16,0],[2,0],[-1,-12],[-8,0],[-23,0],[-18,-25],[-32,-8],[-39,-16],[-31,-38]],'#434549')
    poly([[-16,-56],[14,-56],[20,-38],[-21,-38]],'#a9a58d');poly([[-21,-35],[19,-35],[15,-13],[-16,-13]],'#888572');poly([[-30,-35],[-21,-28],[-25,-11-d],[-34,-13-d]],'#b9b39a');poly([[24,-33],[31,-25],[30,-10-d],[20,-14-d]],'#a4a18c');g.fillStyle='#edcf88';g.fillRect(-11,-48,7,3);g.fillRect(4,-48,7,3);g.fillStyle='#c5bd9b';g.fillRect(-11,-29,21,4)
  }
  return c
}
const portraitCache=new Map()
export function mobPortrait(kind,species=kind){const custom=customMonsterKey({species,kind});if(custom){const key=MONSTER_ART_VERSION+':'+custom;if(!portraitCache.has(key))portraitCache.set(key,customMonsterFrame(custom).toDataURL('image/png'));return portraitCache.get(key)}const frame=sheetFrame(kind);if(frame){const key=kind+':sheet';if(!portraitCache.has(key))portraitCache.set(key,frame.toDataURL('image/png'));return portraitCache.get(key)}if(!portraitCache.has(kind))portraitCache.set(kind,mobImage(kind,0,false).toDataURL('image/png'));return portraitCache.get(kind)}
function iconImage(kind){
  const c=canvas(64,64),g=c.getContext('2d')
  if(kind==='loot'){g.fillStyle='#573c28';g.beginPath();g.roundRect(17,29,30,25,6);g.fill();g.fillStyle='#d3a24f';g.beginPath();g.roundRect(19,30,26,20,6);g.fill();g.fillStyle='#ffe29a';g.fillRect(21,30,22,4);g.fillStyle='#6b4a30';g.fillRect(28,36,8,8);g.fillStyle='#fff2b8';g.fillRect(31,38,3,4)}
  else{g.strokeStyle='#dab6ff';g.lineWidth=4;g.beginPath();g.ellipse(32,33,23,29,0,0,Math.PI*2);g.stroke();g.strokeStyle='#8b7de8';g.lineWidth=2;g.beginPath();g.ellipse(32,33,16,22,0,0,Math.PI*2);g.stroke()}
  return c
}
export function createWorld3D(canvasEl,{drawActor,trees,cottages,regionTrees}){
  preloadMonsterSheets();void preloadAnzalone()
  const gl=canvasEl.getContext('webgl',{alpha:false,antialias:true,depth:true})
  if(!gl)throw Error('WebGL indisponible sur cet appareil.')
  const vs=shader(gl,gl.VERTEX_SHADER,VS),fs=shader(gl,gl.FRAGMENT_SHADER,FS),program=gl.createProgram()
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE)
  const attrs=['p','uv','col'].map(k=>gl.getAttribLocation(program,k))
  const unis=Object.fromEntries(['eye','forward','right','up','scale','fog','light','tex','opacity'].map(k=>[k,gl.getUniformLocation(program,k)]))
  const material={},spriteTextures=createTextureCache(MAX_SPRITE_TEXTURES,t=>gl.deleteTexture(t)),staticMeshes=new Map(),groundTextures=new Map(),prairieMeshes=new Map(),dynamic=gl.createBuffer()
  const blank=canvas(1,1);blank.getContext('2d').fillStyle='#fff';blank.getContext('2d').fillRect(0,0,1,1)
  material.flat=texture(gl,blank);material.prairie=texture(gl,prairieGrain(),true);material.foliage=texture(gl,foliageImage());material.sign=texture(gl,signImage())
  for(const k of ['grass','stone','wall','roof','wood','leaf','ruins'])material[k]=texture(gl,surface(k),true)
  let camera=null,fx=null,fz=null,lastRegion='',lastTime=0,visibleSectors=[],sectorWindow='',cachedSectors=[]
  function bind(buffer){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);[3,2,3].forEach((size,i)=>{gl.enableVertexAttribArray(attrs[i]);gl.vertexAttribPointer(attrs[i],size,gl.FLOAT,false,32,[0,12,20][i])})}
  function draw(buffer,count,tex){bind(buffer);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.drawArrays(gl.TRIANGLES,0,count)}
  let staging=new Float32Array(0)
  function immediate(vertices,tex){if(!vertices.length)return;gl.bindBuffer(gl.ARRAY_BUFFER,dynamic);if(staging.length<vertices.length){staging=new Float32Array(growCapacity(staging.length,vertices.length));gl.bufferData(gl.ARRAY_BUFFER,staging.byteLength,gl.DYNAMIC_DRAW)}staging.set(vertices);gl.bufferSubData(gl.ARRAY_BUFFER,0,staging.subarray(0,vertices.length));draw(dynamic,vertices.length/8,tex)}
  function clearPrairie(){for(const meshes of prairieMeshes.values())for(const m of meshes)gl.deleteBuffer(m.b);prairieMeshes.clear();sectorWindow='';cachedSectors=[];visibleSectors=[]}
  function sceneFor(region){
    if(staticMeshes.has(region))return staticMeshes.get(region)
    clearPrairie()
    for(const [id,meshes] of staticMeshes){for(const m of meshes)gl.deleteBuffer(m.b);staticMeshes.delete(id);const t=groundTextures.get(id);if(t)gl.deleteTexture(t);groundTextures.delete(id)}
    const {scene:s,canopies}=buildScene(region,region==='town'?trees.filter(([x,z])=>x<24&&z<19):regionTrees(region),region==='town'?cottages:[])
    const m=[]
    const ground=region==='town'?material.prairie:texture(gl,groundAtlas(region),true);if(region!=='town')groundTextures.set(region,ground)
    for(const [kind,vertices] of Object.entries(s)){if(!vertices.length||(region==='town'&&kind==='ground'))continue;const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);m.push({b,count:vertices.length/8,tex:kind==='ground'?ground:material[kind]})}
    for(const c of canopies){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(c.vertices),gl.STATIC_DRAW);m.push({b,count:c.vertices.length/8,tex:material.leaf,canopy:c});delete c.vertices}
    staticMeshes.set(region,m);return m
  }
  function prairieNear(x,z){
    const key=[Math.floor((x-27)/SECTOR_SIZE),Math.floor((x+27)/SECTOR_SIZE),Math.floor((z-27)/SECTOR_SIZE),Math.floor((z+27)/SECTOR_SIZE)].join(',')
    if(key!==sectorWindow){sectorWindow=key;cachedSectors=prairieSectors(x,z,27)}
    const sectors=cachedSectors,ids=new Set(sectors.map(s=>s.id))
    for(const [id,meshes] of prairieMeshes)if(!ids.has(id)){for(const m of meshes)gl.deleteBuffer(m.b);prairieMeshes.delete(id)}
    for(const sector of sectors){if(prairieMeshes.has(sector.id))continue;const {sx,sy}=sector,local=prairieSectorDecor(sx,sy).trees,{scene,canopies}=buildScene('town',local,[],sector),meshes=[]
      const addMesh=(vertices,tex,canopy=null)=>{if(!vertices.length)return;const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);meshes.push({b,count:vertices.length/8,tex,canopy})}
      for(const [kind,vertices] of Object.entries(scene))addMesh(vertices,kind==='ground'?material.prairie:material[kind]);for(const c of canopies){addMesh(c.vertices,material.leaf,c);delete c.vertices}prairieMeshes.set(sector.id,meshes)
    }
    visibleSectors=sectors.filter(({sx,sy})=>prairieSectorVisible(camera,sx,sy)).map(s=>s.id)
    return visibleSectors.flatMap(id=>prairieMeshes.get(id)||[])
  }
  function sprite(key,make){return spriteTextures.get(key,()=>texture(gl,make()))}
  function billboard(x,z,w,h,tex,y=0,tint=white){
    // Upright camera-facing plane; bottom is anchored at the world ground. Depth is tested against trees and houses.
    const side=mul(camera.right,w/2),base=[x,y,z],a=sub(base,side),b=add(base,side),v=[]
    quad(v,a,b,add(b,[0,h,0]),add(a,[0,h,0]),tint);immediate(v,tex)
  }
  let envKey='',envSites={grass:[],water:[]},envCount={grass:0,water:0,smoke:0}
  function ambientSurface(region,x,z){
    if(region==='town'){
      if(x<24||z<1||x>=PRAIRIE_WIDTH-1||z>=PRAIRIE_HEIGHT-1)return null
      return prairieSurface(x,z)
    }
    if(x<1||x>21||z<1||z>17)return null
    const zone=NEW_REGIONS[region],f=featureAt(zone,Math.round(x),Math.round(z))
    if(f)return f.kind==='water'?'water':null
    if(region==='marsh')return marshBridge(Math.round(x),Math.round(z))?null:marshLand(Math.round(x),Math.round(z))?'bank':'water'
    if(!['forest','watchers','clearing','fields','bridge','levee','oasis'].includes(region))return null
    const road=Math.abs(z-10.4-1.25*Math.sin(x*.28)-.42*Math.sin(x*1.2))<1.6||Math.abs(x-10.9-.85*Math.sin(z*.43))<1.6||Math.hypot(x-11,z-10.5)<2.9
    return road?null:'grass'
  }
  function render({peers=[],companion=null,player,region,actors,mobs,loot,portals,destination,hazards=[],plots=[],deaths=[],now,role,walking,moveDirection,lighting=regionLighting(region,12*60000),reducedMotion=false}){
    const rect=canvasEl.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return
    const dpr=renderPixelRatio(w,window.devicePixelRatio||1)
    if(canvasEl.width!==Math.round(w*dpr)||canvasEl.height!==Math.round(h*dpr)){canvasEl.width=Math.round(w*dpr);canvasEl.height=Math.round(h*dpr)}
    const snap=lastRegion!==region||fx===null||Math.hypot(fx-player.drawX,fz-player.drawY)>7
    const dt=Math.max(0,Math.min(100,now-(lastTime||now))),factor=1-Math.exp(-dt/(region==='town'?TOWN_CAMERA.smoothing:135))
    const aim=walking&&destination?destination:player,dx=(aim.x??player.drawX)-player.drawX,dz=(aim.y??player.drawY)-player.drawY,dist=Math.hypot(dx,dz)||1
    const local=region==='town'&&walking&&moveDirection,ldx=local?moveDirection.x:dx,ldz=local?moveDirection.y:dz,len=Math.hypot(ldx,ldz)||1
    const lead=walking?(local?TOWN_CAMERA.lead:Math.min(.75,dist*.35)):0,tx=player.drawX+ldx/len*lead,tz=player.drawY+ldz/len*lead
    fx=snap?tx:fx+(tx-fx)*factor;fz=snap?tz:fz+(tz-fz)*factor
    lastRegion=region;lastTime=now;camera=cameraBasis(fx,fz,w,h,region)
    gl.viewport(0,0,canvasEl.width,canvasEl.height);gl.useProgram(program)
    const baseFog=NEW_REGIONS[region]?.palette.fog|| (region==='ruins'||region==='stonewatch'?[.35,.39,.45]:[.64,.74,.56]),fog=baseFog.map((v,i)=>v*lighting.fog[i])
    gl.uniform3fv(unis.light,lighting.light)
    gl.clearColor(...fog,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    for(const k of ['eye','forward','right','up'])gl.uniform3fv(unis[k],camera[k])
    gl.uniform2f(unis.scale,1/(camera.tan*camera.aspect),1/camera.tan);gl.uniform3fv(unis.fog,fog);gl.uniform1i(unis.tex,0)
    gl.uniform1f(unis.opacity,1)
    const baseMeshes=sceneFor(region),meshes=region==='town'?[...((fx<50&&fz<45)?baseMeshes:[]),...prairieNear(fx,fz)]:baseMeshes,protectedPoints=[[player.drawX,.08,player.drawY],[player.drawX,.9,player.drawY],[player.drawX,1.45,player.drawY]]
    if(destination)protectedPoints.push([destination.x,.04,destination.y])
    const visible=(a,height,width)=>visibleSprite(project,a.x,a.y,height,width,w,h)
    const selected=mobs.filter(m=>m.selected),near=(list,limit)=>list.filter(a=>Math.hypot(a.x-player.drawX,a.y-player.drawY)<limit).sort((a,b)=>Math.hypot(a.x-player.drawX,a.y-player.drawY)-Math.hypot(b.x-player.drawX,b.y-player.drawY))[0]
    const focusActors=[...selected];if(region==='town'){const candidate=!selected.length&&near(mobs,4.2),npc=near(actors,3.1);if(candidate)focusActors.push(candidate);if(npc)focusActors.push(npc)}
    for(const mob of focusActors)protectedPoints.push([mob.x,.15,mob.y],[mob.x,.8,mob.y],[mob.x,1.35,mob.y])
    for(const m of meshes){
      if(m.canopy){const c=m.canopy;c.fade=canopyObstructs(camera.eye,protectedPoints,c.crowns);const a=c.fade?.10:1;c.alpha=snap?a:c.alpha+(a-c.alpha)*(1-Math.exp(-dt/90));if(c.alpha<.985)continue}
      draw(m.b,m.count,m.tex)
    }
    // Decorative geometry is batched before selection rings and combat telegraphs.
    envCount={grass:0,water:0,smoke:0}
    if(!reducedMotion){
      const key=[region,Math.floor(fx/2),Math.floor(fz/2)].join(':')
      if(key!==envKey){envKey=key;envSites=environmentSites(fx,fz,(x,z)=>ambientSurface(region,x,z))}
      const env=environmentMotion(envSites,now),decor=[]
      for(const s of env.grass){if(!visible({x:s.x,y:s.z},.4,.4))continue;envCount.grass++
        for(let i=0;i<3;i++){const x=s.x+(i-1)*.07,z=s.z+i*.025,h=s.height*(.75+i*.14),b=s.bend*(.8+i*.12)
          tri(decor,[x-.025,.018,z],[x+.025,.018,z],[x+b,h,z-.065],s.reed?[.47,.60,.29]:[.48+i*.075,.64+i*.055,.31+i*.025])
        }
      }
      for(const s of env.water){if(!visible({x:s.x,y:s.z},.08,.7))continue;envCount.water++;const x=s.x,z=s.z+s.offset,b=s.brightness
        quad(decor,[x-s.width/2,.024,z],[x+s.width/2,.024,z+.015],[x+s.width/2,.024,z+.038],[x-s.width/2,.024,z+.023],[.29+b,.50+b,.56+b])
      }
      immediate(decor,material.flat)
    }
    const floor=[]
    for(const m of mobs){const rank=monsterRank(m);if(m.dynamicEvent){ring(floor,m.x,m.y,m.eventElite?.78:.49,.032,m.eventElite?[.98,.65,.24]:[.83,.41,.42]);if(m.eventElite)ring(floor,m.x,m.y,.64,.035,[.92,.56,.20])}else if(rank==='mini')ring(floor,m.x,m.y,.70,.029,[.86,.63,.26]);else if(rank==='boss'){const r=1.05;for(let i=0;i<8;i++){const a=i*Math.PI/4,b=a+.46;quad(floor,[m.x+r*Math.cos(a),.029,m.y+r*Math.sin(a)],[m.x+r*Math.cos(b),.029,m.y+r*Math.sin(b)],[m.x+(r-.065)*Math.cos(b),.029,m.y+(r-.065)*Math.sin(b)],[m.x+(r-.065)*Math.cos(a),.029,m.y+(r-.065)*Math.sin(a)],[.96,.77,.36])}ring(floor,m.x,m.y,.86,.028,[.74,.49,.21])}else if(rank==='summon'){for(let i=0;i<4;i++){const a=i*Math.PI/2;disk(floor,m.x+.36*Math.cos(a),m.y+.36*Math.sin(a),.045,.028,[.62,.69,.86])}}}
    for(const a of hazards){ring(floor,a.x,a.y,a.radius,.04,[1,.16,.14]);ring(floor,a.x,a.y,a.radius-.07,.045,[.96,.35,.20])}
    for(const p of plots){disk(floor,p.x,p.y,.68,.145,[.47,.29,.16],.7);ring(floor,p.x,p.y,.69,.15,[.77,.58,.30]);if(p.crop){const green=p.ready?[.92,.85,.31]:p.watered?[.33,.78,.33]:[.54,.62,.24];disk(floor,p.x,p.y,.35,.17,green,.7)}}
    if(destination){ring(floor,destination.x,destination.y,.32,.055,[.99,.92,.53]);ring(floor,destination.x,destination.y,.24,.06,[.99,.92,.53])}
    for(const p of portals)ring(floor,p.x,p.y,.55,.04,[.65,.48,.92])
    for(const a of [...actors,...mobs,{x:player.drawX,y:player.drawY}])disk(floor,a.x,a.y,.16,.025,[.60,.62,.44],.62)
    for(const m of mobs)if(m.selected)ring(floor,m.x,m.y,.48,.04,[.96,.73,.31])
    for(const l of loot){const a=lootAppearance(l),color=[1,3,5].map(i=>parseInt(a.color.slice(i,i+2),16)/255);ring(floor,l.x,l.y,a.rarity>=4?.44:.30,.035,color)}
    immediate(floor,material.flat)
    // Keep silhouettes readable even at midnight; terrain retains the full night tint.
    gl.uniform3fv(unis.light,lighting.light.map(v=>.28+.72*v))
    const appearance=equipmentAppearance(player.valebrume,role,{details:true}),careerId=careerFor(player.valebrume).id
    const hurt=anzaloneReady()&&supportsAnzalone(role,appearance,careerId)&&Number.isFinite(player.hitAt)&&now-player.hitAt>=0&&now-player.hitAt<240
    const action=now<player.attackUntil?'attack':hurt?'hit':walking?'walk':'idle',step=action==='hit'?Math.min(1,Math.floor((now-player.hitAt)/120)):(role==='warrior'||role==='archer')?actorFrameIndex(action,now-player.attackStarted,player.walkDistance||0,now):action==='attack'?Math.min(3,Math.floor((now-(player.attackStarted||now))/105)):walking?Math.floor((player.walkDistance||0)*2.8)%4:Math.floor(now/550)%2,dir=player.face||0
    const playerTex=sprite('a:'+ACTOR_ART_VERSION+':'+anzaloneArtKey()+':'+role+':'+dir+':'+step+':'+action+':'+appearanceKey(appearance)+':'+careerId,()=>actorImage(drawActor,role,dir,step,action,appearance,careerId))
    if(companion){const kind=companion.id,frame=companion.moving?Math.floor(now/150)%4:Math.floor(now/450)%4,flip=!!companion.flip,key='pet:'+kind+':'+(companion.moving?'move':'idle')+':'+frame+':'+flip,tex=sprite(key,()=>sheetFrame(kind,companion.moving?'move':'idle',frame,flip)||mobImage(kind,frame,false));if(companion.mounted)billboard(player.drawX,player.drawY,1.85,1.10,tex);else if(visible(companion,.78,.85))billboard(companion.x,companion.y,.85,.78,tex,0,[.96,1,.91])}
    billboard(player.drawX,player.drawY,1.34,1.52,playerTex,companion?.mounted ? .55 : 0)
    for(const peer of peers){if(!visible(peer,1.52,1.34))continue;const action=peer.moving?'walk':'idle',step=(peer.role==='warrior'||peer.role==='archer')?actorFrameIndex(action,0,now*.002,now):peer.moving?Math.floor(now/150)%4:Math.floor(now/550)%2;const tex=sprite('peer:'+ACTOR_ART_VERSION+':'+peer.role+':'+peer.face+':'+action+':'+step,()=>actorImage(drawActor,peer.role,peer.face,step,action,{useAnzalone:false}));billboard(peer.x,peer.y,1.34,1.52,tex,0,[.84,.96,1])}
    for(const a of actors){if(!visible(a,1.52,1.34))continue;const custom=region==='town'&&NPC_IDS.includes(a.id),t=sprite(custom?'npc:'+a.id:'npc',()=>custom?npcImage(a.id):actorImage(drawActor,'npc',0,0,'idle'));billboard(a.x,a.y,1.34,1.52,t)}
    for(const m of [...mobs,...deaths]){
      if(!visible(m,4.2,3.8))continue
      const kind=['king','ancient','wolf-chief'].includes(m.species)?m.species:m.kind||m.species||m.id
      const pose=monsterFrame(m,now),sheet=monsterSheet(kind)
      const flip=!!(m.move&&(m.cellX-m.move.x)-(m.cellY-m.move.y)<0)
      const custom=customMonsterKey(m)
      if(custom){const [w,h]=CUSTOM_MONSTERS[custom].size,key=MONSTER_ART_VERSION+':'+custom+':'+pose.action+':'+pose.frame+':'+flip,t=sprite(key,()=>customMonsterFrame(custom,pose.action,pose.frame,flip));billboard(m.x,m.y,w,h,t,0,hitTint(white,m.hitAt,now,m.deathAt));continue}
      const frame=sheetFrame(kind,pose.action,pose.frame,flip)
      if(frame){
        const t=sprite('sheet:'+sheet+':'+pose.action+':'+pose.frame+':'+flip,()=>frame)
        const [w,h]=MONSTER_SHEETS[sheet].size,scale=kind==='ancient'?.67:1
        const leap=m.cast?.type==='leap'?Math.sin(Math.PI*Math.max(0,Math.min(1,(now-m.cast.start)/(m.cast.impact-m.cast.start))))*.9:0
        billboard(m.x,m.y,w*scale,h*scale,t,leap,hitTint(kind==='ancient'?[.82,.96,.73]:white,m.hitAt,now,m.deathAt))
      }else{
        const step=Math.floor(now/160)%4,attack=now-m.attackAt<300,t=sprite('m:'+kind+':'+step+':'+attack,()=>mobImage(kind==='wolf-chief'?'wolf':kind,step,attack))
        const scale=m.species==='king'?2.45:m.species==='ancient'?1.65:m.boss?1.7:1
        const fall=m.deathAt===undefined?0:Math.min(1,Math.max(0,(now-m.deathAt)/480));billboard(m.x,m.y,1.25*scale*(1+fall*.15),1.25*scale*(1-fall*.70),t,0,hitTint(white,m.hitAt,now,m.deathAt))
      }
    }
    for(const cast of hazards)if(cast.type==='stone'){
      const t=Math.max(0,Math.min(1,(now-cast.start)/(cast.impact-cast.start)))
      const x=cast.fromX+(cast.x-cast.fromX)*t,z=cast.fromY+(cast.y-cast.fromY)*t
      billboard(x,z,.42,.42,sprite('earth-stone',()=>{const c=canvas(32,32),g=c.getContext('2d');g.fillStyle='#584c40';g.beginPath();g.moveTo(3,18);g.lineTo(10,5);g.lineTo(23,4);g.lineTo(30,17);g.lineTo(23,29);g.lineTo(7,27);g.closePath();g.fill();g.fillStyle='#a79674';g.beginPath();g.moveTo(10,6);g.lineTo(22,5);g.lineTo(26,16);g.lineTo(13,19);g.closePath();g.fill();return c}),.12+Math.sin(t*Math.PI)*2.2)
    }
    for(const l of loot){if(!visible(l,1.4,.72))continue;const a=lootAppearance(l),age=Math.max(0,Math.min(1,(now-l.at)/370)),hop=.65*4*age*(1-age);billboard(l.x,l.y,.72,.72,sprite('loot-v2:'+a.id,()=>lootSprite(a.id)),hop)}
    for(const p of portals)if(visible(p,1.1,1.1))billboard(p.x,p.y,1.1,1.1,sprite('portal',()=>iconImage('portal')))
    // Windows and small wall-mounted lanterns are emissive, depth-tested world geometry.
    if(region==='town'&&lighting.lantern>.04&&fx<50&&fz<45){
      const lamps=[],strength=lighting.lantern
      for(const [i,l] of villageLights(cottages).entries()){
        const c=[.36+.64*strength,.24+.63*strength,.12+.38*strength],flicker=lanternFlicker(now,i,reducedMotion),flame=c.map(v=>v*flicker)
        for(const v of l.windows)for(const dx of [-.118,.118])for(const dy of [0,.268])box(lamps,v.x+dx,1.065+dy,v.z,.18,.224,.015,c)
        box(lamps,l.x,1.52,l.z,.15,.25,.13,[.23,.20,.13]);box(lamps,l.x,1.55,l.z+.03,.10,.17,.10,flame)
      }
      gl.uniform3fv(unis.light,white);immediate(lamps,material.flat)
    }
    gl.uniform3fv(unis.light,lighting.light)
    if(region==='town'&&!reducedMotion&&fx<30&&fz<25){
      const smoke=chimneyPuffs(cottages,now).filter(s=>visible({x:s.x,y:s.z},s.height+s.size,s.size)).sort((a,b)=>project(b.x,b.z,b.height).depth-project(a.x,a.z,a.height).depth)
      if(smoke.length){
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
        for(const s of smoke){if(s.opacity<.015)continue;gl.uniform1f(unis.opacity,s.opacity);billboard(s.x,s.z,s.size,s.size,sprite('ambient-smoke:'+s.frame,()=>smokeImage(canvas,s.frame)),s.height);envCount.smoke++}
        gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform1f(unis.opacity,1)
      }
    }
    // Draw only obstructing crowns translucently, after all opaque geometry and sprites.
    const faded=meshes.filter(m=>m.canopy&&m.canopy.alpha<.985).sort((a,b)=>dot(sub([b.canopy.x,3,b.canopy.z],camera.eye),camera.forward)-dot(sub([a.canopy.x,3,a.canopy.z],camera.eye),camera.forward))
    if(faded.length){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(const m of faded){gl.uniform1f(unis.opacity,m.canopy.alpha);draw(m.b,m.count,m.tex)}gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform1f(unis.opacity,1)}
  }
  function project(x,y,z=0){return camera?projectWorld(camera,x,z,y):{x:0,y:0,depth:0}}
  function pick(x,y){return camera?pickWorldGround(camera,x,y):null}
  // Reject labels and clicks on actors whose ground-to-head ray is blocked by scenery.
  function occluded(x,z,height=1){
    if(!camera)return false
    const end=[x,height,z],d=sub(end,camera.eye)
    const list=lastRegion==='town'?trees:regionTrees(lastRegion)
    if(lastRegion==='town'){
      for(const m of [...(staticMeshes.get('town')||[]),...[...prairieMeshes.values()].flat()]){const c=m.canopy;if(!c)continue;const den=d[0]**2+d[2]**2,t0=((c.x-camera.eye[0])*d[0]+(c.z-camera.eye[2])*d[2])/den;if(t0<-.2||t0>1.2||Math.hypot(camera.eye[0]+d[0]*t0-c.x,camera.eye[2]+d[2]*t0-c.z)>2.5)continue;if(!c.fade&&c.alpha>=.985&&c.crowns.some(v=>crownBlocks(camera.eye,end,v)))return true;for(const path of c.paths)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];for(let t=0;t<=1;t+=.2){const q=a.map((v,j)=>v+(b[j]-v)*t);if(crownBlocks(camera.eye,end,{center:q.slice(0,3),radii:[q[3],q[3],q[3]]}))return true}}}
    }else for(const [tx,tz] of list){
      const denom=d[0]**2+d[2]**2,t=((tx-camera.eye[0])*d[0]+(tz-camera.eye[2])*d[2])/denom
      if(t<=0||t>=.99)continue
      const p=add(camera.eye,mul(d,t)),r=Math.hypot(p[0]-tx,p[2]-tz)
      if((lastRegion==='ruins'||lastRegion==='stonewatch')?r<.42&&p[1]<2.8:r<(p[1]>1.15?1.12:.23)&&p[1]<4.05)return true
    }
    const zone=NEW_REGIONS[lastRegion];if(zone)for(const f of zone.features){const height={house:3.1,stall:1.8,cliff:3.1,dune:1.65,ruin:1.85,monolith:2.3,altar:1.03,hay:1.25,stump:.50,fountain:.95}[f.kind];if(!height)continue;for(let t=.04;t<.99;t+=.025){const p=add(camera.eye,mul(d,t));if(p[0]>f.x-.49&&p[0]<f.x+f.w-.51&&p[2]>f.y-.49&&p[2]<f.y+f.h-.51&&p[1]<height&&p[1]>0)return true}}
    if(lastRegion==='town')for(const h of cottages){
      for(let t=.12;t<.98;t+=.035){const p=add(camera.eye,mul(d,t));if(p[0]>h.x-.55&&p[0]<h.x+h.w-.45&&p[2]>h.y-.55&&p[2]<h.y+h.h-.45&&p[1]<2.85)return true}
    }
    return false
  }
  function dispose(){clearPrairie();for(const meshes of staticMeshes.values())for(const m of meshes)gl.deleteBuffer(m.b);for(const t of [...Object.values(material),...groundTextures.values()])gl.deleteTexture(t);spriteTextures.clear();gl.deleteBuffer(dynamic);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs)}
  return {render,project,pick,occluded,dispose,viewState:()=>({camera,environment:{...envCount},spriteTextures:spriteTextures.size(),renderPixels:canvasEl.width*canvasEl.height,loadedMaps:[...staticMeshes.keys()],sectors:[...prairieMeshes.keys()],visibleSectors:[...visibleSectors],canopies:[...(staticMeshes.get(lastRegion)||[]),...[...prairieMeshes.values()].flat()].filter(m=>m.canopy).map(m=>({x:m.canopy.x,z:m.canopy.z,type:m.canopy.type,alpha:m.canopy.alpha,fade:m.canopy.fade}))})}
}
