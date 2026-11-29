// Class progression and original design metadata from the supplied classes.json.
// Existing combat archetypes are intentionally preserved; career evolution does not grant stats or points.
export const CAREERS=[
 {
  "id": "novice",
  "name": "Novice",
  "rank": 0,
  "role": "warrior",
  "color": "#977053",
  "parent": null,
  "level": 1
 },
 {
  "id": "super_novice",
  "name": "Super novice",
  "rank": 2,
  "role": "warrior",
  "color": "#a48658",
  "parent": "novice",
  "level": 25
 },
 {
  "id": "metier_0",
  "name": "Guerrier",
  "rank": 1,
  "role": "warrior",
  "color": "#a75d49",
  "parent": "novice",
  "level": 10
 },
 {
  "id": "branche_0_0",
  "name": "Chevalier",
  "rank": 2,
  "role": "warrior",
  "color": "#8e6861",
  "parent": "metier_0",
  "level": 40
 },
 {
  "id": "branche_0_0_avance",
  "name": "Chevalier royal",
  "rank": 3,
  "role": "warrior",
  "color": "#8e6861",
  "parent": "branche_0_0",
  "level": 50
 },
 {
  "id": "branche_0_1",
  "name": "Croisé",
  "rank": 2,
  "role": "warrior",
  "color": "#68768d",
  "parent": "metier_0",
  "level": 40
 },
 {
  "id": "branche_0_1_avance",
  "name": "Paladin",
  "rank": 3,
  "role": "warrior",
  "color": "#68768d",
  "parent": "branche_0_1",
  "level": 50
 },
 {
  "id": "metier_1",
  "name": "Mage",
  "rank": 1,
  "role": "mage",
  "color": "#82679c",
  "parent": "novice",
  "level": 10
 },
 {
  "id": "branche_1_0",
  "name": "Sorcier",
  "rank": 2,
  "role": "mage",
  "color": "#965e82",
  "parent": "metier_1",
  "level": 40
 },
 {
  "id": "branche_1_0_avance",
  "name": "Archimage",
  "rank": 3,
  "role": "mage",
  "color": "#965e82",
  "parent": "branche_1_0",
  "level": 50
 },
 {
  "id": "branche_1_1",
  "name": "Sage",
  "rank": 2,
  "role": "mage",
  "color": "#838858",
  "parent": "metier_1",
  "level": 40
 },
 {
  "id": "branche_1_1_avance",
  "name": "Professeur",
  "rank": 3,
  "role": "mage",
  "color": "#838858",
  "parent": "branche_1_1",
  "level": 50
 },
 {
  "id": "metier_2",
  "name": "Marchand",
  "rank": 1,
  "role": "warrior",
  "color": "#a98248",
  "parent": "novice",
  "level": 10
 },
 {
  "id": "branche_2_0",
  "name": "Forgeron",
  "rank": 2,
  "role": "warrior",
  "color": "#846c53",
  "parent": "metier_2",
  "level": 40
 },
 {
  "id": "branche_2_0_avance",
  "name": "Maître forgeron",
  "rank": 3,
  "role": "warrior",
  "color": "#846c53",
  "parent": "branche_2_0",
  "level": 50
 },
 {
  "id": "branche_2_1",
  "name": "Alchimiste",
  "rank": 2,
  "role": "warrior",
  "color": "#608272",
  "parent": "metier_2",
  "level": 40
 },
 {
  "id": "branche_2_1_avance",
  "name": "Créateur",
  "rank": 3,
  "role": "warrior",
  "color": "#608272",
  "parent": "branche_2_1",
  "level": 50
 },
 {
  "id": "metier_3",
  "name": "Voleur",
  "rank": 1,
  "role": "warrior",
  "color": "#6d708d",
  "parent": "novice",
  "level": 10
 },
 {
  "id": "branche_3_0",
  "name": "Assassin",
  "rank": 2,
  "role": "warrior",
  "color": "#6f526c",
  "parent": "metier_3",
  "level": 40
 },
 {
  "id": "branche_3_0_avance",
  "name": "Lame fantôme",
  "rank": 3,
  "role": "warrior",
  "color": "#6f526c",
  "parent": "branche_3_0",
  "level": 50
 },
 {
  "id": "branche_3_1",
  "name": "Roublard",
  "rank": 2,
  "role": "warrior",
  "color": "#64765d",
  "parent": "metier_3",
  "level": 40
 },
 {
  "id": "branche_3_1_avance",
  "name": "Ombre",
  "rank": 3,
  "role": "warrior",
  "color": "#64765d",
  "parent": "branche_3_1",
  "level": 50
 },
 {
  "id": "metier_4",
  "name": "Archer",
  "rank": 1,
  "role": "archer",
  "color": "#858451",
  "parent": "novice",
  "level": 10
 },
 {
  "id": "branche_4_0",
  "name": "Chasseur",
  "rank": 2,
  "role": "archer",
  "color": "#947052",
  "parent": "metier_4",
  "level": 40
 },
 {
  "id": "branche_4_0_avance",
  "name": "Tireur d’élite",
  "rank": 3,
  "role": "archer",
  "color": "#947052",
  "parent": "branche_4_0",
  "level": 50
 },
 {
  "id": "branche_4_1",
  "name": "Ménestrel",
  "rank": 2,
  "role": "archer",
  "color": "#996377",
  "parent": "metier_4",
  "level": 40
 },
 {
  "id": "branche_4_1_avance",
  "name": "Virtuose",
  "rank": 3,
  "role": "archer",
  "color": "#996377",
  "parent": "branche_4_1",
  "level": 50
 },
 {
  "id": "metier_5",
  "name": "Acolyte",
  "rank": 1,
  "role": "mage",
  "color": "#a38162",
  "parent": "novice",
  "level": 10
 },
 {
  "id": "branche_5_0",
  "name": "Prêtre",
  "rank": 2,
  "role": "mage",
  "color": "#8d6271",
  "parent": "metier_5",
  "level": 40
 },
 {
  "id": "branche_5_0_avance",
  "name": "Grand prêtre",
  "rank": 3,
  "role": "mage",
  "color": "#8d6271",
  "parent": "branche_5_0",
  "level": 50
 },
 {
  "id": "branche_5_1",
  "name": "Moine",
  "rank": 2,
  "role": "mage",
  "color": "#a77050",
  "parent": "metier_5",
  "level": 40
 },
 {
  "id": "branche_5_1_avance",
  "name": "Champion",
  "rank": 3,
  "role": "mage",
  "color": "#a77050",
  "parent": "branche_5_1",
  "level": 50
 }
]
export const CAREER_BY_ID=Object.fromEntries(CAREERS.map((c,i)=>[c.id,{...c,index:i}]))
const defaultCareer={warrior:'metier_0',mage:'metier_1',archer:'metier_4'}
export function careerFor(p){return CAREER_BY_ID[p?.careerId]||CAREER_BY_ID[p?.classConfirmed?defaultCareer[p.classId]:'novice']||CAREER_BY_ID.novice}
export function careerOptions(p){return CAREERS.filter(c=>c.parent===careerFor(p).id)}
export const isNovice=p=>careerFor(p).id==='novice'
export function careerAvailable(p,id,level){const c=CAREER_BY_ID[id];return !!p.classConfirmed&&!!c&&c.parent===careerFor(p).id&&level>=c.level&&(isNovice(p)?(!p.nodes?.length||c.role===p.classId):c.role===p.classId)}
export function initialCareer(p,id,choose){id=defaultCareer[id]||id;const c=CAREER_BY_ID[id];if(!c||c.rank>1||c.id==='super_novice'||!choose(p,c.role))return false;p.careerId=id;return true}
export function evolveCareer(p,id,level,choose){if(!careerAvailable(p,id,level))return false;const c=CAREER_BY_ID[id];if(c.role!==p.classId){const previous={...p,equipped:{...p.equipped},bag:p.bag.map(e=>({...e})),nodes:[...p.nodes]};p.classConfirmed=false;if(!choose(p,c.role)){Object.assign(p,previous);return false}}p.careerId=id;return true}
export const careerAsset=(id,variant='a')=>(import.meta.env?.BASE_URL||'/')+'valebrume/classes/'+id+'/'+variant+'.png'
