# GA Coaching — transition TCG vers RPG d'exploration

## Statut de migration

La **phase 0** (archivage du TCG en façade et arrêt des boosters automatiques) est terminée. La nouvelle exploration est la phase 1 ; les migrations SQL historiques restent inchangées.

- Le jeu de cartes TCG est **retiré de la navigation** et son code est conservé en archive dans `v2/src/tcg-*`, `v2/public/tcg` et les migrations SQL déjà appliquées.
- Les récompenses de boosters TCG **ne sont plus déclenchées automatiquement** lorsqu'une séance est terminée.
- Les cartes, packs, decks, collections, récompenses passées et données Supabase ne sont pas supprimés. Une éventuelle reconversion de ces objets nécessitera une migration séparée, tracée et réversible.
- Le calendrier de l'Avent est **toujours masqué**. Le vote du jour 19 conserve pour le moment son brouillon historique ; il sera renommé au moment de la reprise du calendrier.
- Le bouton de jeu de l'accueil ouvre directement le RPG préexistant, en attendant sa reconstruction ; il **n'est pas encore** un clone de Ragnarok Online.

## Direction artistique

Un RPG original Team GA, inspiré de la lisibilité et du sentiment de découverte des MMORPG 2D isométriques classiques :

- Monde en tuiles isométriques, sprites 2D animés dans 8 directions, déplacements au clic/toucher.
- Ville de départ vivante avec PNJ, marchands, portail, forge, inventaire, accès aux régions et un tableau de quêtes.
- Prairies, ruines, forêts et donjons originaux, monstres identifiables, boss visuellement mémorables.
- Cohérence avec GA Coaching : palette sombre et or dans les menus, couleurs plus riches dans l'univers du jeu.
- Aucun sprite, map, personnage, musique, nom de classe propriétaire ou autre asset provenant de Ragnarok Online.

## MVP jouable — ordre de construction

1. **Moteur d'exploration mobile** : tuiles, collisions, caméra, joystick tactile + tap-to-move, animations, qualité graphique adaptable, 60 fps ciblés.
2. **Village et zone d'aventure** : personnage sauvegardé, carte, PNJ, portes et 3 monstres originaux avec comportements simples.
3. **Combat temps réel léger** : auto-attaque sur cible, compétence à cooldown, jauges PV/PM, dégâts, retour au village, aucune perte irréversible.
4. **Progression** : conserver les comptes et l'XP existante, classes de départ et arbres de compétences, équipement/inventaire, drops raisonnables et non liés au hasard payant.
5. **Donjon et boss** : instance courte et rejouable, loot de groupe, progression visuelle.
6. **Social** : présence des athlètes, chat d'équipe, coopération/raids ; à construire avec validation côté serveur pour les échanges, le loot et les combats partagés.

## Intégration au coaching

- La pratique réelle peut accorder une récompense ou de l'XP de jeu, sans encourager des charges excessives, des séries inutiles ni le surentraînement.
- Les journées de repos et la réhabilitation ne doivent pas pénaliser la progression.
- Aucune logique de validation des séries, RPE, chrono, programmation ou récupération ne doit être modifiée par le RPG.
- Les sauvegardes de personnages sont isolées des données sportives.
- Pour le multijoueur, prévoir une autorité serveur et des contrôles anti-double récompense ; Supabase Auth peut assurer l'identité, mais l'état de combat ne doit pas reposer sur le client seul.

## Références techniques consultées (29/11/2026)

