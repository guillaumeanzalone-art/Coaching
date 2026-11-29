/**
 * GA World: standalone, original isometric exploration prototype.
 * This client-only zone deliberately never mutates Supabase RPG / coaching data.
 * Inspired by the readability of classic 2D MMORPGs, not by proprietary game assets.
 */
import { drawWorldActor, worldHeading, worldSkill, worldLevel, worldLevelThreshold } from './rpg-world-actors.js'
import { REGION_MAPS, worldRegion, regionBlocks, worldPortalAt } from './rpg-world-zones.js'
import { importRoActor, importRoTexture, restoreRoAssets, clearRoAssets, drawRoActor, drawRoTexture, hasRoAsset, RO_ROLES } from './rpg-world-ro-assets.js'

export const WORLD_WIDTH = 23
export const WORLD_HEIGHT = 19
export const WORLD_SPAWN = Object.freeze({ x: 11, y: 11 })

const blocked = new Set([
  '7,5','8,5','9,5','7,6','8,6','9,6',
  '15,6','16,6','15,7','16,7',
  '3,4','4,4','5,4','4,5','18,3','19,3','19,4',
  '4,14','5,14','4,15','6,16','18,16','19,16',
  '2,9','2,10','20,6','20,7','17,16',
])
const trees = [
  [3,4],[4,4],[5,4],[4,5],[18,3],[19,3],[19,4],
  [4,14],[5,14],[4,15],[6,16],[18,16],[19,16],
  [2,9],[2,10],[20,6],[20,7],[17,16],
]
const cottages = [{x:7,y:5,w:3,h:2}, {x:15,y:6,w:2,h:2}]
export const WORLD_NPCS = Object.freeze([
  { id: 'guide', x: 12, y: 9, name: 'Maëlle', job: 'Guide du village', lines: ['Bienvenue à Valebrume ! Explore les chemins et découvre les créatures.', 'Tes vraies statistiques restent dans le RPG Team GA. Cette zone est une bêta indépendante.'] },
  { id: 'forge', x: 15, y: 10, name: 'Borin', job: 'Maître forgeron', lines: ['La forge officielle est accessible via l’onglet Équipement.', 'Reviens après avoir découvert la forêt et les ruines !'] },
  { id: 'merchant', x: 9, y: 12, name: 'Elya', job: 'Marchande', lines: ['Les objets du RPG officiel sont conservés dans ton inventaire.', 'Ici tu peux te promener et tester le combat sans dépenser une pièce.'] },
])
export const WORLD_CREATURES = Object.freeze([
  { id: 'slime', x: 5, y: 10, name: 'Mousselet', color: '#69d7a8', maxHp: 42 },
  { id: 'wolf', x: 17, y: 5, name: 'Louvebrume', color: '#adabf2', maxHp: 58 },
  { id: 'golem', x: 17, y: 14, name: 'Roclin', color: '#e0af78', maxHp: 74 },
])
const key = (x, y) => x + ',' + y
const regionCollision = new Map(Object.keys(REGION_MAPS).map(id=>[id,id==='town'?blocked:regionBlocks(id)]))
export function isWorldWalkable(x, y, region='town') {
  return Number.isInteger(x) && Number.isInteger(y) &&
    x > 0 && y > 0 && x < WORLD_WIDTH - 1 && y < WORLD_HEIGHT - 1 &&
    !(regionCollision.get(region)||blocked).has(key(x, y))
}
export function findWorldPath(from, to, region='town') {
  const walkable=(x,y)=>isWorldWalkable(x,y,region)
  if (!walkable(from.x, from.y) || !walkable(to.x, to.y)) return []
  const first = key(from.x, from.y), goal = key(to.x, to.y)
  if (first === goal) return []
  const open = [{ x: from.x, y: from.y, g: 0, f: 0 }]
  const best = new Map([[first, 0]]), parent = new Map()
  const dirs = [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]
  let loops = 0
  while (open.length && loops++ < WORLD_WIDTH * WORLD_HEIGHT * 5) {
    open.sort((a,b) => a.f-b.f)
    const node = open.shift(), nodeKey = key(node.x, node.y)
    if (node.g !== best.get(nodeKey)) continue
    if (nodeKey === goal) {
      const path = []
      let cursor = goal
      while (cursor !== first) {
        const parts = cursor.split(',').map(Number)
        path.unshift({ x: parts[0], y: parts[1] })
        cursor = parent.get(cursor)
        if (!cursor) return []
      }
      return path
    }
    for (const [dx,dy] of dirs) {
      const nx = node.x + dx, ny = node.y + dy
      if (!walkable(nx, ny)) continue
      if(dx && dy && (!walkable(node.x+dx,node.y)||!walkable(node.x,node.y+dy)))continue
      const id = key(nx,ny), g = node.g + (dx&&dy?Math.SQRT2:1)
      if (g >= (best.get(id) ?? Infinity)) continue
      parent.set(id, nodeKey)
      best.set(id,g)
      const ax=Math.abs(to.x-nx),ay=Math.abs(to.y-ny)
      open.push({x:nx,y:ny,g,f:g+Math.max(ax,ay)+(Math.SQRT2-1)*Math.min(ax,ay)})
    }
  }
  return []
}
export function worldStorageKey(slug) {
  return 'ga-world-beta-v1:' + encodeURIComponent(String(slug || 'visiteur'))
}
function readSave(slug) {
  try {
    const value = JSON.parse(localStorage.getItem(worldStorageKey(slug)) || 'null')
    const region=REGION_MAPS[value?.region]?value.region:'town'
    if (value && isWorldWalkable(value.x,value.y,region)) {
      const nonnegative=v=>Math.max(0,Math.min(999999,Number(v)||0))
      return {region,x:value.x,y:value.y,kills:nonnegative(value.kills),xp:nonnegative(value.xp),coins:nonnegative(value.coins),potions:Math.min(99,nonnegative(value.potions??3)),quest:Math.min(2,nonnegative(value.quest)),questStart:nonnegative(value.questStart)}
    }
  } catch {}
  return { ...WORLD_SPAWN, region:'town',kills:0,xp:0,coins:0,potions:3,quest:0,questStart:0 }
}
function writeSave(slug, player) {
  try {
    localStorage.setItem(worldStorageKey(slug),JSON.stringify({region:player.region,x:player.x,y:player.y,kills:player.kills,xp:player.xp,coins:player.coins,potions:player.potions,quest:player.quest,questStart:player.questStart}))
  } catch {}
}
function clamp(v,min,max) { return Math.max(min,Math.min(max,v)) }
function distance(a,b) { return Math.hypot(a.x-b.x,a.y-b.y) }

