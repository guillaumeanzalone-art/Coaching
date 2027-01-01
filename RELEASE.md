# Versions et compilation · 8 décembre 2026

## Royaume de la Fonte · 1er janvier 2027

Portail GitHub Pages sur main, commit 87f31df. Deux migrations Supabase appliquées et service activé. Aucun binaire envoyé aux stores. Le bundle local des versions installées reste inchangé.

## GAWatch · Build de développement uniquement

Le projet local [App.xcodeproj](v2/ios/App/App.xcodeproj/project.pbxproj) contient App, RestTimerWidget et GAWatch. Le schéma GAWatch s’utilise avec une Apple Watch jumelée. Vérifier les trois profils de développement, la version et le numéro de build alignés sur les trois cibles. [Installation et recette](docs/APPLE_WATCH.md). Web compilé et copié dans iOS. Aucun archivage ni publication. Compilation watchOS, signature et validation de la connectivité native à faire sur Mac.

## Contrôle Daily Diète · 29 décembre 2026

Développement uniquement. Build Vite et APK de débogage réussis, installation sur Android 14 émulé et ouverture du module avec données isolées. Copie du bundle Capacitor iOS effectuée. Compilation Xcode, signature et distribution à réaliser lors d’une demande distincte. La fonction serveur `diet` et les migrations sont en place. [Configuration et vérifications restantes](docs/DAILY_DIET.md).

## Versions observables

| Canal | État vérifié |
|---|---|
| App Store France | GA Coaching 2.8, sous le nom L’araignée Coaching, identifiant Apple `6800421242`, bundle `com.gacoaching.app`. Les métadonnées Apple donnent le 7 décembre 2026 à 20 h 15 UTC. [Fiche App Store](https://apps.apple.com/fr/app/laraign%C3%A9e-coaching/id6800421242) · [Métadonnées Apple](https://itunes.apple.com/lookup?id=6800421242&country=fr) |
| Google Play | Publication actuelle non vérifiée. Le journal historique associé au commit `07e3bdf` mentionne un échec de la tentative alpha 1.9.0. |
| GitHub développement | `develop/valebrume` est la branche de référence du code partagé. Elle contient les évolutions après le lot de publication iOS. |
| GitHub historique iOS | `release-valebrume` est intégré au développement via `fe6e1de`. Le SHA distant vérifié avant intégration est `c4c440947e78ed2bd38ff479a5d8e583ff419b2b`. La fiche publique Apple ne publie pas le SHA du binaire. |

Le code actif et le fichier de verrouillage npm sont dans `v2/`. Capacitor est en version 8. Les valeurs de version de secours des projets natifs diffèrent du numéro commercial. Les workflows injectent la version souhaitée à la compilation. [Projet Android](v2/android/app/build.gradle) · [Projet iOS](v2/ios/App/App.xcodeproj/project.pbxproj)

## Préparation de la 2.9

Les profils cinématographiques de Carl, Marvin et Camille du 21 décembre sont intégrés au code de développement. Compilation web et contrôle visuel local réussis. Une compilation native signée et une vérification sur appareils physiques restent nécessaires pour la distribution de cette évolution. Aucune publication store.

La refonte pixel **CALENDRIER ET RDV** du 17 décembre est intégrée et le service de lecture Google Agenda est redéployé. Build web, tests automatisés et tests navigateur réussis ; un nouveau paquet natif doit être construit à partir du prochain SHA de distribution. L'autorisation Google réelle reste à configurer. Aucune publication store.

Le calendrier du 17 décembre 2026 est intégré à la branche de développement. La synchronisation du plugin Capacitor Browser a été effectuée pour iOS et Android ; le build de débogage Android a réussi. Le schéma calendrier et sa fonction Edge sont déployés sur Supabase. L'autorisation Google Cloud du coach et la validation sur appareil précèdent toute distribution. La procédure figure dans [CALENDAR_SETUP.md](docs/CALENDAR_SETUP.md). Aucune publication sur les stores n'a été lancée pour ce lot.

Le lot gameplay du 9 décembre 2026 a été compilé en web et en APK Android de débogage depuis la branche de développement. Les vidéos sont livrées avec les assets du jeu et chargées seulement à l’ouverture d’une scène.

Les workflows du commit de départ `e8ff8e6` ne montrent aucune compilation. Les derniers runs publics du workflow manuel précédant ce chantier sont historiques et ne justifient aucune affirmation de publication 2.9. Le candidat doit être construit à partir d’un SHA distant explicite et vérifié, avec `platform=ios`, `version=2.9` et `publish=false`.

Le [premier essai du chapitre](https://github.com/guillaumeanzalone-art/Coaching/actions/runs/48095139555) a révélé une incompatibilité à la compilation Swift. `prefersHomeIndicatorAutoHidden` est publique et non surchargeable dans Capacitor 8. Le pont Valebrume masque et rétablit l’indicateur de navigation avec `SystemBars`. Le verrouillage paysage et la barre d’état gardent leur gestion native.

Le [contrôle sur macOS ARM](https://github.com/guillaumeanzalone-art/Coaching/actions/runs/48096519339) a ensuite été annulé par GitHub avant compilation faute d’exécuteur. Le workflow manuel utilise désormais le pool standard `macos-26-intel` pour les builds sans publication. Les builds avec publication gardent leur configuration. [Exécuteurs GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)

**Build de contrôle iOS 2.9 réussi.** Le workflow 11 a archivé, signé et exporté `ga-coaching-ios-2.9-run-11` depuis `fb4bcd120a5efc8a006c1f8085e7b312d07f4c63` sur `develop/valebrume`. L’étape App Store Connect / TestFlight a été ignorée avec `publish=false`. L’artefact GitHub expire le 7 janvier 2027 à 20 h 08 UTC. [Workflow](https://github.com/guillaumeanzalone-art/Coaching/actions/runs/48149386337) · [Artefact IPA](https://github.com/guillaumeanzalone-art/Coaching/actions/runs/48149386337/artifacts/16209738828)

## Vérification locale

Depuis la racine du dépôt, travailler sur `develop/valebrume` ou un commit précis de cette branche. Dans `v2/` :

~~~sh
npm ci
npm run build
node --test
npm run dev -- --host 127.0.0.1
~~~

Le workflow standard utilise Node 22. Pour un APK de débogage, synchroniser les éléments web avec `npx cap sync android` puis lancer `gradlew.bat assembleDebug` depuis `v2/android` sous Windows. Sur macOS avec Xcode, `npm run ios:sync` puis `npm run ios:open` préparent l’ouverture du projet natif. Windows ne produit pas une archive iOS signée.

## Build de contrôle et publication

Le [workflow Store Release](.github/workflows/store-release.yml) est manuel. Pour un build de contrôle, choisir une plateforme, une version et `source_ref` pointant sur `develop/valebrume` ou un SHA vérifié, avec `publish` à `false`. Les résultats de signature nécessitent les accès déjà configurés dans GitHub. Examiner les artefacts et leurs logs avant toute autorisation de diffusion.

Le [workflow iOS historique](.github/workflows/valebrume-ios-release.yml) peut envoyer une version et lancer sa soumission lorsqu’un push modifie son fichier sur `release-valebrume`. Garder les changements ordinaires sur la branche de développement. Les autres workflows historiques de publication ont également leurs branches et déclencheurs propres. [Procédures historiques](STORE_RELEASE.md)

Toute publication App Store ou Play Store demande un accord explicite. L’initialisation de la mémoire commune ne déclenche aucun workflow de distribution.
