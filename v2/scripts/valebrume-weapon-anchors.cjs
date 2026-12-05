// Rebuild the runtime hand table and remove the guide blade from the original sheet.
// Optional argument: the directory containing the supplied Anzalone boxing animations.
const fs = require('node:fs/promises')
const path = require('node:path')
const sharp = require('sharp')
const dir = path.join(__dirname, '../public/valebrume/ultimate/new-art')
const cell = 96
const sheets = { idle: 1, walk: 6, run: 8, dash: 6, sword: 9, kick: 6 }
const handedX = [31, 35, 44, 60, 64, 34, 49, 62]
const carryAngle = [-.67, -.50, .93, .76, .46, -.76, -.93, .60]
const behind = [false, false, false, true, true, true, false, false]
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const roundAngle = value => Math.round(value * 1000) / 1000
const pink = (r,g,b,a) => a > 35 && r > 100 && b > 70 && b > g * 1.24 && r > g * 1.33
const skin = (r,g,b,a) => a > 160 && r > 117 && g > 55 && r > g * 1.13 && g > b * 1.14 && b > 32

function handCandidates(points, row, kind) {
 const groups = []
 const remaining = new Set(points.map(([x,y])=>y*cell+x))
 while(remaining.size){
  const first=remaining.values().next().value
  const pixels=[first]
  remaining.delete(first)
  let x=0,y=0
  for(const key of pixels){
   x+=key%cell;y+=Math.floor(key/cell)
   for(const next of [key-1,key+1,key-cell,key+cell]){
    if(remaining.delete(next))pixels.push(next)
   }
  }
  if(pixels.length>=5)groups.push([x/pixels.length,y/pixels.length,pixels.length])
 }
 return groups.sort((a,b)=>{
  const expectedY=kind==='dash'||kind==='kick'?56:62
  const score=v=>Math.abs(v[0]-handedX[row])*.72+Math.abs(v[1]-expectedY)-Math.min(16,v[2])*.27
  return score(a)-score(b)
 })
}
function anchorFor(guide, hands, row, frame, kind){
 if(guide.length>=6){
  const middle=guide.reduce(([x,y],[a,b])=>[x+a/guide.length,y+b/guide.length],[0,0])
  let xx=0,yy=0,xy=0
  for(const [x,y] of guide){
   const dx=x-middle[0],dy=y-middle[1]
   xx+=dx*dx;yy+=dy*dy;xy+=dx*dy
  }
  const axis=.5*Math.atan2(2*xy,xx-yy),dx=Math.cos(axis),dy=Math.sin(axis)
  const along=guide.map(([x,y])=>(x-middle[0])*dx+(y-middle[1])*dy).sort((a,b)=>a-b)
  const endpoints=[along[0],along[along.length-1]].map(v=>[middle[0]+v*dx,middle[1]+v*dy])
  const intended=hands[0]||[handedX[row],59]
  const score=end=>Math.min(distance(end,intended)+2,...hands.map(h=>distance(end,h)+distance(h,intended)*.22))
  const reverse=score(endpoints[1])<score(endpoints[0]),grip=endpoints[reverse?1:0],tip=endpoints[reverse?0:1]
  const nearest=hands.slice().sort((a,b)=>distance(a,grip)-distance(b,grip))[0]
  const contact=nearest&&distance(nearest,grip)<9?nearest:grip
  return [Math.round(contact[0]-48),Math.round(contact[1]-80),roundAngle(Math.atan2(tip[1]-grip[1],tip[0]-grip[0])+Math.PI/2),+behind[row]]
 }
 const [x,y]=hands[0]||[handedX[row],kind==='dash'?56:62]
 const tilt=(kind==='walk'||kind==='run')?Math.sin(frame*.9)*.35:kind==='dash'?Math.sin(frame)*.55:0
 return [Math.round(x-48),Math.round(y-80),roundAngle(carryAngle[row]+tilt),+behind[row]]
}
function clearDetachedPixels(data,pixel){
 const remaining=new Set()
 for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
  if(data[pixel(x,y)+3]>22)remaining.add(y*cell+x)
 }
 while(remaining.size){
  const first=remaining.values().next().value,component=[first]
  remaining.delete(first)
  for(const key of component){
   const x=key%cell
   for(const next of [x>0?key-1:-1,x<cell-1?key+1:-1,key-cell,key+cell]){
    if(remaining.delete(next))component.push(next)
   }
  }
  if(component.length<12)for(const key of component){
   const index=pixel(key%cell,Math.floor(key/cell))
   data.fill(0,index,index+4)
  }
 }
}
async function build(){
 const result={}
 const cleanBody=(await sharp(path.join(dir,'anzalone-v3/idle.webp')).ensureAlpha().raw().toBuffer())
 for(const [kind,count] of Object.entries(sheets)){
  const {data,info}=await sharp(path.join(dir,'anzalone-v3',kind+'.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const stride=info.width
  result[kind]=[]
  for(let row=0;row<8;row++){
   const frames=[]
   for(let frame=0;frame<count;frame++){
    const guide=[],hands=[]
    const old=(x,y)=>((row*cell+y)*stride+frame*cell+x)*4
    for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
     const px=old(x,y),[r,g,b,a]=data.subarray(px,px+4)
     if(kind==='sword'&&pink(r,g,b,a))guide.push([x,y])
     if(y>=39&&(y>47||Math.abs(x-48)>12)&&skin(r,g,b,a))hands.push([x,y])
    }
    frames.push(anchorFor(guide,handCandidates(hands,row,kind),row,frame,kind))
    if(kind!=='sword'||!guide.length)continue
    const clear=new Set(guide.map(([x,y])=>y*cell+x))
    for(const [x,y] of guide)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const a=x+dx,b=y+dy
     if(a<0||b<0||a>=cell||b>=cell)continue
     const [r,g,blue]=data.subarray(old(a,b),old(a,b)+3)
     if((r>=222&&g>=209&&blue>=214)||(blue>g*1.08&&r>g*1.18))clear.add(b*cell+a)
    }
    for(const key of clear){
     const x=key%cell,y=Math.floor(key/cell),px=old(x,y)
     const reference=((row*cell+y)*cell+x)*4
     if(x>=34&&x<=61&&y>=43&&y<=65&&cleanBody[reference+3]>200){
      cleanBody.copy(data,px,reference,reference+4)
     }else data.fill(0,px,px+4)
    }
    clearDetachedPixels(data,old)
   }
   result[kind].push(frames)
  }
  if(kind==='sword')await sharp(data,{raw:info}).webp({lossless:true}).toFile(path.join(dir,'anzalone-v3/sword-clean.webp'))
 }
 await fs.writeFile(path.join(dir,'weapon-anchors.js'),[
  '// Local hand coordinates relative to the feet, angle from vertical and behind-body flag.',
  'globalThis.VBWeaponAnchors = {',
  ...Object.entries(result).flatMap(([name,rows])=>[
   '  '+name+': [',...rows.map(row=>'    '+JSON.stringify(row)+','),'  ],'
  ]),
  '};',''
 ].join('\n'))
 if(process.argv[2])await packBoxing(process.argv[2])
}
async function packBoxing(source){
 const animations={hook:'A_single_clean_boxing_hook_punch_with_one_arm_swee',uppercut:'uppercut-combat-anzalone'}
 const mapping=['south','east','east','north','north','north','east','south']
 for(const [kind,folder] of Object.entries(animations)){
  const composites=[]
  for(const [row,facing] of mapping.entries()){
   for(let frame=0;frame<8;frame++){
    const file=path.join(source,folder,facing,'frame_'+String(frame).padStart(3,'0')+'.png')
    const decoder=sharp(file)
    if(row===6||row===7)decoder.flop()
    const {data,info}=await decoder.ensureAlpha().raw().toBuffer({resolveWithObject:true})
    let bottom=0
    for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>128)bottom=y
    const top=79-bottom
    const layer=Buffer.alloc(cell*cell*4)
    for(let y=0;y<info.height;y++){
     if(y+top<0||y+top>=cell)continue
     data.copy(layer,((y+top)*cell+2)*4,y*info.width*4,(y+1)*info.width*4)
    }
    composites.push({input:layer,left:frame*cell,top:row*cell,raw:{width:cell,height:cell,channels:4}})
   }
  }
  await sharp({create:{width:cell*8,height:cell*8,channels:4,background:{r:0,g:0,b:0,alpha:0}}})
   .composite(composites).webp({lossless:true}).toFile(path.join(dir,'anzalone-v3',kind+'.webp'))
 }
}
build().catch(error=>{console.error(error);process.exitCode=1})