/** Mount the live world into a dedicated tab; return a full event/RAF cleanup. */
export function mountRpgWorld(host, {athleteSlug='', athleteName='', classKey=''}={}) {
  if (!host || typeof document === 'undefined') return () => {}
  const save = readSave(athleteSlug)
  const player = {...save,drawX:save.x,drawY:save.y,hp:100,maxHp:100,sp:60,maxSp:60,face:0,attackUntil:0}
  const skill=worldSkill(classKey), effects=[], loot=[]
  let skillAt=-10000, lastSp=0, lastHud=0, pendingSkill=false, hitBoxes=[]
  const spawnCreatures=id=>(id==='town'?WORLD_CREATURES:worldRegion(id).creatures).map(c=>({...c,homeX:c.x,homeY:c.y,drawX:c.x,drawY:c.y,hp:c.maxHp,downUntil:0,hitAt:0,attackAt:0,moveAt:0,move:null}))
  let creatures=spawnCreatures(player.region)
  let npcs=player.region==='town'?WORLD_NPCS:worldRegion(player.region).npcs
  const walkable=(x,y)=>isWorldWalkable(x,y,player.region)
  const pathTo=(a,b)=>findWorldPath(a,b,player.region)
  function changeRegion(id,arrival){
    if(!REGION_MAPS[id])return
    player.region=id;player.x=arrival.x;player.y=arrival.y;player.drawX=arrival.x;player.drawY=arrival.y
    route=[];from=null;target=null;pendingSkill=false;effects.length=0;loot.length=0;hitBoxes=[]
    creatures=spawnCreatures(id);npcs=id==='town'?WORLD_NPCS:worldRegion(id).npcs
    updateArea();updateHud(performance.now());drawMinimap();writeSave(athleteSlug,player)
    announce('Zone découverte : '+worldRegion(id).title+' · '+worldRegion(id).subtitle)
  }
  const initial = WORLD_NPCS[0]
  let route=[], progress=0, from=null, target=null, frame=0, active=true, last=0
  let noticeTimer=0, attackAt=0, nextSave=0, lastRegen=0
  const tW=66,tH=34
  host.innerHTML = '<section class="ga-world" aria-label="Exploration RPG">'
    + '<div class="ga-world-heading"><div><span class="ga-world-kicker">TEAM GA · MONDE OUVERT</span><h2>Les terres de Valebrume</h2><small>Explore · rencontre · combats en temps réel</small></div><span class="ga-world-beta">BÊTA JOUABLE</span></div>'
    + '<div class="ga-world-stats ga-world-character"><div><small>AVENTURIER</small><b data-world-name></b><span data-world-level></span></div><div class="ga-world-vitals"><label>PV <b data-world-hp>100 / 100</b><i><em data-hp-bar></em></i></label><label>PM <b data-world-sp></b><i><em data-sp-bar></em></i></label><label>EXP <b data-world-xp></b><i><em data-xp-bar></em></i></label></div><div class="ga-world-wallet"><small>GOLD</small><b data-world-coins></b><span><b data-world-kills>0</b> monstres</span></div></div>'
    + '<div class="ga-world-stage"><canvas data-world-canvas aria-label="Carte isométrique interactive. Touchez une case pour marcher." tabindex="0"></canvas>'
    + '<div class="ga-world-area"><span data-world-region></span><small data-world-region-subtitle></small></div><div class="ga-world-minimap"><canvas data-world-minimap width="140" height="116" aria-label="Mini-carte de Valebrume"></canvas><small>CARTE LOCALE</small></div><div class="ga-world-quest" data-world-quest></div>'
    + '<div class="ga-world-bubble" data-world-dialog role="status"></div>'
    + '<div class="ga-world-controls" aria-label="Déplacements"><button data-move="-1,-1" aria-label="Haut">▲</button><div><button data-move="-1,1" aria-label="Gauche">◀</button><button data-world-attack aria-label="Attaquer">⚔</button><button data-move="1,-1" aria-label="Droite">▶</button></div><button data-move="1,1" aria-label="Bas">▼</button></div>'
    + '<div class="ga-world-target" data-world-target hidden></div><div class="ga-world-hotbar"><button type="button" data-world-attack><b>⚔</b><small>Attaque</small><kbd>ESPACE</kbd></button><button type="button" data-world-skill><b>✧</b><small data-world-skill-name></small><kbd>1</kbd></button><button type="button" data-world-potion><b>✚</b><small data-world-potions></small><kbd>2</kbd></button><button type="button" data-world-home><b>⌂</b><small>Village</small><kbd>3</kbd></button></div></div><div class="ga-world-footer"><span data-world-hint>Appuie sur le terrain pour te déplacer. Approche les personnages et les monstres.</span><button type="button" data-world-assets aria-expanded="false">Graphismes RO</button></div>'
    + '<section class="ga-ro-assets" data-ro-panel hidden><h3>Graphismes Ragnarok compatibles</h3><p>Importe tes fichiers de jeu SPR et ACT extraits, ou des textures PNG, WebP ou BMP. Les ressources restent sur cet appareil et ne sont pas envoyées au serveur.</p><div class="ga-ro-import-grid"><label>Personnage / créature<select data-ro-role><option value="warrior">Guerrier</option><option value="archer">Archer</option><option value="mage">Mage</option><option value="npc">PNJ</option><option value="slime">Mousselet</option><option value="wolf">Louve</option><option value="golem">Golem / boss</option></select></label><label>Sprite (.spr)<input type="file" data-ro-spr accept=".spr"></label><label>Animation (.act)<input type="file" data-ro-act accept=".act"></label><button type="button" data-ro-import>Importer le sprite</button><label>Type de décor<select data-ro-terrain><option value="grass">Herbe</option><option value="road">Chemin</option><option value="ruins">Sol du donjon</option><option value="tree">Arbre</option><option value="house">Maison</option></select></label><label>Texture / image<input type="file" data-ro-texture accept="image/png,image/webp,image/bmp,.bmp"></label><button type="button" data-ro-import-texture>Importer le décor</button><button type="button" data-ro-clear>Réinitialiser les graphismes</button></div><p data-ro-status role="status">Aucun pack externe chargé.</p></section>'
    + '<p class="ga-world-disclaimer">Exploration expérimentale sauvegardée sur cet appareil uniquement. Aucun effet sur les XP, coffres, équipements ou programmes sportifs officiels.</p></section>'
  const canvas=host.querySelector('[data-world-canvas]'),ctx=canvas.getContext('2d')
  if (!ctx) return () => { host.replaceChildren() }
  const dialog=host.querySelector('[data-world-dialog]')
  const hint=host.querySelector('[data-world-hint]')
  host.querySelector('[data-world-name]').textContent=athleteName || 'Explorateur'
  host.querySelector('[data-world-skill-name]').textContent=skill.name
  const ui=sel=>host.querySelector(sel)
  const mini=ui('[data-world-minimap]').getContext('2d')
  function refreshAssetStatus(message=''){
    if(!active)return
    const count=[...RO_ROLES,'grass','road','ruins','tree','house'].filter(hasRoAsset).length
    ui('[data-ro-status]').textContent=message|| (count?count+' ressource(s) RO chargée(s) sur cet appareil.':'Aucun pack externe chargé : graphismes de base utilisés.')
    ui('[data-world-assets]').textContent=count?'Graphismes RO ('+count+')':'Graphismes RO'
  }
  restoreRoAssets().then(()=>refreshAssetStatus()).catch(()=>refreshAssetStatus('Les graphismes locaux n’ont pas pu être restaurés.'))
  function updateArea(){const zone=worldRegion(player.region);ui('[data-world-region]').textContent=zone.title;ui('[data-world-region-subtitle]').textContent=zone.subtitle}
  updateArea()
  function updateHud(now=0){
    const level=worldLevel(player.xp), low=worldLevelThreshold(level), high=worldLevelThreshold(level+1)
    ui('[data-world-level]').textContent='Niv. '+level+' · '+({warrior:'Guerrier',archer:'Archer',mage:'Mage'}[classKey]||'Novice')
    ui('[data-world-hp]').textContent=player.hp+' / '+player.maxHp
    ui('[data-world-sp]').textContent=player.sp+' / '+player.maxSp
    ui('[data-world-xp]').textContent=player.xp+' XP'
    ui('[data-hp-bar]').style.width=100*player.hp/player.maxHp+'%'
    ui('[data-sp-bar]').style.width=100*player.sp/player.maxSp+'%'
    ui('[data-xp-bar]').style.width=100*(player.xp-low)/(high-low)+'%'
    ui('[data-world-coins]').textContent=String(player.coins)
    ui('[data-world-kills]').textContent=String(player.kills)
    ui('[data-world-potions]').textContent='Potion ×'+player.potions
    const btn=ui('[data-world-skill]'), remain=Math.max(0,skill.cooldown-(now-skillAt))
    btn.disabled=remain>0||player.sp<skill.cost
    btn.title=skill.detail+' · '+skill.cost+' PM'+(remain?' · '+Math.ceil(remain/1000)+' s':'')
    ui('[data-world-potion]').disabled=!player.potions||player.hp===player.maxHp
    const quest=ui('[data-world-quest]')
    quest.textContent=player.quest===0?'QUÊTE · Parler à Maëlle':player.quest===1?'QUÊTE · Créatures '+Math.min(3,Math.max(0,player.kills-player.questStart))+'/3'+(player.kills-player.questStart>=3?' · Retourne voir Maëlle':''):'QUÊTE · Garde de Valebrume ✓'
    const mob=creatures.find(c=>c.id===target?.id&&c.hp>0),panel=ui('[data-world-target]')
    panel.hidden=!mob
    if(mob)panel.textContent=mob.name+' · '+mob.hp+'/'+mob.maxHp+' PV'
  }
  function speak(npc){
    if(npc.id==='guide'){
      if(player.quest===0){player.quest=1;player.questStart=player.kills;announce('Maëlle : Vaincs trois créatures et reviens me voir. Récompense : 100 XP, 40 or et 3 potions.')}
      else if(player.quest===1&&player.kills-player.questStart>=3){player.quest=2;player.xp+=100;player.coins+=40;player.potions=Math.min(99,player.potions+3);announce('Maëlle : Bravo ! Tu es désormais garde de Valebrume.')}
      else if(player.quest===1)announce('Maëlle : Il reste '+Math.max(0,3-(player.kills-player.questStart))+' créature(s) à vaincre.')
      else announce('Maëlle : Merci, garde de Valebrume !')
    }else if(npc.id==='merchant'&&player.coins>=15&&player.potions<99){player.coins-=15;player.potions++;announce('Elya : Une potion achetée pour 15 or.')}
    else announce(npc.name+' : '+npc.lines[0])
    writeSave(athleteSlug,player);updateHud(performance.now())
  }
  function announce(message) {
    hint.textContent=message
    dialog.textContent=message
    dialog.classList.add('visible')
    noticeTimer=performance.now()+4400
  }
  function displayPosition(x,y,cx,cy) { return {x:(x-y)*tW/2+cx,y:(x+y)*tH/2+cy} }
  function pickCell(clientX,clientY) {
    const box=canvas.getBoundingClientRect()
    const px=clientX-box.left,py=clientY-box.top
    const cx=box.width/2-(player.drawX-player.drawY)*tW/2
    const cy=box.height*0.51-(player.drawX+player.drawY)*tH/2
    const u=(px-cx)/(tW/2),v=(py-cy)/(tH/2)
    return {x:Math.round((u+v)/2),y:Math.round((v-u)/2)}
  }
  function routeTo(destination) {
    const current={x:player.x,y:player.y}
    let goal=destination
    if (!walkable(goal.x,goal.y)) {
      const around=[[1,0],[0,1],[-1,0],[0,-1]]
        .map(([dx,dy])=>({x:goal.x+dx,y:goal.y+dy}))
        .filter(p=>walkable(p.x,p.y))
        .sort((a,b)=>distance(a,current)-distance(b,current))
      goal=around[0]
    }
    if (!goal) return
    const result=pathTo(current,goal)
    if (result.length) { route=result;from=null;progress=0 }
  }
  function interact(x,y) {
    const portal=worldPortalAt(player.region,x,y)
    if(portal){target={type:'portal',portal};if(distance(player,portal)<=1.2)changeRegion(portal.to,portal.arrival);else routeTo(portal);return true}
    const npc=npcs.find(n=>n.x===x&&n.y===y)
    if (npc) {
      target={type:'npc',id:npc.id}
      if (distance(player,npc)>1.4) routeTo(npc)
      else {speak(npc);target=null;route=[];from=null}
      return true
    }
    const mob=creatures.find(c=>c.x===x&&c.y===y&&c.hp>0)
    if (mob) {
      target={type:'creature',id:mob.id}
      if (distance(player,mob)>attackRange()) approach(mob,attackRange())
      else {route=[];from=null;announce('Cible : '+mob.name+' · attaque automatique')}
      updateHud(performance.now())
      return true
    }
    return false
  }
  function attackRange(){return classKey==='archer'?4:classKey==='mage'?3.5:1.5}
  function approach(mob,range){
    const candidates=[]
    for(let y=Math.max(1,mob.y-Math.ceil(range));y<=Math.min(WORLD_HEIGHT-2,mob.y+Math.ceil(range));y++)
      for(let x=Math.max(1,mob.x-Math.ceil(range));x<=Math.min(WORLD_WIDTH-2,mob.x+Math.ceil(range));x++)
        if(walkable(x,y)&&distance({x,y},mob)<=range&&!(x===mob.x&&y===mob.y))candidates.push({x,y})
    candidates.sort((a,b)=>distance(player,a)-distance(player,b))
    for(const spot of candidates.slice(0,14)){
      if(spot.x===player.x&&spot.y===player.y){route=[];from=null;return}
      const path=pathTo(player,spot)
      if(path.length){route=path;from=null;progress=0;return}
    }
  }
  function addEffect(kind,x,y,value,color,now,tx=x,ty=y){
    effects.push({kind,x,y,value,color,at:now,tx,ty})
  }
  function attack(now, special=false) {
    let mob=creatures.find(c=>c.id===target?.id&&c.hp>0)
    const range=special?skill.range:attackRange()
    if(!mob){mob=creatures.filter(c=>c.hp>0&&distance(player,c)<=range+1).sort((a,b)=>distance(player,a)-distance(player,b))[0]
      if(!mob){announce('Sélectionne une créature.');return}
      target={type:'creature',id:mob.id}
    }
    if(special&&(now-skillAt<skill.cooldown||player.sp<skill.cost))return
    if(distance(player,mob)>range){pendingSkill=special;approach(mob,range);return}
    if(!special&&now-attackAt<780)return
    if(special){skillAt=now;player.sp-=skill.cost;pendingSkill=false}
    attackAt=now;mob.hitAt=now;player.attackUntil=now+360
    player.face=worldHeading(mob.x-player.x,mob.y-player.y)
    const base=classKey==='mage'?18:classKey==='archer'?15:14
    const critical=Math.random()<.13
    const dmg=Math.max(1,Math.round((base+worldLevel(player.xp)*2+(Math.random()*4-2))*(special?skill.multiplier:1)*(critical?1.5:1)))
    mob.hp=Math.max(0,mob.hp-dmg)
    addEffect('damage',mob.drawX,mob.drawY,critical?'CRIT '+dmg:String(dmg),critical?'#ffdd70':special?skill.color:'#fff4de',now)
    addEffect(special?'spell':'slash',player.drawX,player.drawY,'',special?skill.color:'#fff2bf',now,mob.drawX,mob.drawY)
    if(!mob.hp){
      mob.downUntil=now+9000
      player.kills++;player.xp+=mob.reward??(mob.id==='golem'?45:mob.id==='wolf'?30:20)
      const coins=mob.coins??(mob.id==='golem'?14:mob.id==='wolf'?9:5)
      loot.push({x:mob.x,y:mob.y,coins,at:now})
      addEffect('damage',mob.x,mob.y,'+ EXP','#a8eb8d',now)
      announce(mob.name+' vaincu ! Clique sur le butin doré.')
      target=null;pendingSkill=false
      writeSave(athleteSlug,player)
    }
    updateHud(now)
  }
  function collect(item){
    if(distance(player,item)>1.6){routeTo(item);return false}
    const i=loot.indexOf(item);if(i<0)return false
    loot.splice(i,1);player.coins+=item.coins
    if(Math.random()<.2)player.potions=Math.min(99,player.potions+1)
    announce('Butin récupéré : '+item.coins+' or.');writeSave(athleteSlug,player);updateHud(performance.now());return true
  }
  function onPointer(ev) {
    ev.preventDefault()
    canvas.focus({preventScroll:true})
    const rect=canvas.getBoundingClientRect(),x=ev.clientX-rect.left,y=ev.clientY-rect.top
    const hit=hitBoxes.slice().reverse().find(h=>x>=h.l&&x<=h.r&&y>=h.t&&y<=h.b)
    if(hit&&hit.kind==='loot'){target={type:'loot',item:hit.item};if(collect(hit.item))target=null;return}
    const selected=hit?{x:hit.x,y:hit.y}:pickCell(ev.clientX,ev.clientY)
    pendingSkill=false
    if(!interact(selected.x,selected.y)){
      const item=loot.find(l=>l.x===selected.x&&l.y===selected.y)
      if(item){target={type:'loot',item};if(collect(item))target=null}
      else {target=null;routeTo(selected)}
    }
  }
  function onControl(ev) {
    const button=ev.target.closest('button')
    if (!button || !host.contains(button)) return
    if (button.hasAttribute('data-move')) {
      ev.stopPropagation()
      const [dx,dy]=button.dataset.move.split(',').map(Number)
      target=null;routeTo({x:player.x+dx,y:player.y+dy})
    } else if (button.hasAttribute('data-world-attack')) {
      ev.stopPropagation();attack(performance.now())
    } else if (button.hasAttribute('data-world-skill')) {
      ev.stopPropagation();attack(performance.now(),true)
    } else if (button.hasAttribute('data-world-potion')) {
      ev.stopPropagation();if(player.potions>0&&player.hp<player.maxHp){player.potions--;player.hp=Math.min(player.maxHp,player.hp+45);addEffect('damage',player.drawX,player.drawY,'+45 PV','#a0ffad',performance.now());writeSave(athleteSlug,player);updateHud(performance.now())}
    } else if (button.hasAttribute('data-world-home')) {
      ev.stopPropagation();target=null;pendingSkill=false;if(player.region!=='town')changeRegion('town',WORLD_SPAWN);else routeTo(WORLD_SPAWN)
    } else if (button.hasAttribute('data-world-assets')) {
      ev.stopPropagation();const panel=ui('[data-ro-panel]');panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden))
    } else if (button.hasAttribute('data-ro-import')||button.hasAttribute('data-ro-import-texture')||button.hasAttribute('data-ro-clear')) {
      ev.stopPropagation();button.disabled=true
      const task=button.hasAttribute('data-ro-import')?importRoActor(ui('[data-ro-role]').value,ui('[data-ro-spr]').files[0],ui('[data-ro-act]').files[0]):button.hasAttribute('data-ro-import-texture')?importRoTexture(ui('[data-ro-terrain]').value,ui('[data-ro-texture]').files[0]):clearRoAssets()
      Promise.resolve(task).then(()=>refreshAssetStatus()).catch(err=>refreshAssetStatus(err?.message||'Import impossible.')).finally(()=>{button.disabled=false})
    }
  }
  function tileColor(x,y) {
    if(player.region==='forest'){const path=y>=9&&y<=11||x>=17&&y>=9&&y<=15;return path?['#a99b72','#b3aa80'][(x+y)&1]:['#436c4b','#587c52','#65885a'][(x*3+y*5)%3]}
    if(player.region==='ruins'){const path=y>=9&&y<=11||x>=16&&x<=19&&y>=8&&y<=13;return path?['#8a8b95','#93949e'][(x+y)&1]:['#515e6e','#606879','#6b7280'][(x*3+y*5)%3]}
    if ((x>=9&&x<=14&&y>=8&&y<=13)||(x===11&&y>4&&y<17)||(y===10&&x>4&&x<20)) return ((x+y)&1)?'#b4aa83':'#bdb58d'
    const a=(x*23+y*17)%9
    return a<2?'#638f65':a<5?'#739a6c':'#82a56f'
  }
  function diamond(x,y,cx,cy,color) {
    const p=displayPosition(x,y,cx,cy)
    ctx.beginPath()
    ctx.moveTo(p.x,p.y-tH/2);ctx.lineTo(p.x+tW/2,p.y)
    ctx.lineTo(p.x,p.y+tH/2);ctx.lineTo(p.x-tW/2,p.y)
    ctx.closePath();ctx.fillStyle=color;ctx.fill()
    const tex=player.region==='ruins'?'ruins':((player.region==='town'&&((x>=9&&x<=14&&y>=8&&y<=13)||(x===11&&y>4&&y<17)||(y===10&&x>4&&x<20)))||(player.region==='forest'&&(y>=9&&y<=11||x>=17&&y>=9&&y<=15)))?'road':'grass'
    ctx.save();ctx.clip()
    const imported=drawRoTexture(ctx,tex,p.x-tW/2,p.y-tH/2,tW,tH)
    ctx.restore()
    if(imported)return
    ctx.strokeStyle='rgba(22,56,40,.07)';ctx.lineWidth=.5;ctx.stroke()
    // Stable ground detail; no per-frame random flickering.
    for(let n=0;n<4;n++){const k=(x*41+y*67+n*113)%97;const px=(k%13)-6,py=((k*7)%9)-4;ctx.fillStyle=n%2?'#fff2b219':'#244e3a20';ctx.fillRect(p.x+px*3,p.y+py*2,2+(k%3),1)}
  }
  function shadow(x,y,rx=15) {
    ctx.fillStyle='rgba(13,29,30,.28)'
    ctx.beginPath();ctx.ellipse(x,y+3,rx,6,0,0,Math.PI*2);ctx.fill()
  }
  function tag(text,x,y,color='#fff') {
    ctx.save();ctx.font='bold 11px system-ui';ctx.textAlign='center'
    const width=ctx.measureText(text).width+14
    ctx.fillStyle='rgba(13,24,35,.8)';ctx.beginPath();ctx.roundRect(x-width/2,y-13,width,18,8);ctx.fill()
    ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.restore()
  }
  function tree(x,y) {
    shadow(x,y,20)
    if(drawRoTexture(ctx,'tree',x-44,y-93,88,96))return
    ctx.fillStyle='#704e39';ctx.fillRect(x-5,y-22,10,21)
    for(const [dx,dy,r] of [[0,-42,20],[-13,-28,15],[13,-29,17]]) {
      ctx.fillStyle='#244f41';ctx.beginPath();ctx.arc(x+dx+1,y+dy+3,r,0,Math.PI*2);ctx.fill()
      ctx.fillStyle='#447963';ctx.beginPath();ctx.arc(x+dx-3,y+dy-3,r*.76,0,Math.PI*2);ctx.fill()
    }
  }
  function house(x,y,w) {
    shadow(x,y,32+w*5)
    if(drawRoTexture(ctx,'house',x-65,y-110,130,115))return
    ctx.fillStyle='#d7c0a0';ctx.fillRect(x-32,y-30,64,32)
    ctx.fillStyle='#825a4e';ctx.beginPath();ctx.moveTo(x-40,y-29);ctx.lineTo(x,y-62);ctx.lineTo(x+40,y-29);ctx.closePath();ctx.fill()
    ctx.fillStyle='#eacaa8';ctx.fillRect(x-6,y-18,13,20)
    ctx.fillStyle='#534f5b';ctx.fillRect(x-23,y-19,11,11)
    ctx.fillStyle='#9e7554';ctx.fillRect(x+16,y-20,11,9)
  }
  function creature(c,p,now) {
    if(c.hp<=0)return
    const bounce=Math.sin(now/270+c.x)*2
    shadow(p.x,p.y,14)
    const kind=c.kind||c.id
    const imported=drawRoActor(ctx,kind,p.x,p.y,{dir:c.move?worldHeading(c.x-c.move.x,c.y-c.move.y):worldHeading(player.x-c.x,player.y-c.y),moving:!!c.move,action:now-c.attackAt<350?'attack':'idle',now,scale:c.boss?2:1.25})
    if(!imported){ctx.save();ctx.translate(p.x,p.y-15+bounce)
    ctx.fillStyle=c.color;ctx.strokeStyle='rgba(30,48,53,.65)';ctx.lineWidth=3
    if(kind==='slime'){
      ctx.beginPath();ctx.ellipse(0,0,19,16,0,Math.PI,0);ctx.lineTo(18,5);ctx.quadraticCurveTo(0,16,-18,5);ctx.closePath();ctx.fill();ctx.stroke()
    }else if(kind==='wolf'){
      ctx.beginPath();ctx.moveTo(-15,-4);ctx.lineTo(-12,-27);ctx.lineTo(-3,-16);ctx.lineTo(6,-16);ctx.lineTo(15,-27);ctx.lineTo(16,-4);ctx.lineTo(6,12);ctx.lineTo(-7,12);ctx.closePath();ctx.fill();ctx.stroke()
    }else{
      ctx.fillRect(-17,-16,34,30);ctx.strokeRect(-17,-16,34,30);ctx.fillRect(-9,-27,18,15)
    }
    ctx.fillStyle='#152332';ctx.fillRect(-9,-5,5,5);ctx.fillRect(5,-5,5,5)
    ctx.restore()}
    ctx.fillStyle='#132e32';ctx.fillRect(p.x-20,p.y-52,40,5)
    ctx.fillStyle=now-c.hitAt<220?'#ffe4b6':'#ea7676';ctx.fillRect(p.x-20,p.y-52,40*(c.hp/c.maxHp),5)
    tag(c.boss?'♛ '+c.name:c.name,p.x,p.y-57,c.color)
  }
  function person(p,opts={}){
    shadow(p.x,p.y,16)
    const role=opts.role||'npc',dir=opts.dir||0,action=opts.action||'idle'
    if(!drawRoActor(ctx,role,p.x,p.y,{dir,action,moving:!!opts.moving,now:performance.now(),scale:1.35}))drawWorldActor(ctx,p.x,p.y,{role,dir,step:opts.step||0,action,scale:1.35})
    if(opts.name)tag(opts.name,p.x,p.y-65,opts.color||'#faf3dc')
  }
  function drawMinimap(){
    if(!mini)return
    const tw=5,th=5,ox=12,oy=10
    mini.fillStyle='#142a28';mini.fillRect(0,0,140,116)
    for(let y=1;y<WORLD_HEIGHT-1;y++)for(let x=1;x<WORLD_WIDTH-1;x++){
      mini.fillStyle=!walkable(x,y)?'#29473e':tileColor(x,y)
      mini.fillRect(ox+x*tw,oy+y*th,tw,th)
    }
    for(const n of npcs){mini.fillStyle='#ffda84';mini.fillRect(ox+n.x*tw,oy+n.y*th,4,4)}
    for(const portal of worldRegion(player.region).portals){mini.fillStyle='#c5a1ff';mini.fillRect(ox+portal.x*tw-1,oy+portal.y*th-1,6,6)}
    for(const c of creatures)if(c.hp>0){mini.fillStyle='#ef8585';mini.fillRect(ox+c.x*tw,oy+c.y*th,3,3)}
    mini.fillStyle='#f2faff';mini.beginPath();mini.arc(ox+player.drawX*tw+2,oy+player.drawY*th+2,3,0,Math.PI*2);mini.fill()
  }
  function paint(now) {
    const rect=canvas.getBoundingClientRect()
    if(!rect.width||!rect.height)return
    const dpr=Math.min(2,window.devicePixelRatio||1)
    const w=rect.width,h=rect.height
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)
    const background=ctx.createLinearGradient(0,0,0,h)
    background.addColorStop(0,player.region==='ruins'?'#263340':player.region==='forest'?'#769c7b':'#a5d3d4');background.addColorStop(1,player.region==='ruins'?'#586371':player.region==='forest'?'#9dbd86':'#d5dfbc')
    ctx.fillStyle=background;ctx.fillRect(0,0,w,h)
    const cx=w/2-(player.drawX-player.drawY)*tW/2
    const cy=h*.51-(player.drawX+player.drawY)*tH/2
    const render=[]
    hitBoxes=[]
    for(let y=0;y<WORLD_HEIGHT;y++)for(let x=0;x<WORLD_WIDTH;x++) {
      const p=displayPosition(x,y,cx,cy)
      if(p.x < -110||p.x>w+110||p.y < -130||p.y>h+90)continue
      diamond(x,y,cx,cy,tileColor(x,y))
      if((x*7+y*13)%17===2&&walkable(x,y)){
        ctx.fillStyle='#d6e4a3';ctx.fillRect(p.x-4,p.y-3,2,4);ctx.fillRect(p.x+2,p.y,2,3)
      }
    }
    for(const [x,y] of (player.region==='town'?trees:worldRegion(player.region).trees))render.push({depth:x+y+.05,kind:player.region==='ruins'?'pillar':'tree',x,y})
    if(player.region==='town')for(const c of cottages)render.push({depth:c.x+c.y+c.h,kind:'house',...c})
    for(const portal of worldRegion(player.region).portals)render.push({depth:portal.x+portal.y+.03,kind:'portal',...portal})
    for(const npc of npcs)render.push({depth:npc.x+npc.y+.1,kind:'npc',...npc})
    for(const mob of creatures)if(mob.hp>0)render.push({depth:mob.drawX+mob.drawY+.1,kind:'mob',x:mob.drawX,y:mob.drawY,mob})
    for(const item of loot)render.push({depth:item.x+item.y+.01,kind:'loot',x:item.x,y:item.y,item})
    render.push({depth:player.drawX+player.drawY+.15,kind:'player',x:player.drawX,y:player.drawY})
    render.sort((a,b)=>a.depth-b.depth)
    for(const a of render) {
      const p=displayPosition(a.x??a.mob.x,a.y??a.mob.y,cx,cy)
      if(p.x < -100||p.x>w+100||p.y < -120||p.y>h+70)continue
      if(a.kind==='tree')tree(p.x,p.y)
      else if(a.kind==='pillar'){shadow(p.x,p.y,18);ctx.fillStyle='#414b59';ctx.fillRect(p.x-14,p.y-48,28,48);ctx.fillStyle='#89939d';ctx.fillRect(p.x-13,p.y-51,17,46);ctx.fillStyle='#626d7b';ctx.fillRect(p.x-16,p.y-52,32,8);ctx.fillStyle='#acaaa3';ctx.fillRect(p.x-16,p.y-55,32,4)}
      else if(a.kind==='portal'){shadow(p.x,p.y,25);ctx.strokeStyle='#e2b8ff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(p.x,p.y-6,26,15,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='rgba(169,130,245,.3)';ctx.fill();ctx.strokeStyle='#f5dbff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y-10-Math.sin(now/300)*3,16,9,0,0,Math.PI*2);ctx.stroke();tag('→ '+a.label,p.x,p.y-37,'#f1d6ff');hitBoxes.push({kind:'portal',x:a.x,y:a.y,l:p.x-38,r:p.x+38,t:p.y-55,b:p.y+10})}
      else if(a.kind==='house')house(p.x,p.y,a.w)
      else if(a.kind==='mob'){
        if(target?.id===a.mob.id){ctx.strokeStyle='#f8cc77';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,24,11,0,0,Math.PI*2);ctx.stroke()}
        creature(a.mob,p,now);hitBoxes.push({kind:'mob',x:a.mob.x,y:a.mob.y,l:p.x-24,r:p.x+24,t:p.y-71,b:p.y+9})
      }else if(a.kind==='loot'){
        ctx.fillStyle='#614b32';ctx.fillRect(p.x-8,p.y-11,16,12);ctx.fillStyle='#efc66c';ctx.fillRect(p.x-7,p.y-10,14,4);ctx.fillRect(p.x-2,p.y-5,4,4);ctx.strokeStyle='#ffe3a6';ctx.strokeRect(p.x-8,p.y-11,16,12)
        tag('Butin',p.x,p.y-20,'#ffe09b');hitBoxes.push({kind:'loot',item:a.item,l:p.x-18,r:p.x+18,t:p.y-34,b:p.y+10})
      }else if(a.kind==='npc'){
        person(p,{name:a.name,role:'npc',color:'#fff2ab'});hitBoxes.push({kind:'npc',x:a.x,y:a.y,l:p.x-24,r:p.x+24,t:p.y-75,b:p.y+7})
      }else person(p,{name:athleteName||'Toi',role:classKey||'warrior',dir:player.face,step:route.length?Math.floor(now/110)%4:0,moving:route.length>0,action:now<player.attackUntil?'attack':'idle'})
    }
    for(const e of effects){
      const age=now-e.at;if(age>950)continue
      const a=displayPosition(e.x,e.y,cx,cy), b=displayPosition(e.tx,e.ty,cx,cy)
      ctx.save();ctx.globalAlpha=Math.max(0,1-age/950)
      if(e.kind==='damage'){ctx.font='900 17px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#27343b';ctx.strokeText(e.value,a.x,a.y-58-age*.045);ctx.fillStyle=e.color;ctx.fillText(e.value,a.x,a.y-58-age*.045)}
      else {const t=Math.min(1,age/280);ctx.strokeStyle=e.color;ctx.lineWidth=e.kind==='spell'?5:3;ctx.beginPath();ctx.moveTo(a.x+(b.x-a.x)*Math.max(0,t-.25),a.y-32+(b.y-a.y)*Math.max(0,t-.25));ctx.lineTo(a.x+(b.x-a.x)*t,a.y-32+(b.y-a.y)*t);ctx.stroke();ctx.beginPath();ctx.arc(b.x,b.y-19,8+age*.025,0,Math.PI*2);ctx.stroke()}
      ctx.restore()
    }
    const fog=ctx.createLinearGradient(0,h*.62,0,h)
    fog.addColorStop(0,'rgba(15,31,31,0)');fog.addColorStop(1,'rgba(15,31,31,.18)')
    ctx.fillStyle=fog;ctx.fillRect(0,h*.62,w,h*.38)
  }
  function tick(now) {
    if(!active)return
    if(!host.isConnected){dispose();return}
    const dt=Math.min(.05,(now-(last||now))/1000);last=now
    if(route.length) {
      if(!from){from={x:player.x,y:player.y};progress=0}
      const to=route[0]
      player.face=worldHeading(to.x-from.x,to.y-from.y)
      progress+=dt*4.8/Math.max(1,Math.hypot(to.x-from.x,to.y-from.y))
      const t=Math.min(1,progress)
      player.drawX=from.x+(to.x-from.x)*t;player.drawY=from.y+(to.y-from.y)*t
      if(t>=1){
        player.x=to.x;player.y=to.y;player.drawX=to.x;player.drawY=to.y
        route.shift();from=null
        if(now>nextSave){nextSave=now+1800;writeSave(athleteSlug,player)}
      }
    } else { player.drawX=player.x;player.drawY=player.y }
    if(target && !route.length) {
      const npc=npcs.find(n=>n.id===target.id)
      const mob=creatures.find(c=>c.id===target.id&&c.hp>0)
      if(target.type==='portal'&&distance(player,target.portal)<=1.2){changeRegion(target.portal.to,target.portal.arrival)}
      else if(target.type==='loot'){if(collect(target.item))target=null;else if(!loot.includes(target.item))target=null}
      else if(npc&&distance(player,npc)<=1.5){speak(npc);target=null}
      else if(mob){if(distance(player,mob)>(pendingSkill?skill.range:attackRange()))approach(mob,pendingSkill?skill.range:attackRange());else if(pendingSkill||now-attackAt>780)attack(now,pendingSkill)}
    }
    for(const mob of creatures) {
      if(mob.hp===0&&now>=mob.downUntil){mob.hp=mob.maxHp;mob.hitAt=0;mob.attackAt=now;mob.x=mob.homeX;mob.y=mob.homeY;mob.drawX=mob.x;mob.drawY=mob.y;mob.move=null}
      if(mob.hp>0){
        if(mob.move){const t=Math.min(1,(now-mob.move.at)/440);mob.drawX=mob.move.x+(mob.x-mob.move.x)*t;mob.drawY=mob.move.y+(mob.y-mob.move.y)*t;if(t===1)mob.move=null}
        else if(now-mob.moveAt>1700&&distance(player,mob)>1.7){
          mob.moveAt=now+Math.random()*1300
          let dest=null
          if((mob.hitAt&&now-mob.hitAt<10000)||((mob.kind||mob.id)==='wolf'&&distance(player,mob)<4)||mob.boss&&distance(player,mob)<5)dest=pathTo(mob,{x:player.x,y:player.y})[0]
          else {const dx=Math.floor(Math.random()*3)-1,dy=Math.floor(Math.random()*3)-1;const x=mob.x+dx,y=mob.y+dy;if(walkable(x,y)&&(!dx||!dy||walkable(mob.x+dx,mob.y)&&walkable(mob.x,mob.y+dy))&&distance({x,y},{x:mob.homeX,y:mob.homeY})<3)dest={x,y}}
          if(dest&&distance(dest,worldRegion(player.region).spawn)>3.5&&!(dest.x===player.x&&dest.y===player.y)){mob.move={x:mob.x,y:mob.y,at:now};mob.x=dest.x;mob.y=dest.y}
        }
      }
      if(mob.hp>0&&distance(player,mob)<1.65&&now-mob.attackAt>2100){
        mob.attackAt=now
        const damage=mob.damage??(mob.id==='golem'?15:mob.id==='wolf'?12:8)
        player.hp=Math.max(0,player.hp-damage)
        addEffect('damage',player.drawX,player.drawY,'−'+damage,'#ff9a91',now)
        host.querySelector('[data-world-hp]').textContent=player.hp+' / '+player.maxHp
        if(player.hp===0){
          player.hp=player.maxHp;player.sp=player.maxSp;changeRegion('town',WORLD_SPAWN)
          host.querySelector('[data-world-hp]').textContent=player.hp+' / '+player.maxHp
          writeSave(athleteSlug,player)
          announce('Tu es revenu au village pour te soigner. Aucun objet perdu.');break
        }
      }
    }
    if(player.region==='town'&&distance(player,WORLD_SPAWN)<3&&now-lastRegen>1400&&player.hp<player.maxHp){
      lastRegen=now;player.hp=Math.min(player.maxHp,player.hp+6)
      host.querySelector('[data-world-hp]').textContent=player.hp+' / '+player.maxHp
    }
    if(now-lastSp>1100){lastSp=now;player.sp=Math.min(player.maxSp,player.sp+2)}
    while(effects.length&&now-effects[0].at>1000)effects.shift()
    for(let i=loot.length-1;i>=0;i--)if(now-loot[i].at>120000)loot.splice(i,1)
    if(now-lastHud>150){lastHud=now;updateHud(now);drawMinimap()}
    if(now>noticeTimer)dialog.classList.remove('visible')
    paint(now)
    frame=requestAnimationFrame(tick)
  }
  function onKey(ev) {
    if(!host.contains(document.activeElement)||document.activeElement?.matches('input,select,textarea'))return
    const dirs={ArrowUp:[-1,-1],ArrowDown:[1,1],ArrowLeft:[-1,1],ArrowRight:[1,-1]}
    if(dirs[ev.key]){ev.preventDefault();const [dx,dy]=dirs[ev.key];target=null;routeTo({x:player.x+dx,y:player.y+dy})}
    if(ev.code==='Space'){ev.preventDefault();attack(performance.now())}
    if(ev.key==='1'){ev.preventDefault();attack(performance.now(),true)}
    if(ev.key==='2'){ev.preventDefault();ui('[data-world-potion]').click()}
    if(ev.key==='3'){ev.preventDefault();ui('[data-world-home]').click()}
  }
  canvas.addEventListener('pointerdown',onPointer)
  host.addEventListener('click',onControl)
  document.addEventListener('keydown',onKey)
  frame=requestAnimationFrame(tick)
  announce(player.region==='town'?initial.name+' : Approche-toi pour recevoir ta première quête.':'Explore '+worldRegion(player.region).title+' !')
  updateHud(performance.now());drawMinimap()
  function dispose() {
    if(!active)return
    active=false;cancelAnimationFrame(frame)
    writeSave(athleteSlug,player)
    canvas.removeEventListener('pointerdown',onPointer)
    host.removeEventListener('click',onControl)
    document.removeEventListener('keydown',onKey)
  }
  return dispose
}
