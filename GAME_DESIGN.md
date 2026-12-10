# Mécaniques de Valebrume

Les liens pointent vers les configurations exécutées dans le jeu. Si une valeur change, mettre à jour le code, la vérification correspondante et cette documentation.

## Déplacement et combat

- Anzalone est le héros jouable. L’arme et les compétences déterminent le style de combat. Les anciennes catégories internes compatibles avec les sauvegardes peuvent rester dans le code sans être des classes sélectionnables.
- Le dash est disponible dans la ville et le donjon. Le coup de pied après un dash fait partie des options aux poings. Les attaques séparent préparation, impacts et récupération. Un coup suit les cibles déjà touchées et les actions annulées cessent de produire leurs événements.
- La maîtrise se dépense selon les attaques et le rythme. L’Overshoot s’active sous 10 % et prend fin au-dessus de 35 %. Le déplacement baisse de 25 % et la cadence de 15 %. Le premier dialogue est mémorisé par profil. [Accordages de combat et maîtrise](v2/public/valebrume/ultimate/combat-flow.js)
- Les ennemis ont des PV par catégorie et étage. Le Tourment applique des coefficients verrouillés pour l’expédition. Les statistiques d’Anzalone ne déterminent pas les PV de l’ennemi. [PV des rencontres](v2/public/valebrume/ultimate/encounter-health.js)

## Salles, transitions et expéditions

- Le choix des portes est généré par la run. La fermeture via Échap ou les boutons de fermeture rend le contrôle au joueur et garde les options. Les mêmes données pilotent les passages et leur présentation. Le changement de salle ne se produit qu’après un choix valide. [Orchestration du donjon](v2/public/valebrume/ultimate/game.js) · [Présentation des portes](v2/public/valebrume/ultimate/door-ui.js)
- La Forêt des Malices utilise quinze familles de géométrie. Les Catacombes et les Terres de Cendre assemblent leurs parcours à partir de salles prédéfinies, choisies selon la région, la graine et le type de rencontre. La sélection évite la salle précédente. Les exports PixelLab gardent leurs proportions et leurs emprises au sol. Un vestibule les raccorde aux portes vers l’étage suivant. Les plans composés servent de secours et d’arènes dédiées. La connectivité entre portes et emplacements d’apparition est vérifiée avec un rayon de 20. [Forêt](v2/public/valebrume/ultimate/forest/layout.js) · [Salles PixelLab](v2/public/valebrume/ultimate/chapter/imported-rooms.js) · [Arènes et secours](v2/public/valebrume/ultimate/chapter/room-plans.js)
- Les salles proposent des séquences de combat, élites et boss, repos, Camille, événements et rencontres particulières. Les sorties suivent l’état du combat. La sécurisation et les extractions suivent les paliers, sans extraction ordinaire à l’étage 8. La poursuite au palier concerné ajoute 15 points de rendement. [Progression du donjon](v2/public/valebrume/ultimate/progression.js) · [Happenings](v2/public/valebrume/ultimate/happenings.js)
- Les augmentations et relances sont temporaires. Leurs rangs, évolutions, fusions et effets d’arme emploient les identifiants du moteur. Les écrans affichent les paliers, les prérequis, les synergies et la progression. [Effets de run](v2/public/valebrume/ultimate/run-effects.js) · [Augmentations des armes](v2/public/valebrume/ultimate/warrior-augments.js) · [Synergies](v2/public/valebrume/ultimate/expansion.js)

## Combats du chapitre

