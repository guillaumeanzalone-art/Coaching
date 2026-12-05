# Audit des menus de Valebrume

**36 fenêtres narratives accessibles à intégrer au décor** · 31 dans le Donjon Ultime et 5 dans Valebrume classique. Chaque ligne compte une fois. Les variantes d’un même parcours, par exemple la sélection d’un métier et de sa spécialisation, comptent ensemble.

Les chemins d’accès ont été relevés dans le code local. Une fenêtre conditionnelle est comptée quand le jeu peut l’ouvrir avec les prérequis indiqués.

## Donjon Ultime · 31 fenêtres

Les fonctions de cette liste se trouvent dans [game.js](game.js). Les rencontres et leurs conditions sont définies dans [expansion.js](expansion.js).

| Nº | Fenêtre | Accès et fonction | Intégration proposée |
|---:|---|---|---|
| 1 | Services du village · Saint Cyr | Accessible en ville via Pause · `hubMenu` ouvre les services | Plan du village lisible sur une borne |
| 2 | Héros et équipement | Services du village · `heroHub` distribue les services de personnage | Panneau de l’atelier avec directions vers les services |
| 3 | Expéditions et défis | Services du village et portail · `adventureHub` ouvre les destinations | Panneau à côté du portail avec destinations et ardoises |
| 4 | Collection et succès | Services du village · `collectionHub` ouvre les collections et objectifs | Cabinet de curiosités avec livres à consulter |
| 5 | Métiers de Saint Cyr | Héros et équipement · `professionPanel`, `professionChoices` choisissent une spécialisation permanente | Plans et outils disposés sur trois établis |
| 6 | Tableau des contrats | Expéditions et défis · `contractPanel` accepte une prime et suit sa progression | Définitions et sceaux des primes affichés sur un panneau de chasse |
| 7 | Mode Cauchemar | Expéditions et défis · `nightmarePanel` ouvre le départ à l’étage 61 après avoir vaincu l’étage 60 | Sceau d’activation à côté du portail |
| 8 | Chroniques de Saint Cyr | Collection et succès · `questPanel` accepte et clôt les chapitres | Registre ouvert près du lieu du chapitre courant |
| 9 | Donjons secondaires | Expéditions et défis · `sidePanel` lance une destination après son seuil de progression | Marqueurs de destination sur une carte gravée |
| 10 | Succès permanents | Collection et succès · `achievementPanel` suit les objectifs et encaisse les récompenses | Mur de trophées avec plaques et récompenses à retirer |
| 11 | Marché de la Fontaine | Au marché de Town of Amore · `interact` renvoie vers l’alchimie | Entrée directe par un présentoir d’ingrédients |
| 12 | Atelier d’alchimie | Marché ou Héros et équipement · `alchemyPanel` fabrique des consommables | Mortier et fioles sélectionnables sur une table de travail |
| 13 | Défi du jour | Expéditions et défis · `challengePanel` montre les règles et lance la run quotidienne | Ardoise datée à proximité du portail |
| 14 | Familiers de Saint Cyr | Héros et équipement · `petPanel` sélectionne et fait évoluer les familiers | Enclos avec mangeoires et emplacements d’invocation |
| 15 | Codex des monstres | Collection et succès · `codexPanel` consulte les découvertes et récupère leurs primes | Livre illustré sur un lutrin |
| 16 | Journal des expéditions | Collection et succès · `journalPanel` récapitule la progression | Journal de campagne posé dans la maison de Lou |
| 17 | Records par classe | Depuis le journal · `recordsPanel` montre les records | Plaques gravées consultables devant le portail |
| 18 | Historique local | Depuis le journal · `historyPanel` parcourt les expéditions passées | Pages datées du registre d’expédition |
| 19 | Salle d’entraînement | Expéditions et défis et station de la maison de Lou · `trainingPanel` paramètre l’entraînement intérieur | Sélecteur de mannequins et sablier dans la salle |
| 20 | Arène de Town of Amore | À l’arène · `outdoorTrainingPanel` règle la série de dégâts | Sablier et cibles actionnables au bord du terrain |
| 21 | Choisis ta route | Après une salle sans portes physiques · `routePanel` choisit l’étage suivant | Portes praticables identifiées par des emblèmes |
| 22 | Fontaine de soin | Rencontre facultative · `specialRoom`, route `rest`, rend des PV | Fontaine physique activée en s’approchant |
| 23 | Sanctuaire interdit | Rencontre solo facultative · `specialRoom`, route `pact`, conclut un pacte temporaire | Autel et inscription à déchiffrer avant d’accepter |
| 24 | Coffre oublié | Rencontre facultative · `specialRoom`, route `treasure`, donne la récompense de salle | Coffre visible que le joueur ouvre en personne |
| 25 | Autel des deux voies | Rencontre coop facultative · `specialRoom`, route `event`, propose deux effets | Deux plateaux d’offrande avec effets affichés au contact |
| 26 | Source de rosée | Grotte des Blops, solo · `specialRoom`, route `biome-event`, permet de boire ou d’étudier les runes | Source et pierre gravée |
| 27 | Reliquaire de la crypte | Biome des morts-vivants, solo · `specialRoom`, route `biome-event`, permet d’offrir des PV ou de refermer le reliquaire | Sarcophage avec sceau |
| 28 | Enclume incandescente | Biome de cendre, solo · `specialRoom`, route `biome-event`, permet de payer en essences ou de prendre une pierre | Foyer et enclume chargée |
| 29 | Miroir du Néant | Dernier biome, solo · `specialRoom`, route `biome-event`, permet de céder des PV ou de briser le miroir | Miroir qui réagit à l’approche et montre les deux choix |
| 30 | Palier, gardien et étapes de donjon secondaire | Après la victoire sans portes physiques · `afterClear` fait continuer ou rentrer | Sortie physique avec un point de retour activable |
| 31 | Choisis ton héros | En ville et depuis Pause · `classChoice` change le rôle pour la prochaine expédition | Trois silhouettes en pierre à examiner sur la place |

