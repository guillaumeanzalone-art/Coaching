import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const root = new URL('../public/valebrume/ultimate/', import.meta.url)
class Image {
  set src(path) {
    this.complete = true
    const sizes = path.includes('jolan-action') ? [704,264] : path.includes('noe-action') ? [704,176]
      : path.includes('jonathan') ? [768,96] : [512,64]
    ;[this.naturalWidth,this.naturalHeight] = sizes
  }
}
const context = vm.createContext({Image})
for (const name of ['chapter/pve.js','encounter-health.js','twins.js','twins/animation-data.js','twins/animation.js','jonathan.js','boss-visuals.js']) {
  vm.runInContext(readFileSync(new URL(name, root), 'utf8'), context)
}
const {VBEncounterHealth: health, VBBossVisuals: art, VBJonathan: jonathan,VBTwins: twins,VBTwinAnimation: animation,VBTwinClipData: clips} = context

test('ordinary growth is bounded and high health is reserved for the elite leader', () => {
  const mob = {type:'wolf',undead:'goule'}
  assert.equal(health.hp(mob,12),82)
  assert.ok(health.hp(mob,25)>health.hp(mob,12))
  assert.equal(health.hp(mob,90),health.hp(mob,900))
  assert.equal(health.hp({...mob,elite:true},12),90)
  assert.equal(health.hp({...mob,elite:true,champion:true},12),633)
  assert.equal(health.hp({...mob,elite:true,champion:true},12,{eliteAffix:1.15}),728)
  assert.equal(health.hp(mob,12,{player:{damage:10000}}),health.hp(mob,12))
})

test('boss, optional and endless budgets are separate, and death survives migration', () => {
  const boss = {type:'boss',speed:22,hp:245,max:245}
  assert.equal(health.hp(boss,8),780)
  assert.equal(health.hp({...boss,secret:'sentinel'},6),578)
  assert.equal(health.hp(boss,3,{side:'rift'}),2610)
  assert.ok(health.hp(boss,65,{nightmare:true})>health.hp(boss,65))
  assert.equal(health.hp(boss,500),health.hp(boss,50000))
  const live = {...boss,hp:123}
  const dead = {...boss,hp:0}
  health.apply(live,8,{},true)
  health.apply(dead,8,{},true)
  assert.equal(live.hp,392)
  assert.equal(dead.hp,0)
  assert.equal(live.speed,22)
})

test('both twins have separate health pools and their atlases match the locked pose at release', () => {
  assert.equal(health.hp({type:'boss',twin:'jole'},20),1170)
  assert.equal(health.hp({type:'boss',twin:'noan'},20),1517)
  assert.notEqual(art.portrait('jole'),art.portrait('noan'))
  for (const [id,patterns] of [['jole',['squadron','gold','storm','circle']],['noan',['rain','delivery','buffet','debt','thanksgiving']]]) {
    for (const [key,clip] of Object.entries(clips[id])) {
      const png=readFileSync(new URL('twins/animations/'+id+'-'+key+'.png',root))
      assert.equal(clip.directions.length,8,id+' '+key)
      assert.equal(png.readUInt32BE(16),clip.cell[0]*clip.frames)
      assert.equal(png.readUInt32BE(20),clip.cell[1]*clip.directions.length)
      assert.ok(clip.feet.every(row=>row.length===clip.frames&&row.every(y=>y>0&&y<=clip.cell[1])))
    }
    for(const pattern of patterns){
      const boss=twins.create(id,1,180,180);
      boss.cast=twins.stage(boss,{x:300,y:180},pattern,0,()=>true);
      const {clip,recovery}=twins.motion[boss.cast.step];
      const cue=animation.cueFrame(id,clip,boss.cast.face);
      boss.cast.time=.001;
      assert.equal(animation.pose(id,boss,2).key,clip);
      assert.ok(animation.pose(id,boss,2).index<cue);
      const face=boss.cast.face;
      boss.cast=null;
      animation.play(boss,clip,2,recovery,face,cue);
      assert.equal(animation.pose(id,boss,2).index,cue);
    }
  }
})

test('Jonathan keeps native dimensions and faces the locked impact point', () => {
  const boss = jonathan.create(1,180,254)
  boss.cast = jonathan.cast(boss,{x:260,y:254})
  art.update(boss,boss.x,boss.y,{x:100,y:254},1/60)
  const pose = art.pose('jonathan',boss)
  assert.equal(boss.r,24)
  assert.equal(pose.face,2)
  assert.equal(pose.cell,96)
  assert.equal(pose.baseline,94)
})
