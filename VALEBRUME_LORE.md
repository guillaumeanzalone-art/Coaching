# Valebrume · lieux, personnages et rencontres

Ce document décrit ce qui est présent en jeu au 8 décembre 2026. Pour les répliques complètes ou les conditions exactes, suivre les liens vers le code.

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
| 15 | Roi Blop Rouge | Fin de la Forêt des Malices, trône royal et sauvetage de Hugo. |
| 16–19 | Crypte des morts-vivants | Squelette, Goule, Spectre et Revenant. |
| 20 | Les Jumeaux de la Crypte | Joé utilise notamment des avions. Noan attaque avec de la nourriture. Le survivant change de comportement. Lou intervient après la victoire. |
| 21–24 et 26–29 | Cimetière maudit | Même famille de morts-vivants dans une autre ambiance. |
| 25 | Gwerotaur | Boss du cimetière lié au récit de Camille. |
| 30 | Jonathan, Colosse de Cendre | Dialogue d’ouverture, seconde phase, frappes de zone et invocations spécifiques. |
| 31–45 | Terres de Cendre | Boss aux étages 35, 40 et 45 · Titan de Cendre, Mère des Flammes et Roi des Cendres. |
| 46–60 | Le Néant | Boss aux étages 50, 55 et 60 · Veilleur Astral, Dévoreur du Vide et Le Sans-Nom. |
| 61 et plus | Cauchemar et progression de haut niveau | Le mode Cauchemar est accessible après la conquête du palier 60. Le Geôlier des songes, L’Éclipse vivante et Le Roi des cauchemars gardent les étages 65, 70 et 75. |

La Chambre de l’Oubliée offre un duel facultatif contre la Sentinelle Colon Beau oubliée. Sa victoire donne des essences et la Bénédiction de l’Oubliée, active jusqu’à la fin de l’expédition. L’Oracle des cendres est une autre rencontre secrète définie dans le même registre.

Sources · [Étages et palettes](v2/public/valebrume/ultimate/expansion.js), [Forêt](v2/public/valebrume/ultimate/forest/layout.js), [Blops](v2/public/valebrume/ultimate/blops.js), [Jumeaux et dialogues](v2/public/valebrume/ultimate/twins.js), [Jonathan et dialogues](v2/public/valebrume/ultimate/jonathan.js).

Les noms, scènes et paliers du tableau sont présents dans le moteur. Les variantes de lore simplement proposées dans une conversation restent hors du canon jusqu’à leur intégration et leur validation.
