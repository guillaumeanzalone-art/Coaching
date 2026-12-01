import {tickRegionalEvent,eventVictory,regionalEventView,eventTime} from './rpg-world-events.js'
import {companions,tame,summonPet,mountPet,petVictory,followPet,PETS} from './rpg-world-companions.js'
import {refineGear,socketGem} from './rpg-world-refinement.js'
import {DODGE,dodgePath,dodgePosition,comboImpact,ELEMENTS,elementalImpact,elementalDefense,bossPhase} from './rpg-world-advanced-combat.js'
import {criticalChance,impactRecovery} from './rpg-world-career-mastery.js'
import {restoreGroundLoot,worldHitAt} from './rpg-world-stability.js'
import {guildHtml,bindGuild} from './rpg-world-guild.js'
import {isDungeon,beginDungeon,enterDungeonRoom,dungeonPortals,canEnterDungeon,clearDungeonRoom,leaveDungeon,dungeonObjective} from './rpg-world-dungeon.js'
import {createWorldAudio,bindWorldAudio} from './rpg-world-audio.js'
import {regionLighting,drawFireflies} from './rpg-world-daylight.js'
import {lootLabel,pickupFeedback,activePickups,drawLootFeedback} from './rpg-world-loot-fx.js'
import {localMapHtml,createLocalMap} from './rpg-world-local-map.js'
import {appendCombatEffect,drawCombatEffects} from './rpg-world-combat-fx.js'
import {worldStatusHtml,worldRightHudHtml,createWorldHud} from './rpg-world-hud.js'
import {worldMenuHtml,createWorldMenu} from './rpg-world-menu.js'
import {movementStick,moveOnGrid,createMovementStick} from './rpg-world-movement-stick.js'
import {normalizeShortcuts,setShortcut,shortcutAbility,shortcutRemaining,potionCount} from './rpg-world-shortcuts.js'
import {shortcutHtml,createShortcutUI} from './rpg-world-shortcut-ui.js'
import {PRAIRIE_WIDTH,PRAIRIE_HEIGHT,PRAIRIE_TREES,PRAIRIE_ROCKS,PRAIRIE_HILL_CELLS,MAIN_ROAD,SIDE_ROADS,prairieBlocked,prairieSafe,prairieSurface,PRAIRIE_MARKS} from './rpg-world-prairie.js'
import {facingVector,meleeTarget,projectileContact,wallDistance,validAttackKey,joystickAim} from './rpg-world-directional-combat.js'
import {initialCareer,evolveCareer,careerFor} from './rpg-world-careers.js'
import {worldSafeArrival,featureAt} from './rpg-world-geography.js'
import {monsterRank,healthDisplay,RANK_LABELS} from './rpg-world-monster-hud.js'
/**
 * GA World: standalone, original isometric exploration prototype.
 * This client-only zone deliberately never mutates Supabase RPG / coaching data.
 * Inspired by the readability of classic 2D MMORPGs, not by proprietary game assets.
 */
import { drawWorldActor, worldHeading, worldSkill, worldLevel, worldLevelThreshold } from './rpg-world-actors.js'
import { REGION_MAPS, worldRegion, regionBlocks, worldPortalAt, regionDifficulty } from './rpg-world-zones.js'
import { createWorld3D, mobPortrait } from './rpg-world-3d.js'
import { ITEMS, DROP_TABLES, rollDrops } from './rpg-world-items.js'
import { migrateProgress, chooseClass, syncPoints, statsFor, movementSpeed, physicalDefense, selectedSkill, damageFor, equip, unequip, unlockNode, assignSkill, victory, collectDrop, sellItem, addItem } from './rpg-world-progression.js'
import {TOWN_TREES} from './rpg-world-town-art.js'
import {questView} from './rpg-world-quests.js'
import { createProgressUI } from './rpg-world-progression-ui.js'
import { ecologyFor, enterMap, tickPopulation, spawnActor, removeActor, bossWaves, resetBossCombat } from './rpg-world-ecology.js'
import { PLOTS, farmFor, plant, water, harvest, craft } from './rpg-world-crafting.js'

export const WORLD_WIDTH = 23
export const WORLD_HEIGHT = 19
export const WORLD_SPAWN = Object.freeze({ x: 11, y: 11 })

const trees=[...TOWN_TREES,...PRAIRIE_TREES]
const blocked=new Set(['7,5','8,5','9,5','7,6','8,6','9,6','15,6','16,6','15,7','16,7','14,8','11,10','12,10',...trees.map(([x,z])=>x+','+z)])
const cottages = [{x:7,y:5,w:3,h:2}, {x:15,y:6,w:2,h:2}]
export const WORLD_NPCS = Object.freeze([
  { id: 'guide', x: 12, y: 7, name: 'Maëlle', job: 'Guide du village', lines: ['Bienvenue à Valebrume ! Explore les chemins et découvre les créatures.', 'Tes vraies statistiques restent dans le RPG Team GA. Cette zone est une bêta indépendante.'] },
  { id: 'forge', x: 17, y: 9, name: 'Borin', job: 'Maître forgeron', lines: ['Apporte tes matériaux et les récoltes de ta ferme !'] },
  { id: 'merchant', x: 9, y: 12, name: 'Elya', job: 'Marchande', lines: ['Les objets du RPG officiel sont conservés dans ton inventaire.', 'Ici tu peux te promener et tester le combat sans dépenser une pièce.'] },
])
export const WORLD_CREATURES = Object.freeze([
  { id: 'slime', x: 9, y: 10, name: 'Mousselet', color: '#69d7a8', maxHp: 42 },
  { id: 'wolf', x: 17, y: 5, name: 'Louvebrume', color: '#adabf2', maxHp: 58 },
  { id: 'golem', x: 17, y: 14, name: 'Roclin', color: '#e0af78', maxHp: 74 },
])
const key = (x, y) => x + ',' + y
export const worldDimensions=region=>({width:worldRegion(region).width||WORLD_WIDTH,height:worldRegion(region).height||WORLD_HEIGHT})
for(let y=1;y<PRAIRIE_HEIGHT-1;y++)for(let x=275;x<=290;x++)if(prairieBlocked(x,y))blocked.add(key(x,y))
for(const [x,y] of [...PRAIRIE_ROCKS,...PRAIRIE_HILL_CELLS])blocked.add(key(x,y))
const regionCollision = new Map(Object.keys(REGION_MAPS).map(id=>[id,id==='town'?blocked:regionBlocks(id)]))
export function isWorldWalkable(x, y, region='town') {
  const {width,height}=worldDimensions(region)
  return Number.isInteger(x) && Number.isInteger(y) &&
    x > 0 && y > 0 && x < width - 1 && y < height - 1 &&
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
  const {width,height}=worldDimensions(region)
  const push=n=>{let i=open.length;open.push(n);while(i){const p=(i-1)>>1;if(open[p].f<=n.f)break;open[i]=open[p];i=p}open[i]=n}
  const pop=()=>{const n=open[0],tail=open.pop();if(open.length){let i=0;while(i*2+1<open.length){let j=i*2+1;if(j+1<open.length&&open[j+1].f<open[j].f)j++;if(open[j].f>=tail.f)break;open[i]=open[j];i=j}open[i]=tail}return n}
  let loops = 0
  while (open.length && loops++ < width * height * 5) {
    const node = pop(), nodeKey = key(node.x, node.y)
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
      push({x:nx,y:ny,g,f:g+Math.max(ax,ay)+(Math.SQRT2-1)*Math.min(ax,ay)})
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
    const region=Object.hasOwn(REGION_MAPS,value?.region)?value.region:'town'
    if (value && typeof value==='object') {
      const nonnegative=v=>Math.max(0,Math.min(999999,Number(v)||0))
      const pos=isWorldWalkable(value.x,value.y,region)?value:worldRegion(region).spawn
      return {...value,region,x:pos.x,y:pos.y,kills:nonnegative(value.kills),xp:nonnegative(value.xp),coins:nonnegative(value.coins),potions:Math.min(99,nonnegative(value.potions??3)),quest:Math.min(2,nonnegative(value.quest)),questStart:nonnegative(value.questStart)}
    }
  } catch {}
  return { ...WORLD_SPAWN, region:'town',kills:0,xp:0,coins:0,potions:3,quest:0,questStart:0,fresh:true }
}
function writeSave(slug, player) {
  try {
    const old=JSON.parse(localStorage.getItem(worldStorageKey(slug))||'{}')
    localStorage.setItem(worldStorageKey(slug),JSON.stringify({...old,region:player.region,x:player.x,y:player.y,kills:player.kills,xp:player.xp,coins:player.coins,potions:player.potions,quest:player.quest,questStart:player.questStart,hp:player.hp,sp:player.sp,valebrume:player.valebrume}));return true
  } catch {return false}
}
function clamp(v,min,max) { return Math.max(min,Math.min(max,v)) }
function distance(a,b) { return Math.hypot(a.x-b.x,a.y-b.y) }

