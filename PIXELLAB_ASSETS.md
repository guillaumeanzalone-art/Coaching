# Inventaire des assets de Valebrume

L’inventaire couvre les fichiers d’exécution présents dans Git et les références d’origine consignées. La bibliothèque privée PixelLab peut contenir des variantes ou animations supplémentaires. Pour l’initialisation de cette mémoire, aucune nouvelle génération n’a été lancée.

## Registres à consulter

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
| Cartes | [Cadre et planches](v2/public/valebrume/ultimate/cards), [registre des illustrations](v2/public/valebrume/ultimate/cards/assets.js) | Quatorze entrées et leur cadre. Textes, descriptions et bonus restent des données du jeu. |
| Interface | [Portail et récompenses](v2/public/valebrume/ultimate/ui/expedition-sources.json), [portes](v2/public/valebrume/ultimate/ui/door-art/sources.json), [augmentations et fin de run](v2/public/valebrume/ultimate/ui/run-art/sources.json), [HUD](v2/public/valebrume/ultimate/ui/hud) | Visuels dynamiques par type de salle, carte d’augmentation, icônes HUD et composants de résultat. |
| Atelier, Tourments et Clémence | [Manifeste PixelLab](v2/public/valebrume/ultimate/endgame-art/sources.json), [rendu](v2/public/valebrume/ultimate/endgame-art.js) | Acteurs, statues, cadres, emblèmes et décors. Les pièces utilisent des régions de la statue correspondante. |
| Bilan GA Coaching | [Six PNG de jauge](v2/public/training/session-gauges) | Paires sommeil, hydratation et douleur réutilisées sur les quatre jauges de séance. |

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

Les manifests détaillent les autres UUID, les IDs de jobs et les sources réutilisées quand ces métadonnées ont été conservées. Les 14 illustrations d’équipement et les 14 entrées de cartes ont une correspondance locale. Certaines illustrations héritées ne disposent pas d’un ID PixelLab attesté dans Git. Ajouter le lien d’origine quand l’export a été vérifié.

## Ajout d’un export

Vérifier la silhouette, la transparence, l’orientation et le point des pieds. Une grille de variantes demande de référencer les cellules réellement retenues. Ajouter la provenance à côté du manifeste concerné, placer l’original ou l’export modulaire dans son dossier d’exécution, puis vérifier l’asset dans une scène réelle. Éviter les URLs signées et les accès PixelLab dans les fichiers partagés. [Captures actuelles](docs/screenshots/README.md)
