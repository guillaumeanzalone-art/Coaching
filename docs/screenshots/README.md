# Valebrume · Captures du 8 décembre 2026

## PIXEL SPIDER · 2 janvier 2027

Rendus de l’application Vite dans des profils isolés. Les programmes, points et identités de contrôle sont fictifs, les sprites sont ceux du dépôt. Les requêtes externes sont bloquées. Ces images ne montrent aucun compte de production.

- [Chapitres et missions](pixel-spider/missions-393.png) · [Séries et RPE](pixel-spider/sets-393.png) · [WebKit 320 px](pixel-spider/sets-webkit-320.png) · [Succès et échec](pixel-spider/failure-393.png) · [Records](pixel-spider/records-393.png)
- [Chrono de séance](pixel-spider/timer-393.png) · [Durée du repos](pixel-spider/editor-393.png) · [Repos](pixel-spider/rest-393.png) · [Paysage](pixel-spider/rest-844.png)
- [Guilde](pixel-spider/guild-393.png) · [GL mobile](pixel-spider/ranks-393.png) · [GL ordinateur](pixel-spider/ranks-1280.png) · [Royaume de la Fonte](pixel-spider/fonte-393.png)

Depuis `v2/`, définir `QA_CAPTURE` avec le dossier de sortie puis exécuter `node scripts/pixel-spider-check.mjs`. Définir `QA_WEBKIT=1` pour WebKit. Les largeurs par défaut sont 393, 320, 844 et 1280 px. Chromium utilise Edge sous Windows.

## GA Coaching · Royaume de la Fonte

[Connexion sur le portail publié](fonte/connexion-web.png). Vérifiée sur Chromium et WebKit en vue mobile le 1er janvier 2027. Aucun compte réel en capture. Les captures précédentes du dossier fonte documentent l’ancienne maquette, retirée de l’application.

## GA Coaching · Compagnon Apple Watch

[Journal sur iPhone après une validation — profil QA](watch/phone-after.png). Rendu mobile Chromium 393 × 852 avec pont WatchConnectivity simulé, données fictives et réseau externe bloqué. La charge corrigée, les répétitions réalisées et le repos sont affichés après une reprise décalée de 19 secondes. [Scénario reproductible](../../v2/scripts/watch-workout-check.mjs) · [Contrôles de projet](../../v2/tests/watch-workout.test.mjs) · [Procédure sur les appareils](../APPLE_WATCH.md). Capture de montre à réaliser sur watchOS.

## GA Coaching · Qualité des données nutritionnelles

[Total partiel et détail des aliments](daily-diet/18-fiber.png) · [Quantité et fibres corrigées](daily-diet/19-complete.png). Journal fictif, Chromium tactile, largeur 390 px. Le retour après réouverture et la disparition de l’avertissement sont vérifiés par le script navigateur. WebKit exécute aussi ces assertions.


## GA Coaching · Daily Diète du 29 décembre 2026

### Planning et régularité · 30 décembre 2026

Profils QA fictifs. Chromium tactile 390 × 844 avec données isolées · [Semaine](daily-diet/13-week.png) · [Deux repas cochés sur trois](daily-diet/14-active.png) · [Calendrier](daily-diet/15-month.png) · [Vue du coach autorisé](daily-diet/16-athlete.png). [Journal sous Chrome Android 14](daily-diet/17-android-week.png) sur émulateur API 34 avec entrées tactiles. Les vues Android 10 et 11 du registre ci-dessous sont antérieures au planning.

[Douze captures](daily-diet/) avec données de démonstration isolées. [Menu](daily-diet/01-menu.png) · [Journal](daily-diet/02-journal.png) · [Tendances](daily-diet/03-trends.png) · [Recette](daily-diet/04-recipe.png) · [Import simulé et correction](daily-diet/05-import.png) · [Communauté](daily-diet/06-community.png) · [Suivi coach](daily-diet/08-team.png) · [Modèles](daily-diet/09-models.png).

Les vues 01 à 09 utilisent Chromium avec entrées tactiles. La vue 07 utilise une largeur de 412 px. Les vues [Chrome Android](daily-diet/10-qa-android34.png) et [WebView Capacitor de l’APK debug](daily-diet/11-webview34.png) utilisent l’émulateur API 34. [WebKit](daily-diet/12-webkit.png) est exécuté sous Windows. [Guide et reproduction](../DAILY_DIET.md).

## GA Coaching · Calendrier communautaire du 21 décembre 2026

[19 vues isolées](calendar-community/) des profils et consentements, du calendrier enrichi, des détails sportifs et de l’accueil.

## GA Coaching · Profils cinématographiques du 21 décembre 2026

Captures du navigateur Edge, avec séance QA fictive et réseau distant bloqué. Rendu de l'écran d'entraînement existant et du profil sans programme, aux formats 390 × 844 et 1280 × 900. Les tests vérifient également le mode séance concentré, la réduction des animations et l'absence de débordement horizontal.

