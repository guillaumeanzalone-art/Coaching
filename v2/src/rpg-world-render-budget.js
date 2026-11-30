// Rendering budgets are deliberately independent of simulation and CSS hit coordinates.
export const MAX_SPRITE_TEXTURES=384
export function renderPixelRatio(width,deviceRatio=1,quality=1){
 return Math.max(.75,Math.min(width<660?1.5:1.75,Math.max(1,deviceRatio))*quality)
}
export function growCapacity(current,needed){let n=Math.max(256,current);while(n<needed)n*=2;return n}
export function visibleSprite(project,x,y,height,width,w,h){
 const foot=project(x,y,0),head=project(x,y,height)
 if(foot.depth<=0&&head.depth<=0)return false
 if(foot.depth<=.2||head.depth<=.2)return true
 const pad=Math.max(60,Math.abs(foot.y-head.y)*(width/Math.max(.1,height)+.5))
 return Math.max(foot.x,head.x)+pad>=0&&Math.min(foot.x,head.x)-pad<=w&&Math.max(foot.y,head.y)+pad>=0&&Math.min(foot.y,head.y)-pad<=h
}
export function createTextureCache(limit,remove){
 const entries=new Map()
 return {get(key,make){if(entries.has(key)){const value=entries.get(key);entries.delete(key);entries.set(key,value);return value}
 const value=make();entries.set(key,value)
 if(entries.size>limit){const first=entries.keys().next().value;remove(entries.get(first));entries.delete(first)}
 return value},clear(){for(const value of entries.values())remove(value);entries.clear()},size:()=>entries.size}
}