/** Mount the live world into a dedicated tab; return a full event/RAF cleanup. */
export function mountRpgWorld(host, {athleteSlug='', athleteName='', classKey='',onFrame,clock=Date.now,spawnRng=Math.random,craftRng,guildRpc,presence,attackKey='a'}={}) {
  if (!host || typeof document === 'undefined') return () => {}
  attackKey=validAttackKey(attackKey)
  const save = readSave(athleteSlug)
  const p=migrateProgress(save),initialStats=statsFor(p)
  classKey=p.classId||'warrior'
  const player = {...save,valebrume:p,drawX:save.x,drawY:save.y,hp:Math.min(p.classConfirmed?initialStats.hp:Math.max(initialStats.hp,Number(save.hp)||0),Math.max(1,Number(save.hp??initialStats.hp))),maxHp:initialStats.hp,sp:Math.min(initialStats.sp,Math.max(0,Number(save.sp??initialStats.sp))),maxSp:initialStats.sp,face:0,aim:facingVector(0),attackUntil:0,attackStarted:0,walkDistance:0}
  farmFor(p)
  if(p.classConfirmed)normalizeShortcuts(p)
  let skill=selectedSkill(p),progressUI,shortcutUI,worldMenu,localMap,audioUI,guildUI,lastFarmTick=0,guard=null
  const effects=[], deaths=[],projectiles=[],pickups=[]
  let loot=[]
  const reducedCombatMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const audio=createWorldAudio({storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},slug:athleteSlug})
  let combatTarget=null,combatTargetUntil=0,lastFootstep=0,petPosition=null
  const refreshStats=()=>{const stats=statsFor(p);classKey=p.classId||'warrior';if(p.classConfirmed)normalizeShortcuts(p);skill=selectedSkill(p);player.maxHp=stats.hp;player.maxSp=stats.sp;player.hp=Math.min(player.hp,stats.hp);player.sp=Math.min(player.sp,stats.sp);return stats}
  function saveProgress(){syncPoints(p,player.xp);writeSave(athleteSlug,player);progressUI?.refresh()}
  function transaction(fn){const snapshot=structuredClone({farm:p.farm,bag:p.bag,nextId:p.nextId,lastForge:p.lastForge,companions:p.companions}),gold=player.coins;const result=fn();if(!result)return false;if(!writeSave(athleteSlug,player)){Object.assign(p,snapshot);player.coins=gold;announce('Sauvegarde indisponible : opération annulée.');return false}updateHud(performance.now());return result}
  let aiming=null,moveStick=null,stickWalking=false,stickDirection=null,areaNoticeUntil=0,stickPortalArrival=null
  let skillAt=-10000, lastSp=0, lastHud=0, hitBoxes=[], pendingHit=null
  let dodge=null,dodgeAt=-10000,attackSequence=0,combo=null;const elemental=new Map()
  const ecology=ecologyFor(p),templates=id=>id==='town'?WORLD_CREATURES:worldRegion(id).creatures||[]
  let map=enterMap(ecology,player.region,clock(),templates(player.region)),creatures=map.actors
  if(isDungeon(player.region))enterDungeonRoom(p,ecology,player.region,map,spawnActor)
  loot=restoreGroundLoot(map,(x,y)=>isWorldWalkable(x,y,player.region),ITEMS,DROP_TABLES,performance.now())
  const activePortals=()=>dungeonPortals(p,player.region,worldRegion(player.region).portals)
  const activePortalAt=(x,y)=>activePortals().find(portal=>portal.x===x&&portal.y===y)
  let npcs=player.region==='town'?WORLD_NPCS:worldRegion(player.region).npcs||[]
  const announcements=[]
  let lastPopulation=-1000
  function population(emit){const now=clock(),changed=tickPopulation(ecology,player.region,map,now,{templates:templates(player.region),walkable:(x,y)=>isWorldWalkable(x,y,player.region),portals:worldRegion(player.region).portals,player:{x:player.drawX,y:player.drawY},npcs:[...npcs,{x:player.x,y:player.y}],rng:spawnRng,announce:emit});const event=p.classConfirmed&&tickRegionalEvent(ecology,player.region,map,now,{templates:templates(player.region),walkable:(x,y)=>isWorldWalkable(x,y,player.region)&&!worldSafeArrival(player.region,{x,y},worldRegion(player.region).portals),portals:worldRegion(player.region).portals,player:{x:player.drawX,y:player.drawY},npcs,announce:emit});if(event)progressUI?.refresh();return changed||event}
  population(message=>announcements.push(message))
  const walkable=(x,y)=>isWorldWalkable(x,y,player.region)
  const pathTo=(a,b)=>findWorldPath(a,b,player.region)
  function changeRegion(id,arrival,keepStick=false){
    if(!REGION_MAPS[id]||!canEnterDungeon(p,player.region,id))return
    if(!isDungeon(player.region)&&isDungeon(id))beginDungeon(p,ecology)
    else if(isDungeon(player.region)&&!isDungeon(id))leaveDungeon(p,ecology)
    cancelAim();if(!keepStick)moveStick?.cancel();stickPortalArrival=keepStick?{...arrival}:null;player.region=id;player.x=arrival.x;player.y=arrival.y;player.drawX=arrival.x;player.drawY=arrival.y
    route=[];from=null;target=null;destination=null;pendingHit=null;combatTarget=null;combatTargetUntil=0;projectiles.length=0;player.attackUntil=0;effects.length=0;pickups.length=0;deaths.length=0;hitBoxes=[];guard=null;dodge=null;combo=null;elemental.clear()
    map=enterMap(ecology,id,clock(),templates(id));if(isDungeon(id))enterDungeonRoom(p,ecology,id,map,spawnActor);creatures=map.actors;loot=restoreGroundLoot(map,(x,y)=>isWorldWalkable(x,y,id),ITEMS,DROP_TABLES,performance.now());npcs=id==='town'?WORLD_NPCS:worldRegion(id).npcs||[]
    population(announce)
    if(id==='farm')progressUI?.show('farm');else progressUI?.refresh()
    updateArea();showAreaNotice();updateHud(performance.now());drawMinimap();writeSave(athleteSlug,player)
    audio.play('portal');announce('Carte : '+worldRegion(id).displayName+' · '+regionDifficulty(worldRegion(id)))
  }
  const initial = WORLD_NPCS[0]
  let route=[], progress=0, from=null, target=null, frame=0, active=true, last=0
  let noticeTimer=0, attackAt=-10000, nextSave=0, lastRegen=0
  let destination=null
  host.innerHTML = '<section class="ga-world" aria-label="Exploration RPG">'
    + '<div class="ga-world-heading"><div><span class="ga-world-kicker">TEAM GA · MONDE OUVERT</span><h2>Les terres de Valebrume</h2><small>Explore · rencontre · combats en temps réel</small></div><span class="ga-world-beta">BÊTA JOUABLE</span></div>'
    + '<div class="ga-world-stage"><canvas data-world-canvas aria-label="Village 3D interactif. Touchez le sol pour marcher." tabindex="0"></canvas><canvas class="ga-world-overlay" data-world-overlay aria-hidden="true"></canvas><div class="ga-world-hud" data-world-hud>'
    + worldStatusHtml() + worldRightHudHtml(attackKey)
    + '<div class="ga-world-bubble" data-world-dialog><span data-world-dialog-text role="status"></span><button type="button" data-world-dialog-close aria-label="Fermer le dialogue">×</button></div>'
    + '<div class="ga-world-area-notice" data-world-area-notice role="status" hidden></div><button type="button" class="ga-world-move-stick" data-world-move-stick aria-label="Joystick de déplacement"><span class="ga-world-move-ring" aria-hidden="true"></span><span data-move-knob aria-hidden="true"></span></button>'
    + '<button type="button" class="ga-world-manual-attack ga-world-aim-stick" data-world-aim aria-label="Joystick de visée : glisser pour orienter, relâcher pour attaquer"><span class="ga-world-aim-ring" aria-hidden="true"></span><span class="ga-world-aim-knob" aria-hidden="true">A</span><span class="ga-world-aim-caption">Visée</span></button>'+shortcutHtml()+'<button type="button" class="vb-dodge" data-world-dodge aria-label="Esquive (E)"><span aria-hidden="true">↗</span><small>Esquive</small></button><button type="button" class="vb-nearby-loot" data-world-collect-nearby hidden>Ramasser</button><div class="ga-world-target" data-world-target hidden></div>'+worldMenuHtml({guild:!!guildRpc,companions:true}) +(guildRpc?guildHtml():'')+localMapHtml()+'<section class="vb-panel" data-vb-panel hidden></section><div data-vb-choice hidden></div></div></div>'
    + '<p class="ga-world-disclaimer">Exploration expérimentale sauvegardée sur cet appareil uniquement. Aucun effet sur les XP, coffres, équipements ou programmes sportifs officiels.</p></section>'
  const canvas=host.querySelector('[data-world-canvas]'),overlay=host.querySelector('[data-world-overlay]'),ctx=overlay.getContext('2d')
  let scene
  try{scene=createWorld3D(canvas,{drawActor:drawWorldActor,trees,cottages,regionTrees:id=>worldRegion(id).trees||[]})}catch(error){host.querySelector('.ga-world-stage').textContent='Impossible de démarrer Valebrume 3D : '+error.message;return ()=>{}}
  if(!ctx){scene.dispose();return ()=>{}}
  const dialog=host.querySelector('[data-world-dialog]')
  const hud=createWorldHud(host,{focusGame:()=>canvas.focus({preventScroll:true})})
  host.querySelector('[data-world-name]').textContent=athleteName || 'Explorateur'
  const ui=sel=>host.querySelector(sel)
  localMap=createLocalMap(host,{storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},slug:athleteSlug,read:()=>({player,...worldDimensions(player.region),title:worldRegion(player.region).displayName,npcs,portals:activePortals(),creatures,landmarks:player.region==='town'?PRAIRIE_MARKS.filter(m=>m.id!=='king'):[],quest:questView(player).marker}),background:mapBackground,canOpen:()=>p.classConfirmed&&!progressUI?.isOpen()&&!shortcutUI?.isOpen(),onOpen:()=>{guildUI?.close();audioUI?.close();worldMenu?.close();hud.close();cancelAim();moveStick?.cancel();stopMovement()},focusGame:()=>canvas.focus({preventScroll:true})})
  audioUI=bindWorldAudio(host,audio,{focusGame:()=>canvas.focus({preventScroll:true}),onOpen:()=>{guildUI?.close();localMap.close();worldMenu?.close();hud.close();progressUI?.close(false);shortcutUI?.close(false);cancelAim();moveStick?.cancel();stopMovement()}})
  if(guildRpc)guildUI=bindGuild(host,{rpc:guildRpc,slug:athleteSlug,focusGame:()=>canvas.focus({preventScroll:true}),onOpen:()=>{worldMenu?.close();localMap.close();audioUI.close();hud.close();progressUI?.close(false);shortcutUI?.close(false);cancelAim();moveStick?.cancel();stopMovement()}})
  const commit=()=>{refreshStats();updateHud(performance.now());saveProgress()}
  progressUI=createProgressUI(host,{p,player,portrait:mobPortrait,clock,actions:{companion:(action,id)=>{if(!p.classConfirmed)return false;const result=transaction(()=>action==='tame'?tame(p,id):action==='summon'?summonPet(p,id):action==='mount'?mountPet(p,true):action==='dismount'?mountPet(p,false):false);if(result){petPosition=null;refreshStats();updateHud(performance.now())}return result},usePotion:()=>usePotion(),pinQuest:()=>{p.questPinned=p.questPinned===false;commit()},nearForge:()=>player.region==='town'&&distance(player,WORLD_NPCS.find(n=>n.id==='forge'))<=1.5,farm:(action,index,crop)=>{if(player.region!=='farm')return false;const result=transaction(()=>action==='plant'?plant(p,index,crop,clock()):action==='water'?water(p,index,clock()):harvest(p,index,clock()));if(result&&action==='harvest')announce('Récolte : +'+result.xp+' XP Paysan · '+ITEMS[result.id].name+' ×'+result.quantity);return result},improve:(uid,expected,gem,previous)=>{if(player.region!=='town'||distance(player,WORLD_NPCS.find(n=>n.id==='forge'))>1.5)return false;const result=transaction(()=>{const r=gem?socketGem(p,player.coins,uid,gem,previous):refineGear(p,player.coins,uid,expected);if(r)player.coins=r.coins;return r});if(result){refreshStats();updateHud(performance.now());announce(gem?'Borin : Gemme sertie.':'Borin : Renforcement +'+result.rank+' réussi.');}return result},craft:id=>{if(player.region!=='town'||distance(player,WORLD_NPCS.find(n=>n.id==='forge'))>1.5)return false;const result=transaction(()=>{const r=craft(p,player.coins,id,craftRng);if(r)player.coins=r.coins;return r});if(result)announce('Borin : Fabrication enregistrée dans ton sac.');return result},choose:id=>{if(!initialCareer(p,id,chooseClass))return false;refreshStats();if(p.fresh){player.hp=player.maxHp;player.sp=player.maxSp;delete p.fresh}lastRegen=lastSp=performance.now();commit();canvas.focus({preventScroll:true});return true},evolve:id=>{if(!evolveCareer(p,id,worldLevel(player.xp),chooseClass))return false;commit();announce('Nouvelle voie : '+careerFor(p).name);return true},equip:uid=>{if(equip(p,uid))commit()},unequip:slot=>{if(unequip(p,slot))commit()},unlock:id=>{if(unlockNode(p,id))commit()},assign:id=>{if(assignSkill(p,id)&&setShortcut(p,'skills',0,id))commit()},sell:key=>{const merchant=npcs.find(n=>n.id==='merchant');if(!merchant||distance(player,merchant)>1.5)return;const gold=sellItem(p,key);if(gold){player.coins+=gold;announce('Elya : Objet vendu pour '+gold+' or.');commit()}}}})
  shortcutUI=createShortcutUI(host,{p,player,blocked:()=>!p.classConfirmed||!!guildUI?.isOpen()||!!audioUI?.isOpen()||!!localMap?.isOpen()||!!progressUI?.isOpen(),onSave:commit,focus:()=>canvas.focus({preventScroll:true}),skillAt:()=>skillAt,onUse:(kind,id)=>{
    if(kind==='skills'){const ability=shortcutAbility(p,id);return ability?attack(performance.now(),true,ability):'Compétence indisponible.'}
    if(id==='potion'){if(!potionCount(p,player))return 'Aucune potion de soin.';if(player.hp>=player.maxHp)return 'PV déjà au maximum.';refillPotions();usePotion();return}
    return 'Objet indisponible.'
  }})
  saveProgress()
  function updateArea(){const zone=worldRegion(player.region);ui('[data-world-region]').textContent=zone.displayName||zone.title;ui('[data-world-region-subtitle]').textContent=regionDifficulty(zone)}
  function showAreaNotice(){const el=ui('[data-world-area-notice]'),z=worldRegion(player.region);el.textContent=z.displayName+' · '+regionDifficulty(z);el.hidden=false;areaNoticeUntil=performance.now()+3000}
  updateArea();showAreaNotice()
  function updateHud(now=0){
    hud.update(player,p,classKey)
    const light=regionLighting(player.region,clock()),time=ui('[data-vb-world-time]');time.textContent=(light.phase==='Nuit'?'☾ ':light.phase==='Jour'?'☀ ':'◐ ')+light.label+' · '+light.phase;time.title='Heure de Valebrume (24 minutes réelles par journée)';time.dataset.phase=light.phase
    syncPoints(p,player.xp)
    shortcutUI?.update(now)
    const evade=ui('[data-world-dodge]'),remaining=Math.max(0,DODGE.cooldown-(now-dodgeAt));evade.disabled=!p.classConfirmed||!!dodge||!!pendingHit||now<player.attackUntil||remaining>0||player.sp<DODGE.cost;evade.querySelector('small').textContent=remaining?Math.ceil(remaining/1000)+' s':'Esquive';evade.title='Esquive · 10 PM · E'
    const nearby=nearbyLoot(),take=ui('[data-world-collect-nearby]');take.hidden=!nearby||!p.classConfirmed;take.disabled=now<player.attackUntil;take.textContent=nearby?'Ramasser · '+((nearby.items?.length||0)+(nearby.coins?1:0)):'Ramasser'
    const quest=ui('[data-world-quest]')
    const q=questView(player),dungeon=dungeonObjective(p,player.region,creatures),event=regionalEventView(player.region,map,clock()),invasion=event?.status==='active';quest.hidden=!invasion&&!dungeon&&(p.questPinned===false||q.completed);quest.textContent=invasion?'⚑ '+event.killed+'/'+event.total+' · '+eventTime(event.seconds):dungeon||q.objective;quest.title=invasion?event.name+' · '+quest.textContent:quest.textContent
    const mob=creatures.find(c=>c.id===combatTarget&&c.hp>0&&now<combatTargetUntil),panel=ui('[data-world-target]')
    panel.hidden=!mob
    if(mob){const mark=elemental.get(mob.id),phase=bossPhase(mob);panel.textContent=mob.name+' · '+mob.hp+'/'+mob.maxHp+' PV'+(mark?.until>now?' · '+ELEMENTS[mark.element].name:'')+(phase?.enraged?' · Enragé':'')+(combo?.target===mob.id&&now-combo.at<=2400&&combo.count>1?' · Combo ×'+combo.count:'')}
  }
  function speak(npc){
    if(npc.id==='guide'){
      if(player.quest===0){player.quest=1;player.questStart=player.kills;announce('Maëlle : Vaincs trois créatures et reviens me voir. Récompense : 100 XP, 40 or et 3 potions.')}
      else if(player.quest===1&&player.kills-player.questStart>=3){player.quest=2;player.xp+=100;player.coins+=40;player.potions=Math.min(99,player.potions+3);announce('Maëlle : Bravo ! Tu es désormais garde de Valebrume.')}
      else if(player.quest===1)announce('Maëlle : Il reste '+Math.max(0,3-(player.kills-player.questStart))+' créature(s) à vaincre.')
      else announce('Maëlle : Merci, garde de Valebrume !')
    }else if(npc.id==='forge'){progressUI?.show('forge');announce('Borin : Choisis une recette et apporte les composants.');}
    else if(npc.id==='merchant'){progressUI?.merchant(true);if(player.coins>=15&&player.potions<99){player.coins-=15;player.potions++;announce('Elya : Une potion achetée pour 15 or.')}else announce('Elya : Ouvre ton inventaire pour vendre des objets.')}
    else if(npc.id==='keeper')announce('Veilleur : Le Sanctuaire d’Arkane est au sud (11,17). Trois salles, un Archonte et un sceau exclusif à la première victoire.')
    else announce(npc.name+' : '+npc.lines[0])
    saveProgress();updateHud(performance.now())
  }
  function announce(message) {
    hud.message(message)
    if(/Maëlle :|Elya :|Borin :|Zone découverte/.test(message)){dialog.querySelector('[data-world-dialog-text]').textContent=message;dialog.classList.add('visible');noticeTimer=performance.now()+2700}
  }
  function pickCell(clientX,clientY) {
    const rect=canvas.getBoundingClientRect(),p=scene.pick(clientX-rect.left,clientY-rect.top)
    if(!p)return null
    return {x:Math.round(p.x),y:Math.round(p.y)}
  }
  function routeTo(point) {
    if(dodge||performance.now()<player.attackUntil)return
    const current={x:player.x,y:player.y}
    let goal=point
    if (!walkable(goal.x,goal.y)) {
      const around=[[1,0],[0,1],[-1,0],[0,-1]]
        .map(([dx,dy])=>({x:goal.x+dx,y:goal.y+dy}))
        .filter(p=>walkable(p.x,p.y))
        .sort((a,b)=>distance(a,current)-distance(b,current))
      goal=around[0]
    }
    if (!goal) return
    const result=pathTo(current,goal)
    if (result.length) { route=result;from={x:player.drawX,y:player.drawY};if(from.x!==player.x||from.y!==player.y)route.unshift(current);progress=0;destination=goal }
  }
  function interact(x,y) {
    if(player.region==='farm'&&PLOTS.some(a=>a.x===x&&a.y===y)){progressUI?.show('farm');return true}
    const portal=activePortalAt(x,y)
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
      // Inspection only: no target lock, facing change, pursuit or attack.
      return true
    }
    return false
  }
  function attackRange(){return statsFor(p).range}
  function skillRange(ability=skill){return ability.range+statsFor(p).bonusRange}
  function addEffect(kind,x,y,value,color,now,tx=x,ty=y){
    appendCombatEffect(effects,{kind,x,y,value,color,at:now,tx,ty})
    const sound={slash:'sword',impact:'hit',critical:'critical',wall:'wall',release:classKey==='archer'?'arrow':'magic',heal:'heal',death:'death',earth:'magic'}[kind];if(sound)audio.play(sound)
  }
  function stopMovement(){
    const x=Math.round(player.drawX),y=Math.round(player.drawY)
    if(walkable(x,y)){player.x=x;player.y=y}
    route=[];from=null;progress=0;destination=null;target=null
  }
  function startDodge(now){
    if(aimBlocked()||worldMenu?.isOpen()||dodge||pendingHit||now<player.attackUntil||now-dodgeAt<DODGE.cooldown||player.sp<DODGE.cost)return
    const direction=moveStick?.direction()||player.aim,origin={x:player.drawX,y:player.drawY}
    const path=dodgePath(origin,direction,(x,y)=>walkable(x,y)&&(!activePortalAt(x,y)||(x===Math.round(origin.x)&&y===Math.round(origin.y))))
    if(!path.length||Math.hypot(path.at(-1).x-origin.x,path.at(-1).y-origin.y)<.2)return
    cancelAim();stopMovement();target=null;faceMovement(direction.x,direction.y);dodge={origin,path,start:now};dodgeAt=now;player.sp-=DODGE.cost
    addEffect('dash',origin.x,origin.y,'','#d4e5e9',now,path.at(-1).x,path.at(-1).y);updateHud(now);writeSave(athleteSlug,player)
  }
  const evading=now=>!!dodge&&now-dodge.start<DODGE.invulnerable
  function attack(now, special=false, ability=skill) {
    if(!p.classConfirmed||guildUI?.isOpen()||audioUI?.isOpen()||localMap?.isOpen()||progressUI?.isOpen()||shortcutUI?.isOpen())return 'Ferme le menu.'
    if(dodge||pendingHit||now<player.attackUntil||now-attackAt<statsFor(p).attackDelay)return 'Attaque en cours.'
    if(special&&shortcutRemaining(ability,now,skillAt)>0)return 'Compétence en recharge.'
    if(special&&player.sp<ability.cost)return 'PM insuffisants.'
    const dir={...player.aim},origin={x:player.drawX,y:player.drawY},range=special?skillRange(ability):attackRange()
    stopMovement()
    if(special){skillAt=now;player.sp-=ability.cost}
    attackAt=now;player.attackStarted=now;player.attackUntil=now+420
    pendingHit={id:++attackSequence,origin,dir,role:classKey,special,at:now+210,range,ability:special?{...ability}:null,hitsLeft:special?(ability.hits||1):1}
    updateHud(now)
  }
  function resolveHit(now){
    if(!pendingHit||now<pendingHit.at)return
    const hit=pendingHit;pendingHit=hit.hitsLeft>1?{...hit,hitsLeft:hit.hitsLeft-1,at:now+100}:null
    const {origin,dir,range,role,special,ability}=hit
    if(role==='warrior'){
      const mob=meleeTarget(origin,dir,range,creatures,walkable)
      const reach=Math.min(range,wallDistance(origin,dir,range,walkable))
      const end=mob?{x:mob.drawX,y:mob.drawY}:{x:origin.x+dir.x*reach,y:origin.y+dir.y*reach}
      addEffect('slash',origin.x,origin.y,'',special?ability.color:'#fff2bf',now,end.x,end.y)
      if(mob)applyHit(mob,hit,now)
    }else{
      projectiles.push({...hit,x:origin.x,y:origin.y,remaining:range,at:now,last:now})
      addEffect('release',origin.x,origin.y,'',ability?.color||(role==='archer'?'#f4e3b2':'#b8a7ff'),now)
    }
  }
  function advanceProjectiles(now){
    for(let i=0;i<projectiles.length;){
      const shot=projectiles[i],step=Math.min(shot.remaining,Math.max(0,now-shot.last)*.012)
      if(step<=0){i++;continue}
      const result=projectileContact(shot,shot.dir,step,creatures,walkable)
      shot.x+=shot.dir.x*result.distance;shot.y+=shot.dir.y*result.distance;shot.remaining-=result.distance;shot.last=now
      if(result.mob||result.blocked||shot.remaining<=1e-6){projectiles.splice(i,1);if(result.mob)applyHit(result.mob,shot,now);else if(result.blocked)addEffect('wall',shot.x,shot.y,'',shot.ability?.color||'#d7c6a5',now)}
      else i++
    }
  }
  function applyHit(mob,{id,special,ability},now){
    combatTarget=mob.id;combatTargetUntil=now+6500
    mob.hitAt=now
    const critical=Math.random()<criticalChance(p)
    const chain=comboImpact(combo,{id,kind:special?'skill':'basic',target:mob.id},now);combo=chain.state
    const reaction=elementalImpact(elemental.get(mob.id),ability?.element,now,!!(mob.boss||mob.eventBoss||mob.dungeonBoss));if(reaction.state)elemental.set(mob.id,reaction.state);else elemental.delete(mob.id)
    const dmg=Math.max(1,Math.round(damageFor(p,player.xp,ability,Math.random()*4-2,critical)*chain.multiplier*reaction.multiplier))
    if(chain.triggered)addEffect('damage',mob.drawX,mob.drawY,'COMBO ×'+combo.count,'#f3d48f',now)
    if(reaction.reaction)addEffect('damage',mob.drawX,mob.drawY,'RÉACTION','#c9a7ff',now)
    if(reaction.slow)mob.slowUntil=Math.max(mob.slowUntil||0,now+reaction.slow)
    if(ability?.guard){guard={value:ability.guard,until:now+ability.guardDuration};addEffect('damage',player.drawX,player.drawY,'+'+ability.guard+' DEF', '#b8d8ed',now)}
    if(ability?.root)mob.rootUntil=now+ability.root
    if(ability?.slow)mob.slowUntil=now+ability.slow
    player.hp=Math.min(player.maxHp,player.hp+statsFor(p).healOnHit)
    const recovery=impactRecovery(ability,player);player.hp+=recovery.heal;player.sp+=recovery.mana
    if(recovery.heal){addEffect('heal',player.drawX,player.drawY,'','#a0ffad',now);addEffect('damage',player.drawX,player.drawY,'+'+recovery.heal+' PV','#a0ffad',now)}
    if(recovery.mana)addEffect('damage',player.drawX,player.drawY,'+'+recovery.mana+' PM','#a6cfff',now)
    mob.hp=Math.max(0,mob.hp-dmg)
    addEffect('damage',mob.drawX,mob.drawY,critical?'CRIT '+dmg:String(dmg),critical?'#ffdd70':special?ability.color:'#fff4de',now)
    addEffect(critical?'critical':'impact',mob.drawX,mob.drawY,'',critical?'#ffdd70':special?ability.color:'#fff4de',now)
    announce(mob.name+' · '+dmg+' dégâts'+(critical?' critiques':'')+'.')
    if(mob.hp>0&&mob.species==='king'){const summons=bossWaves(ecology,map,mob,WORLD_CREATURES[0],{walkable,portals:worldRegion(player.region).portals,player,npcs,rng:spawnRng});if(summons.length)announce('Le Roi appelle '+summons.length+' Mousselets en renfort !')}
    if(!mob.hp){
      elemental.delete(mob.id);if(combo?.target===mob.id)combo=null;
      addEffect('death',mob.drawX,mob.drawY,'','#d8c99a',now)
      deaths.push({...mob,x:mob.drawX,y:mob.drawY,deathAt:now,cast:null,move:null});removeActor(map,player.region,mob,clock(),spawnRng)
      if(mob.dynamicEvent){const result=eventVictory(player.region,map,mob,clock());if(result?.finished){player.xp+=result.xp;player.coins+=result.coins;addItem(p,result.item);audio.play('rare');addEffect('damage',player.drawX,player.drawY,'INVASION REPOUSSÉE','#ffdb83',now);announce('Invasion repoussée ! +'+result.xp+' XP · +'+result.coins+' or · Insigne de défenseur.')}else if(result)announce('Invasion · '+result.killed+'/4 vaincus.')}
      else if(mob.dungeonActor){
        const result=clearDungeonRoom(p,player.region,map)
        if(result?.finished){player.xp+=result.xp;player.coins+=result.coins;if(result.item)addItem(p,result.item);syncPoints(p,player.xp);audio.play('rare');addEffect('damage',player.drawX,player.drawY,'VICTOIRE !','#ffdb83',now);announce('Sanctuaire d’Arkane terminé ! +'+result.xp+' XP · +'+result.coins+' or'+(result.item?' · '+ITEMS[result.item].name+' dans le sac.':''))}
        else if(result){audio.play('portal');announce('Salle libérée ! Le portail suivant est ouvert.')}
      }else if(!mob.summoned){player.kills++;player.xp+=mob.reward??(mob.species==='golem'?45:mob.species==='wolf'?30:20)
      const coins=mob.coins??(mob.species==='golem'?14:mob.species==='wolf'?9:5)
      victory(p,mob.species);if(petVictory(p)){refreshStats();announce('Ton familier gagne un niveau !')}syncPoints(p,player.xp)
      loot.push({x:mob.x,y:mob.y,coins,items:rollDrops(mob.species),monster:mob.species,at:now})
      addEffect('damage',mob.x,mob.y,'+ EXP','#a8eb8d',now)
      announce(mob.name+' vaincu ! Clique sur le butin au sol.')}else announce('Invocation dissipée · aucune récompense.')
      combatTarget=null;combatTargetUntil=0;saveProgress()
    }else writeSave(athleteSlug,player)
    updateHud(now)
  }
  function usePotion(){if(player.potions>0&&player.hp<player.maxHp){player.potions--;refillPotions();player.hp=Math.min(player.maxHp,player.hp+45);addEffect('heal',player.drawX,player.drawY,'','#a0ffad',performance.now());addEffect('damage',player.drawX,player.drawY,'+45 PV','#a0ffad',performance.now());saveProgress();updateHud(performance.now())}}
  function refillPotions(){const e=p.bag.find(x=>x.id==='potion'&&!x.uid);if(!e)return;const moved=Math.min(e.quantity,99-player.potions);player.potions+=moved;e.quantity-=moved;if(e.quantity<=0)p.bag.splice(p.bag.indexOf(e),1)}
  function nearbyLoot(){return loot.filter(l=>distance({x:player.drawX,y:player.drawY},l)<=1.6&&!scene.occluded(l.x,l.y,.5)).sort((a,b)=>distance(player,a)-distance(player,b))[0]}
  function collect(item){
    if(distance({x:player.drawX,y:player.drawY},item)>1.6){routeTo(item);return false}
    const i=loot.indexOf(item);if(i<0)return false
    const gold=item.coins||0;player.coins+=gold;item.coins=0
    const drop=item.items?.shift();let collected=false;if(drop){collected=collectDrop(p,item.monster,drop);if(drop.id==='potion')refillPotions()}
    pickupFeedback(pickups,item,collected?drop:null,gold,performance.now());if(collected||gold)audio.play(collected&&ITEMS[drop.id].rarity>=4?'rare':'pickup')
    if(!item.items?.length)loot.splice(i,1)
    announce('Butin récupéré : '+[gold?gold+' or':'',drop?ITEMS[drop.id].name+' ×'+drop.quantity:''].filter(Boolean).join(' · ')+(item.items?.length?' · Clique encore pour les autres objets.':''));saveProgress();updateHud(performance.now());return true
  }
  function onPointer(ev) {
    if(guildUI?.isOpen()||audioUI?.isOpen()||localMap?.isOpen()||progressUI?.isOpen()||worldMenu?.isOpen()||shortcutUI?.isOpen()||moveStick?.active())return
    if(!p.classConfirmed||ev.button!==0&&ev.pointerType!=='touch')return
    ev.preventDefault()
    canvas.focus({preventScroll:true})
    const rect=canvas.getBoundingClientRect(),x=ev.clientX-rect.left,y=ev.clientY-rect.top
    const hit=worldHitAt(hitBoxes,x,y)
    if(hit?.kind==='mob')return
    if(dodge||performance.now()<player.attackUntil)return
    if(hit&&hit.kind==='loot'){target={type:'loot',item:hit.item};if(collect(hit.item))target=null;return}
    const selected=hit?{x:hit.x,y:hit.y}:pickCell(ev.clientX,ev.clientY)
    if(!selected)return
    const item=loot.find(l=>l.x===selected.x&&l.y===selected.y)
    if(item&&!scene.occluded(item.x,item.y,.5)){target={type:'loot',item};if(collect(item))target=null;return}
    if(!interact(selected.x,selected.y)){target=null;routeTo(selected)}
  }
  moveStick=createMovementStick(ui('[data-world-move-stick]'),{onTake:()=>{stopMovement();canvas.focus({preventScroll:true})},onRelease:()=>{stickWalking=false;stickDirection=null;stickPortalArrival=null;stopMovement();writeSave(athleteSlug,player)},blocked:()=>!p.classConfirmed||!!guildUI?.isOpen()||!!audioUI?.isOpen()||!!localMap?.isOpen()||!!progressUI?.isOpen()||!!shortcutUI?.isOpen(),vector:o=>movementStick(o.x,o.y,o.radius||0,scene.project,scene.pick,{x:player.drawX,y:player.drawY})})
  const aimButton=ui('[data-world-aim]'),aimKnob=aimButton.querySelector('.ga-world-aim-knob')
  function faceMovement(dx,dy){const n=Math.hypot(dx,dy);if(n){player.face=worldHeading(dx,dy);player.aim={x:dx/n,y:dy/n}}}
  function aimBlocked(){return !p.classConfirmed||guildUI?.isOpen()||audioUI?.isOpen()||localMap?.isOpen()||progressUI?.isOpen()||shortcutUI?.isOpen()}
  function aimAt(ev){
    if(!aiming||aiming.id!==ev.pointerId||aimBlocked())return
    const dx=ev.clientX-aiming.cx,dy=ev.clientY-aiming.cy,n=Math.hypot(dx,dy),limit=aiming.radius,k=n>limit?limit/n:1
    aimKnob.style.transform='translate('+dx*k+'px,'+dy*k+'px)'
    const dir=joystickAim(dx,dy,{x:player.drawX,y:player.drawY},scene.project,scene.pick)
    if(dir&&performance.now()>=player.attackUntil){player.aim=dir;player.face=worldHeading(dir.x,dir.y)}
  }
  function cancelAim(){
    const old=aiming;aiming=null
    if(!old)return
    aimButton.classList.remove('is-aiming');aimKnob.style.transform=''
    if(aimButton.hasPointerCapture?.(old.id))aimButton.releasePointerCapture(old.id)
  }
  function aimDown(ev){
    ev.preventDefault();ev.stopPropagation()
    if(aiming||aimBlocked()||ev.pointerType!=='touch'&&ev.button!==0)return
    const r=aimButton.getBoundingClientRect()
    aiming={id:ev.pointerId,cx:r.left+r.width/2,cy:r.top+r.height/2,radius:r.width*.32}
    aimButton.setPointerCapture(ev.pointerId);aimButton.classList.add('is-aiming');canvas.focus({preventScroll:true});aimAt(ev)
  }
  function aimMove(ev){if(aiming?.id!==ev.pointerId)return;ev.preventDefault();ev.stopPropagation();aimAt(ev)}
  function aimUp(ev){
    if(aiming?.id!==ev.pointerId)return
    ev.preventDefault();ev.stopPropagation();aimAt(ev);cancelAim()
    if(!aimBlocked())attack(performance.now())
  }
  function aimCancel(ev){if(aiming?.id===ev.pointerId)cancelAim()}
  function aimClick(ev){ev.preventDefault();ev.stopPropagation();if(ev.detail===0&&!ev.pointerType&&!aimBlocked())attack(performance.now())}
  const pressedControls=new WeakSet()
  worldMenu=createWorldMenu(host,{canOpen:()=>p.classConfirmed,focusGame:()=>canvas.focus({preventScroll:true}),focusPanel:()=>{if(progressUI?.isOpen())ui('[data-vb-panel] [data-vb-close]')?.focus({preventScroll:true});else canvas.focus({preventScroll:true})},onOpen:()=>{guildUI?.close();audioUI.close();localMap.close();hud.close();shortcutUI?.close(false);cancelAim();moveStick?.cancel()},onHome:()=>{progressUI?.close(false);shortcutUI?.close(false)}})
  function onControl(ev) {
    const button=ev.target.closest('button')
    if (!button || !host.contains(button)||!p.classConfirmed) return
    if(button.hasAttribute('data-world-dialog-close')){dialog.classList.remove('visible');canvas.focus({preventScroll:true});return}
    if(button.closest('[data-vb-panel],[data-vb-nav],[data-vb-choice],[data-world-shortcuts]')&&!button.hasAttribute('data-world-home'))return
    if(shortcutUI?.isOpen())return
    if(progressUI?.isOpen()&&button.matches('[data-world-attack],[data-world-skill],[data-move]'))return
    if(ev.type==='click'&&button.matches('[data-world-attack],[data-move]')&&pressedControls.has(button)){
      pressedControls.delete(button);if(ev.detail>0||ev.pointerType)return
    }
    if(button.hasAttribute('data-world-dodge')){startDodge(performance.now());canvas.focus({preventScroll:true});return}
    if(button.hasAttribute('data-world-collect-nearby')){if(!aimBlocked()&&!worldMenu?.isOpen()&&performance.now()>=player.attackUntil){const item=nearbyLoot();if(item){stopMovement();collect(item)}}canvas.focus({preventScroll:true});return}
    if (button.hasAttribute('data-move')) {
      ev.stopPropagation()
      const [dx,dy]=button.dataset.move.split(',').map(Number)
      if(performance.now()<player.attackUntil)return
      if(!aiming)faceMovement(dx,dy);target=null;routeTo({x:player.x+dx,y:player.y+dy})
    } else if (button.hasAttribute('data-world-attack')) {
      ev.stopPropagation();attack(performance.now())
    } else if (button.hasAttribute('data-world-skill')) {
      ev.stopPropagation();attack(performance.now(),true)
    } else if (button.hasAttribute('data-world-potion')) {
      ev.stopPropagation();usePotion()
    } else if (button.hasAttribute('data-world-home')) {
      ev.stopPropagation();target=null;if(player.region!=='town')changeRegion('town',WORLD_SPAWN);else routeTo(WORLD_SPAWN)
    }
  }
  function tileColor(x,y) {
    if(player.region==='town'&&x>23){const surface=prairieSurface(x,y);return {water:'#4f8e9d',bridge:'#d4bc8a',ford:'#a5b8a1',bank:'#879e78',road:'#c7b286',grass:'#71974f'}[surface]}
    const z=worldRegion(player.region),f=featureAt(z,x,y);if(f?.kind==='water')return '#4d858e';if(f?.kind==='bridge')return '#b39b72';if(z.palette)return 'rgb('+z.palette.grass.join(',')+')'
    if(player.region==='forest'){const path=y>=9&&y<=11||x>=17&&y>=9&&y<=15;return path?['#a99b72','#b3aa80'][(x+y)&1]:['#436c4b','#587c52','#65885a'][(x*3+y*5)%3]}
    if(player.region==='ruins'){const path=y>=9&&y<=11||x>=16&&x<=19&&y>=8&&y<=13;return path?['#8a8b95','#93949e'][(x+y)&1]:['#515e6e','#606879','#6b7280'][(x*3+y*5)%3]}
    if ((x>=9&&x<=14&&y>=8&&y<=13)||(x===11&&y>4&&y<17)||(y===10&&x>4&&x<20)) return ((x+y)&1)?'#b4aa83':'#bdb58d'
    const a=(x*23+y*17)%9
    return a<2?'#638f65':a<5?'#739a6c':'#82a56f'
  }
  function tag(text,x,y,color='#fff') {
    ctx.save();ctx.font='600 12px system-ui';ctx.textAlign='center';ctx.lineWidth=3
    ctx.strokeStyle='#23352f';ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.restore()
  }
  let miniBackground=null,miniRegion=null
  function mapBackground(){
    const {width,height}=worldDimensions(player.region)
    if(miniRegion!==player.region){miniRegion=player.region;miniBackground=document.createElement('canvas');miniBackground.width=width;miniBackground.height=height;const g=miniBackground.getContext('2d');for(let y=0;y<height;y++)for(let x=0;x<width;x++){g.fillStyle=player.region==='town'&&prairieSurface(x,y)==='water'?'#4f8e9d':!walkable(x,y)?'#29473e':tileColor(x,y);g.fillRect(x,y,1,1)}}
    return miniBackground
  }
  function drawMinimap(){localMap.update()}
  function paint(now){
    const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height
    if(!w||!h)return
    const dpr=Math.min(1.75,window.devicePixelRatio||1)
    if(overlay.width!==Math.round(w*dpr)||overlay.height!==Math.round(h*dpr)){overlay.width=Math.round(w*dpr);overlay.height=Math.round(h*dpr)}
    const mobs=creatures.filter(c=>c.hp>0).map(c=>({...c,x:c.drawX,y:c.drawY,selected:combatTarget===c.id&&now<combatTargetUntil,cellX:c.x,cellY:c.y}))
    const portals=activePortals()
    const lighting=regionLighting(player.region,clock())
    audio.tick(player.region,mobs.some(m=>monsterRank(m)==='boss'&&Math.hypot(m.x-player.drawX,m.y-player.drawY)<7),lighting.phase==='Nuit')
    const pet=companions(p),companion=pet.active?(pet.mounted?{id:pet.active,mounted:true,x:player.drawX,y:player.drawY,flip:player.aim.x-player.aim.y<0,moving:stickWalking||route.length>0}:petPosition?{...petPosition,id:pet.active}:null):null
    presence?.update({region:player.region,x:player.drawX,y:player.drawY,face:player.face||0,role:classKey||'warrior',moving:stickWalking||route.length>0,confirmed:p.classConfirmed,walkable})
    const peers=presence?.render()||[]
    scene.render({peers,companion,lighting,reducedMotion:reducedCombatMotion.matches,player,region:player.region,actors:npcs,mobs,loot,deaths,portals,destination:route.length?destination:null,hazards:creatures.filter(c=>c.cast).map(c=>c.cast),plots:player.region==='farm'?PLOTS.map((a,i)=>({...a,...p.farm.plots[i],ready:!!p.farm.plots[i]?.watered&&clock()>=p.farm.plots[i].readyAt})):[],now,role:classKey||'warrior',walking:stickWalking||route.length>0,moveDirection:stickWalking?stickDirection:route.length?{x:route[0].x-(from?.x??player.x),y:route[0].y-(from?.y??player.y)}:null})
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);hitBoxes=[]
    if(aiming){const d=player.aim,len=Math.min(attackRange(),wallDistance({x:player.drawX,y:player.drawY},d,attackRange(),walkable)),a=scene.project(player.drawX,player.drawY,.06),b=scene.project(player.drawX+d.x*len,player.drawY+d.y*len,.06);if(a.depth>0&&b.depth>0){ctx.save();ctx.strokeStyle='#f6e3a3';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(b.x,b.y,4,0,Math.PI*2);ctx.stroke();ctx.restore()}}
    const labels=[],questMarkers=[],monsterLabels=[]
    for(const n of npcs)labels.push({...n,kind:'npc',height:1.45,color:'#fff1ad'})
    for(const m of mobs)labels.push({...m,kind:'mob',height:m.species==='king'?2.5:m.species==='wolf-chief'?2.2:m.boss?1.7:1.2,color:m.color})
    for(const item of loot)labels.push({...item,kind:'loot',item,...lootLabel(item),height:.72})
    for(const p of portals)labels.push({...p,kind:'portal',name:'→ '+p.label,height:1.2,color:'#e9c9ff'})
    for(const peer of peers)labels.push({...peer,kind:'peer',height:1.55,color:'#b9e5ee'})
    labels.push({kind:'player',x:player.drawX,y:player.drawY,name:athleteName||'Toi',height:1.45,color:'#fff'})
    for(const l of labels){
      const foot=scene.project(l.x,l.y,0),head=scene.project(l.x,l.y,l.height)
      l.depth=foot.depth;l.foot=foot;l.head=head
    }
    labels.sort((a,b)=>b.depth-a.depth)
    for(const l of labels){
      const {foot,head}=l
      if(foot.depth<=0||head.x<-70||head.x>w+70||head.y<-80||foot.y>h+40||scene.occluded(l.x,l.y,l.height*.75))continue
      const rank=l.kind==='mob'?monsterRank(l):null,health=l.kind==='mob'?healthDisplay(l,now,l.selected):null
      const badge=rank==='boss'?' ♛ Boss':rank==='mini'?' ◆ Mini-boss':rank==='summon'?' ◇ Invocation':''
      tag(l.name+badge,head.x,head.y-(health?27:5),rank==='summon'?'#c6d5ee':rank?'#ffda89':l.color)
      if(l.kind==='mob')monsterLabels.push({id:l.id,rank,health})
      if(l.kind==='npc'&&l.id==='guide'){const mark=questView(player).marker;if(mark&&head.x>=0&&head.x<=w&&head.y>=26&&head.y<=h&&!scene.occluded(l.x,l.y,l.height)){ctx.save();ctx.font='bold 19px system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#493821';ctx.strokeText(mark,head.x,head.y-23);ctx.fillStyle='#ffe18b';ctx.fillText(mark,head.x,head.y-23);ctx.restore();questMarkers.push({npc:l.id,mark})}}
      if(health){const bw=rank==='boss'?76:rank==='mini'?62:52,by=head.y-9;ctx.fillStyle='#182829';ctx.fillRect(head.x-bw/2-1,by-1,bw+2,7);ctx.fillStyle='#bd554a';ctx.fillRect(head.x-bw/2,by,bw*health.ratio,5);if(health.numeric)tag(health.hp+' / '+health.max+' PV',head.x,by-5,'#fff2db') }
      if(l.kind!=='player'&&l.kind!=='peer'){const half=Math.max(l.kind==='loot'?23:17,Math.abs(foot.y-head.y)*.40);hitBoxes.push({kind:l.kind,x:l.cellX??l.x,y:l.cellY??l.y,item:l.item,l:foot.x-half,r:foot.x+half,t:head.y-18,b:foot.y+(l.kind==='loot'?15:9)})}
    }
    if(player.region==='town')for(const m of PRAIRIE_MARKS){if(m.id==='king'||Math.hypot(m.x-player.drawX,m.y-player.drawY)>12)continue;const q=scene.project(m.x,m.y-2.5,1.7);if(q.depth>0&&q.x>0&&q.x<w&&q.y>0&&q.y<h&&!scene.occluded(m.x,m.y-2.5,1.6))tag(m.label,q.x,q.y,'#ffe3a3')}
    if(typeof onFrame==='function')onFrame({player:{...player},route:route.map(p=>({...p})),destination,loot:loot.map(p=>({...p,items:p.items.map(d=>({...d}))})),pickupEffects:activePickups(pickups,now).map(e=>({...e})),lighting,audio:audio.status(),mobs:mobs.map(m=>({...m})),npcs,questMarkers,monsterLabels,advancedCombat:{dodge:!!dodge,combo:combo?{...combo}:null,elements:[...elemental]},attackReady:!dodge&&!pendingHit&&now>=player.attackUntil&&now-attackAt>=statsFor(p).attackDelay&&!progressUI?.isOpen()&&!localMap.isOpen(),projectiles:projectiles.map(s=>({...s})),view:scene.viewState(),project:(x,y,z=0)=>scene.project(x,y,z)})
    if(player.region==='farm')for(const [i,a] of PLOTS.entries()){const q=scene.project(a.x,a.y,.4);tag('Parcelle '+(i+1),q.x,q.y,'#ffe6a6')}
    drawFireflies(ctx,scene,player,lighting,now,w,h,reducedCombatMotion.matches)
    drawLootFeedback(ctx,scene,loot,pickups,player,now,w,h,reducedCombatMotion.matches)
    drawCombatEffects(ctx,scene,effects,projectiles,now,w,h,reducedCombatMotion.matches)
  }
  function tick(now) {
    if(!active)return
    if(!host.isConnected){dispose();return}
    const dt=Math.min(.05,(now-(last||now))/1000);last=now
    const oldX=player.drawX,oldY=player.drawY,oldRegion=player.region
    if(now-lastPopulation>500){lastPopulation=now;if(population(announce))writeSave(athleteSlug,player)}
    if(aiming&&aimBlocked())cancelAim()
    if(!p.classConfirmed){paint(now);frame=requestAnimationFrame(tick);return}
    stickWalking=false;stickDirection=null
    if(dodge){const next=dodgePosition(dodge.origin,dodge.path,now-dodge.start);player.drawX=next.x;player.drawY=next.y;player.x=Math.round(next.x);player.y=Math.round(next.y);stickWalking=true;stickDirection=player.aim;if(now-dodge.start>=DODGE.duration){dodge=null;writeSave(athleteSlug,player)}}else if(moveStick?.active()){
      const d=moveStick.direction()
      if(d&&now>=player.attackUntil&&!pendingHit){
        if(!aiming)faceMovement(d.x,d.y)
        const v=movementSpeed(p)*dt,next=moveOnGrid({x:player.drawX,y:player.drawY},{x:d.x*v,y:d.y*v},walkable)
        stickWalking=Math.hypot(next.x-player.drawX,next.y-player.drawY)>1e-6;stickDirection=d
        player.drawX=next.x;player.drawY=next.y;player.x=Math.round(next.x);player.y=Math.round(next.y)
        if(stickPortalArrival&&Math.hypot(next.x-stickPortalArrival.x,next.y-stickPortalArrival.y)>1.5)stickPortalArrival=null
        const portal=stickWalking&&!stickPortalArrival&&activePortalAt(player.x,player.y)
        if(portal){changeRegion(portal.to,portal.arrival,true);stickWalking=false}
      }
    }else if(route.length) {
      if(!from){from={x:player.x,y:player.y};progress=0}
      const to=route[0]
      if(!aiming)faceMovement(to.x-from.x,to.y-from.y)
      progress+=dt*movementSpeed(p)/Math.max(.01,Math.hypot(to.x-from.x,to.y-from.y))
      const t=Math.min(1,progress)
      player.drawX=from.x+(to.x-from.x)*t;player.drawY=from.y+(to.y-from.y)*t
      if(t>=1){
        player.x=to.x;player.y=to.y;player.drawX=to.x;player.drawY=to.y
        route.shift();from=null
        if(!route.length||now>nextSave){nextSave=now+1800;writeSave(athleteSlug,player)}
      }
    } // Idle retains the exact stopped position, rather than snapping to a tile.
    if(oldRegion===player.region){player.walkDistance+=Math.hypot(player.drawX-oldX,player.drawY-oldY);if(player.walkDistance-lastFootstep>=.85){lastFootstep=player.walkDistance;audio.play('step')}}
    const pet=companions(p);petPosition=pet.active&&!pet.mounted?followPet(petPosition,player,walkable,dt):null
    resolveHit(now);advanceProjectiles(now)
    if(target && !route.length) {
      const npc=npcs.find(n=>n.id===target.id)
      if(target.type==='portal'&&distance(player,target.portal)<=1.2){changeRegion(target.portal.to,target.portal.arrival)}
      else if(target.type==='loot'){if(collect(target.item))target=null;else if(!loot.includes(target.item))target=null}
      else if(npc&&distance(player,npc)<=1.5){speak(npc);target=null}
    }
    const entranceSafe=worldSafeArrival(player.region,{x:player.drawX,y:player.drawY},worldRegion(player.region).portals)
    for(const mob of creatures) {
      if(entranceSafe){mob.cast=null}
      if(mob.hp>0){
        if(mob.move){mob.move.t=Math.min(1,(mob.move.t||0)+(now<(mob.rootUntil||0)?0:dt*1000/(now<(mob.slowUntil||0)?880:440)));const t=mob.move.t;mob.drawX=mob.move.x+(mob.x-mob.move.x)*t;mob.drawY=mob.move.y+(mob.y-mob.move.y)*t;if(t===1)mob.move=null}
        else if(now>(mob.rootUntil||0)&&now-mob.moveAt>1700&&distance(player,mob)>1.7&&distance(player,mob)<30&&!mob.cast&&!(player.region==='town'&&mob.species==='slime'&&!mob.summoned)){
          mob.moveAt=now+Math.random()*1300
          let dest=null
          if(!entranceSafe&&((mob.hitAt&&now-mob.hitAt<10000)||((mob.kind||mob.id)==='wolf'&&distance(player,mob)<4)||mob.boss&&distance(player,mob)<5||mob.summoned&&distance(player,mob)<8))dest=pathTo(mob,{x:player.x,y:player.y})[0]
          else {const dx=Math.floor(Math.random()*3)-1,dy=Math.floor(Math.random()*3)-1;const x=mob.x+dx,y=mob.y+dy;if(walkable(x,y)&&(!dx||!dy||walkable(mob.x+dx,mob.y)&&walkable(mob.x,mob.y+dy))&&distance({x,y},{x:mob.homeX,y:mob.homeY})<3)dest={x,y}}
          if(dest&&(!mob.eventBoss||Math.hypot(dest.x-mob.homeX,dest.y-mob.homeY)<9)&&distance(dest,worldRegion(player.region).spawn)>3.5&&!(dest.x===player.x&&dest.y===player.y)&&!creatures.some(a=>a!==mob&&a.hp>0&&a.x===dest.x&&a.y===dest.y)&&!npcs.some(a=>a.x===dest.x&&a.y===dest.y)&&!worldSafeArrival(player.region,dest,worldRegion(player.region).portals)&&!worldRegion(player.region).portals.some(a=>distance(a,dest)<=2)){mob.move={x:mob.x,y:mob.y,at:now,t:0};mob.x=dest.x;mob.y=dest.y}
        }
      }
      if(!entranceSafe&&mob.hp>0&&mob.cast&&now>=mob.cast.impact){const cast=mob.cast;mob.cast=null;mob.attackAt=now;if(cast.type==='leap'){const candidates=[];for(let y=Math.round(cast.y)-1;y<=Math.round(cast.y)+1;y++)for(let x=Math.round(cast.x)-1;x<=Math.round(cast.x)+1;x++)if(walkable(x,y)&&distance({x,y},player)>.9&&!creatures.some(a=>a!==mob&&a.x===x&&a.y===y)&&!npcs.some(a=>a.x===x&&a.y===y)&&!worldRegion(player.region).portals.some(a=>distance(a,{x,y})<=2))candidates.push({x,y});candidates.sort((a,b)=>distance(a,cast)-distance(b,cast));if(candidates[0]){mob.x=mob.drawX=candidates[0].x;mob.y=mob.drawY=candidates[0].y;mob.move=null}}addEffect('earth',cast.x,cast.y,'','#d8aa71',now);if(distance({x:player.drawX,y:player.drawY},cast)<=cast.radius){const magicDamage=cast.damage??mob.aoeDamage;if(evading(now))addEffect('damage',player.drawX,player.drawY,'ESQUIVE','#c5e8ff',now);else{player.hp=Math.max(0,player.hp-magicDamage);if(magicDamage>0)player.hitAt=now;addEffect('damage',player.drawX,player.drawY,'−'+magicDamage+' MAG','#ff987a',now)}}}
      else if(!entranceSafe&&mob.hp>0&&mob.species==='slime'&&!mob.cast&&distance(player,mob)<4&&(mob.hitAt||distance(player,mob)<2)&&now-(mob.aoeAt||0)>4200){mob.aoeAt=now;mob.attackAt=now;mob.cast={x:player.drawX,y:player.drawY,fromX:mob.drawX,fromY:mob.drawY,radius:1.05,start:now,impact:now+1000,type:'stone',damage:10}}
      else if(!entranceSafe&&mob.hp>0&&(mob.eventBoss||mob.dungeonBoss)&&!mob.cast&&distance(player,mob)<5&&(mob.hitAt||distance(player,mob)<3)&&now-(mob.aoeAt||0)>(bossPhase(mob)?.cooldown??mob.aoeCooldown)){const phase=bossPhase(mob);mob.aoeAt=now;mob.attackAt=now;mob.move=null;mob.cast={x:player.drawX,y:player.drawY,radius:phase?.radius??mob.aoeRadius,start:now,impact:now+(phase?.delay??mob.aoeDelay),damage:phase?.damage??mob.aoeDamage,type:mob.species==='ancient'?'leap':'earth'};announce(mob.name+(mob.species==='ancient'?' prépare un bond !':' prépare une onde de terre !'))}
      if(!entranceSafe&&p.classConfirmed&&mob.hp>0&&!mob.cast&&distance(player,mob)<1.65&&now-mob.attackAt>2100){
        mob.attackAt=now
        const damage=evading(now)?0:Math.max(1,Math.round((mob.damage??(mob.species==='golem'?15:mob.species==='wolf'?12:8))*elementalDefense(elemental.get(mob.id),now)-physicalDefense(p,guard,now)))
        player.hp=Math.max(0,player.hp-damage);if(damage>0)player.hitAt=now
        addEffect('damage',player.drawX,player.drawY,damage?'−'+damage:'ESQUIVE',damage?'#ff9a91':'#c5e8ff',now);if(damage)addEffect('impact',player.drawX,player.drawY,'','#ff9a91',now)
        host.querySelector('[data-world-hp]').textContent=player.hp+' / '+player.maxHp
      }
      if(player.hp===0){resetBossCombat(map);player.hp=player.maxHp;player.sp=player.maxSp;changeRegion('town',WORLD_SPAWN);announce('Tu es revenu au village pour te soigner. Aucun objet perdu.');break}
    }
    if(player.region==='town'&&distance(player,WORLD_SPAWN)<3&&now-lastRegen>1400&&player.hp<player.maxHp){
      lastRegen=now;player.hp=Math.min(player.maxHp,player.hp+6)
      host.querySelector('[data-world-hp]').textContent=player.hp+' / '+player.maxHp
    }
    if(now-lastSp>1100){lastSp=now;player.sp=Math.min(player.maxSp,player.sp+2+statsFor(p).regen)}
    for(const [id,status] of elemental)if(status.until<=now)elemental.delete(id)
    while(effects.length&&now-effects[0].at>1000)effects.shift()
    while(deaths.length&&now-deaths[0].deathAt>=480)deaths.shift()
    while(pickups.length&&now-pickups[0].at>=2000)pickups.shift()
    for(let i=loot.length-1;i>=0;i--)if(now-loot[i].at>120000)loot.splice(i,1)
    if(now-lastFarmTick>1000){lastFarmTick=now;progressUI?.tick()}
    if(now-lastHud>150){lastHud=now;updateHud(now);drawMinimap();const merchant=npcs.find(n=>n.id==='merchant');if(!merchant||distance(player,merchant)>1.5)progressUI?.merchant(false)}
    if(now>noticeTimer)dialog.classList.remove('visible')
    if(now>areaNoticeUntil)ui('[data-world-area-notice]').hidden=true
    if(now>nextSave){nextSave=now+1800;writeSave(athleteSlug,player)}
    paint(now)
    frame=requestAnimationFrame(tick)
  }
  function onKey(ev) {
    if(ev.defaultPrevented||ev.isComposing||ev.ctrlKey||ev.metaKey||ev.altKey)return
    if(ev.target?.closest?.('input,select,textarea,[contenteditable]:not([contenteditable="false"])'))return
    const inWorld=host.contains(document.activeElement)||document.activeElement===document.body
    if(ev.key==='Escape'&&inWorld){if(guildUI?.close(true)){ev.preventDefault();return}if(audioUI.close(true)){ev.preventDefault();return}if(localMap.close(true)){ev.preventDefault();return}if(worldMenu?.close(true)){ev.preventDefault();return}if(hud.close(true)){ev.preventDefault();return}if(shortcutUI?.close()){ev.preventDefault();return}if(progressUI?.close()){ev.preventDefault();return}if(dialog.classList.contains('visible')){dialog.classList.remove('visible');ev.preventDefault();canvas.focus({preventScroll:true})}return}
    if(shortcutUI?.isOpen())return
    if(guildUI?.isOpen()||audioUI.isOpen()||localMap.isOpen()||worldMenu?.isOpen()||progressUI?.isOpen()||document.activeElement?.closest('[data-vb-nav],[data-vb-panel],[data-vb-choice],[data-world-dialog],.vb-hud-journal')){
      // Preserve native menu buttons and internal scrolling, but never scroll the page or dispatch game keys from an open window.
      if(inWorld&&!document.activeElement?.closest('button,input,select,textarea,[contenteditable=true],.vb-panel-content')&&(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','1','2','3'].includes(ev.key)||ev.code==='Space'))ev.preventDefault()
      return
    }
    if(!p.classConfirmed||(!host.contains(document.activeElement)&&document.activeElement!==document.body)||document.activeElement?.matches('input,select,textarea,[contenteditable=true]'))return
    const dirs={ArrowUp:[-1,-1],ArrowDown:[1,1],ArrowLeft:[-1,1],ArrowRight:[1,-1]}
    if(dirs[ev.key]){ev.preventDefault();if(performance.now()<player.attackUntil)return;const [dx,dy]=dirs[ev.key];if(ev.shiftKey){stopMovement();faceMovement(dx,dy);return}if(!aiming)faceMovement(dx,dy);target=null;routeTo({x:player.x+dx,y:player.y+dy})}
    if(ev.key?.toLowerCase()==='e'&&attackKey!=='e'){ev.preventDefault();if(!ev.repeat)startDodge(performance.now());return}
    if(ev.key?.toLowerCase()===attackKey){ev.preventDefault();if(!ev.repeat)attack(performance.now())}
    if(/^[1-6]$/.test(ev.key)){ev.preventDefault();if(!ev.repeat){const n=Number(ev.key);shortcutUI.use(n<=4?'skills':'potions',n<=4?n-1:n-5)}}
    if(ev.key.toLowerCase()==='h'&&attackKey!=='h'){ev.preventDefault();if(!ev.repeat)ui('[data-world-home]').click()}
  }
  const controlPress=ev=>{const button=ev.target.closest('button[data-world-attack],button[data-move]');if(!button||(ev.pointerType!=='touch'&&ev.button!==0))return;pressedControls.add(button);ev.preventDefault();onControl(ev)}
  const saveOnHide=()=>writeSave(athleteSlug,player)
  const saveOnVisibility=()=>{if(document.hidden){cancelAim();moveStick?.cancel();saveOnHide()}}
  document.addEventListener('visibilitychange',saveOnVisibility)
  window.addEventListener('pagehide',saveOnHide)
  const blurControls=()=>{cancelAim();moveStick?.cancel()}
  window.addEventListener('blur',blurControls)
  aimButton.addEventListener('pointerdown',aimDown);aimButton.addEventListener('pointermove',aimMove);aimButton.addEventListener('pointerup',aimUp);aimButton.addEventListener('pointercancel',aimCancel);aimButton.addEventListener('lostpointercapture',aimCancel);aimButton.addEventListener('click',aimClick)
  canvas.addEventListener('pointerdown',onPointer)
  host.addEventListener('pointerdown',controlPress)
  host.addEventListener('click',onControl)
  document.addEventListener('keydown',onKey)
  frame=requestAnimationFrame(tick)
  announce(player.region==='town'?initial.name+' : Approche-toi pour recevoir ta première quête.':'Explore '+worldRegion(player.region).title+' !')
  for(const message of announcements)announce(message)
  if(player.region==='farm')progressUI?.show('farm')
  updateHud(performance.now());drawMinimap()
  function dispose() {
    if(!active)return
    active=false;guildUI?.dispose();audioUI.dispose();localMap.dispose();hud.dispose();worldMenu?.dispose();moveStick?.dispose();cancelAim();cancelAnimationFrame(frame);scene.dispose();shortcutUI?.dispose();progressUI?.dispose()
    writeSave(athleteSlug,player)
    window.removeEventListener('pagehide',saveOnHide)
    document.removeEventListener('visibilitychange',saveOnVisibility)
    window.removeEventListener('blur',blurControls)
    aimButton.removeEventListener('pointerdown',aimDown);aimButton.removeEventListener('pointermove',aimMove);aimButton.removeEventListener('pointerup',aimUp);aimButton.removeEventListener('pointercancel',aimCancel);aimButton.removeEventListener('lostpointercapture',aimCancel);aimButton.removeEventListener('click',aimClick)
    canvas.removeEventListener('pointerdown',onPointer)
    host.removeEventListener('pointerdown',controlPress)
    host.removeEventListener('click',onControl)
    document.removeEventListener('keydown',onKey)
  }
  return dispose
}
