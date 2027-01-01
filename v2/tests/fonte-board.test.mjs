import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {renderSbdLeaderboard} from '../src/sbd-leaderboard.js'
import {renderStepsLeaderboard} from '../src/steps-leaderboard.js'
import {renderDifficultyLeaderboard} from '../src/difficulty-leaderboard.js'
import {renderFonte} from '../src/fonte-board.js'

test('Classement classique • la mise en évidence ne modifie aucun rang, filtre ou texte',()=>{
  const a={athlete_slug:'a',athlete_name:'Atlas',reps:1,lift:'squat',gl_points:12,load_kg:140,ranked:true,block_score:42,week_score:70,steps:400}
  const b={...a,athlete_slug:'b',athlete_name:'Bravo',load_kg:150,week_score:40,block_score:72}
  const filtered={...b,athlete_name:'Masqué'}
  for(const [render,state,leader] of [
    [renderSbdLeaderboard,{lift:'squat',reps:1,rows:[a,b,{...filtered,reps:2},{...filtered,lift:'bench'}]},'Bravo'],
    [renderStepsLeaderboard,{period:'weekly',rows:[a,b]},'Atlas'],
    [renderDifficultyLeaderboard,{scope:'week',rows:[a,b]},'Atlas'],
    [renderDifficultyLeaderboard,{scope:'block',rows:[a,b]},'Bravo']
  ]) {
    const original=render({state})
    const self=render({state,self:'a'})
    assert.ok(self.includes(' is-self'))
    assert.equal(self.replace(' is-self',''),original)
    assert.ok(!self.includes('Masqué'))
    assert.equal(self.match(/Atlas|Bravo/)[0],leader)
  }
})
test('Royaume • le niveau et la classe du profil, le sprite partagé et les ex æquo du serveur',()=>{
  const me={pseudo:'<A>',avatar:'../unknown',me:true,rank:1,total:50,xp:5,regions:[0,0,0,5],level:27,rpg_class:'warrior'}
  const html=renderFonte([me,{...me,pseudo:'B',avatar:'marvin',level:1,total:5,me:false}])
  assert.match(html,/Niv. 27/)
  assert.match(html,/Guerrier/)
  assert.match(html,/ · Moi/)
  assert.equal(html.match(/athlete-sprites\/marvin\.png/g).length,2)
  assert.match(html,/Niv. 1/)
  assert.match(html,/Région à découvrir/)
  assert.equal(html.match(/medal_gold/g).length,2)
  assert.ok(html.includes('avatar_default') && !html.includes('../unknown') && !html.includes('<A>'))
})
test('PixelLab • PNG individuels de la taille demandée',async()=>{
  for (const [width,height,paths] of [
    [320,180,'home_bg region_squat region_bench region_deadlift region_camp'],
    [192,256,'leaderboard_board'],[256,96,'levelup_banner'],
    [32,32,'xp_orb emblem_squat emblem_bench emblem_deadlift medal_gold medal_silver medal_bronze'],
    [64,64,'avatar_default jolan lou benoit serena marvin']
  ]) for(const name of paths.split(' ')) {
    const file=await readFile('public/assets/rpg/'+(width===64?'avatars/':width===32?'icons/':'')+name+'.png')
    assert.equal(file.toString('ascii',1,4),'PNG')
    assert.equal(file.readUInt32BE(16),width)
    assert.equal(file.readUInt32BE(20),height)
    assert.equal(file[25],6)
  }
})
