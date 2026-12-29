// Anses, Table de composition nutritionnelle des aliments Ciqual 2025, feuille française.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { unzipSync, strFromU8 } from 'fflate'
import assert from 'node:assert/strict'

const source = 'https://ciqual.anses.fr/assets/cms-files/aa2f9d380409ae5a/Table_Ciqual_2025_FR_2025_11_03.xlsx'
const bytes = process.argv[2] ? await readFile(process.argv[2]) : new Uint8Array(await (await fetch(source)).arrayBuffer())
assert.equal(createHash('sha256').update(bytes).digest('hex'), 'd2082938522d909119fbdc8772c028017163650dd81e31d13fdb8a8bd702f32e')
const xml = unzipSync(bytes, { filter: x => ['xl/sharedStrings.xml', 'xl/worksheets/sheet1.xml'].includes(x.name) })
const strings = [...strFromU8(xml['xl/sharedStrings.xml']).matchAll(/<si>(.*?)<\/si>/gs)].map(m => m[1].replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&apos;', "'"))
const rows = []
for (const r of strFromU8(xml['xl/worksheets/sheet1.xml']).matchAll(/<row .*?<\/row>/gs)) {
  const values = {}
  for (const [, attrs, raw] of r[0].matchAll(/<c ([^>]+)><v>([^<]+)<\/v><\/c>/g)) {
    const col = attrs.match(/r="([A-Z]+)/)[1]
    values[col] = attrs.includes('t="s"') ? strings[Number(raw)] : raw
  }
  if (!/^\d+$/.test(values.G)) continue
  // Keep the original bounds, traces and missing values intact.
  rows.push(['G','H','K','P','Q','R','AA','A'].map(key => (values[key] || '-').trim()))
}
assert.equal(rows.length, 3484)
assert.equal(new Set(rows.map(r => r[0])).size, rows.length)
await writeFile('supabase/functions/diet/ciqual.json', '[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]\n')
console.log(rows.length, 'aliments', rows.filter(row => row.slice(2, 6).every(n => /^\d+(,\d+)?$/.test(n))).length, 'avec énergie et macros chiffrées')
console.log([...new Set(rows.map(r => r[7]))], rows.filter(r=>/Riz blanc, cuit|Banane, pulpe, crue|Poulet, filet, sans peau, cuit/i.test(r[1])).slice(0,4))
