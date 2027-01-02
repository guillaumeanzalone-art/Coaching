# Inventaire des assets de Valebrume

## PIXEL SPIDER · 2 janvier 2027

Neuf PNG PixelLab Pro dans `v2/public/pixel-spider/` (53 233 octets). Les index des variantes commencent à zéro. Les fichiers d’icônes contiennent une seule variante. Le cadre se découpe à 14 pixels du bord pour préserver les coins. La bannière garde la zone de texte à gauche.

| Fichier | Pixels | Job PixelLab | Variante | Sujet |
|---|---|---|---|---|
| hall.png | 384 × 160 | 08237a77-f601-4ec4-8ef6-dbc8edadd491 | unique | Salle de force médiévale, mur d’ardoise et forge à droite |
| frame.png | 128 × 80 | 2fab2709-d452-47f2-8f7e-baeb3fe409f7 | unique | Cadre en acier bleui et coins en bronze |
| check.png | 32 × 32 | c22fc485-23b1-47e9-887b-c3811dacd100 | 12 | Coche émeraude |
| start.png | 32 × 32 | 1e151215-f622-451e-aa4d-3bd6bda990f0 | 0 | Triangle ambre |
| pause.png | 32 × 32 | 60616683-9455-45fb-a478-644d2ef8468b | 0 | Repère de repos |
| reset.png | 32 × 32 | 17914aee-db30-45d3-9bbf-097a25c34064 | 4 | Flèche circulaire |
| squat.png | 48 × 48 | 0c4fd10d-b6d5-4b24-bf19-25421b1da5fa | 0 | Chevalier en flexion, barre sur les épaules |
| bench.png | 48 × 48 | e08b11f6-638e-4692-b48c-cf28b2334a17 | 0 | Développé couché |
| deadlift.png | 48 × 48 | f608aac7-7fd0-472d-91c6-b602310a2210 | 0 | Départ du soulevé de terre |

Réemploi des médailles de la Taverne, du bouton en bois d’Amore, des icônes de Valebrume, du livre de Diète et de la police du calendrier. Le livre des statistiques utilise la case supérieure gauche de l’atlas 4 × 4 du HUD. Le catalogue local `v2/src/athletes.js` référence 38 portraits distincts dont 34 APNG avec bloc acTL et quatre PNG fixes. Ce décompte porte sur les fichiers du dépôt, indépendamment des comptes actifs.

## GA Coaching · Royaume de la Fonte · 1er janvier 2027

Le classement utilise désormais les sprites existants de v2/public/athlete-sprites via athleteSprite. Vérification des correspondances à l’ouverture du service sur 37 comptes, dont 33 APNG animés et quatre PNG statiques. Aucun nouveau personnage généré. Les anciens portraits du pack restent archivés, seul le portrait de secours est chargé si nécessaire.

20 PNG natifs dans `v2/public/assets/rpg/`. Première génération avec Pixen, puis 19 générations Pro avec la Taverne comme référence de contour, détail et ombrage. Quota de l'abonnement, aucun achat. Décors opaques, autres PNG avec alpha. Les index commencent à zéro. Les planches de sélection restent dans PixelLab. Slugs contrôlés dans `v2/src/athletes.js`. Aucun portrait envoyé. Le bandeau sert au retour d'XP et le panneau utilise un cadre extensible. [Capture de contrôle](docs/screenshots/fonte/classement.png).

