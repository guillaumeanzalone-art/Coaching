const spriteBase = (import.meta.env?.BASE_URL ?? '/') + 'athlete-sprites/'

const athleteList = [
  {
    "id": "rudy",
    "name": "Rudy",
    "emoji": "🏋️",
    "bodyWeight": 59.0,
    "profileImage": spriteBase + "rudy.png",
    "programKey": "rudy",
    "blockCount": 0,
    "cloudSlug": "rudy"
  },
  {
    "id": "allan",
    "name": "Allan",
    "emoji": "🏋️",
    "bodyWeight": 66.0,
    "profileImage": spriteBase + "allan.png",
    "programKey": "allan",
    "blockCount": 0,
    "cloudSlug": "allan"
  },
  {
    "id": "camille",
    "name": "Camille",
    "emoji": "🏋️",
    "bodyWeight": 69.0,
    "profileImage": spriteBase + "camille.png",
    "programKey": "camille",
    "blockCount": 0,
    "cloudSlug": "camille"
  },
  {
    "id": "carl",
    "name": "Carl",
    "emoji": "🏋️",
    "bodyWeight": null,
    "profileImage": spriteBase + "carl.png",
    "programKey": "carl",
    "blockCount": 0,
    "cloudSlug": "carl"
  },
  {
    "id": "alexandre",
    "name": "Alexandre",
    "emoji": "🏋️",
    "bodyWeight": 74.0,
    "profileImage": spriteBase + "alexandre.png",
    "programKey": "alexandre",
    "blockCount": 1,
    "cloudSlug": "alexandre"
  },
  {
    "id": "guillaume",
    "name": "Anzalone",
    "emoji": "👑",
    "bodyWeight": 120.0,
    "profileImage": spriteBase + "guillaume.png",
    "programKey": "guillaume",
    "blockCount": 1,
    "cloudSlug": "guillaume"
  },
  {
    "id": "benjamin",
    "name": "Benjamin",
    "emoji": "🏋️",
    "bodyWeight": null,
    "profileImage": spriteBase + "benjamin.png",
    "programKey": "benjamin",
    "blockCount": 0,
    "cloudSlug": "benjamin"
  },
  {
    "id": "benoit",
    "name": "Benoît",
    "emoji": "🏋️",
    "bodyWeight": 107.0,
    "profileImage": spriteBase + "benoit.png",
    "programKey": "benoit",
    "blockCount": 1,
    "cloudSlug": "benoit"
  },
  {
    "id": "celia",
    "name": "Celia",
    "emoji": "🏋️",
    "bodyWeight": 63.0,
    "profileImage": spriteBase + "celia.png",
    "programKey": "celia",
    "blockCount": 1,
    "cloudSlug": "celia"
  },
  {
    "id": "charles",
    "name": "Charles",
    "emoji": "🏋️",
    "bodyWeight": 74.0,
    "profileImage": spriteBase + "charles.png",
    "programKey": "charles",
    "blockCount": 1,
    "cloudSlug": "charles"
  },
  {
    "id": "magicarpe",
    "name": "Clara Magiclarpe",
    "emoji": "🐟",
    "bodyWeight": 78.0,
    "profileImage": spriteBase + "magicarpe.png",
    "programKey": "magicarpe",
    "blockCount": 1,
    "cloudSlug": "magicarpe"
  },
  {
    "id": "clemence",
    "name": "Clémence Camilli",
    "emoji": "✨",
    "bodyWeight": 69.0,
    "profileImage": spriteBase + "clemence.png",
    "programKey": "clemence",
    "blockCount": 1,
    "cloudSlug": "clemence"
  },
  {
    "id": "clemosaurus",
    "name": "Clemosaurus",
    "emoji": "🦖",
    "bodyWeight": 105.0,
    "profileImage": spriteBase + "clemosaurus.png",
    "programKey": "clemosaurus",
    "blockCount": 1,
    "cloudSlug": "clemosaurus"
  },
  {
    "id": "dorian",
    "name": "Dorian",
    "emoji": "🛹",
    "bodyWeight": 97.0,
    "profileImage": spriteBase + "dorian.png",
    "programKey": "dorian",
    "blockCount": 1,
    "cloudSlug": "dorian"
  },
  {
    "id": "duane",
    "name": "Duane",
    "emoji": "🪖",
    "bodyWeight": 93.0,
    "profileImage": spriteBase + "duane.png",
    "programKey": "duane",
    "blockCount": 1,
    "cloudSlug": "duane"
  },
  {
    "id": "flop",
    "name": "Flop",
    "emoji": "🎰",
    "bodyWeight": 78.0,
    "profileImage": spriteBase + "flop.png",
    "programKey": "flop",
    "blockCount": 1,
    "cloudSlug": "flop"
  },
  {
    "id": "hugo",
    "name": "Hugo",
    "emoji": "🎮",
    "bodyWeight": 97.0,
    "profileImage": spriteBase + "hugo.png",
    "programKey": "hugo",
    "blockCount": 1,
    "cloudSlug": "hugo"
  },
  {
    "id": "janel",
    "name": "Janel",
    "emoji": "🍪",
    "bodyWeight": 84.0,
    "profileImage": spriteBase + "janel.png",
    "programKey": "janel",
    "blockCount": 2,
    "cloudSlug": "janel"
  },
  {
    "id": "jolan",
    "name": "Jolan",
    "emoji": "🐉",
    "bodyWeight": 89.0,
    "profileImage": spriteBase + "jolan.png",
    "programKey": "jolan",
    "blockCount": 1,
    "cloudSlug": "jolan"
  },
  {
    "id": "jonathan",
    "name": "Jonathan",
    "emoji": "🌴",
    "bodyWeight": 101.0,
    "profileImage": spriteBase + "jonathan-bull.png",
    "programKey": "jonathan",
    "blockCount": 1,
    "cloudSlug": "jonathan"
  },
  {
    "id": "kaoutar",
    "name": "Kaoutar",
    "emoji": "🇲🇦",
    "bodyWeight": 60.0,
    "profileImage": spriteBase + "kaoutar.png",
    "programKey": "kaoutar",
    "blockCount": 2,
    "cloudSlug": "kaoutar"
  },
  {
    "id": "killian",
    "name": "Killian",
    "emoji": "📈",
    "bodyWeight": 67.0,
    "profileImage": spriteBase + "killian.png",
    "programKey": "killian",
    "blockCount": 2,
    "cloudSlug": "killian"
  },
  {
    "id": "lou",
    "name": "Lou",
    "emoji": "🐉",
    "bodyWeight": 63.0,
    "profileImage": spriteBase + "lou.png",
    "programKey": "lou",
    "blockCount": 2,
    "cloudSlug": "lou"
  },
  {
    "id": "louis",
    "name": "Louis",
    "emoji": "⚡",
    "bodyWeight": 117.0,
    "profileImage": spriteBase + "louis.png",
    "programKey": "louis",
    "blockCount": 1,
    "cloudSlug": "louis"
  },
  {
    "id": "lucine",
    "name": "Lucine",
    "emoji": "🐈",
    "bodyWeight": 63.0,
    "profileImage": spriteBase + "lucine.png",
    "programKey": "lucine",
    "blockCount": 1,
    "cloudSlug": "lucine"
  },
  {
    "id": "malo",
    "name": "Malo",
    "emoji": "🐉",
    "bodyWeight": 105.0,
    "profileImage": spriteBase + "malo.png",
    "programKey": "malo",
    "blockCount": 1,
    "cloudSlug": "malo"
  },
  {
    "id": "marvin",
    "name": "Marvin",
    "emoji": "🏆",
    "bodyWeight": 83.0,
    "profileImage": spriteBase + "marvin.png",
    "programKey": "marvin",
    "blockCount": 1,
    "cloudSlug": "marvin"
  },
  {
    "id": "matthieu",
    "name": "Matthieu",
    "emoji": "🎣",
    "bodyWeight": 70.0,
    "profileImage": spriteBase + "matthieu.png",
    "programKey": "matthieu",
    "blockCount": 1,
    "cloudSlug": "Matthieu"
  },
  {
    "id": "maxence",
    "name": "Maxence",
    "emoji": "👑",
    "bodyWeight": 74.0,
    "profileImage": spriteBase + "maxence.png",
    "programKey": "maxence",
    "blockCount": 1,
    "cloudSlug": "maxence"
  },
  {
    "id": "metaknight",
    "name": "Metaknight",
    "emoji": "🐈",
    "bodyWeight": 58.7,
    "profileImage": spriteBase + "metaknight.png",
    "programKey": "metaknight",
    "blockCount": 2,
    "cloudSlug": "metaknight"
  },
  {
    "id": "noe",
    "name": "Noé",
    "emoji": "🌀",
    "bodyWeight": 93.0,
    "profileImage": spriteBase + "noe.png",
    "programKey": "noe",
    "blockCount": 1,
    "cloudSlug": "Noe"
  },
  {
    "id": "sarah",
    "name": "Sarah",
    "emoji": "🌑",
    "bodyWeight": 57.0,
    "profileImage": spriteBase + "sarah.png",
    "programKey": "sarah",
    "blockCount": 1,
    "cloudSlug": "sarah"
  },
  {
    "id": "saya",
    "name": "Saya",
    "emoji": "🌋",
    "bodyWeight": 90.0,
    "profileImage": spriteBase + "saya.png",
    "programKey": "saya",
    "blockCount": 2,
    "cloudSlug": "saya"
  },
  {
    "id": "serena",
    "name": "Serena",
    "emoji": "💍",
    "bodyWeight": 76.0,
    "profileImage": spriteBase + "serena.png",
    "programKey": "serena",
    "blockCount": 1,
    "cloudSlug": "serena"
  },
  {
    "id": "timothee",
    "name": "Timothée",
    "emoji": "🏋️",
    "bodyWeight": null,
    "profileImage": spriteBase + "timothee.png",
    "programKey": "timothee",
    "blockCount": 0,
    "cloudSlug": "timothee"
  },
  {
    "id": "tom",
    "name": "Tom Deneuville",
    "emoji": "🐻‍❄️",
    "bodyWeight": 119.0,
    "profileImage": spriteBase + "tom.png",
    "programKey": "tom",
    "blockCount": 1,
    "cloudSlug": "tom"
  },
  {
    "id": "gibertini",
    "name": "Tom Gibertini",
    "emoji": "🍔",
    "bodyWeight": 80.0,
    "profileImage": spriteBase + "gibertini.png",
    "programKey": "gibertini",
    "blockCount": 2,
    "cloudSlug": "gibertini"
  },
  {
    "id": "yann",
    "name": "Yannick",
    "emoji": "☀️",
    "bodyWeight": 105.0,
    "profileImage": spriteBase + "yann.png",
    "programKey": "yann",
    "blockCount": 1,
    "cloudSlug": "yann"
  }
]

export const athletes = athleteList
  .slice()
  .sort((a, b) =>
    a.name.localeCompare(
      b.name,
      'fr',
      { sensitivity: 'base' }
    )
  )

export function getAthlete(athleteId) {
  return athletes.find(
    (athlete) => athlete.id === athleteId
  ) ?? null
}
