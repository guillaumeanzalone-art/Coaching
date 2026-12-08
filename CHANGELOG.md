# Historique des modifications

## 8 décembre 2026 · Changement de salle

- Les variantes teintées des atlas forestiers sont calculées une seule fois. La construction du sol de chaque salle réutilise ces atlas sans filtre par tuile. Le bandeau d’entrée dure 800 ms et reste décoratif.
- Dans Edge, en 844 × 390 et avec CPU ralenti ×4, le délai médian entre la validation et la présentation de la nouvelle salle est passé de 1 416 ms à 76 ms sur les mêmes 12 transitions forestières. La mesure inclut la rasterisation Canvas et deux demandes de rafraîchissement. Les entrées par le menu des portes et par les passages physiques ont également été vérifiées en paysage. [Entrée dans une salle élite](docs/screenshots/donjon-transition-elite.png)
- Build Vite réussi, 451 tests automatisés réussis. Vérification du menu des portes également effectuée en 1 280 × 720.

## 8 décembre 2026 · Branche de développement partagée

- Réunion du développement local dans `89ca24c` et de l’historique mobile jusqu’à `c4c4409`, fusionné dans `fe6e1de`. Le lot comprend Amore, la Forêt des Malices et les biomes suivants, les combats et sauvetages, le loot au sol, les cartes, l’inventaire, les augmentations, la fin de run, le Parangon, les statues et les Tourments.
- Les portes du Donjon Ultime restent consultables après fermeture. Le clavier, le tactile paysage, la conservation de la proposition, l’avertissement du butin abandonné et la transition ont été vérifiés dans Chromium.
- Ajout des documents partagés, de 43 captures du jeu et de l’export local de la carte complète d’Amore. Le bouton a produit un PNG de 1 632 × 1 216 px.
- La convergence conserve le bilan de séance à quatre jauges et les six PNG. Le réglage d’hydratation vaut un litre par bouteille.
- Build Vite et APK Android de débogage réussis. Les 450 tests de `node --test` ont réussi. Le build Vite signale la taille du plus gros bundle. Les captures proviennent d’un profil QA et la validation native est décrite dans [PROJECT_STATE.md](PROJECT_STATE.md).

## 7 décembre 2026 · GA Coaching 2.8

Publication française confirmée par la fiche App Store et les métadonnées publiques Apple. L’historique de préparation sur `release-valebrume` inclut les jauges du bilan et la configuration relative au build 2.8. [État des versions](RELEASE.md)

## Historique antérieur

- `6ba1e97` documente la préparation 2.7 et `f151348` celle de 2.6. Ces jalons de code sont conservés dans le journal Git.
- Les notes historiques de l’application et les procédures anciennes de distribution restent disponibles. [README historique](README.md) · [Anciennes procédures stores](STORE_RELEASE.md)