| Fichier | Pixels | Job PixelLab | Variante | Prompt de base |
|---|---|---|---:|---|
| `home_bg.png` | 320 × 180 | `ac7d05e4-d86a-4063-a025-d3915c5e9b95` | unique | 16-bit pixel art medieval strength guild tavern, slate walls, warm torches, barbells and iron plates, calm dark center for UI, no lettering. |
| `region_squat.png` | 320 × 180 | `7f437185-46f5-41bd-ac12-c956453d8518` | unique | 16-bit pixel art snowy mountain stronghold, stone stairs carved into a cliff, giant squat rack at the summit, glacier-blue dawn, no lettering. |
| `region_bench.png` | 320 × 180 | `64f91297-7754-4abf-b7a3-a552391cfe05` | unique | 16-bit pixel art dwarven forge, stone bench altar, anvils, molten metal, orange embers and dark iron, no lettering. |
| `region_deadlift.png` | 320 × 180 | `17df9699-6bb0-4340-987c-3a50d425f5d1` | unique | 16-bit pixel art violet crystal mine, heavy chains lifting blocks, iron platform and lanterns, no lettering. |
| `region_camp.png` | 320 × 180 | `bcf59008-daa8-4079-bed6-92e632906e73` | unique | 16-bit pixel art forest training village, ropes, kettlebells, wooden dummies and canvas tents, moss green and amber, no lettering. |
| `leaderboard_board.png` | 192 × 256 | `41b792c1-e0d2-4185-837b-984d42cdb4bf` | unique | front-view wooden tavern ranking board, iron corner brackets, small chains, empty dark center, pixel art UI, no lettering. thin symmetrical rim, square corners, straight edges for nine-slice. |
| `levelup_banner.png` | 256 × 96 | `d367af39-f228-4efb-bdf2-e6b007f4b658` | unique | golden iron pixel art banner, tiny weight plates, sparks, empty dark center, no lettering. |
| `icons/xp_orb.png` | 32 × 32 | `5a033add-dddf-49d2-936e-eeaabeab1ac8` | 29 | glowing blue experience orb, crisp high-contrast pixel art. |
| `icons/emblem_squat.png` | 32 × 32 | `66da5eed-af86-491d-b4b3-823caaef6269` | 35 | glacier-blue pixel art shield, mountain peak and barbell silhouette. |
| `icons/emblem_bench.png` | 32 × 32 | `a156da2e-5452-4819-a21b-71b28120c45a` | 3 | ember-orange pixel art shield, anvil and flame silhouette. |
| `icons/emblem_deadlift.png` | 32 × 32 | `70fd7e1c-6fc9-41c9-9dd5-f0eb43f55383` | 7 | violet pixel art shield, lifting chain and crystal silhouette. |
| `icons/medal_gold.png` | 32 × 32 | `919f9310-960b-4adc-a3a4-36753891d342` | 0 | pixel art gold medal engraved with a tiny iron weight plate, distinct silhouette. |
| `icons/medal_silver.png` | 32 × 32 | `90a855e6-211a-4fcd-a056-2318e7e33129` | 0 | pixel art silver medal engraved with a tiny iron weight plate, distinct silhouette. |
| `icons/medal_bronze.png` | 32 × 32 | `fe242b2f-7fd5-4199-a6da-68b86463162d` | 0 | pixel art bronze medal engraved with a tiny iron weight plate, distinct silhouette. |
| `avatars/avatar_default.png` | 64 × 64 | `70470ac5-c57e-4a65-a583-4163605f4ba7` | 11 | 16-bit pixel art hooded strength guild squire holding a barbell, clear silhouette. |
| `avatars/jolan.png` | 64 × 64 | `96543779-6424-400a-83c9-267cda8c33ad` | 4 | 16-bit pixel art wandering swordsman with a steel-blue scarf, wind curling around an iron barbell. |
| `avatars/lou.png` | 64 × 64 | `d7a677d3-93cf-41e9-a830-1d654ed33056` | 2 | 16-bit pixel art biker knight with a kitten on the shoulder, neon techno accents, lifting an iron barbell. |
| `avatars/benoit.png` | 64 × 64 | `ea35c2f4-7cc3-4b75-942c-24b9291fce34` | 13 | 16-bit pixel art paladin, glowing scroll and golden rays, holding an iron barbell. |
| `avatars/serena.png` | 64 × 64 | `82fc3765-5f53-4a50-a124-deb2455d2010` | 8 | 16-bit pixel art armored queen with crown and royal purple cape, powerful deadlift stance. |
| `avatars/marvin.png` | 64 × 64 | `62ecf949-f157-4220-b1ef-52737276adb2` | 0 | 16-bit pixel art frontier outlaw with wide hat, crimson and gold, blank wanted poster behind him, carrying an iron barbell. |

## GA Coaching · Daily Diète · 29 décembre 2026

Séries du journal · réemploi de la flamme PixelLab `v2/public/diet-pixel/energy.png` du registre ci-dessous. Paliers, animation par pas et mode réduit côté interface. Aucune nouvelle génération.

