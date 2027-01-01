// Emit just the shared leaderboard and its sprites, not the native app or its training data.
import { build } from 'vite'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { athletes } from '../src/athletes.js'
import { resolve, basename } from 'node:path'

const out = resolve('dist-fonte')
const base = '/Coaching/fonte/'
const profiles = athletes.map(({id,cloudSlug,profileImage})=>({id,cloudSlug,profileImage:base+profileImage.slice(1)}))
await build({
  publicDir:false,configFile:false,base,
  plugins:[{name:'public-sprite-keys',enforce:'pre',transform(_,id){
    if (id.endsWith('/src/athletes.js')) return 'export const athletes='+JSON.stringify(profiles)
  }}],
  build:{outDir:out,lib:{entry:'src/fonte-portal.js',formats:['es'],fileName:()=> 'board.js'},minify:true}
})
async function copy(file) {
  await mkdir(resolve(out,file,'..'),{recursive:true})
  await copyFile('public/'+file,resolve(out,file))
}
for(const {profileImage} of profiles){
  const name=basename(profileImage)
  await copy('athlete-sprites/'+name)
  if(!['celia.png','jonathan-bull.png','lucine.png','timothee.png'].includes(name))
    await copy('athlete-sprites/'+name.replace('.png','-still.png'))
}
for(const name of ('home_bg leaderboard_board region_squat region_bench region_deadlift region_camp '+
  'avatars/avatar_default icons/xp_orb icons/emblem_squat icons/emblem_bench icons/emblem_deadlift '+
  'icons/medal_gold icons/medal_silver icons/medal_bronze').split(' ')) await copy('assets/rpg/'+name+'.png')
const styles=await readFile('src/fonte.css','utf8')
await writeFile(resolve(out,'board.css'),styles.slice(styles.indexOf('.fonte-switch,')).replaceAll("url('/assets/","url('./assets/")+`
#fonte-host.fonte-open + #rankList {display:none}
#fonte-host {max-width:780px;margin:0 auto 20px;color:#e5e9f4;text-align:left}
#fonte-host small {display:block;line-height:1.55}
.fonte-session {text-align:right}
.fonte-login summary,.fonte-session button,.fonte-login button {cursor:pointer;color:#ffdd8e;background:#231f1b;border:1px solid #806338;padding:12px;border-radius:10px;font-weight:700;min-height:44px}
.fonte-login form {margin:12px auto;max-width:400px}
.fonte-login input {display:block;width:100%;margin:6px 0 14px;padding:12px;border-radius:8px;font-size:16px}
`)
