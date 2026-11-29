// Presentation only. No random number generator, inventory mutation or crafting calls.
import {ITEMS,RARITIES,RARITY_COLORS} from './rpg-world-items.js'
export const FORGE_REVEAL_MS=2550
const neutral=['ore','anvil','flame','etched']
const symbols={
 ore:{glyph:'◆',name:'Minerai'},anvil:{glyph:'⚒',name:'Enclume'},flame:{glyph:'♨',name:'Flamme'},etched:{glyph:'◇',name:'Rune gravée'},
 green:{glyph:'✧',name:'Rune verte'},blue:{glyph:'✦',name:'Rune bleue'},violet:{glyph:'✦',name:'Rune violette'},
 gold:{glyph:'✦',name:'Rune dorée'},iris:{glyph:'✦',name:'Rune irisée'},king:{glyph:'♛',name:'Sceau du Roi des Mousses'}
}
const endings=[
 ['ore','anvil','flame'],['ore','anvil','green'],['ore','anvil','blue'],['anvil','violet','violet'],
 ['gold','gold','gold'],['iris','iris','iris'],['king','king','king']
]
const jackpots=['','','','','PETIT JACKPOT','GROS JACKPOT','JACKPOT UNIQUE']
export function revealPlan(receipt){
 const item=ITEMS[receipt?.id]
 if(!item||!receipt.uid||!receipt.id.startsWith('forge_'))return null
 const rarity=item.rarity
 return {rarity,name:RARITIES[rarity],color:RARITY_COLORS[rarity],symbols:[...endings[rarity]],jackpot:jackpots[rarity],item,uid:receipt.uid}
}
const symbolHtml=id=>'<span class="vb-forge-symbol vb-forge-symbol-'+id+'" data-symbol="'+id+'" aria-label="'+symbols[id].name+'">'+symbols[id].glyph+'</span>'
export function forgeRevealHtml(receipt){
 const plan=revealPlan(receipt);if(!plan)return ''
 return '<section class="vb-forge-reveal" data-vb-reveal data-rarity="'+plan.rarity+'" aria-label="Révélation de fabrication"><div class="vb-forge-reveal-top"><span>ATELIER DE BORIN</span><button type="button" data-vb-skip>Passer</button></div><p class="vb-forge-reveal-caption" data-vb-reveal-caption>Le métal prend forme…</p><div class="vb-forge-reels" aria-hidden="true">'+plan.symbols.map((symbol,i)=>'<div class="vb-forge-reel" data-reel="'+i+'"><div class="vb-forge-track">'+Array.from({length:12+i*4},(_,j)=>symbolHtml(neutral[(j+i)%4])).join('')+symbolHtml(symbol)+'</div></div>').join('')+'</div><div class="vb-forge-reveal-line"></div><p class="vb-forge-reveal-status" role="status" aria-live="polite" data-vb-reveal-status>Fabrication enregistrée · révélation en cours</p></section>'
}
export function finalReelsHtml(receipt){
 const plan=revealPlan(receipt);if(!plan)return ''
 return '<div class="vb-forge-final" data-vb-final data-rarity="'+plan.rarity+'" style="--forge-rarity:'+plan.color+'"><div class="vb-forge-reels" aria-label="Symboles finaux">'+plan.symbols.map((id,i)=>'<div class="vb-forge-reel is-stopped" data-reel="'+i+'" data-stop="'+id+'">'+symbolHtml(id)+'</div>').join('')+'</div>'+(plan.jackpot?'<strong class="vb-forge-jackpot">'+plan.jackpot+'</strong>':'')+'<span class="vb-forge-final-label">'+plan.name+'</span></div>'
}
// Short original synthesized metal strike; failures / muted devices do not affect the reveal.
export function prepareForgeSound(win=globalThis){
 try{
  const Audio=win.AudioContext||win.webkitAudioContext;if(!Audio)return ()=>{}
  const ctx=new Audio();ctx.resume().catch(()=>{})
  let closed=false
  const close=()=>{if(!closed){closed=true;ctx.close().catch(()=>{})}}
  const play=(rarity)=>{
   if(closed)return
   if(ctx.state!=='running'){close();return}
   const t=ctx.currentTime
   const frequencies=rarity>=4?[440,660,880]:rarity>=2?[660,990]:[540,810]
   frequencies.forEach((hz,i)=>{const osc=ctx.createOscillator(),g=ctx.createGain(),start=t+i*.045
    osc.type='sine';osc.frequency.value=hz;g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(.045,start+.009);g.gain.exponentialRampToValueAtTime(.0001,start+.19);osc.connect(g).connect(ctx.destination);osc.start(start);osc.stop(start+.20)})
   setTimeout(close,500)
  }
  play.close=close;return play
 }catch{return ()=>{}}
}
// The final symbols are selected from the saved item, never from reel motion.
// Only neutral materials cycle until the actual stop, so no false near-miss patterns.
export function animateForgeReveal(root,receipt,{onFinish=()=>{},sound=()=>{},reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches}={}){
 const plan=revealPlan(receipt),timers=[],animations=[]
 let done=false
 const stop=(reel,i)=>{const track=reel.querySelector('.vb-forge-track');if(!track)return;track.replaceChildren(track.lastElementChild);track.style.transform='none';reel.classList.add('is-stopped');reel.dataset.stop=plan.symbols[i]}
 const finish=(audible=true)=>{if(done)return;done=true;timers.forEach(clearTimeout);animations.forEach(a=>a.cancel());if(plan)root.querySelectorAll('[data-reel]').forEach(stop);if(audible&&plan)sound(plan.rarity);else sound.close?.();onFinish()}
 const cancel=()=>{if(done)return;done=true;timers.forEach(clearTimeout);animations.forEach(a=>a.cancel());sound.close?.()}
 if(!plan||reduced){finish(false);return {finish,cancel}}
 root.querySelectorAll('[data-reel]').forEach((reel,i)=>{
  const track=reel.querySelector('.vb-forge-track'),n=track.children.length,ms=[1450,2000,FORGE_REVEAL_MS][i]
  // Each strip is deterministic. The last symbol enters only at its final stop.
  const animation=track.animate([{transform:'translateY(0)'},{transform:'translateY('+(-100*(n-1)/n)+'%)'}],{duration:ms,easing:'cubic-bezier(.12,.65,.24,1)',fill:'forwards'})
  animations.push(animation)
  timers.push(setTimeout(()=>{animation.cancel();stop(reel,i);if(i===2)finish()},ms))
 })
 return {finish,cancel}
}
