// One continuous meadow. Coordinates remain in the original world units.
export const PRAIRIE_WIDTH=545,PRAIRIE_HEIGHT=113,SECTOR_SIZE=16
export const PRAIRIE_EXIT={x:543,y:70},PRAIRIE_LANDING={x:542,y:70}
export const MAIN_ROAD=[[11,17],[21,12],[39,17],[57,39],[76,25],[97,36],[120,49],[145,31],[165,35],[188,48],[211,54],[234,47],[250,50],[269,53],[282,54],[295,54],[315,62],[339,77],[363,78],[384,66],[407,59],[430,71],[453,75],[479,66],[501,60],[525,68],[543,70]]
export const FORD_ROAD=[[211,54],[225,70],[240,84],[254,88],[270,91],[283,92],[297,92],[312,88],[324,79],[339,77]]
export const ORCHARD_ROAD=[[97,36],[108,26],[119,19],[139,19],[145,31]]
export const SIDE_ROADS=[FORD_ROAD,ORCHARD_ROAD,[[11,11],[21,12]],[[11,1],[11,11]],[[1,10],[11,11]],[[16,9],[21,12]],[[18,8],[21,12]],[[407,59],[415,42],[427,29],[447,23]]]
export const PRAIRIE_MARKS=[{id:'lisiere',x:24,y:16,label:'Lisière de Valebrume'},{id:'orchard',x:122,y:21,label:'Verger de l’Aube'},{id:'ridge',x:185,y:43,label:'Roches des Voyageurs'},{id:'bridge',x:282,y:54,label:'Pont de la Rivière Claire'},{id:'ford',x:283,y:92,label:'Gué des Roseaux'},{id:'hunt',x:325,y:89,label:'Prairie des Louves'},{id:'king',x:446,y:20,label:'Clairière du Roi'},{id:'forest',x:536,y:70,label:'Brumefeuille'}]
const segments=[MAIN_ROAD,...SIDE_ROADS].flatMap(line=>line.slice(1).map((p,i)=>[line[i],p]))
const segDistance=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)}
export function roadDistance(x,y){let d=Infinity;for(const [a,b] of segments){if(x<Math.min(a[0],b[0])-d||x>Math.max(a[0],b[0])+d||y<Math.min(a[1],b[1])-d||y>Math.max(a[1],b[1])+d)continue;d=Math.min(d,segDistance(x,y,a,b))}return d}
export const riverCenter=y=>282+4*Math.sin((y-54)*.085)
export function prairieSurface(x,y){const river=Math.abs(x-riverCenter(y));if(river<=3.1){if(Math.abs(y-54)<=1.5)return 'bridge';if(Math.abs(y-92)<=1.5)return 'ford';return 'water'}if(river<=4.1)return 'bank';return roadDistance(x,y)<1.45?'road':'grass'}
const hash=(x,y)=>{let n=Math.imul(x+1857,374761393)+Math.imul(y+17,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
export const PRAIRIE_HUNT={slime:[{x1:111,y1:20,x2:138,y2:29}],wolf:[{x1:315,y1:87,x2:340,y2:100}],golem:[{x1:170,y1:18,x2:194,y2:30}],ancient:[{x1:132,y1:21,x2:145,y2:27}],king:[{x1:436,y1:13,x2:454,y2:24}]}
const inBox=(x,y,b,pad=0)=>x>=b.x1-pad&&x<=b.x2+pad&&y>=b.y1-pad&&y<=b.y2+pad
const huntClear=(x,y)=>Object.values(PRAIRIE_HUNT).flat().some(b=>inBox(x,y,b,2))
const clusters=[[42,38,12,9],[72,8,18,7],[102,63,20,14],[153,70,19,16],[210,27,18,12],[244,96,14,12],[310,26,18,18],[359,45,18,13],[385,95,19,12],[470,28,18,16],[504,95,20,13],[525,32,12,15]]
export const PRAIRIE_TREES=[]
export const PRAIRIE_ROCKS=[]
for(let y=3;y<PRAIRIE_HEIGHT-3;y+=3)for(let x=24;x<PRAIRIE_WIDTH-3;x+=3){
 const a=x+Math.floor(hash(x,y)*3)-1,b=y+Math.floor(hash(y,x)*3)-1,noise=hash(a,b)
 if(roadDistance(a,b)<3.2||Math.abs(a-riverCenter(b))<6||huntClear(a,b)||Math.hypot(a-PRAIRIE_EXIT.x,b-PRAIRIE_EXIT.y)<7)continue
 const grove=clusters.some(([cx,cy,rx,ry])=>((a-cx)/rx)**2+((b-cy)/ry)**2<1)
 if(noise<(grove?.58:.045))PRAIRIE_TREES.push([a,b,grove?['oak','tall','young'][Math.floor(hash(b,a)*3)]:'young'])
 else if(noise>.965)PRAIRIE_ROCKS.push([a,b,.35+hash(a+5,b)*.42])
}
// A few fruit trees on the edges, with wide clear hunting lanes.
for(const [x,y] of [[108,19],[114,17],[121,16],[129,16],[138,17],[143,20],[109,30],[119,32],[136,32],[146,29]])if(roadDistance(x,y)>2){const i=PRAIRIE_TREES.findIndex(t=>t[0]===x&&t[1]===y);if(i<0)PRAIRIE_TREES.push([x,y,'young']);else PRAIRIE_TREES[i]=[x,y,'young']}
export const PRAIRIE_HILLS=[[45,15,3,2],[80,45,4,3],[157,47,3,2],[203,38,3,2],[323,47,4,3],[380,51,3,2],[485,85,4,3]].filter(([x,y,rx,ry])=>roadDistance(x,y)>Math.max(rx,ry)+2)
export const PRAIRIE_HILL_CELLS=PRAIRIE_HILLS.flatMap(([x,y,rx,ry])=>{const cells=[];for(let j=y-ry;j<=y+ry;j++)for(let i=x-rx;i<=x+rx;i++)if(((i-x)/rx)**2+((j-y)/ry)**2<.78)cells.push([i,j]);return cells})
const rockCells=new Set(PRAIRIE_ROCKS.map(([x,y])=>x+','+y))
export function prairieBlocked(x,y){return prairieSurface(x,y)==='water'||rockCells.has(x+','+y)}
export function prairieSafe(x,y){return roadDistance(x,y)<2.0||Math.hypot(x-PRAIRIE_EXIT.x,y-PRAIRIE_EXIT.y)<6}
// Used only for one-time migration of old actors, never changes timer, id, HP or loot.
export function prairieActorNeedsRelocation(a){const b=PRAIRIE_HUNT[a.species];return !!b&&!b.some(z=>inBox(a.homeX??a.x,a.homeY??a.y,z,3))}
export function prairieRoadLength(line=MAIN_ROAD){return line.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-line[i][0],p[1]-line[i][1]),0)}
export function prairieSectors(x,y,radius=25){const out=[];for(let sy=Math.max(-1,Math.floor((y-radius)/SECTOR_SIZE));sy<=Math.min(Math.ceil(PRAIRIE_HEIGHT/SECTOR_SIZE),Math.floor((y+radius)/SECTOR_SIZE));sy++)for(let sx=Math.max(-1,Math.floor((x-radius)/SECTOR_SIZE));sx<=Math.min(Math.ceil(PRAIRIE_WIDTH/SECTOR_SIZE),Math.floor((x+radius)/SECTOR_SIZE));sx++)out.push({sx,sy,id:sx+','+sy});return out}

