import {worldMenuHtml,createWorldMenu,WORLD_MENU_ITEMS,worldMenuIcon} from '../src/rpg-world-menu.js'
import test from 'node:test'
import assert from 'node:assert/strict'
test('menu starts collapsed, only existing destinations, unique labels and original SVG icons',()=>{
 const html=worldMenuHtml();assert.match(html,/data-vb-menu-toggle[^>]*aria-expanded="false"/);assert.match(html,/data-vb-nav[^>]*hidden/)
 assert.equal(WORLD_MENU_ITEMS.length,8);assert.equal(new Set(WORLD_MENU_ITEMS.map(([id])=>id)).size,8)
 for(const [id,label] of WORLD_MENU_ITEMS){assert.ok(html.includes('aria-label="'+label+'"'));assert.match(worldMenuIcon(id),/<svg/);assert.ok(worldMenuIcon(id).includes('<path'))}
 assert.equal((html.match(/data-vb-tab=/g)||[]).length,7);assert.match(html,/data-world-home/)
})
function fixture(){
 const listeners=new Map(),rootEvents=new Map(),attrs=new Map(),calls=[]
 const tab={hasAttribute:k=>k==='data-vb-tab'},home={hasAttribute:k=>k==='data-world-home'},other={hasAttribute:()=>false}
 const toggle={setAttribute:(k,v)=>attrs.set(k,v)},symbol={innerHTML:''}
 const nav={hidden:true,contains:b=>b===tab||b===home,querySelector:()=>({focus:()=>calls.push('first')})}
 const root={querySelector:s=>({'[data-vb-menu-toggle]':toggle,'[data-vb-nav]':nav,'[data-vb-menu-symbol]':symbol}[s]),contains:b=>[root,toggle,nav,tab,home].includes(b),addEventListener:(k,v)=>rootEvents.set(k,v),removeEventListener:k=>rootEvents.delete(k)}
 const host={querySelector:()=>root,addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k)}
 let allowed=true
 const menu=createWorldMenu(host,{canOpen:()=>allowed,onOpen:()=>calls.push('open'),onHome:()=>calls.push('home'),focusPanel:()=>calls.push('panel'),focusGame:()=>calls.push('game')})
 const click=(button,detail=1)=>listeners.get('click')({target:{closest:()=>button},detail})
 return {menu,click,toggle,tab,home,other,nav,attrs,calls,listeners,rootEvents,root,deny:()=>allowed=false}
}
test('toggle, selection, keyboard focus, home and teardown preserve existing action routing',()=>{
 const f=fixture();assert.equal(f.menu.isOpen(),false)
 f.click(f.toggle,0);assert.equal(f.nav.hidden,false);assert.equal(f.attrs.get('aria-expanded'),'true');assert.deepEqual(f.calls,['open','first'])
 f.click(f.tab);assert.equal(f.nav.hidden,true);assert.equal(f.calls.at(-1),'panel')
 f.click(f.toggle);f.click(f.toggle);assert.equal(f.calls.at(-1),'game')
 f.click(f.toggle);assert.equal(f.menu.close(true),true);assert.equal(f.menu.close(true),false)
 f.click(f.toggle);f.click(f.home);assert.deepEqual(f.calls.slice(-2),['home','game'])
 f.deny();f.click(f.toggle);assert.equal(f.menu.isOpen(),false)
 for(const listener of f.rootEvents.values()){let stopped=false;listener({stopPropagation(){stopped=true}});assert.ok(stopped)}
 f.menu.dispose();assert.equal(f.listeners.size,0);assert.equal(f.rootEvents.size,0)
})
test('outside pointer closes the flyout without cancelling the underlying intentional action',()=>{
 const f=fixture();f.click(f.toggle);f.listeners.get('pointerdown')({target:f.tab});assert.equal(f.menu.isOpen(),true)
 const old=globalThis.document
 try{globalThis.document={activeElement:f.toggle};f.listeners.get('pointerdown')({target:f.other});assert.equal(f.menu.isOpen(),false);assert.equal(f.calls.at(-1),'game')}finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
})
