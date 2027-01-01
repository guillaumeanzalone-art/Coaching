// Standalone preview of the actual leaderboard with a private, disposable PostgreSQL fixture.
// No application login, external requests or production RPCs in this server.
import {createServer} from 'vite'
import {fonteFixture} from './fonte-fixture.mjs'

const origin='http://127.0.0.1:5263'
let close
const {db,login,a,one}=await fonteFixture({after:f=>close=f})
await db.exec(`
  update fonte.settings set enabled=true,season_start=current_date-90,season_end=current_date+1;
  update app_users set display_name='Atlas' where athlete_slug='a';
  insert into auth.users select gen_random_uuid() from generate_series(1,3);
  insert into app_users select id,'athlete',slug,pseudo from
    (select id,row_number() over() as n from auth.users where id not in(select user_id from app_users)) q
    join (values (1,'lou','Lynx'),(2,'benoit','Sol'),(3,'serena','Nova')) f(n,slug,pseudo) using(n);
  insert into fonte.preferences select user_id,gen_random_uuid() from app_users where athlete_slug in ('a','lou','benoit','serena');
  insert into fonte.events(slug,block,w,d,i,version,region,base,points,day_size,week_size,happened)
    values('a','demo',0,0,0,1,'bench',30,36,4,8,now()),
          ('a','demo',0,0,1,1,'squat',20,20,4,8,now()),
          ('lou','demo',0,0,0,1,'deadlift',30,30,4,8,now()),
          ('benoit','demo',0,0,0,1,'squat',30,30,4,8,now()),
          ('serena','demo',0,0,0,1,'camp',10,10,4,8,now()),
          ('serena','demo',0,1,0,1,'deadlift',30,36,4,8,now()-interval '10 days'),
          ('serena','demo',0,1,1,1,'squat',30,36,4,8,now()-interval '10 days');
`)
await login(a)
// Reuse the same PostgreSQL results on the normal dev server, without a second process.
if (process.argv.includes('--snapshot')) {
  const {writeFile}=await import('node:fs/promises')
  const snapshot={}
  for (const period of ['week','season']) {
    snapshot[period]=(await one('fonte_board($1) as result',[period])).result
  }
  await writeFile(new URL('../src/fonte-demo.json',import.meta.url),JSON.stringify(snapshot,null,2)+'\n')
  await close()
  process.exit(0)
}
const server=await createServer({
  cacheDir:'node_modules/.vite-fonte-preview',
  define:{'import.meta.env.VITE_RPG_ENABLED':'"true"'},
  server:{host:'127.0.0.1',port:5263,strictPort:true,hmr:false,watch:null,
    headers:{'Content-Security-Policy':"connect-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; frame-ancestors 'none'"}},
  plugins:[{
    name:'fonte-local-only',enforce:'pre',
    configureServer(v){
      v.middlewares.use('/__preview',async(req,res)=>{
        if(req.method!=='POST'||req.headers.origin!==origin) {res.writeHead(403).end();return}
        const op=req.url.slice(1)
        const calls={
          mode:['fonte_mode(null)',[]],on:['fonte_mode(true)',[]],off:['fonte_mode(false)',[]],
          week:['fonte_board($1)',['week']],season:['fonte_board($1)',['season']]
        }
        if(!Object.hasOwn(calls,op)){res.writeHead(404).end();return}
        const [sql,args]=calls[op]
        try {
          const {result}=await one(sql+' as result',args)
          res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({data:result}))
        }catch { res.writeHead(400).end() }
      })
    },
    transform(src,id){
      if(id.endsWith('/src/supabase.js')) return `
        export const supabase={rpc:async(name,params)=>{
          const op=name==='fonte_board'?params.p_period:params.p_enabled==null?'mode':params.p_enabled?'on':'off'
          const r=await fetch('/__preview/'+op,{method:'POST'})
          return r.json()
        }}
      `
      // Supply test rows at the loader boundary. Filters and renderers are unchanged.
      if(/\/(sbd|steps|difficulty)-leaderboard\.js$/.test(id)){
        return src.replace(/(export async function load\w+Leaderboard\(\{[^}]+\} = \{\}\) \{)/,'$1 return window.previewRows(state);')
      }
      if(!id.endsWith('/src/main.js'))return
      if(!/\nboot\(\)\s*$/.test(src))throw Error('Missing GA entry point')
      return src.replace(/\nboot\(\)\s*$/,`
        currentMember={user_id:'${a}',athlete_slug:'a',role:'athlete'}
        window.previewRows=state=>{
          const people=['Atlas','Lynx','Sol','Nova'].map((athlete_name,i)=>({
            athlete_name,athlete_slug:['a','lou','benoit','serena'][i],
            ranked:true,block_score:70-i*3,week_score:61+i*4,week_number:2,week_count:4,week_label:'S2',block_label:'Bloc test',
            steps:(4-i)*1300*({daily:1,weekly:7,monthly:30,yearly:365}[state.period]||1),
            average_steps:(4-i)*1300,tracked_days:1,has_pr:true,has_gl_profile:true,bodyweight:80,sex:'M'
          }))
          state.range=null
          state.totalAthletes=state.syncedCount=4
          state.rows=state.lift?people.flatMap((p,i)=>['squat','bench','deadlift'].flatMap((lift,j)=>
            Array.from({length:9},(_,k)=>({...p,lift,reps:k+1,load_kg:[150,100,170][j]-i*5-k*2.5,gl_points:35-i-j-k})))):people
        }
        startFonte(currentMember)
        renderSbdLeaderboardScreen().then(()=>{
          const back=app.querySelector('[data-action=home]')
          back.textContent='Retour au choix'
          back.onclick=e=>{e.stopPropagation(); location.href=location.origin}
          app.querySelector('.version').textContent='Test local · profils fictifs'
          if(location.hash==='#royaume'){
            const nav=app.querySelector('[data-fonte-nav]')
            const observer=new MutationObserver(()=>{
              observer.disconnect()
              nav.querySelector('[data-kingdom]')?.click()
            })
            observer.observe(nav,{childList:true})
          }
        })
      `)
    }
  }]
})
await server.listen()
console.log(origin+'/#royaume')
process.once('SIGINT',async()=>{await server.close();await close()})
