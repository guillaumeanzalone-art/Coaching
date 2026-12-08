import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const directory=new URL('../public/valebrume/ultimate/',import.meta.url)
const artwork=new URL('ui/run-art/',directory)
const manifest=JSON.parse(readFileSync(new URL('sources.json',artwork),'utf8'))
const png=(name)=>readFileSync(new URL(name+'.png',artwork))

test('PixelLab sources resolve to native PNGs and full five-frame impact strips',()=>{
 assert.equal(manifest.provider,'PixelLab')
 for(const [name,source] of Object.entries(manifest.assets)){
  assert.match(source.asset,/^[a-f0-9-]{36}$/)
  const data=png(name)
  assert.equal(data.toString('hex',0,8),'89504e470d0a1a0a')
  if(source.frames){
   assert.equal(source.frames,5)
   assert.equal(data.readUInt32BE(16),320)
   assert.equal(data.readUInt32BE(20),64)
  }
 }
})

test('combat art uses elapsed swing time and freezes on the first frame in still mode',()=>{
 class FixtureImage {
  set src(value){
   const data=png(value.split('/').at(-1).slice(0,-4))
   this.naturalWidth=data.readUInt32BE(16)
   this.naturalHeight=data.readUInt32BE(20)
   this.complete=true
  }
 }
 const sandbox=vm.createContext({Image:FixtureImage})
 vm.runInContext(readFileSync(new URL('run-effects.js',directory),'utf8'),sandbox)
 const fx=sandbox.VBRunEffects
 const sword=fx.create('sword',50,60)
 const painted=[]
 const target={save(){},restore(){},translate(){},rotate(){},drawImage(_image,x,y,w,h){painted.push([x,y,w,h])}}
 fx.draw(target,sword)
 sword.t=sword.max*.15
 fx.draw(target,sword)
 fx.draw(target,sword,true)
 assert.deepEqual(painted,[[0,0,64,64],[256,0,64,64],[0,0,64,64]])
})
