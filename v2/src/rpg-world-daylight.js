// A purely visual day lasts 24 real minutes. Shared wall-clock phase across maps and reloads.
export const DAY_DURATION=24*60*1000
const stops=[
 [0,[.48,.57,.79],[.13,.19,.31],1],
 [4,[.48,.57,.79],[.13,.19,.31],1],
 [6,[1,.83,.72],[.80,.60,.44],.25],
 [8,[1,1,1],[1,1,1],0],
 [16,[1,1,1],[1,1,1],0],
 [19,[1,.77,.59],[.87,.52,.33],.35],
 [21,[.48,.57,.79],[.13,.19,.31],1],
 [24,[.48,.57,.79],[.13,.19,.31],1]
]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export function daylight(ms){
 const safe=Number.isFinite(ms)?ms:0,hour=((safe%DAY_DURATION+DAY_DURATION)%DAY_DURATION)/60000
 const i=stops.findIndex(s=>s[0]>hour),a=stops[i-1],b=stops[i],u=(hour-a[0])/(b[0]-a[0]),t=u*u*(3-2*u)
 const phase=hour<5||hour>=21?'Nuit':hour<8?'Aube':hour<17?'Jour':'Crépuscule'
 return {hour,phase,label:String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0'),light:mix(a[1],b[1],t),fog:mix(a[2],b[2],t),lantern:a[3]+(b[3]-a[3])*t}
}
export function regionLighting(region,ms){
 const d=daylight(ms)
 // Interior and crypt lighting stays consistent regardless of the exterior clock.
 return (region.startsWith('dungeon-')||['home','ruins','dunes','tide'].includes(region))?{...d,light:[.86,.87,.94],fog:[.78,.81,.89],lantern:0,interior:true}:d
}
export function villageLights(cottages){
 return cottages.map(h=>{const x=h.x+(h.w-1)/2,z=h.y+(h.h-1)/2,w=h.w*.97,d=h.h*.98;return {x:x+.48,z:z+d/2+.16,windows:[x-w*.32,x+w*.32].map(x=>({x,z:z+d/2+.099}))}})
}
export function drawFireflies(ctx,scene,player,lighting,now,w,h,reduced){
 if(reduced||lighting.lantern<.45||!['town','forest','fields','clearing','farm'].includes(player.region))return
 ctx.save();ctx.fillStyle='#f9edaa'
 // Fixed world grid, not random: no interaction with combat/drop RNG.
 const gx=Math.floor(player.drawX/4),gy=Math.floor(player.drawY/4)
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  const a=gx+i,b=gy+j,seed=a*12.9898+b*78.233
  const x=a*4+2+Math.sin(seed+now/2100)*.6,y=b*4+2+Math.cos(seed+now/2500)*.6,z=.5+.3*Math.sin(seed+now/1600)
  if(x<0||y<0||scene.occluded(x,y,z))continue
  const p=scene.project(x,y,z);if(p.depth<=0||p.x<0||p.x>w||p.y<0||p.y>h)continue
  ctx.globalAlpha=lighting.lantern*(.3+.6*(.5+.5*Math.sin(seed+now/650)))
  ctx.beginPath();ctx.arc(p.x,p.y,1.8,0,Math.PI*2);ctx.fill()
 }
 ctx.restore()
}
