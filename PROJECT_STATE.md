# État réel du projet · 8 décembre 2026

Référence de développement · `develop/valebrume`. Cette branche réunit le lot de développement local (`89ca24c`) et les trois commits de publication présents sur `origin/release-valebrume` jusqu’à `c4c4409`, intégrés dans `fe6e1de`. `main` contient un historique distinct avec des fichiers hérités. Les builds actuels partent de `v2/`.

## Application GA Coaching

**Calendrier intelligent (17 décembre 2026).** Menu principal, collecte facultative et modification de la date de naissance, anniversaires annuels, calendrier mois/semaine/jour, événements récurrents et visibilité par rôle, liste des rendez-vous à venir, disponibilités et exceptions, réservation et réconciliation Google, boîte de notifications et rappels locaux. Les données sont isolées dans dix tables RLS ; la migration, la fonction Edge et la tâche de maintenance sont déployées. La tâche distante a répondu HTTP 200. Les cinq maquettes PixelLab ont été récupérées. Vérification sur PostgreSQL embarqué (concurrence, confidentialité, persistance, API Google simulée), navigateur Edge tactile/desktop, 487/487 tests automatisés, build web et APK Android. Démarrage jusqu'à la connexion confirmé sur émulateur API 34/WebView 113 ; API 30/WebView 83 incompatible avec la syntaxe du bundle actuel. Les identifiants OAuth Google Cloud et le consentement du coach restent nécessaires pour valider un véritable rendez-vous dans Google Agenda. Voir [configuration et limites](docs/CALENDAR_SETUP.md), [maquettes](docs/calendar-design/README.md) et [captures](docs/screenshots/calendar/).

**Correctif du 16 décembre 2026 :** récupération du mot de passe via Supabase et page web HTTPS, commandes de validation des accessoires séparées sur mobile. Les tests de logique et de synchronisation ciblés sont réussis (22/22) ; aucun compte ni historique n’a été modifié. Page HTTPS déployée et vérifiée : formulaire affiché dans Chrome, redirection d’un lien expiré fonctionnelle, fichiers publics HTTP 200 identiques aux sources. Une demande réelle a été acceptée (HTTP 200 et horodatage auth enregistré). À vérifier : configuration des redirections dans le tableau de bord, réception du courriel et parcours sur iPhone/Android physiques. La compilation de contrôle locale est passée avec un checkout partiel, non utilisable comme binaire de distribution.


| Domaine | Code actif | État observé |
|---|---|---|
| Accueil, navigation, comptes et profils | [main.js](v2/src/main.js), [auth.js](v2/src/auth.js), [athletes.js](v2/src/athletes.js), [home-web.js](v2/src/home-web.js) | Routage, profils, état d’authentification, menus et tableaux de progression implémentés. Les parcours authentifiés de cette version sur appareils physiques restent à reprendre. |
| Programmes, blocs et suivi | [training.js](v2/src/training.js), [training-session-sync.js](v2/src/training-session-sync.js), [program-importer.js](v2/src/program-importer.js) | Saisie des séries, RPE, chronomètre, historique, import et édition. Le bilan utilise les six PNG de `public/training/session-gauges/` pour sommeil, hydratation et douleurs. Une bouteille représente un litre. |
| Espace coach, PR et activité | [coach-hq.js](v2/src/coach-hq.js), [home-pr-feed.js](v2/src/home-pr-feed.js), [home-live.js](v2/src/home-live.js) | Espace coach, listes d’athlètes, progression et flux de PR implémentés. Les tests utilisent des données isolées. |
| Water Cut, cours, récupération | [cut-v2.js](v2/src/cut-v2.js), [courses.js](v2/src/courses.js), [recovery.js](v2/src/recovery.js) | Suivi Water Cut, bibliothèque de cours et écrans de récupération en code. |
| Collection TCG et monde RPG | [tcg-catalog.js](v2/src/tcg-catalog.js), [tcg-arena.js](v2/src/tcg-arena.js), [rpg.js](v2/src/rpg.js), [rpg-world-menu.js](v2/src/rpg-world-menu.js) | Collection, arène, monde et accès au Donjon Ultime. Le monde de l’application et le Donjon Ultime ont leurs propres systèmes de déplacement et de progression. |
| Mobile | [Intégration de Valebrume](v2/src/valebrume-presentation.js), [Android](v2/android/app/src/main/java/com/gacoaching/app/ValebrumeDisplayPlugin.java), [iOS](v2/ios/App/App/HealthBridgeViewController.swift) | Capacitor 8. Paysage et retour au portrait vérifiés sur émulateur Android avec le moteur embarqué. Vérification native iOS et parcours Android authentifié à compléter. |

