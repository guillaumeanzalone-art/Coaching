# Valebrume · lieux, personnages et rencontres

Ce document suit la chronologie validée le 8 décembre 2026. Le tableau distingue les combats jouables et les rencontres en attente. Pour les répliques complètes ou les conditions exactes, suivre les liens vers le code.

## Amore

Anzalone part d’Amore pour explorer le Donjon Ultime. Le portail marque le départ de l’expédition. Le village est aussi un lieu de repos, d’entraînement et de progression permanente.

| Personnage ou lieu | Rôle et conditions |
|---|---|
| Anzalone | Héros du Donjon Ultime. Sa maison et les mannequins permettent de retrouver les services du refuge et de tester les techniques. |
| Célia et Flop | Rencontres de la place d’Amore. Leurs interactions du village sont distinctes du combat en expédition. |
| Lucine Béthune et Aria Sun | Le Blop Violet a avalé Lucine et son chat. Après le combat de l’étage 8 et le sauvetage, Lucine rejoint le quartier des enchantements et ouvre l’accès à l’enseignement du Parangon. Le code gère le retour du chat et les choix de dialogue. |
| Hugo | Retrouvé après le Roi Blop à l’étage 15. Il évoque sa forge du Bord de l’Eau et sa recherche de minerais. Son sauvetage ouvre la forge d’Amore et ses services. |
| Lou | Après Joé et Noan à l’étage 20, elle demande à Anzalone s’il a des chats. Ses raccourcis coûtent des essences et exigent que le palier et les boss obligatoires concernés soient déjà validés. |
| Clara Magicarpe | Au sud, près du sanctuaire. Elle propose la Renaissance et l’atelier qui transforme des pièces gagnées sur les boss en statues de collection. |
| Marvin | Près de l’autel des Tourments. Le service de difficulté dépend du niveau permanent du profil et des paliers conquis. |
| Camille | Sa salle de repos et de commerce se rencontre en expédition solo. Elle connaît Gwer et adapte son récit selon que le joueur l’a rencontré ou vaincu. |
| Clémence | Rencontre rare dans une salle Événement à partir de l’étage 4 et au plus une fois par expédition. Elle pleure et demande « Je… je te rends la vie dure ? ». Répondre oui ajoute jusqu’à deux monstres aux trois prochains combats ordinaires ou élite. |

