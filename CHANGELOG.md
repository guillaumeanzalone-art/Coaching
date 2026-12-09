# Historique des modifications

## 9 décembre 2026 · Réglages audio du Donjon Ultime

- Retrait du bouton audio flottant du RPG et de ses raccourcis Spotify et test critique. Le son du Donjon Ultime se règle depuis Paramètres → Audio. La musique du menu RPG s’arrête à l’entrée dans le Donjon.
- Dans Edge, le passage par l’onglet Clicker puis l’ouverture du Donjon ont confirmé l’absence du bouton flottant, l’arrêt du lecteur du menu et la sauvegarde des réglages dans le Donjon. Build web réussi, 462 tests sur 462. [Capture](docs/screenshots/ui-audio-parametres.png)

## 8 décembre 2026 · Commandes tactiles en paysage

- Sur WebView Android 83, l’arrivée d’un deuxième doigt annulait les pointeurs du jeu. Le départ d’un geste tactile est intercepté sur le joystick et l’attaque, ainsi que pour les appuis multiples sur la scène. Les menus gardent leur défilement vertical.
- Les protections contre la sélection, le glisser natif et les menus contextuels couvrent aussi le Parangon. Le message de rotation s’affiche devant les menus, y compris si Android annonce un pointeur principal non tactile.
- Vérifiés en navigateur sur quatre formats paysage avec encoches simulées. Sur l’APK de débogage, cinq frappes réussies pendant le maintien du joystick via les événements tactiles natifs de l’émulateur Android. Appui long, absence de zoom, retour portrait et défilement des réglages contrôlés. Compilation web et APK réussies, 462 tests sur 462. [Captures](docs/screenshots/README.md#commandes-tactiles)


## 8 décembre 2026 · Catacombes, Terres de Cendre et nouvelle chronologie

- Les Catacombes occupent les étages 16 à 30, puis les Terres de Cendre les étages 31 à 45. Quatre atlas PixelLab, quinze formes de salles et sept espèces volcaniques animent ces secteurs. L’Adorateur du Soleil reste en attente de son export identifiable.
- Jonathan est le vrai Gwerotaur à l’étage 30. Portier, Yannick à deux formes, Célia et le Sans-Nom prennent les étages 38, 45, 55 et 67. Flop, Louis et Maxence deviennent jouables aux étages 85, 95 et 110. Les anciennes rencontres déjà engagées restent reprenables. L’étage 125 est réservé à la transformation de Magicarpe et les trois derniers affrontements restent à programmer.
- Maxence dérobe la couronne du Roi Blop à l’étage 15. Louis rejoint l’entraînement et Maxence ouvre un Boss Rush après leur défaite. Portier rejoint la collection de cartes et de statues.
- Amore utilise les frames natives complètes de Marvin et Clara Magicarpe, alignées au pied. Le gestionnaire musical sélectionne, joue et fond les MP3 du dépôt selon la scène. [Catalogue audio](VALEBRUME_AUDIO.md)
- Vérifiés sur ce lot · build Vite, APK Android de débogage et 461 tests réussis, dont 540 générations de salles. Rendu dans Edge en 844 × 390, 932 × 430 et 1 280 × 720, lecture des MP3 en 844 × 390. Sur l’émulateur Android, le moteur autonome a confirmé le plein écran paysage et le retour portrait, six compositions de terrain et le groupe volcanique malgré l’ancienne WebView. Le bundle principal de GA Coaching y reste incompatible. [Captures](docs/screenshots/README.md)

- L’archivage iOS a révélé une surcharge Swift incompatible avec Capacitor 8. L’indicateur d’accueil utilise désormais l’API native SystemBars, avec restauration à la sortie du jeu. Le test vérifie l’entrée, deux bascules et la sortie sur iOS, ainsi que l’absence d’appel à SystemBars sur Android. [Détails de compilation](RELEASE.md)
- Entre chargement et premier rendu Canvas en Edge avec les atlas déjà chargés, médiane de 15,9 ms sur 6 transitions de Catacombes et de 13,1 ms sur 8 transitions volcaniques. La mesure locale exclut le premier téléchargement des assets et le rafraîchissement de l’écran.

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