- Les phases commencent à 100 %, 75 %, 50 % et 25 % de PV. Les fenêtres par mouvement et les suites de deux à cinq attaques sont réglables par boss. Le Sans-Nom reste la rencontre à 1 PV. Les coefficients sont appliqués au budget de l’ennemi, puis les systèmes de coopération et de Tourments prennent le relais. [Réglages PvE](v2/public/valebrume/ultimate/chapter/pve.js) · [Calcul des PV](v2/public/valebrume/ultimate/encounter-health.js)
- Jonathan a 5 084 PV de référence. Les feintes alternent avec les charges, les balayages et les piétinements. Une charge suit une trajectoire verrouillée. La collision contre un mur crée une fenêtre de 1,95 s.
- Joé et Noan ont respectivement 1 170 et 1 517 PV de référence en solo. Joé intercepte les déplacements et Noan pousse à sortir des zones. Le survivant s’enrage. Après un enchaînement, une ouverture dure normalement 0,88 s et augmente les dégâts reçus de 22 %.
- Portier a 4 830 PV de référence. Fausse propulsion, bonds et retours de flamme alternent les timings. Toucher un mur au terme d’une charge ouvre une riposte de 1,95 s. Trois invocations au maximum. La Déflagration du siècle est réservée au dernier quart de vie.
- Yannick a 4 997 PV de référence. À 50 %, la forme humaine cède à la forme solaire après une transformation protégée de 2,25 s. Sous 25 %, une suite peut aller de Couronne ascendante à Éclipse du zénith en cinq attaques. La Couronne peut s’éviter par le centre ou par l’extérieur.
- Le duel de Serena, débloqué après Jonathan dans l’arène d’Amore, combine anneaux de givre, volées et repositionnement. Il sert à tester les builds et sa victoire ne crédite aucune récompense. L’esquive de base à 2,55 s est disponible dans les arènes de boss et dans les Catacombes et les Terres de Cendre si Roulade est verrouillée.
- Les menaces de salle comprennent racines, pointes, traits, mains spectrales, invocations temporaires, geysers, fissures, magma, météores et runes. Avant une annonce, une vérification d’emprise cherche une issue praticable pour chaque joueur. Dans les arènes, ces menaces commencent à mi-vie et attendent une ouverture entre les séquences. [Dangers des biomes](v2/public/valebrume/ultimate/chapter/room-threats.js)

### Techniques et guidage de Lucine

- Le moteur conserve une esquive en attente pendant 220 ms et une technique pendant 300 ms. Une esquive prête a priorité. Les délais de recharge et les fenêtres d’impact restent gérés par le moteur. Le joueur continue de se déplacer pendant la préparation de 270 ms de la Frappe sismique.
- Une technique active débloquée dans l’arbre peut être assignée à l’emplacement 1 depuis Lucine ou Paramètres. Les anciennes sauvegardes possédant une technique reçoivent leur premier choix utilisable. Les assignations incompatibles ne sont pas exécutées.
- Après le premier sauvetage solo de Lucine, un nouveau profil reçoit le complément d’essences nécessaire pour débloquer Frappe sismique dans la voie Force, jusqu’à 175 essences. Le joueur achète les dix nœuds, assigne sa technique, puis touche le mannequin. L’étape est conservée à la reprise et la récompense est accordée une seule fois.
- Célia suspend ses attaques et dissipe les trous noirs et tirs restants durant sa fenêtre de 4 s. Le Sans-Nom reste à 1 PV, quel que soit le Tourment.
- Le Boss Rush de Maxence enchaîne sept combats pratiqués en solo. Les victoires n’alimentent ni les records, ni le Codex, ni les récompenses persistantes. À Amore, Louis remplace le premier mannequin après sa défaite.

Les attaques utilisent des événements à la frame, des traces de collision distinctes, un état sérialisable et l’autorité du moteur hôte. [Roster](v2/public/valebrume/ultimate/chapter/roster.js) · [Combat](v2/public/valebrume/ultimate/chapter/combat.js)

## Équipement, cartes et économie