La frontière entre données de coaching et jeu passe notamment par `src/rpg.js`. L’accueil embarque le Donjon Ultime dans une iframe. Les échanges d’origine identique portent sur le profil, la présentation et la sauvegarde privée. Le code et les migrations du dépôt suffisent pour étudier ces intégrations sans lire les données des utilisateurs.

## Donjon Ultime

Entrée autonome · [index.html](v2/public/valebrume/ultimate/index.html). Les scripts sont des modules classiques dont l’ordre de chargement compte. [game.js](v2/public/valebrume/ultimate/game.js) orchestre l’expédition, les transitions, le rendu et la sauvegarde.

- **Ville** · Amore en 1 632 × 1 216, caméra paysage, grille de tuiles 16 × 16, ancrage des sprites, forge, maisons, arène, portail, atelier, Tourments et quartiers distincts. L’export PNG local passe par le moteur lui-même.
- **Combat** · Anzalone, combos à l’épée ou aux poings, dash et coup de pied, Parangon, maîtrise et Overshoot, élites et affrontements dédiés. Huit directions pour les animations disponibles. Voir [GAME_DESIGN.md](GAME_DESIGN.md).
- **Donjon** · Forêt des Malices, Catacombes oubliées, Terres de Cendre, Néant et accès Cauchemar. Salles reproductibles depuis une graine, contrôle de connectivité, interactions et boss. Voir [VALEBRUME_LORE.md](VALEBRUME_LORE.md).
- **Transitions** · La Forêt, les Catacombes et les Terres de Cendre préparent les plans et les couches statiques avant le passage. Le joystick et le clavier restent actifs pendant la traversée. Menu des portes vérifié dans Edge et passage au joystick dans Edge et sur émulateur Android. [Mesures](CHANGELOG.md)
- **Interfaces** · HUD, inventaire et équipement, portail, portes refermables, bestiaire et cartes, augmentations et synergies, résultats d’expédition, paramètres, atelier de Magicarpe et Tourments de Marvin.
- **Persistance** · Progression du profil et sauvegarde du Donjon Ultime par profil, migrations de sauvegarde, reprise d’expédition, équipement au sol et prévention des doublons. Les modes de prévisualisation locaux utilisent leur propre espace de sauvegarde.
- **Coopération** · Code hôte/invité, réplication des salles, état et récompenses implémentés. Vérification automatisée par simulation. Une campagne de bout en bout avec deux comptes authentifiés reste à faire.