| Profil | Mobile | Ordinateur |
|---|---|---|
| Carl sans programme | [Profil](athlete-cinematic/carl-profil-390.png) | [Profil](athlete-cinematic/carl-profil-1280.png) |
| Carl avec séance QA | [Séance](athlete-cinematic/carl-390.png) | [Séance](athlete-cinematic/carl-1280.png) |
| Marvin | [Séance](athlete-cinematic/marvin-390.png) | [Séance](athlete-cinematic/marvin-1280.png) |
| Camille | [Séance](athlete-cinematic/camille-390.png) | [Séance](athlete-cinematic/camille-1280.png) |

[Identifiants et exports PixelLab](../athlete-art/README.md).

## GA Coaching · Calendrier du 17 décembre 2026

### Refonte pixel du même jour

- [Accueil calendrier athlète](calendar-pixel/02-month-390.png), [planning coach sur téléphone](calendar-pixel/12-android-412.png) et [planning horaire coach sur ordinateur](calendar-pixel/11-desktop-1280.png).
- [Création d'événement](calendar-pixel/09-create-390.png), [choix du type de rendez-vous](calendar-pixel/05-types-390.png), [disponibilités](calendar-pixel/10-settings-390.png).

Rendu réel de l'interface avec les nouveaux assets PixelLab et un agenda Google fictif simulé dans le test local. L'ancien lot ci-dessous documente l'état initial.

Captures réelles de l'interface exécutée dans Edge, avec profil et événements fictifs fournis par une API de test. Formats mobiles 390 × 844 et 412 × 915, ordinateur 1280 × 720.

- [Bienvenue et date de naissance](calendar/01-birth-390.png), [mois](calendar/02-month-390.png), [semaine](calendar/03-week-390.png), [détail](calendar/04-event-390.png).
- [Types de rendez-vous](calendar/05-types-390.png), [créneaux](calendar/06-slots-390.png), [validation](calendar/07-review-390.png), [confirmation simulée](calendar/08-confirmed-390.png).
- [Création d'événement](calendar/09-create-390.png), [paramètres coach et Google](calendar/10-settings-390.png), [ordinateur](calendar/11-desktop-1280.png), [format Android](calendar/12-android-412.png).
- Émulateurs Android isolés : [WebView 83, blocage du bundle](calendar/13-android-webview83-limitation.png) ; [WebView 113, lancement natif jusqu'à la connexion](calendar/14-android-native-login.png).
- [Maquettes PixelLab](../calendar-design/README.md).

43 PNG issus du moteur courant en navigateur Chromium local. Les vues de jeu ont été prises en 932 × 430 px avec un profil QA isolé. Les déblocages, combats et interfaces ont été préparés pour montrer leurs états réels à l’écran. Ces profils fictifs ne représentent aucune progression de compte. Les captures attestent le rendu et complètent les tests fonctionnels.

## Nouveau chapitre · navigateur Edge en 844 × 390

Profil QA isolé, prises dans le Canvas réel. Les vues des anciens étages conservées plus bas documentent le rendu précédant ce chapitre.

| Secteur | Captures |
|---|---|
| Pieds et ombres à Amore | [Marvin](amore-marvin-ancrage.png) · [Clara Magicarpe](amore-magicarpe-ancrage.png) |
| Catacombes | [Cryptes oubliées](donjon-catacombes-chapitre.png) · [Profondeurs](donjon-profondeurs-chapitre.png) · [Jumeaux](boss-jumeaux-catacombes.png) · [Jonathan](boss-jonathan-gwerotaur.png) |
| Terres de Cendre | [Salle volcanique](donjon-terres-cendre-chapitre.png) · [Portier, introduction](boss-portier-introduction.png) · [Portier, invocations](boss-portier-fournaise.png) · [Yannick solaire](boss-yannick-solaire.png) |
| Fin du Royaume des Blops | [Vol de la couronne](boss-roi-blop-vol-couronne.png) |
| Nouvelles étapes | [Célia](boss-celia-vide.png) · [Le Sans-Nom](boss-six-seven.png) · [Flop](boss-flop-honeypixel.png) · [Louis](boss-louis.png) · [Maxence](boss-maxence.png) |

## Réglages audio

[Onglet Audio à Amore](ui-audio-parametres.png). Capture dans Edge en 844 × 390 via l’interface RPG, avec un profil fictif.

## Commandes tactiles

[Combat en 844 × 390 avec zones d’encoche simulées](mobile-commandes-paysage.png) · [Message de rotation au-dessus du Parangon en 390 × 844](mobile-rotation-parangon.png). Captures Edge dans un profil de contrôle.

## Amore

[Plan complet, PNG exporté en 1 632 × 1 216](amore-carte-complete.png)

| Quartier ou scène | Capture |
|---|---|
| Place, fontaine et HUD | [Place d’Amore](amore-place-et-hud.png) |
| Forge de Hugo | [Forge](amore-forge.png) |
| Maison de Lucine et enchantements | [Enchanteuse](amore-enchantements.png) |
| Atelier et statues de Clara | [Quartier de Magicarpe](amore-atelier-clara.png) |
| Autel des Tourments | [Marvin](amore-autel-marvin.png) |
| Seuil du Donjon Ultime | [Portail en ville](amore-seuil.png) |
| Maison d’Anzalone | [Maison](amore-maison-anzalone.png) |
| Arène d’entraînement | [Arène](amore-arene.png) |

## Donjon Ultime

[Forêt des Malices](donjon-foret-des-malices.png) · [Crypte](donjon-crypte.png) · [Cimetière](donjon-cimetiere.png) · [Terres de Cendre](donjon-terres-de-cendre.png) · [Néant](donjon-neant.png) · [Cauchemar](donjon-cauchemar.png)

[Arrivée à l’étage 12 par une porte élite physique](donjon-transition-elite.png), contrôle paysage en 844 × 390 px après l’optimisation des transitions.

## Boss

- [Blop Violet](boss-blop-violet.png) et [Roi Blop Rouge](boss-roi-blop.png).
- Les Jumeaux de la Crypte, [dialogue](boss-jumeaux-dialogue.png) et [combat](boss-jumeaux-combat.png).
- [Gwerotaur](boss-gwerotaur.png) et Jonathan, [dialogue](boss-jonathan-dialogue.png) et [combat](boss-jonathan-combat.png).
- [Titan de Cendre](boss-titan-de-cendre.png), [Mère des Flammes](boss-mere-des-flammes.png) et [Roi des Cendres](boss-roi-des-cendres.png).
- [Veilleur Astral](boss-veilleur-astral.png), [Dévoreur du Vide](boss-devoreur-du-vide.png) et [Le Sans-Nom](boss-le-sans-nom.png).

- [Sentinelle de l’Oubliée](boss-sentinelle.png) et [Oracle des cendres](boss-oracle-des-cendres.png).
- [Geôlier des songes](boss-geolier-des-songes.png), [Éclipse vivante](boss-eclipse-vivante.png) et [Roi des cauchemars](boss-roi-des-cauchemars.png).

## Interfaces

[Portail](ui-portail.png) · [Inventaire](ui-inventaire.png) · [Augmentations](ui-augmentations.png) · [Parangon](ui-parangon.png) · [Atelier de Magicarpe](ui-magicarpe.png) · [Tourments de Marvin](ui-tourments-marvin.png) · [Bestiaire](ui-bestiaire.png) · [Paramètres](ui-parametres.png) · [Victoire](ui-recompenses-boss.png) · [Portes](ui-portes.png)

## Refaire l’export d’Amore

1. Depuis `v2/`, lancer `npm run dev -- --host 127.0.0.1`.
2. Ouvrir [Amore en mode QA local](http://127.0.0.1:5173/valebrume/ultimate/?debug=amore&rescued=1). Le paramètre `rescued=1` rend visibles les habitants débloqués dans le profil de prévisualisation.
3. Cliquer sur **Exporter Amore en PNG**. Le jeu attend le décodage des assets et dessine le monde entier à résolution native, sans HUD ni position de caméra.

Pour renouveler les vues d’interface, utiliser un profil QA local. Remplacer les captures pertinentes et dater les vues mises à jour dans ce registre. [État du projet](../../PROJECT_STATE.md)
## Gameplay et salles du 9 décembre 2026

Captures du Donjon Ultime dans Edge, en paysage 844 × 390, sur un profil fictif isolé. Les Jumeaux ont été testés avec un pilote de combat utilisant les frappes du moteur.

- [Tutoriel de Lucine terminé](lucine-tutoriel-termine.png)
- [Film d’introduction déclenché depuis le portail](cinematique-introduction.png)
- [Victoire sur les Jumeaux](jumeaux-victoire-combat.png)
- [Vidéo de Portier ouverte dans le jeu](portier-video-narrative.png)
- [Vestibule des veilleurs](catacombes-vestibule.png)
- [Pont de l’obsidienne en salle élite](lave-pont-obsidienne.png)

## Refonte PvE du 10 décembre 2026

Captures prises dans Edge en paysage 844 × 390, sur un profil de vérification isolé. Les arènes ont été ouvertes à l’étage correspondant.

- [Crypte engloutie](pve-catacombes.png)
- [Forge des braises](pve-lava.png)
- [Charge de Noan annoncée au sol](pve-noan-charge.png)
- [Ouverture de Portier après une esquive parfaite](pve-portier-ouverture.png)
- [Couronne ascendante de Yannick](pve-yannick-couronne.png)

## Pression des boss et dangers de terrain

Captures d’Edge en paysage à 844 × 390 sur un profil de vérification isolé. Les arènes et leurs phases ont été préparées dans le moteur.

- [Pointes funéraires dans les Catacombes](combat-pressions-catacombes.png)
- [Avertissement d’un météore dans les Terres de Cendre](combat-pressions-lava.png)
- [Indicateurs des deux Jumeaux](combat-pressions-jumeaux.png)
- [Déflagration du siècle en phase finale](combat-pressions-portier.png)
- [Nouvelle incantation de Célia](combat-pressions-celia.png)
- [Sceptre boréal de Serena](combat-pressions-serena.png)
