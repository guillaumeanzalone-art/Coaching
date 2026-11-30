import test from 'node:test'
import assert from 'node:assert/strict'
import {guildBody,guildHtml,GUILDS} from '../src/rpg-world-guild.js'
import {worldMenuHtml} from '../src/rpg-world-menu.js'
test('guild UI is optional, three choices and escaped pseudonyms',()=>{
 assert.equal(GUILDS.length,3);assert.match(guildHtml(),/data-vb-guild-panel hidden/)
 assert.equal((guildBody({joined:false}).match(/data-vb-guild-join=/g)||[]).length,3)
 assert.doesNotMatch(worldMenuHtml(),/data-vb-guild-open/)
 assert.match(worldMenuHtml({guild:true}),/data-vb-guild-open/)
 const html=guildBody({joined:true,guild:'aube',alias:'<script>',hp:1200,max_hp:2400,hits_left:4,cooldown_seconds:0,ranking:[{alias:'<img>',damage:120,mine:true}],medals:1})
 assert.doesNotMatch(html,/<script>|<img>/);assert.match(html,/width:50%/);assert.match(html,/Médailles de victoire : 1/)
})
test('server state disables strikes at zero hp, no remaining hits, cooldown, or busy',()=>{
 const s={joined:true,guild:'aube',hp:120,max_hp:2400,hits_left:1,cooldown_seconds:0,ranking:[]}
 assert.doesNotMatch(guildBody(s),/data-vb-guild-strike disabled/)
 for(const patch of [{hp:0},{hits_left:0},{cooldown_seconds:30}])assert.match(guildBody({...s,...patch}),/data-vb-guild-strike disabled/)
 assert.match(guildBody(s,true),/data-vb-guild-strike disabled/)
})