- [MrAntares/roBrowserLegacy](https://github.com/MrAntares/roBrowserLegacy) : client web Vite/WebGL, modèles de déplacement et interfaces classiques de MMORPG.
- [uaOpenKore/BornRok](https://github.com/uaOpenKore/BornRok) : architecture C++20 multiplateforme, séparation du monde, du pathfinding, des ressources et du moteur graphique.
- **Les deux projets sont sous GPLv3.** Notre monde et ses mécaniques ci-dessous ont été implémentés indépendamment, sans intégrer leurs fichiers sources ni leurs ressources Ragnarok.

## Phase 1 — Valebrume : exploration jouable

En place dans `v2/src/rpg-world.js`, `v2/src/rpg-world.css` et l'onglet **Explorer** de `v2/src/rpg.js` :

- Rendu original en **tuiles isométriques** sur Canvas, caméra centrée, relief visuel, maisons, forêt et village ; aucun téléchargement d'assets tiers.
- Déplacements à la souris / au toucher, **A\*** évitant les obstacles, commandes tactiles et clavier.
- Trois PNJ avec dialogues, trois types de créatures originales, ciblage et auto-attaque, PV, riposte et soins au village.
- Position et compteur de monstres vaincus sauvegardés **uniquement dans localStorage**, par athlète et par appareil. Aucun accès à Supabase depuis ce prototype.
- Lien vers les combats **officiels** de l'ancien RPG dans l'onglet Progression, en conservant les récompenses et le profil existants.
- Contrôles automatisés dans `v2/tests/rpg-world.test.js`.

## Phase 2 — Boucle RPG multi-cartes et rendu orienté

- `rpg-world-actors.js` : sprites procéduraux originaux en pixel art, pré-rendus et mis en cache, couches de vêtements et armes, poses animées, huit orientations, compétences propres aux classes.
- `rpg-world-zones.js` : cartes Valebrume, Brumefeuille et Arkane, portails bidirectionnels, données par région, monstres et Colosse d’Arkane.
- Navigation A* en huit directions avec coût diagonal et protection contre les passages à travers les coins.
- HUD PV/PM/EXP, mini-carte, ciblage sur les silhouettes, raccourcis, attaque automatique et compétences à coût/cooldown.
- Ennemis mobiles, ripostes, critiques, effets visuels, or à ramasser, potions, courbe d’expérience, quête de Maëlle et sauvegarde locale par athlète.
- Tests de chemins, orientations, connexions des régions, compétences, progression et conservation des écrans historiques.

### Références techniques

Les fichiers `roBrowserLegacy/src/Renderer/Entity/EntityWalk.js`, `src/UI/Components/Navigation/MapPathFinder.js`, `BornRok/src/world/Pathfind.cpp` et `src/world/SpriteComposer.cpp` ont servi à comparer les architectures de déplacement, de transition de carte et de composition des sprites. Aucun code tiers n'a été incorporé dans les modules livrés. La licence GPLv3 permet la réutilisation privée du code ; en cas de redistribution d'un dérivé, ses obligations doivent être respectées. Les ressources commerciales de Ragnarok ont leurs propres droits, distincts de la licence des clients.

**Limites explicites de cette bêta :** aucun serveur de jeu partagé, pas de synchronisation multi-appareil, pas de réutilisation des formats SPR/ACT/GRF ni des ressources officielles. La progression, le loot et les combats d'exploration sont locaux et ne modifient pas les données RPG officielles ni les statistiques de coaching. Les sprites sont des compositions originales procédurales et le rendu est isométrique Canvas, pas le moteur 3D du client Ragnarok.

## Prochaines étapes

1. Atlas de sprites dessinés à la main, tuiles détaillées, animations de magie et équipement visible.
2. Ajouter davantage de monstres, arbres de compétences, donjons et quêtes.
3. Relier l'exploration au RPG officiel avec une autorité serveur et validation anti-doublon.
4. Présence multijoueur et coopération sur les cartes.

## Phase 3 — RPG exploratoire uniquement et graphismes RO locaux

- L'ancien lanceur clicker (combats, boss et raids historiques) et la route idle ont été retirés de la navigation et du module actif. Le monde s'ouvre par défaut ; les écrans de profil, équipement, coffres, collection et classement existants restent disponibles sans lancer de combat clicker. Les données et fichiers historiques sont conservés.
- Les dépôts roBrowserLegacy et BornRok n'incluent pas les packs complets de graphismes du jeu : voir [roBrowserLegacy — Game Files](https://github.com/MrAntares/roBrowserLegacy/blob/master/docs/README.md#33-setup-game-files) et [BornRok — content](https://github.com/uaOpenKore/BornRok/blob/main/content/README.md). Les fichiers du jeu doivent être fournis séparément avec les droits nécessaires.
- Le panneau **Graphismes RO** de l'exploration charge de vrais fichiers `.spr` (1.1 à 2.1, palette/RLE/RGBA) et `.act` (2.0 à 2.5, couches, directions, délai, miroir, échelle, rotation, alpha), ainsi que des textures PNG/WebP/BMP compatibles avec le navigateur. Sélectionner le rôle, puis les deux fichiers correspondants. Les ressources importées remplacent réellement le dessin de secours du personnage, des créatures et des décors assignés.
- Les fichiers sont conservés dans IndexedDB, sur l'appareil uniquement, sans téléchargement vers le serveur. Aucun asset de jeu propriétaire n'est incorporé au dépôt. Les décors restent des cartes Team GA ; il n'y a pas encore de décodeur GRF/GND/RSW complet ni d'import de modèles 3D. Les animations d'attaque utilisent les groupes d'action courants, qui peuvent varier selon le sprite.
- Tests automatisés de la suppression des anciennes routes et du décodage binaire sur fixtures synthétiques. L'intégration avec un pack RO réel reste à vérifier lorsque les fichiers sont disponibles.

## Phase 4 — Valebrume, village 3D texturé et deux modes de jeu

Cette phase remplace les losanges Canvas par un moteur WebGL autonome en perspective. Le terrain est un maillage continu couvert d'un atlas original généré en mémoire : herbe, terre, pierres, chemin courbe, pas de contours de cases. Les maisons, arbres, puits et éléments de décor sont des géométries 3D texturées. Un arbre est placé près de la place pour tester le passage devant et derrière. Les acteurs sont des billboards 2D animés, ancrés au sol, avec huit directions et poses de repos, marche et attaque. Les sprites et modèles utilisent le même tampon de profondeur, avec rejet des pixels transparents.

Références vérifiées dans le code source (pas seulement le README) :
- [roBrowser Camera.js, 2f9a9d6](https://github.com/MrAntares/roBrowserLegacy/blob/2f9a9d6cf5b04a8ac7a44077080772046e15bcb7/src/Renderer/Camera.js#L485-L560) : interpolation de la cible, zoom et angles.
- [roBrowser Ground.js, 2f9a9d6](https://github.com/MrAntares/roBrowserLegacy/blob/2f9a9d6cf5b04a8ac7a44077080772046e15bcb7/src/Renderer/Map/Ground.js#L76-L140) : maillage texturé en triangles, éclairage, brouillard.
- [roBrowser MapRenderer.js, 2f9a9d6](https://github.com/MrAntares/roBrowserLegacy/blob/2f9a9d6cf5b04a8ac7a44077080772046e15bcb7/src/Renderer/MapRenderer.js#L375-L427) : modèles opaques, entités, effets et passes.
- [roBrowser SpriteRenderer.vs, 2f9a9d6](https://github.com/MrAntares/roBrowserLegacy/blob/2f9a9d6cf5b04a8ac7a44077080772046e15bcb7/src/Renderer/SpriteRenderer.vs#L25-L92) : billboard et profondeur.
- [BornRok SpriteComposer.cpp, 06f4fe1](https://github.com/uaOpenKore/BornRok/blob/06f4fe1d2a7efe0debc0328e7037017cec70fff0/src/world/SpriteComposer.cpp) : couches, ancres et animation.
- [BornRok MapLoader.cpp, 06f4fe1](https://github.com/uaOpenKore/BornRok/blob/06f4fe1d2a7efe0debc0328e7037017cec70fff0/src/world/MapLoader.cpp) : textures terrain et placements RSM. Les décodeurs de formats Spr/Act/Gnd/Gat/Rsw/Rsm de ce commit ont également été consultés.

Aucun code GPL ni asset propriétaire n'est copié. Les textures et sprites sont générés automatiquement par le code original Team GA. Le panneau d'import graphique n'est plus exposé. Le décodeur historique reste archivé et testé, mais n'est pas chargé par la scène. Pas de dépendance 3D supplémentaire ni de serveur Ragnarok.

Les seules entrées de navigation sont RPG Clicker (ancien système de combat, progression et raids historiques regroupés), RPG Valebrume (par défaut) et Classement. Les anciens onglets Progression/Équipement/Coffres/Collection sont retirés de la navigation ; les données sportives et historiques sont intactes. Le moteur d'exploration continue à sauvegarder localement sous la même clé par athlète. Les classes et la progression officielle ne sont pas modifiées par le moteur WebGL.

Vérifications : tests Node de projection perspective et raycast, collisions, chemins et navigation ; fixture Chromium qui monte le module de production sans Supabase, clique sur le terrain, parle au guide, combat et collecte un butin, compare les pixels du depth buffer avec un acteur devant et derrière un arbre. Les captures du scénario sont produites par le job valebrume-browser. Vérifier le statut du job avant de considérer le scénario validé.

## Phase 5 — place d’Elya, sensations classiques
- Références sources relues aux commits de la phase 4 : Camera.js, Ground.js, MapRenderer.js, SpriteRenderer.js et son vertex shader, SpriteComposer.cpp. Le dernier décrit notamment l'interpolation de transformations seulement lorsque la couche utilise la même image.
- Caméra à environ 33° au-dessus du sol, suivi exponentiel et anticipation limitée à 0,75 unité dans le sens de déplacement. FOV adapté au mobile.
- Place existante : enseigne « Chez Elya », clôture déplacée devant le puits avec cellules bloquantes correspondantes, feuillage original peint sur cartes 3D alpha-cutout croisées, ombres peintes douces, atlas terrain 2048 px, touffes et pierres.
- Repère de destination rétabli (correction du masquage de variable). Attaques en quatre poses, horloge d'impact à 210 ms, dégâts et réaction au même instant, butin avec trajectoire de chute. Le Mousselet de la place reste à proximité et rebondit.
- HUD compact dans la scène ; journal des trois derniers messages. Pas de nouvelle classe/carte/système, aucune dépendance de production.
- La clé locale reste inchangée. Si une ancienne position est désormais bloquée, la position seule est replacée au point de départ ; XP, or, potions, quêtes et champs supplémentaires sont conservés. Aucune opération sur la progression officielle.
- Le scénario navigateur emploie la projection de la caméra réelle, mesure le temps puits → combat → collecte, contrôle la clôture, l'horloge d'impact, le rechargement de la sauvegarde, une commande tactile et le depth buffer. Voir les résultats CI pour le statut exact.

## Phase 6 — progression autonome de Valebrume
- Le choix de classe est indépendant du RPG Clicker et du profil sportif officiel. Un dialogue obligatoire avant tout combat présente Guerrier, Archer et Mage, demande une confirmation, puis verrouille la classe et ajoute l'arme de départ. Une ancienne sauvegarde non confirmée voit ce dialogue une fois. Nouveau joueur : PV/PM de départ complets. Ancien joueur : valeurs conservées dans les limites de la nouvelle classe, niveau et inventaire intacts ; équipements incompatibles conservés dans le sac. La clé locale historique reste inchangée.
- Le champ `valebrume` (version 2) conserve classe confirmée, points gagnés, nœuds, compétence assignée, sac, équipement, victoires par monstre et découvertes par couple monstre/objet. Le nombre de points cumulés est déterminé par niveau−1 ; les achats sont déduits des points disponibles, sans crédit répété au rechargement. Les anciens totaux de victoires restent conservés mais les victoires par espèce commencent avec cette version faute d'historique par espèce.
- L'onglet Compétences présente la capacité de départ et deux branches de deux nœuds. Passifs : dégâts, défense, PV, PM, portée, vitesse d'attaque. Actifs : multiplicateurs, immobilisation, ralentissement réel, double impact. La compétence choisie utilise le raccourci existant 1, clavier ou tactile. Les bonus d'arme, armure et accessoire s'appliquent au combat, à la portée et aux ressources.
- `rpg-world-items.js` est la source unique des objets et des probabilités. Neuf tables de monstres, une signature distincte pour chacun, sept raretés. Un tirage indépendant par entrée, quantité fixe, taux exact par victoire. La chance historique de potion devient une ligne indépendante de 20 % pour chaque monstre. L'or reste la récompense existante. Un sac de butin au sol conserve les objets non ramassés ; chaque clic prend un objet (et l'or au premier clic). La découverte n'est enregistrée qu'au ramassage, jamais au tirage ni à l'achat.
- Le Bestiaire utilise le portrait original du moteur existant. Une victoire débloque la fiche, les lignes restent inconnues tant que le drop correspondant n'a pas été collecté sur cette espèce. Les taux affichés sont calculés depuis la table, pas dupliqués. Le sac empile matériaux et consommables ; chaque équipement est une instance distincte. Elya conserve son achat de potion et peut acheter des objets non équipés à proximité.
- Aucun changement de moteur, de carte, de HUD principal, de base Supabase ou de récompense officielle. L'unique modification du rendu 3D est l'export d'un portrait de monstre mis en cache pour le bestiaire.
- Tests : scénarios Node de migration et rechargement, prérequis, effets d'équipement, tirages déterministes injectés uniquement en test, signatures, découverte et vente ; Chromium avec le véritable monde, choix d'Archer, Tir précis à distance, bestiaire avant/après collecte, ancienne partie, équipement, compétences et rechargement, commandes tactiles et clavier. Les résultats exacts sont disponibles dans les jobs GitHub Actions.
