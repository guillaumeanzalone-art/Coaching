// Reads only the bundled programs. No Supabase connection or athlete names in the report.
import {PGlite} from '@electric-sql/pglite'
import {readFile,readdir} from 'node:fs/promises'
const sql=await readFile('supabase/migrations/20270101214214_fonte.sql','utf8')
const db=new PGlite()
try {
  await db.exec('create schema fonte;'+sql.slice(sql.indexOf('create function fonte.classify'),sql.indexOf('-- Snapshot only')))
  const exercises=new Map()
  let programs=0,skipped=0
  for (const file of await readdir('src/programs')) {
    if (!file.endsWith('.js')) continue
    const raw=await readFile('src/programs/'+file,'utf8')
    let plan
    try { plan=JSON.parse(raw.match(/const (?:program|block) = (\{.*\})/)[1]) } catch { skipped++;continue }
    programs++
    for (const b of plan.blocks || [plan]) for (const w of b.weeks||[]) for(const day of w.days||[]) for(const ex of day.exercises||[]) {
      const {name,type,variant,warmup}=ex
      for(const s of ex.sets || []){
        const row={ex:{name,type,variant,warmup},s:{kind:s.kind,type:s.type,warmup:s.warmup}}
        exercises.set(JSON.stringify(row),row)
      }
    }
  }
  const {rows}=await db.query(`select distinct concat_ws(' · ',ex->>'name',nullif(ex->>'variant','')) as label, ex->>'type' as code, category,region,base,ambiguous
    from jsonb_to_recordset($1) as v(ex jsonb,s jsonb) cross join lateral fonte.classify(ex,s) order by 6 desc,1`,[JSON.stringify([...exercises.values()])])
  console.log('# Royaume de la Fonte · audit local')
  console.log('\n'+programs+' fichiers de programmation embarqués lus, '+skipped+' non reconnus. '+rows.length+' combinaisons dont '+rows.filter(r=>r.ambiguous).length+' à vérifier. Les semaines cloud peuvent différer. XP avant bonus.\n')
  console.log('| Exercice | Code | Catégorie | Région | XP | À vérifier |\n|---|---|---|---|---:|---|')
  for(const r of rows) console.log('| '+[r.label.replaceAll('|','/').replaceAll('\n',' '),r.code,r.category,r.region,r.base,r.ambiguous?'Oui':''].join(' | ')+' |')
} finally { await db.close() }