// Spatial index built once; generating a sector never scans the entire prairie.
export function prairieSectorKey(x,y){return Math.floor((x+.5)/SECTOR_SIZE)+','+Math.floor((y+.5)/SECTOR_SIZE)}
const sectorDecor=new Map()
function indexDecor(kind,items,coords=a=>a){for(const item of items){const [x,y]=coords(item),key=prairieSectorKey(x,y);if(!sectorDecor.has(key))sectorDecor.set(key,{trees:[],rocks:[],hills:[],marks:[]});sectorDecor.get(key)[kind].push(item)}}
indexDecor('trees',PRAIRIE_TREES);indexDecor('rocks',PRAIRIE_ROCKS);indexDecor('hills',PRAIRIE_HILLS);indexDecor('marks',PRAIRIE_MARKS,m=>[m.x,m.y-2.5])
const emptyDecor=Object.freeze({trees:Object.freeze([]),rocks:Object.freeze([]),hills:Object.freeze([]),marks:Object.freeze([])})
export function prairieSectorDecor(sx,sy){return sectorDecor.get(sx+','+sy)||emptyDecor}
// Conservative frustum test on an expanded sector AABB, including tall crowns.
// A sector is rejected only when ALL corners lie outside the SAME camera plane.
export function prairieSectorVisible(camera,sx,sy){
 const x0=sx*SECTOR_SIZE-.5-5,z0=sy*SECTOR_SIZE-.5-5,x1=x0+SECTOR_SIZE+10,z1=z0+SECTOR_SIZE+10
 let outside=63
 for(const x of [x0,x1])for(const y of [-.4,7])for(const z of [z0,z1]){
  const d=[x-camera.eye[0],y-camera.eye[1],z-camera.eye[2]]
  const dot=v=>d[0]*v[0]+d[1]*v[1]+d[2]*v[2],depth=dot(camera.forward),h=dot(camera.right),v=dot(camera.up),w=depth*camera.tan*camera.aspect,t=depth*camera.tan
  outside&=(depth<.1?1:0)|(depth>60?2:0)|(h<-w?4:0)|(h>w?8:0)|(v<-t?16:0)|(v>t?32:0)
  if(!outside)return true
 }
 return !outside
}