Sources · [Plan et acteurs d’Amore](v2/public/valebrume/ultimate/saint-cyr.js), [dialogues de sauvetage](v2/public/valebrume/ultimate/rescues.js), [Lou et la Sentinelle](v2/public/valebrume/ultimate/encounters.js), [lore et dialogue de Camille](v2/public/valebrume/ultimate/camille.js), [Clémence](v2/public/valebrume/ultimate/game.js#L634).

## Étages et boss

| Étages | Région ou rencontre | Situation |
|---|---|---|
| 1–3 | La Clairière des Malices | Début du Royaume des Blops. |
| 4–7 | Le Bosquet farceur | Variantes de Blops et formes forestières procédurales. |
| 8 | Blop Violet | Mini-boss du Repaire. Phase finale et sauvetage de Lucine et d’Aria Sun. Aucun warp d’extraction au palier 8. |
| 9–11 | Les Ruines englouties | Forêt de plus en plus ancienne, avec des vagues de Blops. |
| 12–14 | Le Domaine royal | Dernières vagues de Blops et salles élite avant le Roi. |
| 15 | Roi Blop Rouge | Jouable. À sa défaite, Maxence vole sa couronne avant le sauvetage de Hugo. La même couronne réapparaît à l’étage 110. |
| 16–19 | Cryptes oubliées | Squelette, Goule, Spectre et Revenant dans les Catacombes oubliées. |
| 20 | Les Jumeaux de la Crypte | Joé intercepte les déplacements avec ses avions. Noan alterne charges et attaques alimentaires. Le duo se relaie, puis le survivant s’enrage. Lou intervient après la victoire. |
| 21–29 | Profondeurs maudites | Catacombes délabrées. L’étage 25 est un palier traversé avec des morts-vivants. |
| 30 | Jonathan, Le vrai Gwerotaur | Jouable. Il feint, charge, enchaîne balayages et piétinements et devient vulnérable lorsqu’il percute un mur. Camille reconnaît l’ancienne malédiction. Sa défaite ouvre le duel d’entraînement de Serena à Amore. |
| 31–37 | Cavernes incandescentes | Groupes de lave et passages sur le basalte. |
| 38 | Alexandre Portier, le Pyromane fou | Mini-boss jouable. Introduction au briquet, cône, propulsions et feintes, Magmablobs, chaîne de gaz et retours de flamme retardés. Il réserve la Déflagration du siècle au dernier quart de vie. |
| 39–44 | Forteresse solaire | Les groupes de lave évoluent. Le Lion du Zénith apparaît en élite entre 42 et 44. |
| 45 | Yannick, le Démon du Soleil | Jouable. À mi-vie, « Il est midi. » déclenche la forme solaire. Sous 25 %, Yannick peut combiner cinq attaques avant sa fenêtre de riposte. Il redevient humain à la défaite et disparaît dans la fumée. |
| 55 | Célia, Manipulatrice du Vide | Jouable avec ses poses PixelLab. Trous noirs, rafales et quatre secondes de vulnérabilité après la prise de conscience. |
| 67 | Le Sans-Nom — 6-7 | Jouable. Un seul PV, tirade sur les athlètes, projection au mur et coupure musicale. |
| 85 | Flop / Honeypixel | Jouable avec le sprite de Flop. Il révèle qu’il est parti dans son délire et doit s’excuser auprès de sa femme. |
| 95 | Louis | Jouable. Feintes, charge et attaques de zone. Il devient une cible d’entraînement à Amore. |
| 110 | Maxence, le faux Roi Démon | Jouable. Reprend la couronne volée. Kaoutar le démasque. Il ouvre le Boss Rush d’Amore. |
| 125 | Magicarpe / Léviator | Étage validé. Transformation et combat aquatique en attente de leurs sprites spécifiques. |
| À définir | Clara Metaknight | Affrontement scénarisé à préparer. Sa corruption se brisera avec l’intervention d’Aria Sun. Personnage distinct de Clara Magicarpe. |
| Après 125 | Dorian, le Chevalier blanc | Étage exact à définir. Le protecteur de Kaoutar précède son combat. |
| Après Dorian | Kaoutar, la Reine | Étage exact à définir. Attaques solaires et lunaires, puis révélation que le Donjon Ultime subsiste. |

La Chambre de l’Oubliée offre un duel facultatif contre la Sentinelle Colon Beau oubliée. Sa victoire donne des essences et la Bénédiction de l’Oubliée, active jusqu’à la fin de l’expédition. L’Oracle des cendres est une autre rencontre secrète définie dans le même registre.

Sources · [Étages et palettes](v2/public/valebrume/ultimate/expansion.js), [Forêt](v2/public/valebrume/ultimate/forest/layout.js), [Blops](v2/public/valebrume/ultimate/blops.js), [Jumeaux et dialogues](v2/public/valebrume/ultimate/twins.js), [Jonathan et dialogues](v2/public/valebrume/ultimate/jonathan.js).

Après son sauvetage auprès du Blop Violet, Lucine apprend à Anzalone à faire évoluer sa voie Force et à maîtriser sa première technique active. Le mannequin sert d’exercice avant de reprendre l’expédition. Les cinématiques se déclenchent automatiquement et peuvent être passées. Elles suivent l’introduction, la forêt, le Blop Violet, le Roi Blop et le vol de la couronne, les Jumeaux, Jonathan, Portier et les deux formes de Yannick. [Registre des scènes](v2/public/valebrume/ultimate/chapter/cinematics.js)

Les paliers d’extraction historiques restent disponibles. Les boss génériques ont quitté la progression principale. Une ancienne salle de boss déjà engagée peut se terminer avec sa sauvegarde d’origine. Les rencontres spécifiques au mode Cauchemar sont distinctes de la chronologie normale. [Registre du chapitre](v2/public/valebrume/ultimate/chapter/roster.js)