[Registre des vingt icônes et identifiants PixelLab](docs/DAILY_DIET.md#registre-pixellab) · exports transparents 64 × 64 px dans `v2/public/diet-pixel/`. Réutilisation du cadre PixelLab du calendrier et des sprites des athlètes. [Captures](docs/screenshots/daily-diet/).

Cinq icônes du lot Calendrier communautaire du 21 décembre complètent les visuels de décembre sous `v2/public/calendar-pixel/community-*.png`. [Rendus](docs/screenshots/calendar-community/).

L’inventaire couvre les fichiers d’exécution présents dans Git et les références d’origine consignées. La bibliothèque privée PixelLab peut contenir des variantes ou animations supplémentaires. Pour l’initialisation de cette mémoire, aucune nouvelle génération n’a été lancée.

## Registres à consulter

[Profils cinématographiques de Carl, Marvin et Camille](docs/athlete-art/README.md) : trois panoramas Pro de 792 × 336 pixels, huit directions de Carl et quatre frames Idle, exports, identifiants, fichiers de production et captures du 21 décembre 2026.

Le calendrier de GA Coaching possède son propre [registre PixelLab du 17 décembre 2026](docs/calendar-design/README.md), avec les cinq planches de référence, puis les huit icônes d'exécution, le cadre 9-slice et la police pixel de la rubrique **CALENDRIER ET RDV**, leurs identifiants de création et les captures du rendu.

| Domaine | Fichiers et références | Usage |
|---|---|---|
| Amore | [Générations et tilesets](v2/public/valebrume/ultimate/town/amore-v4/sources.json), [tuiles](v2/public/valebrume/ultimate/town/amore-v4/tiles.js), [objets](v2/public/valebrume/ultimate/town/amore-v4/objects.js) | Six planches de terrain, dont la rivière réutilisée. Transitions, objets détourés et fondu de premier plan sur une grille de 16 px. |
| Forêt des Malices | [Manifeste terrain et décor](v2/public/valebrume/ultimate/forest/assets.js) | UUID associés aux planches, cellules et découpes. Les cartes sont recomposées en salle par le moteur. |
| Autres biomes | [Sources des décors](v2/public/valebrume/ultimate/dungeon-art/sources.json), [intégration](v2/public/valebrume/ultimate/dungeon-art.js) | Sols, murs et accessoires des salles, des cryptes et des biomes ultérieurs selon leurs styles actifs. |
| Anzalone | [Animations](v2/public/valebrume/ultimate/new-art/animations.js), [ancrages des armes](v2/public/valebrume/ultimate/new-art/weapon-anchors.js), [armure portée au repos sud](v2/public/valebrume/ultimate/new-art/anzalone_gelee_sud_idle.png) | Sprites et poses directionnelles. L’armure sud est un sprite entier. Les autres poses suivent les ressources réellement disponibles. |
| Blops, morts-vivants et autres monstres | [Registre des animations et impacts](v2/public/valebrume/ultimate/monster-data.js), [adaptation des mouvements](v2/public/valebrume/ultimate/monster-motion.js), [sprites des monstres](v2/public/valebrume/ultimate/monsters) | Idle, déplacement, impact, attaques et mort selon le monstre. Les directions et clips disponibles varient. |
| Jumeaux | [Combat et événements](v2/public/valebrume/ultimate/twins.js), [planches des Jumeaux](v2/public/valebrume/ultimate/twins) | Joé utilise les exports de Noé et Noan ceux de Jolan. Le registre distingue les deux acteurs, leurs projectiles et leurs portraits. |
| Jonathan et autres boss | [Registre de rendu](v2/public/valebrume/ultimate/boss-visuals.js), [Jonathan](v2/public/valebrume/ultimate/jonathan), [exports d’acteurs](v2/public/valebrume/ultimate/boss-characters) | Costumes et animations utilisés pour les boss concernés. Des visuels des boss tardifs restent génériques. |
| Équipement | [Correspondances des PNG](v2/public/valebrume/ultimate/ground-loot.js), [fichiers d’interface](v2/public/valebrume/ultimate/ui) | Quatorze correspondances, dont les deux Uniques des Jumeaux. Le moteur réemploie le même visuel pour chaque grade d’une pièce. Les icônes sont distinctes des sprites portés. |
| Cartes | [Cadre et planches](v2/public/valebrume/ultimate/cards), [registre des illustrations](v2/public/valebrume/ultimate/cards/assets.js) | Quinze entrées, dont Portier, et leur cadre. Textes, descriptions et bonus restent des données du jeu. |
| Interface | [Portail et récompenses](v2/public/valebrume/ultimate/ui/expedition-sources.json), [portes](v2/public/valebrume/ultimate/ui/door-art/sources.json), [augmentations et fin de run](v2/public/valebrume/ultimate/ui/run-art/sources.json), [HUD](v2/public/valebrume/ultimate/ui/hud) | Visuels dynamiques par type de salle, carte d’augmentation, icônes HUD et composants de résultat. |
| Atelier, Tourments et Clémence | [Manifeste PixelLab](v2/public/valebrume/ultimate/endgame-art/sources.json), [rendu](v2/public/valebrume/ultimate/endgame-art.js) | Acteurs, statues, cadres, emblèmes et décors. Les pièces utilisent des régions de la statue correspondante. |
| Bilan GA Coaching | [Six PNG de jauge](v2/public/training/session-gauges) | Paires sommeil, hydratation et douleur réutilisées sur les quatre jauges de séance. |

## Chapitre du 8 décembre

- [Registre des exports](v2/public/valebrume/ultimate/chapter/animations.js) · UUID de chaque acteur et de chaque groupe d’animation, dimensions natives et des cellules, ordre des directions et nombre de frames par ligne. `frameMs` est le tempo d’intégration choisi quand l’export ne livre pas la durée. Les frames sont conservées à l’échelle native, regroupées par clip. Les rotations complètent les directions dont le clip est absent, avec miroir pour les paires est/ouest disponibles.
- [Durées exposées par PixelLab](docs/valebrume-pixellab-frame-timings.json) · 74 groupes inspectés avec le Workbench, une direction exportée par groupe. Les 74 échantillons indiquent 100 ms par frame. Cette valeur est celle du lecteur PixelLab et peut être normalisée. Les ZIP ne contiennent pas le tempo d’origine. Le moteur conserve ses timings d’anticipation et d’impact.
- [Catacombes et lave](v2/public/valebrume/ultimate/chapter/terrain.js) · quatre atlas, seize masques Wang par planche. Catacombes `634071b8-9d96-4fc6-a591-d0c3eb968353`, profondeurs `9267063e-4104-4721-af81-4673888e654b`, crypte `47bccd5b-6f37-49ff-88c7-a0b52e14cc69` et lave/basalte `2776a032-c095-4a29-aa2b-e068f202d70f`.
- [Effets et dossiers](v2/public/valebrume/ultimate/chapter/sources.json) · effets raster de Portier issus des générations déjà lancées, et couronne découpée dans le sprite natif du Roi Blop. Le MCP expose le nom des dossiers mais aucun inventaire de leurs membres. Les fiches ont été retrouvées par type d’asset et par prompt. Aucune nouvelle génération n’a été lancée durant ce lot.
- Marvin et Clara utilisent leurs cellules 88 × 88 entières. Dans les anciens exports de 64 px, le bas des chaussures était rogné lors de la découpe des frames. Le rendu pose chaque frame sur la ligne de pied mesurée, avec ombre, occlusion et coordonnées d’interaction du monde.

## Quelques identifiants conservés

| Création | Identifiant PixelLab |
|---|---|
| Rivière d’Amore | `70e1dbb9-1a0b-47bf-84fa-7dfdf1d142fb` |
| Terre d’Amore | `f2bab975-4f8c-4de1-a826-5ff59316c481` |
| Raccord de terrain d’Amore | `e9e955cf-b993-4b01-88d4-0df04f04c0b4` |
| Pavés de la place d’Amore | `51de67ff-a45a-436c-aa7e-f70044183121` |
| Terrain des Tourments | `1736ca6c-06f3-4177-8fed-182107ae696c` |
| Clara Magicarpe | `74b03e69-c783-4a17-9e8e-bd0f5f00201f` |
| Marvin | `447586a5-21b0-41aa-bc83-123180e0dd47` |
| Clémence | `c8f4f471-9603-433f-9342-ebbebf7bac95` |
| Porte combat | `c73fadb9-7602-5ddf-b658-3cefb07afd57` |
| Porte élite | `ff1080cb-8910-5bf0-82e8-5f69fcb52f04` |
| Porte boss | `c7e7fd20-e575-5cd7-98c2-7b488cc6b641` |

Les manifests détaillent les autres UUID, les IDs de jobs et les sources réutilisées quand ces métadonnées ont été conservées. Les 14 illustrations d’équipement et les 15 entrées de cartes ont une correspondance locale. Certaines illustrations héritées ne disposent pas d’un ID PixelLab attesté dans Git. Ajouter le lien d’origine quand l’export a été vérifié.

## Ajout d’un export

Vérifier la silhouette, la transparence, l’orientation et le point des pieds. Une grille de variantes demande de référencer les cellules réellement retenues. Ajouter la provenance à côté du manifeste concerné, placer l’original ou l’export modulaire dans son dossier d’exécution, puis vérifier l’asset dans une scène réelle. Éviter les URLs signées et les accès PixelLab dans les fichiers partagés. [Captures actuelles](docs/screenshots/README.md)
## Lot du 9 décembre 2026 · Vidéos et décors

- Les 14 MP4 WeTransfer ont été lus dans Edge. Ils mesurent 1280 × 720, durent environ 5 à 18 secondes et occupent ensemble 55 546 210 octets. Les empreintes SHA-256 correspondent aux originaux du ZIP. Le lecteur charge chaque clip au lancement de sa scène, automatique ou manuelle. [Dossier des vidéos](v2/public/valebrume/ultimate/chapter/cinematics) · [Registre](v2/public/valebrume/ultimate/chapter/cinematics.js)
- L’archive contient uniquement des vidéos. Le lot réutilise le sprite et le clip de pièce de Flop déjà présents dans le projet. Les spritesheets des attaques et une vidéo dédiée à Flop/Honeypixel restent à identifier. [Assets de Flop](v2/public/valebrume/ultimate/chapter/flop)
- Les trente plans Catacombes et Lava assemblent les atlas de terrain existants, des cercueils, piliers, autels, cristaux et roches déjà présents. Le manifeste PixelLab des animations actuelles reste la référence pour les clips des Jumeaux et de Portier. [Atlas de terrain](v2/public/valebrume/ultimate/chapter/terrain.js)
## Salles PvE importées le 10 décembre 2026

Les salles sont conservées en 256 × 256 et affichées à une échelle entière. Quand l’export contient des calques, le mobilier est trié à sa base et les masques d’ombre sont convertis en transparence. Les collisions au sol et les raccords du vestibule sont décrits dans le module de salles importées. [Assets](v2/public/valebrume/ultimate/chapter/rooms) · [Géométrie](v2/public/valebrume/ultimate/chapter/imported-rooms.js)

| Fichier | Room PixelLab |
|---|---|
| `sunken.png` | `a86e4cd7-a046-4468-9659-31a886608d61` |
| `ossuary.png` | `7baaad8e-23d1-4d5a-a546-98e89885ed70` |
| `bone.png` | `ce62f345-2078-455b-a605-6657ca97df70` |
| `cinder.png` | `2abb71cb-0ed5-4b9b-9263-a9f581419906` |
| `emberforge.png` | `4882bd9a-aacd-48ee-9895-c9f68e21184f` |
| `ashstore.png` | `0faa5317-9947-4c62-806f-153ac5bc4047` |
| `ashforge.png` | `160da57f-7bfb-4234-a6d1-a584e8b2f6a2` |
| `embervault.png` | `50fb0134-7841-44bd-b709-c0df7a140b3f` |
## Animations de la refonte de difficulté

| Acteur | Création PixelLab | Intégration |
|---|---|---|
| Célia | Personnage `a46a5fb5-7b86-43c7-94dd-4b0dd1d26274`, Fracture du Vide `50487ec1-42d3-4ba0-91f0-d364f1d908a3`, Marche martiale `6d082d8b-2aa2-476b-877d-a06a09bce799` | Trois directions animées, neuf poses par direction en 96 × 96, dans [celia](v2/public/valebrume/ultimate/chapter/celia/). |
| Serena | Personnage `4463fb81-265c-4f37-8cfa-349353cedc63`, pose royale `dd65e61c-4191-4ff8-a800-5a7bbeec0845`, Sceptre boréal `1171fb91-48d2-436f-a908-70d043c34172` | Huit rotations d’origine, pose royale sud et incantation dans quatre directions, neuf poses par direction, dans [serena](v2/public/valebrume/ultimate/chapter/serena/). Les rotations 64 × 64 sont centrées dans des cellules de 88 × 88 sans mise à l’échelle. |

Les variantes ouest sont jouées en miroir lorsqu’elles le permettent. Les diagonales sans clip dédié reprennent le mouvement latéral. Les halos et particules réemploient les PNG d’effets du chapitre. Le registre conserve les dimensions, directions et durées choisies. [Registre](v2/public/valebrume/ultimate/chapter/animations.js)