- Un kill éligible déclenche le jet d’équipement de l’espèce. Le succès détermine ensuite le grade, sauf pour les pièces Unique des Jumeaux. Les poids conditionnels dans l’ordre Commun, Peu commun, Rare, Super rare, Épique, Légendaire, Mythique et Abyssal sont 65 %, 22 %, 8 %, 3 %, 0,89 %, 1 %, 0,1 % et 0,01 %. Légendaire est légèrement plus fréquent qu’Épique dans cette table. [Tables de butin](v2/public/valebrume/ultimate/blops.js)
- La pièce créée conserve son identifiant et ses valeurs. Elle apparaît au sol avec la présentation de sa rareté, reste récupérable à la reprise de la salle et rejoint le sac avec la même instance. La transition avertit si elle abandonne un drop au sol. L’inventaire permet d’équiper les possessions et protège les objets concernés lors des opérations de recyclage. [Butin au sol](v2/public/valebrume/ultimate/ground-loot.js) · [Inventaire](v2/public/valebrume/ultimate/arsenal-ui.js)
- Les cartes utilisent un jet séparé et alimentent l’album, les révélations et le sertissage. Les taux de base sont de 0,05 % pour les douze cartes de la table principale et de 3 % pour chaque Jumeau et pour Portier. La carte de Portier donne +8 % de résistance au feu. Le Roi Blop a un jet séparé de 1 % pour le Sceau royal de sûreté. Les bonus équipés sont relatifs. La bénédiction de la Sentinelle double les chances éligibles de carte et d’équipement pour le reste de la run. [Tables et résolution](v2/public/valebrume/ultimate/blops.js) · [Collection](v2/public/valebrume/ultimate/collection.js)
- Les salles, dialogues et achats de Camille fournissent des contreparties hors équipement. Les systèmes d’amélioration utilisent les objets possédés. [Camille](v2/public/valebrume/ultimate/camille.js)

## Progression permanente

L’arbre d’essence, la renaissance, le Parangon, le bestiaire, les sauvetages, les équipements et la collection ont leurs propres états sauvegardés. Les statues complètent ces systèmes. Une victoire éligible donne une pièce manquante jusqu’à complétion. Une statue terminée applique son effet permanent et peut être exposée à Amore. Les scènes debug n’alimentent pas la progression. [Arbre d’essence](v2/public/valebrume/ultimate/essence-tree.js) · [Parangon](v2/public/valebrume/ultimate/paragon.js) · [Statues et Tourments](v2/public/valebrume/ultimate/endgame.js)

| Statue | Pièces | Effet permanent |
|---|---:|---|
| Blop Violet | 4 | +3 % de dégâts |
| Roi Blop Rouge | 5 | +5 % de PV maximum |
| Joé | 5 | +3 points de chance de critique |
| Noan | 5 | +3 % de soins reçus |
| Gwerotaur | 6 | +5 % de maîtrise maximum |
| Jonathan | 6 | +5 % de dégâts de l’ultime |
| Alexandre Portier | 6 | +3 % de maîtrise maximum |

Jonathan alimente les deux collections historiques de Jonathan et du Gwerotaur en conservant les pièces déjà gagnées.

Le service de Marvin s’ouvre au niveau permanent 60. L’accès à un rang demande aussi d’avoir conquis les paliers requis des rangs précédents. Le rang est fixé au départ. Le bonus de Tourment se compose avec les autres multiplicateurs éligibles lors du premier jet d’équipement, sans modifier la répartition des grades, les cartes ni le Sceau royal. Le registre local conserve les étages conquis par rang. [Configuration et conditions des Tourments](v2/public/valebrume/ultimate/endgame.js)

| Rang | PV ennemis | Dégâts ennemis | Chance d’équipement | Étage conquis pour passer au rang suivant |
|---|---:|---:|---:|---:|
| Normal | ×1 | ×1 | ×1 | 15 |
| I | ×1,10 | ×1,08 | ×1,20 | 15 |
| II | ×1,21 | ×1,16 | ×1,40 | 20 |
| III | ×1,34 | ×1,24 | ×1,65 | 20 |
| IV | ×1,48 | ×1,33 | ×2 | 25 |
| V | ×1,63 | ×1,43 | ×2,40 | 25 |
| VI | ×1,79 | ×1,54 | ×2,80 | 30 |
| VII | ×1,96 | ×1,65 | ×3,30 | 30 |
| VIII | ×2,14 | ×1,77 | ×3,80 | 30 |
| IX | ×2,33 | ×1,90 | ×4,40 | 30 |
| X | ×2,54 | ×2,04 | ×5 | Dernier rang configuré |

À partir de III, le système autorise des affixes supplémentaires. Les rangs élevés peuvent ajouter des ennemis, notamment en élite, dans les limites des positions de spawn valides. Les réglages du rang Normal restent à ×1. Les validations de réseau et de publication restent dans la [feuille de route](ROADMAP.md).
