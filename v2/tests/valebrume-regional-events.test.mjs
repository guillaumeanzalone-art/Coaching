import test from 'node:test'
import assert from 'node:assert/strict'
import {BOSS_CONFIG,spawnActor,removeActor} from '../src/rpg-world-ecology.js'
import {EVENTS,EVENT_COUNT,EVENT_DURATION,EVENT_INTERVAL,tickRegionalEvent,eventVictory,regionalEventView} from '../src/rpg-world-events.js'
const options=region=>({templates:[{id:EVENTS[region].species,name:'Test',maxHp:100,damage:12}],walkable:(x,y)=>x>0&&x<21&&y>0&&y<17,portals:[{x:1,y:10}],player:{x:11,y:10},npcs:[{x:8,y:8}]})
function fixture(region='forest'){const root={next:1,maps:{}},map={actors:[],pending:{},extra:{},bosses:{ancient:{due:123},king:{due:456}}};root.maps[region]=map;return {root,map,opts:options(region)}}
test('four distinct safe positions, no ordinary population or boss timer mutation',()=>{
 for(const region of Object.keys(EVENTS)){const {root,map,opts}=fixture(region),normal=spawnActor(root,opts.templates[0],{x:9,y:9});map.actors.push(normal)
 const pending=JSON.stringify(map.pending),bosses=JSON.stringify(map.bosses)
 assert.equal(tickRegionalEvent(root,region,map,1000,opts),true);assert.equal(tickRegionalEvent(root,region,map,60999,opts),false)
 assert.equal(tickRegionalEvent(root,region,map,61000,opts),true)
 const wave=map.actors.filter(a=>a.dynamicEvent);assert.equal(wave.length,EVENT_COUNT);assert.equal(new Set(wave.map(a=>a.x+','+a.y)).size,4);assert.equal(wave.filter(a=>a.eventElite).length,1)
 assert.ok(wave.every(a=>a.summoned&&a.reward===0&&a.coins===0&&opts.walkable(a.x,a.y)&&Math.hypot(a.x-11,a.y-10)>2.5))
 assert.equal(JSON.stringify(map.pending),pending);assert.equal(JSON.stringify(map.bosses),bosses);assert.equal(map.actors[0],normal)
 assert.equal(tickRegionalEvent(root,region,map,62000,opts),false)
 }
 assert.equal(BOSS_CONFIG.ancient.interval,1800000);assert.equal(BOSS_CONFIG.king.interval,7200000)
})
test('partial completion survives JSON reload; final reward issued once',()=>{
 const {root,map,opts}=fixture();tickRegionalEvent(root,'forest',map,1000,opts);tickRegionalEvent(root,'forest',map,61000,opts)
 let a=map.actors[0];a.hp=0;removeActor(map,'forest',a,62000);assert.deepEqual(eventVictory('forest',map,a,62000),{finished:false,killed:1});assert.equal(eventVictory('forest',map,a,62001),null)
 const copy=JSON.parse(JSON.stringify(root)),m=copy.maps.forest;assert.equal(regionalEventView('forest',m,63000).killed,1)
 let last,result;for(const foe of [...m.actors]){foe.hp=0;removeActor(m,'forest',foe,63000);result=eventVictory('forest',m,foe,63000);last=foe}
 assert.deepEqual(result,{finished:true,xp:150,coins:60,item:'regional_insignia'});assert.equal(eventVictory('forest',m,last,63001),null);assert.equal(m.regionalEvent.completed,1);assert.equal(m.regionalEvent.due,63000+EVENT_INTERVAL);assert.equal(m.actors.length,0)
})
test('expiry removes only event creatures and prevents rewards or catch-up waves',()=>{
 const {root,map,opts}=fixture('ruins');const normal=spawnActor(root,opts.templates[0],{x:9,y:9});map.actors.push(normal)
 tickRegionalEvent(root,'ruins',map,0,opts);tickRegionalEvent(root,'ruins',map,60000,opts)
 const foe=map.actors[1],end=60000+EVENT_DURATION;foe.hp=0;assert.equal(eventVictory('ruins',map,foe,end),null)
 const later=end+10*EVENT_INTERVAL;assert.equal(tickRegionalEvent(root,'ruins',map,later,opts),true);assert.equal(map.regionalEvent.status,'expired');assert.deepEqual(map.actors,[normal]);assert.equal(map.regionalEvent.due,later+EVENT_INTERVAL)
 assert.equal(tickRegionalEvent(root,'ruins',map,later+1,opts),false)
})
test('blocked map retries without partial spawns or id consumption; safe zones do not host events',()=>{
 const {root,map,opts}=fixture('fields');tickRegionalEvent(root,'fields',map,0,opts)
 assert.equal(tickRegionalEvent(root,'fields',map,60000,{...opts,walkable:()=>false}),true);assert.equal(map.actors.length,0);assert.equal(root.next,1);assert.equal(map.regionalEvent.due,75000)
 assert.equal(tickRegionalEvent(root,'town',map,80000,opts),false)
 assert.equal(tickRegionalEvent(root,'fields',map,75000,opts),true);assert.equal(map.actors.length,4)
})
