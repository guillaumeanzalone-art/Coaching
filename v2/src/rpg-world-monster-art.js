// Original low-resolution sprites, rendered locally with a shared ground anchor.
// No changes to species, statistics, attack timing or collision.
export const MONSTER_ART_VERSION='arkane-v1'
export const CUSTOM_MONSTERS=Object.freeze({
 golem:{size:[1.48,1.58],stone:'#787e68',shade:'#475644',light:'#b3bc91',core:'#cfeb80'},
 'forest-golem':{size:[1.65,1.72],stone:'#647d67',shade:'#344d3e',light:'#a1bc82',core:'#b6f6a0'},
 'ruin-golem':{size:[1.7,1.82],stone:'#626a80',shade:'#373d54',light:'#a4adc3',core:'#a6e2ff'},
 'ruin-boss':{size:[2.55,2.7],stone:'#746577',shade:'#44394b',light:'#b6a5af',core:'#ffd18b',boss:true},
 'crypt-warden':{size:[1.7,1.85],stone:'#686783',shade:'#3c3b56',light:'#a29dbb',core:'#cbb1ff'},
 'crypt-archon':{size:[2.65,2.8],stone:'#6f607a',shade:'#42344f',light:'#b6a0c6',core:'#ffcb82',boss:true,archon:true},
 'crypt-shade':{size:[1.5,1.68],ghost:true,stone:'#66557e',shade:'#302943',light:'#b4a1db',core:'#9ee8ff'},
 'ruin-wolf':{size:[1.5,1.68],ghost:true,stone:'#655f88',shade:'#31354e',light:'#9baacb',core:'#9be4e9'}
})
export function customMonsterKey(m){const species=typeof m==='string'?m:m.species||m.id||'',kind=typeof m==='string'?m:m.kind;return Object.hasOwn(CUSTOM_MONSTERS,species)?species:Object.hasOwn(CUSTOM_MONSTERS,kind)?kind:null}
const W=64,H=72
export function monsterArtPose(action,frame){
 const f=Math.max(0,Math.floor(Number(frame)||0))
 const gait=[0,1,1,0,-1,-1][f%6],wind=[-2,-5,7,2][Math.min(3,f)]
 return {bob:action==='idle'?[0,-1,-1,0][f%4]:action==='move'?-Math.abs(gait):0,
  stride:action==='move'?gait*3:0,arm:action==='attack'?wind:0,
  hurt:action==='hurt'?2:0,fall:action==='death'?Math.min(2,f):0}
}
export function paintMonsterArt(g,key,action='idle',frame=0,flip=false){
 const model=CUSTOM_MONSTERS[key];if(!model)return false
 const p=monsterArtPose(action,frame),{stone,shade,light,core}=model,edge='#242738',metal=model.boss?'#cfaa70':'#85899b'
 const poly=(pts,color)=>{g.fillStyle=color;g.beginPath();for(const [i,[x,y]] of pts.entries())i?g.lineTo(x,y):g.moveTo(x,y);g.closePath();g.fill()}
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const rock=(x,y,w,h)=>{poly([[x+3,y],[x+w-4,y],[x+w,y+5],[x+w-2,y+h-3],[x+5,y+h],[x,y+h-4],[x,y+5]],edge);poly([[x+4,y+2],[x+w-5,y+2],[x+w-2,y+6],[x+w-4,y+h-5],[x+5,y+h-2],[x+2,y+h-5],[x+2,y+6]],stone);poly([[x+4,y+2],[x+w-5,y+2],[x+w-2,y+6],[x+5,y+8],[x+2,y+6]],light);poly([[x+w-6,y+9],[x+w-2,y+6],[x+w-4,y+h-5],[x+5,y+h-2],[x+6,y+h-5],[x+w-7,y+h-7]],shade)}
 g.save();g.translate(flip?W:0,0);if(flip)g.scale(-1,1)
 // Death compresses toward the original foot line; no floating or moving collider.
 if(action==='death'){g.translate(32,69);g.scale(1,1-p.fall*.32);g.translate(-32,-69)}
 g.translate(p.hurt,p.bob)
 if(model.ghost){
  const sway=p.stride,raise=p.arm,tail=action==='move'?sway:0
  poly([[32,8],[42,14],[49,25],[46,39],[54,55],[42,49],[35,66],[27,55],[16,63],[19,47],[10,51],[15,31],[20,15]],edge)
  poly([[32,11],[41,17],[46,27],[42,40],[50+tail,51],[40,46],[34,62],[27,51],[19-tail,58],[22,44],[14,47],[18,30],[23,17]],stone)
  poly([[32,11],[41,17],[45,27],[34,22],[22,29],[23,17]],light)
  poly([[22,26],[32,20],[42,27],[40,39],[32,44],[24,39]],shade)
  rect(25,29,5,3,core);rect(34,29,5,3,core);rect(30,35,4,2,light)
  poly([[20,35],[11,40+raise],[7,50+raise],[13,48+raise],[22,42]],light)
  poly([[43,35],[53,39-raise],[58,49-raise],[51,47-raise],[41,42]],stone)
  for(const [x,y] of [[27,46],[36,50],[30,57]])rect(x,y,2,2,core)
 }else{
  const left=p.stride,right=-p.stride,arm=p.arm
  rock(17+left,49,13,16);rock(34+right,49,13,16)
  rock(13+left,62,18,7);rock(33+right,62,18,7)
  rock(21,27,24,28);rock(18,33,30,17)
  rock(8,27+arm,16,19);rock(4,40+arm,17,17)
  rock(44,27-arm,14,18);rock(46,40-arm,16,17)
  rock(22,12,22,19)
  poly([[25,19],[41,19],[39,27],[27,27]],shade);rect(26,21,5,3,core);rect(34,21,5,3,core)
  poly([[32,33],[39,39],[32,47],[25,39]],edge);poly([[32,35],[37,39],[32,44],[27,39]],core);rect(31,37,2,3,'#fff2cb')
  for(const [x,y] of [[19,46],[43,46],[14,35+arm],[52,35-arm]]){rect(x,y,2,5,shade);rect(x+1,y+2,3,2,light)}
  if(key==='forest-golem'){
   // Moss-covered shoulders, roots and a leaf crown.
   for(const [x,y] of [[11,25+arm],[16,23+arm],[47,25-arm],[53,26-arm],[23,11],[29,10]]){
    poly([[x-3,y+3],[x-1,y-2],[x+4,y-3],[x+3,y+4]],'#486c42');rect(x,y-1,3,2,'#a2c46a')
   }
   for(const x of [23,39]){rect(x,47,2,7,'#493f2d');rect(x+2,49,2,4,'#738e4a')}
  }
  if(key==='ruin-golem'||key==='crypt-warden'){
   const sig=key==='crypt-warden'?'#d2afff':'#9ee3ed'
   for(const x of [13,51]){rect(x,39+(x<32?arm:-arm),3,2,sig);rect(x+1,42+(x<32?arm:-arm),1,5,sig)}
   if(key==='crypt-warden'){poly([[6,40+arm],[18,39+arm],[21,47+arm],[13,59+arm],[6,52+arm]],edge);poly([[8,42+arm],[17,41+arm],[18,47+arm],[13,55+arm],[8,51+arm]],metal);rect(12,44+arm,2,8,sig)}
  }
  if(model.boss){
   poly([[19,17],[17,5],[25,11],[32,2],[39,11],[47,5],[45,17]],edge)
   poly([[21,14],[20,8],[26,13],[32,5],[38,13],[44,8],[43,14]],metal)
   rect(30,10,4,4,core)
   for(const [x,y] of [[8,27+arm],[44,27-arm]]){poly([[x,y],[x+3,y-6],[x+12,y-3],[x+16,y+2],[x+12,y+5],[x+2,y+4]],metal);rect(x+5,y,6,2,core)}
   for(const x of [25,39])rect(x,49,2,5,metal)
  }
  if(key==='ruin-boss'){
   // Basalt Colossus: tall shoulders, amber fissures and a heavy crown.
   for(const [x,y] of [[8,29+arm],[44,29-arm]]){
    poly([[x,y],[x+2,y-9],[x+7,y-12],[x+14,y-6],[x+16,y+2]],edge)
    poly([[x+2,y-1],[x+4,y-8],[x+7,y-9],[x+13,y-5],[x+14,y]],stone);rect(x+6,y-5,2,5,core)
   }
   for(const [x,y] of [[21,43],[40,43],[23,53],[42,53]]){rect(x,y,2,4,core);rect(x+2,y+3,2,1,core)}
  }
  if(model.archon){
   // Rune lattice and suspended crystal shards distinguish the dungeon boss.
   for(const [x,y] of [[5,20+arm],[57,20-arm]]){poly([[x,y-6],[x+3,y],[x,y+7],[x-3,y]],edge);poly([[x,y-4],[x+2,y],[x,y+5],[x-2,y]],core)}
   rect(31,15,3,3,core);rect(24,30,3,3,metal);rect(40,30,3,3,metal)
  }
 }
 g.restore();return true
}
export function customMonsterFrame(key,action='idle',frame=0,flip=false){if(!CUSTOM_MONSTERS[key])return null;const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.imageSmoothingEnabled=false;paintMonsterArt(g,key,action,frame,flip);return c}
