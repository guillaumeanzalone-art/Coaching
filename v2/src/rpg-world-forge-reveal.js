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
const artwork={
 ore:'<path d="M7 35 15 12 35 6 52 17 57 38 38 54 17 49Z" fill="currentColor" stroke="#23352f" stroke-width="3"/><path d="m15 12 13 18 7-24m-7 24 29 8M28 30l-11 19m11-19 10 24" fill="none" stroke="#536b69" stroke-width="2.5"/><path d="m18 17 6 7 7-12" fill="none" stroke="#e0e2d3" stroke-width="3" stroke-linecap="round"/>',
 anvil:'<path d="M5 19h53l-7 9-14 5-1 12 12 5v7H16v-7l10-5V34L10 28Z" fill="currentColor" stroke="#182c29" stroke-width="3" stroke-linejoin="round"/><path d="M8 20h46M19 51h25" stroke="#f2dfae" stroke-width="2.5" stroke-linecap="round"/>',
 flame:'<path d="M32 4c3 14 16 19 16 29 4-2 5-7 5-10 7 13 5 25-6 31-12 8-32 3-37-9-5-11 1-20 7-27-1 9 4 12 6 10C20 18 30 13 32 4Z" fill="#c87943" stroke="#573e2f" stroke-width="2.5"/><path d="M34 26c-1 10 10 13 9 21-1 7-10 10-15 5-6-5-4-11 6-26Z" fill="#f7d37e"/>',
 king:'<path d="M9 40C10 27 18 22 32 22s22 5 23 18-7 16-23 16S8 51 9 40Z" fill="#81ac60" stroke="#344a33" stroke-width="3"/><path d="m14 27-4-15 14 6 8-13 8 13 14-6-4 15Z" fill="#d6b76c" stroke="#4a5833" stroke-width="2.5" stroke-linejoin="round"/><path d="M19 29h26" stroke="#f6e4a4" stroke-width="2"/><path d="M32 12v8" stroke="#9abd75" stroke-width="3"/><circle cx="23" cy="40" r="3" fill="#263b2b"/><circle cx="41" cy="40" r="3" fill="#263b2b"/><path d="M28 47q4 3 8 0" fill="none" stroke="#45653b" stroke-width="2"/>',
 iris:'<path d="M32 3 55 18 52 43 32 61 9 46 10 20Z" fill="none" stroke="#d1c9fc" stroke-width="2.5"/><path d="m32 8 18 12-18 12-18-12Z" fill="#a5dcfa"/><path d="m14 20 18 12-18 14-4-24Z" fill="#b79af1"/><path d="m32 32 18-12 4 24-22 13Z" fill="#f2b5e2"/><path d="m14 46 18-14v25Z" fill="#f7d897"/><path d="M32 8v49M14 20l36 25m0-25L14 46" stroke="#fff7ec" stroke-opacity=".7" stroke-width="2"/>'
}
const rune='<path d="M32 4 54 21 48 45 32 60 16 45 10 21Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M32 12v39M19 23l13-8 13 8-13 10-13-10m3 19 10 9 10-9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="33" r="3" fill="currentColor"/>'
const symbolHtml=id=>'<span class="vb-forge-symbol vb-forge-symbol-'+id+'" data-symbol="'+id+'" aria-label="'+symbols[id].name+'"><svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">'+(artwork[id]||rune)+'</svg></span>'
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