- **Chapitre du Donjon** · Nouveau registre des étages, combats jouables jusqu’à Maxence et Boss Rush d’entraînement. Les secteurs aux ressources manquantes sont suivis dans la feuille de route.
- **Musique** · MP3 existants, fondus et canaux séparés. Le Donjon Ultime se contrôle depuis Paramètres → Audio, avec arrêt du lecteur du menu RPG à son ouverture. [Catalogue et validation](VALEBRUME_AUDIO.md)
- **Lot du 9 décembre** · Joystick, attaque, esquive et technique à pointeurs indépendants. Frappe sismique en déplacement, mémoire de commandes, HUD PV/XP et effets temporaires, gestionnaire de techniques et tutoriel de Lucine repris après rechargement. Trente plans composés pour les étages 16 à 45. Jumeaux et Portier rééquilibrés. Quatorze scènes vidéo avec lancement automatique en solo et relecture depuis la salle.
- **Refonte PvE du 10 décembre** · Huit salles PixelLab assemblées dans les Catacombes et Lava. Les nouveaux enchaînements de Joé, Noan, Portier et Yannick ont des impacts séparés et des ouvertures de contre-attaque. Collision, sauvegarde de la salle et esquive tactile vérifiées dans Edge en paysage. [Captures](docs/screenshots/README.md#refonte-pve-du-10-décembre-2026)
  - Validation · 471 tests Node réussis et build web réussi. APK de débogage compilé. Sur émulateur Android 11, cinq attaques en maintenant le joystick, appui long sans sélection et retour du paysage au portrait via le plugin natif. L’accès direct au Donjon fonctionne pendant cet essai. La WebView 83 signale une erreur de syntaxe dans le bundle de démarrage de Coaching.
  - Performance de référence · Edge sur ordinateur, viewport émulé 844 × 390, salle élite de la Forge des braises avec trois ennemis. Sur 180 intervalles, 52,9 images/s, intervalle p95 de 33,5 ms, coût mesuré de la simulation et du rendu Canvas p95 de 12,2 ms. Mesure ponctuelle, sans comparaison avec la version antérieure ni mesure sur téléphone physique.
- **Pression de combat** · Quatre phases par boss, suites de deux à cinq attaques, onze dangers de terrain et Serena en duel dans l’arène d’Amore après Jonathan. Célia et Serena ont de nouvelles animations PixelLab. Un météore a été évité au joystick dans Edge. Un essai assisté a vérifié la suite de cinq attaques de Yannick et son ouverture de 0,90 s ainsi que le retour d’un duel de Serena sans récompense persistante.
  - Les 476 tests Node, le build web et l’APK de débogage passent. Sur Edge, 59,95 images/s et intervalle p95 de 17 ms sur 180 intervalles dans une salle élite avec trois ennemis et une nappe de magma. Mesure de navigateur en paysage émulé. Sur émulateur Android 11, cinq attaques ont été reconnues pendant le maintien du joystick, avec retour en portrait. [Captures](docs/screenshots/README.md#pression-des-boss-et-dangers-de-terrain)

## Preuves et limites

### Commandes tactiles et orientation

- Edge en 568 × 320, 667 × 375, 844 × 390 et 932 × 430. Joystick maintenu et frappes simultanées, zoom et défilement de la page stables, relâchement du joystick, appui long sur le HUD et le Parangon. Défilement tactile des réglages préservé.
- Android 30 sur émulateur, saisie tactile native dans la WebView embarquée, présentation en 915 × 412. Cinq frappes réussies avec le joystick maintenu, menu contextuel bloqué, texte sans sélection et zoom à 1. Le message de rotation réapparaît au retour portrait. Vérification en navigateur de son affichage au-dessus du Parangon.

### Validation de jouabilité du 8 décembre

- Candidat du build iOS `fb4bcd1` et arbre de jeu identique au commit `a79b37b`. `npm run build` réussi et 461 tests sur 461.
- Dans Edge, profil isolé en 932 × 430. Marche dans Amore jusqu’au portail, nouvelle expédition, deux premiers combats aux poings, fermeture des portes sans changement des choix, reprise de l’étage 2 avec les mêmes ennemis, puis passage physique vers l’étage 3. Ouverture de l’inventaire vérifiée en mode standard.
- En 844 × 390, joystick et attaque simultanés, appuis rapides sans zoom et esquive tactile en ville. Scènes de boss contrôlées dans le navigateur depuis des étages préparés.
- Sur l’émulateur Android, moteur autonome, passages 31 → 38, paysage, retour portrait et reprise du MP3 après mise en arrière-plan. Le parcours depuis l’accueil de coaching reste bloqué sur la WebView 83 de cet émulateur.
- Coopération simulée hôte et invité. Les paquets répétés ont conservé trois invocations de Portier, un seul Yannick solaire et des récompenses sans doublon. Les tests sur appareils physiques et avec deux comptes authentifiés restent à faire.

- Le build Vite, l’APK Android de débogage et les 461 tests de `node --test` ont réussi pour le chapitre des Catacombes et des Terres de Cendre. [Historique des vérifications](CHANGELOG.md).
- Les captures récentes proviennent d’un navigateur local et d’un profil QA. Certaines scènes sont préparées avec un étage ou un déblocage choisi pour la capture. [Galerie et méthode](docs/screenshots/README.md).
- La WebView Chrome 83 de l’ancien émulateur Android échoue sur le bundle principal de GA Coaching. Le moteur du Donjon Ultime y a été validé directement avec le pont Capacitor, avec passage natif de 412 × 843 à 915 × 412, retour portrait, et vérification de six salles et d’une composition volcanique. Le prochain contrôle doit inclure une WebView récente et la navigation depuis un compte connecté.
- Les fonctionnalités prévues et les validations restantes figurent dans [ROADMAP.md](ROADMAP.md). Les builds de développement et les versions publiées sont suivis séparément dans [RELEASE.md](RELEASE.md).
