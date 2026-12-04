import { athleteSpriteUrl } from './athlete-sprites.js'

const athleteList = [
  {
    "id": "rudy",
    "name": "Rudy",
    "emoji": "🏋️",
    "bodyWeight": 59.0,
    "profileImage": "data:image/webp;base64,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",
    "programKey": "rudy",
    "blockCount": 0,
    "cloudSlug": "rudy"
  },
  {
    "id": "allan",
    "name": "Allan",
    "emoji": "🏋️",
    "bodyWeight": 66.0,
    "profileImage": "data:image/webp;base64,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",
    "programKey": "allan",
    "blockCount": 0,
    "cloudSlug": "allan"
  },
  {
    "id": "camille",
    "name": "Camille",
    "emoji": "🏋️",
    "bodyWeight": 69.0,
    "profileImage": "data:image/webp;base64,UklGRhAKAABXRUJQVlA4IAQKAADwNQCdASqAAIAAPsFWo06npCKiJpTs2PAYCWgArs4BVb6uZyeUn5H/m/D6Yf75vAedI07OkXZFbZ/X6aNeXutkFF3RssuxT3tBGJ7vO+j/TO8RYT+nKIrUQM6z2yo/fb0uS/+Xs+pYuCOnjEsqH2AeGhV4R3O8/k+ik9PfgPj66GrU2oVt1okbHPBsv1NqHgtvZJI+9GJnogzn+EPh3m9RJFDmt1I0bzlHyUcY2A6wGpeB93tLlxBe6HCRvGLT0lTjIFmhp7OsW/LJcbHSiWGcCb0eqIVyijsCRKI5vvxr2KJotI1jpbBGj2l2Ta1XusSvJaK/WY1cW2/PbcVjDtxEdGjopsVCszfhMqZHNEl0tiMV6YYzulUK16sQyBwpfbo7MtiTor5DyrY9wGCfXMFApodW5jj71EuDnzFTn7napUwk+Hel8v5+sovrQpiGAnxOFDB7yj/PhJ17beYIVj/Kd5/hgIGWslHZhZxyWARsdqkkdmd77yW6mS3NoQJnO24Md4kdEGN/6A0ltqgdTrR42LDAIfpjrIllHwFpsClnknE46xENRS9kbpkabe0Swls0Qx0zywJaIAD+3Jds3dnIDN59OXOUMSyl/TjQd2wiGpQBbaHNC6F1jQuuoXZJ6nLBHAVEEVNWNJ+ssYcMUyvEDmpwwwOxlUba7hoSgy9H7giwq/V+KB9qQkXun3ShSVhXMzu6p2p1jl98fDz8EwlCp72p6h5i04c479oJIyMlk33ZW3SFtwosLDhrlfWs7LNT6TWqXT3eZqvDFmI6nokCdeRayNTac3vu+Y3ECcaHfLFyA4d1R3bcu1/9sWTD7EyWYFQHegDeFQUSFf4LLR2RufbhXZBdym8vtLH9Mf8gJthFtPDMrh2ITpzzzw9sXwga8OQrv289iIged389B6QaKQZAbDM7YL042R3MtahfugW8ffFSG296vj33tiMJ05AjoD0v/I27UoonOxobtXUKkt+hGamlxpxRR/XOI2GeC3KB/y6b4yYcwXjn+/zTqLIqBRtO8qj74xQpCp4lM3dHfU+eKh2SYAgchNHJcxRirwYsz511KR2NfYuLDKUHUSuAo64FE4RGASkHc1411Hs7THT9z4w6xm2/C9jmih+wI3Yon/IvwMFmawvhaAVmKx6yUacFvfYLqCnjoyuF/wVLBwB2VNx5wl7gdJ+SmczGwSE6lETbSMVlkETUCiGRF4tvE4uLP4LPFAnFeaRr24Z3u+Z8sn0U6xpMrCUnbS9UnKrLAzbPuMfQrtEraDBp1roaDMXIV5lrn118mVJ26lVRvIP+gRQ3PTsJb9YVfsoDbvR8doM8fF/89ZJ7gO4EKG3k9ONnVOy7decBc7FO8Pbt5X9XDt98ASK0DhN8NX6MqjshjL6ZFel4d1QkFRWBTb5KDcs9tk4/BeWUPSNyeAoyaCFnbGJOD/l8JUMR0OuoZl7P6idtTnxRsA80JOptl5QO6XoG6Merl7zhEl4S3LFJYp6TNYDp363W6OFXIrkhqt2Q+O9SoT4ADO8E0UpA3A2Lc9H5jLGDBCGcFDluoZVC8DWCvUh1ekn8oPQgUVAEWf1/kukrG38V7I/CdikAwfTrRgfUwtnQgcUYZYSInEsSwon7obWeBaTOVry0wqoWHbbJkYGNMT/Akf29YjGdr/JGlVfWshSIzZBkJOVA6xfRpBXVdrvSQmytHEnyfCqJt61OdLYv8w5PdZWu1ojTvHO1xIHsa3C/aBEDjgiutOLTejPUlcxdbOA40LY5aPc42dg8cXr1QwKWKAnanlTQUMOzmWT7VtzI7GSbMHlVZjKsTNIdH8oFo9XbE5lgK0qHVshpmwDpwmztI1CpF8QR9zdiReDONeqikU4BdhF2E0E8UDdGpuuyOdD/qAFlLR1UWQ1pd7YWUwjdYts7UZNOdjW3agQCCtGQ1uC/k6QkoxXdEVLtTmhn+LOv3WhGTjzQalCB6mFt8p04mKhHd9axNzIZaKpPn5yqtnCbE+6szyWBvVvKI7xiuP5/iwTtfOkJnStuoNx2xrzBtzV8wlIAavqL47FaWzmIYwF1wHIJOWBz4bEG21cDNbrFQY5Hrs0NuG8wiMLAb9gG+IkLyJ8fXo02j582PKiZevzCTjY4JftYgl3h36dKxOujAfMzdylkmK9tjXWdurA0F9XfuOlNewDx8XEuKigFkYszDKMVLkU0vYPOtcgg4l1EJczt9N6MwwVpKawPy25QvJoxZYcW3esTqD85eARTnuKPbPYPtnQ4Ylz1dD4QiwbpId6XNWqv8LoOlLC3aNXVRItrHQWV+H1ApK1qvsoX0Pu+Gvyfkn5gKbbQpLweuvKq8yOwgPJoVL0Jm2s0VhBIP4C89elmyumVD7oiDVEn8aiOVnBU38gMb/0CetYJ/NEmdyEz2IfYpTD/woWDzLgF5ysMGruzInCzrlsaNhyUoCHWI4ATjaCnsAld4nuKIX8UclMCwP9lNdSkpI1zEyn6GTJjJHoxTz99ITvd4yhZ1TzDdYF79yUnTwM9uUW+IpKmxbpcdyJbzEgij9JtKnTzpzVxBB8UP+8ANh3YpBAR54JOeSYEg74aKNtdTZS7mA8ouZl+9RmQ2vP5OfiJn8fjjAOgqXUkRH8RVa9I28K77NLG7M96mXRJrHw/U3hbhSYBTKA5O91ThE4eHvS9vbksvTkPUzE1v/vb03nF43RlZo0VM9j9MG1JgG6/4NotG4sYdjHox1Q0DuhJ+lhBJAuGFGP9W8d0adIKX5Sm8s/xbvRD+2cB/VHhEp5zqCqmHaDpOQt9DxI2OHc8sV6p2NfVjRFaU6XbcZEfsFflzMrtX2v3si4xQJkevuYV/TH0D/JYcZxrvXvFu6NC5QxKGUGHSLtEVOw+k8KhapO/Ss9lfmtWlamCYAJsYU2aTNRvQ+ljlS7hXU0xw8H9zNFuwbotddPufo0W4N00WWP6+qS0kXeIYZbTA4nJK0op5xX9sqvitaqahd+f8xzbJ6fbSgYMnquaHwxwrZ+0lcQTGDmyah790MdMI/k6G2ZXjW2luU+fvETEJltGY8X79+3fuwZd2p/lRHME5pg25FsY4RSTxGlRsDr48H4JSGZ3AIv5cDlJ0QUD3pc86TAOB2f7NLXCJvnxIr41kwzmhyIX2rBx4mmpC7Q+XvYX6g3UMj1uzdLTErI2bCgbLeSLKGzKmyxSaGOmhO3TR+Y1F0PzDywtwN0RwsjpFrMgpdt3ZSQ+HQl5n4frWen2/9kKi3L2oW2wqiS/iSMilSx9bK2bUPLLYf9s4RzMJyzbx2iidmskb7+2QM9c4sWFUpk1Mk96Jr3IY0n8fskf7jjHwHu3u5Jg/xAmHm+9iJ8Xu4DZXcoUxHTAsuJ4GPm/KSSukCME9bgF3n4Koesw/8IvrgW4N5zFlCcWbaCByONSVYAAAA==",
    "programKey": "camille",
    "blockCount": 0,
    "cloudSlug": "camille"
  },
  {
    "id": "alexandre",
    "name": "Alexandre",
    "emoji": "🏋️",
    "bodyWeight": 74.0,
    "profileImage": "avatar-alexandre.png?v=portier-20261204",
    "programKey": "alexandre",
    "blockCount": 1,
    "cloudSlug": "alexandre"
  },
  {
    "id": "guillaume",
    "name": "Anzalone",
    "emoji": "👑",
    "bodyWeight": 120.0,
    "profileImage": "avatar-guillaume.png",
    "programKey": "guillaume",
    "blockCount": 1,
    "cloudSlug": "guillaume"
  },
  {
    "id": "benjamin",
    "name": "Benjamin",
    "emoji": "🏋️",
    "bodyWeight": null,
    "profileImage": "avatar-benjamin.webp",
    "programKey": "benjamin",
    "blockCount": 0,
    "cloudSlug": "benjamin"
  },
  {
    "id": "benoit",
    "name": "Benoît",
    "emoji": "🏋️",
    "bodyWeight": 107.0,
    "profileImage": "avatar-benoit.png",
    "programKey": "benoit",
    "blockCount": 1,
    "cloudSlug": "benoit"
  },
  {
    "id": "celia",
    "name": "Celia",
    "emoji": "🏋️",
    "bodyWeight": 63.0,
    "profileImage": "avatar-celia.png",
    "programKey": "celia",
    "blockCount": 1,
    "cloudSlug": "celia"
  },
  {
    "id": "charles",
    "name": "Charles",
    "emoji": "🏋️",
    "bodyWeight": 74.0,
    "profileImage": "avatar-charles.png",
    "programKey": "charles",
    "blockCount": 1,
    "cloudSlug": "charles"
  },
  {
    "id": "magicarpe",
    "name": "Clara Magiclarpe",
    "emoji": "🐟",
    "bodyWeight": 78.0,
    "profileImage": null,
    "programKey": "magicarpe",
    "blockCount": 1,
    "cloudSlug": "magicarpe"
  },
  {
    "id": "clemence",
    "name": "Clémence Camilli",
    "emoji": "✨",
    "bodyWeight": 69.0,
    "profileImage": "avatar-clemence.png?v=20260916-v251",
    "programKey": "clemence",
    "blockCount": 1,
    "cloudSlug": "clemence"
  },
  {
    "id": "clemosaurus",
    "name": "Clemosaurus",
    "emoji": "🦖",
    "bodyWeight": 105.0,
    "profileImage": "avatar-clemosaurus.png",
    "programKey": "clemosaurus",
    "blockCount": 1,
    "cloudSlug": "clemosaurus"
  },
  {
    "id": "dorian",
    "name": "Dorian",
    "emoji": "🛹",
    "bodyWeight": 97.0,
    "profileImage": "avatar-dorian.png",
    "programKey": "dorian",
    "blockCount": 1,
    "cloudSlug": "dorian"
  },
  {
    "id": "duane",
    "name": "Duane",
    "emoji": "🪖",
    "bodyWeight": 93.0,
    "profileImage": "avatar-duane.png",
    "programKey": "duane",
    "blockCount": 1,
    "cloudSlug": "duane"
  },
  {
    "id": "flop",
    "name": "Flop",
    "emoji": "🎰",
    "bodyWeight": 78.0,
    "profileImage": "avatar-flop.png",
    "programKey": "flop",
    "blockCount": 1,
    "cloudSlug": "flop"
  },
  {
    "id": "hugo",
    "name": "Hugo",
    "emoji": "🎮",
    "bodyWeight": 97.0,
    "profileImage": "avatar-hugo.png",
    "programKey": "hugo",
    "blockCount": 1,
    "cloudSlug": "hugo"
  },
  {
    "id": "janel",
    "name": "Janel",
    "emoji": "🍪",
    "bodyWeight": 84.0,
    "profileImage": null,
    "programKey": "janel",
    "blockCount": 2,
    "cloudSlug": "janel"
  },
  {
    "id": "jolan",
    "name": "Jolan",
    "emoji": "🐉",
    "bodyWeight": 89.0,
    "profileImage": "avatar-jolan.png",
    "programKey": "jolan",
    "blockCount": 1,
    "cloudSlug": "jolan"
  },
  {
    "id": "jonathan",
    "name": "Jonathan",
    "emoji": "🌴",
    "bodyWeight": 101.0,
    "profileImage": "avatar-jonathan.png",
    "programKey": "jonathan",
    "blockCount": 1,
    "cloudSlug": "jonathan"
  },
  {
    "id": "kaoutar",
    "name": "Kaoutar",
    "emoji": "🇲🇦",
    "bodyWeight": 60.0,
    "profileImage": "avatar-kaoutar.png",
    "programKey": "kaoutar",
    "blockCount": 2,
    "cloudSlug": "kaoutar"
  },
  {
    "id": "killian",
    "name": "Killian",
    "emoji": "📈",
    "bodyWeight": 67.0,
    "profileImage": "avatar-killian.png",
    "programKey": "killian",
    "blockCount": 2,
    "cloudSlug": "killian"
  },
  {
    "id": "lou",
    "name": "Lou",
    "emoji": "🐉",
    "bodyWeight": 63.0,
    "profileImage": "avatar-lou.png",
    "programKey": "lou",
    "blockCount": 2,
    "cloudSlug": "lou"
  },
  {
    "id": "louis",
    "name": "Louis",
    "emoji": "⚡",
    "bodyWeight": 117.0,
    "profileImage": "avatar-louis.png",
    "programKey": "louis",
    "blockCount": 1,
    "cloudSlug": "louis"
  },
  {
    "id": "lucine",
    "name": "Lucine",
    "emoji": "🐈",
    "bodyWeight": 63.0,
    "profileImage": "avatar-lucine.png?v=20260805-v121",
    "programKey": "lucine",
    "blockCount": 1,
    "cloudSlug": "lucine"
  },
  {
    "id": "malo",
    "name": "Malo",
    "emoji": "🐉",
    "bodyWeight": 105.0,
    "profileImage": "avatar-malo.png",
    "programKey": "malo",
    "blockCount": 1,
    "cloudSlug": "malo"
  },
  {
    "id": "marvin",
    "name": "Marvin",
    "emoji": "🏆",
    "bodyWeight": 83.0,
    "profileImage": "avatar-marvin-v202.png",
    "programKey": "marvin",
    "blockCount": 1,
    "cloudSlug": "marvin"
  },
  {
    "id": "matthieu",
    "name": "Matthieu",
    "emoji": "🎣",
    "bodyWeight": 70.0,
    "profileImage": "avatar-Matthieu.png",
    "programKey": "matthieu",
    "blockCount": 1,
    "cloudSlug": "Matthieu"
  },
  {
    "id": "maxence",
    "name": "Maxence",
    "emoji": "👑",
    "bodyWeight": 74.0,
    "profileImage": "avatar-Maxence.png",
    "programKey": "maxence",
    "blockCount": 1,
    "cloudSlug": "maxence"
  },
  {
    "id": "metaknight",
    "name": "Metaknight",
    "emoji": "🐈",
    "bodyWeight": 58.7,
    "profileImage": "avatar-Metaknight.png",
    "programKey": "metaknight",
    "blockCount": 2,
    "cloudSlug": "metaknight"
  },
  {
    "id": "noe",
    "name": "Noé",
    "emoji": "🌀",
    "bodyWeight": 93.0,
    "profileImage": "avatar-Noe.png",
    "programKey": "noe",
    "blockCount": 1,
    "cloudSlug": "Noe"
  },
  {
    "id": "sarah",
    "name": "Sarah",
    "emoji": "🌑",
    "bodyWeight": 57.0,
    "profileImage": "avatar-sarah.webp?v=20260921",
    "programKey": "sarah",
    "blockCount": 1,
    "cloudSlug": "sarah"
  },
  {
    "id": "saya",
    "name": "Saya",
    "emoji": "🌋",
    "bodyWeight": 90.0,
    "profileImage": "avatar-saya.png",
    "programKey": "saya",
    "blockCount": 2,
    "cloudSlug": "saya"
  },
  {
    "id": "serena",
    "name": "Serena",
    "emoji": "💍",
    "bodyWeight": 76.0,
    "profileImage": "avatar-serena.png",
    "programKey": "serena",
    "blockCount": 1,
    "cloudSlug": "serena"
  },
  {
    "id": "timothee",
    "name": "Timothée",
    "emoji": "🏋️",
    "bodyWeight": null,
    "profileImage": null,
    "programKey": "timothee",
    "blockCount": 0,
    "cloudSlug": "timothee"
  },
  {
    "id": "tom",
    "name": "Tom Deneuville",
    "emoji": "🐻‍❄️",
    "bodyWeight": 119.0,
    "profileImage": "avatar-tom.png",
    "programKey": "tom",
    "blockCount": 1,
    "cloudSlug": "tom"
  },
  {
    "id": "gibertini",
    "name": "Tom Gibertini",
    "emoji": "🍔",
    "bodyWeight": 80.0,
    "profileImage": "avatar-gibertini.png",
    "programKey": "gibertini",
    "blockCount": 2,
    "cloudSlug": "gibertini"
  },
  {
    "id": "yann",
    "name": "Yannick",
    "emoji": "☀️",
    "bodyWeight": 105.0,
    "profileImage": "avatar-yann.png",
    "programKey": "yann",
    "blockCount": 1,
    "cloudSlug": "yann"
  }
]

export const athletes = athleteList
  .map(athlete => ({...athlete, profileImage: athleteSpriteUrl(athlete, {animate:false}) || athlete.profileImage}))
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