## Valebrume classique · 5 fenêtres

Ce mode est toujours accessible depuis l’écran de jeu de GA Coaching. Les fonctions se trouvent dans [rpg-world-progression-ui.js](../../../src/rpg-world-progression-ui.js), avec les points d’entrée de la scène dans [rpg-world.js](../../../src/rpg-world.js).

| Fenêtre | Accès et fonction | Intégration proposée |
|---|---|---|
| Choix de classe | Première visite · `displayChoice`, `classChoiceHtml` choisissent et expliquent le rôle | Trois reliques de classe dans un espace d’accueil |
| Quêtes | Menu du monde · `quests` ouvre le suivi des objectifs et des événements régionaux | Registre de Maëlle et affiches régionales |
| Bestiaire | Menu du monde · `bestiary` expose les créatures et les victoires | Livre posé près du portail de chaque région |
| Ferme | Menu du monde ou parcelle physique · `farm` plante, arrose et récolte en grille | Actions directement sur la parcelle approchée |
| Familiers et montures | Menu du monde lorsque le module est actif · `companionPanel` apprivoise, invoque et permet de monter | Enclos et selle à examiner dans le monde |

## Interfaces conservées et ancien code

| Écran ou interaction | État, accès et raison |
|---|---|
| Camille · `camilleTalk`, `camilleProducts`, `camilleRecovery` | Accessible dans l’atelier du donjon. L’interaction, le comptoir et le fauteuil sont en place. |
| Lucine · `lucineChoices`, `paragon` et Hugo · `hugoTalk`, `forge`, `hugoCraft`, `hugoRecycle` | Accessibles après sauvetage et introduits par une conversation. Les interfaces de choix des compétences et de manipulation d’équipement restent utiles. |
| Lou, Magicarpe, Célia, Flop, portail, Jonathan, Joé et Noan · `louTalk`, `louShortcuts`, `magicarpePanel`, `fountainTalk`, `portalSelection`, `openJonathanDialogue`, `openTwinIntro` | Accessibles selon le lieu et la progression. Interactions déjà ancrées dans le décor ou cinématiques. |
| Sentinelle Colon Beau oubliée · `sentinelInteraction`, `interactSentinel` | Accessible dans sa chambre facultative. Le défi et la sortie sont actionnés dans le décor. |
| Pause, cloud, reprise, progression et coop · `pause`, `cloudPanel`, `restoreRun`, `settingsHub`, bouton `coopBtn` | Accessibles selon le contexte. Contrôles techniques à conserver. |
| Inventaire, équipement, cartes, potions et améliorations · `gearPanel`, `twinCardsPanel`, `potionPanel`, `choosePower` | Accessibles selon l’état de jeu. Raccourcis et manipulations techniques utiles en jeu. |
| Build, synergies, évolution de l’ultime et constellation · `buildPanel`, `synergyPanel`, `ultimatePanel`, `powerMap` | Accessibles en expédition. Outils de consultation pendant le combat. |
| Sortie de run et bilans d’entraînement · `finish`, `endTraining`, `finishTownTraining`, écran de fin coop | Accessibles au terme d’une activité. Conservent les statistiques et résultats immédiats. |
| Carte, portails, inventaire, compétences, forge et guildes du mode classique | Accessibles selon les prérequis. Navigation, statistiques et manipulation d’objets. Borin ouvre déjà sa forge depuis le décor. Elya effectue l’achat dans le monde via `speak` et utilise le sac pour les ventes. |
| Marchand itinérant et baume de soin · ancienne route `merchant` | Ancien marchand inaccessible. Seules les sauvegardes portant cette route la convertissent en visite à Camille. Le baume est indisponible. |
