# Historique des modifications

## 2 janvier 2027 · PIXEL SPIDER

- Ajout du décor de forge, du cadre extensible en acier et de sept icônes PixelLab. Utilisation des médailles existantes et des portraits des athlètes sur les classements.
- Chapitres et missions, jauges, saisie des séries et raccourcis RPE par demi-point de 7 à 10. Les anciens choix du sélecteur natif restent disponibles. La ligne d’exercice compte les réussites. La progression de séance conserve les états terminaux historiques.
- Correction de l’ancrage des chronos de repos et d’un toucher perdu lors du passage de la charge à un RPE sous la barre inférieure. Le démarrage et l’arrêt restent automatiques.
- [Captures d’interface](docs/screenshots/README.md) et [provenance des images](PIXELLAB_ASSETS.md).

## 1er janvier 2027 · Royaume de la Fonte

- Passage à Supabase, fin des aperçus locaux et du serveur 5263. Le classement reprend les identités, niveaux, classes et sprites du profil. Publication dans Leaderboard sur GitHub Pages et restriction de la lecture des reçus XP.

### Historique de la préparation locale

- L’aperçu du Royaume est accessible dans Leaderboards sur le serveur de développement habituel, sans lancer un second serveur. Les choix explicites du flag restent prioritaires.

- Ajout de l’aperçu local interactif avec profils fictifs. Le choix Force GL, Pas ou Difficulté est lisible dès l’ouverture du classement classique. En cas d’échec de la lecture de préférence avec le flag activé, un bouton permet de réessayer.

- Mode facultatif dans le classement de coaching, sans changement des rangs classiques. Crédits calculés sur la prescription, périodes Europe/Paris, bonus de complétion réversibles, conservation du cumul et des compteurs historiques.
- Intégration de 20 PNG PixelLab et du contexte de participation des séries Watch. Aucune modification des programmes ou mise en production. [Instructions et contrôles](docs/ROYAUME_FONTE.md).

## 1er janvier 2027 · GA Coaching · Compagnon de séance

- Ajout de GAWatch, app SwiftUI native embarquée sur iPhone, et d’un récepteur WatchConnectivity avec accusés persistants. Haptique après sauvegarde locale. La séance reste pilotée par le contrôleur d’entraînement existant.
- Le journal conserve les répétitions réalisées et la date réelle de validation. Le repos reprend l’échéance calculée au poignet. Les modifications concurrentes sont signalées. Les actions rejouées sont dédupliquées.
- [Parcours et procédure de vérification](docs/APPLE_WATCH.md). Contrôles sur Windows avec Chromium et WebKit, projet analysé par le lecteur Xcode et sept fichiers Swift analysés syntaxiquement. Validation native sur appareils jumelés en attente.

## 30 décembre 2026 · Daily Diète · Complétude nutritionnelle

- Complément ciblé des fibres à partir de références Ciqual 2025 et correction des lectures de codes-barres. Vrais zéros, traces, seuils et champs vides distincts. Aucune modification des quantités, des validations ni des quatre autres nutriments par la migration.
- Valeurs par portion et par 100 g ou ml, recettes partielles, correction facultative d’après l’étiquette. Aperçu et journal recalculés sans cumul des arrondis. Détail tactile des données incomplètes et macros affichées sur 100 % lorsque la répartition peut être calculée.
- [Méthode et migration](docs/DAILY_DIET.md) · [Contrôles visuels](docs/screenshots/daily-diet/). Tests de réexécution PostgreSQL, Chromium et WebKit.


## 30 décembre 2026 · GA Coaching · Journal hebdomadaire

- Un modèle indépendant par jour, copie multi-jours, repos planifié et versions datées. Les jours déjà saisis conservent leurs aliments et leurs quantités.
- Validation réversible des repas et calcul des apports consommés. Les anciens journaux manuels restent comptés. Les collations à des horaires distincts sont indépendantes.
- Calendrier, séries nutrition, entraînement et activité, paliers et historique. Le dossier coach respecte le partage du journal. Les séances sont lues en conservant les règles d’accès existantes.
- Migration Supabase `20261230001846_diet_weekly_journal.sql` appliquée. [Guide](docs/DAILY_DIET.md) et [captures de contrôle](docs/screenshots/daily-diet/). Build et suite Node validés. Parcours des deux rôles sur données isolées.

## 29 décembre 2026 · GA Coaching · Daily Diète

- Accueil Diète, journal par repas, suivi daté des macronutriments et du poids, recettes, aliments personnels, modèles, préparation depuis un texte et sélection des données à partager. Accès coach, recommandations privées et modèles attribués. CUT conserve son propre suivi.
- 3 484 lignes Ciqual 2025, recherche Open Food Facts, lecture photo EAN, 20 icônes PixelLab, neuf tables Supabase sous RLS et fonction Edge `diet`. L’assistant OpenAI attend la configuration serveur. [Exploitation](docs/DAILY_DIET.md).
- Vérifié avec 497 tests Node, compilation web, Deno, Android debug, parcours tactiles sur Chromium, WebKit et émulateur Android 14. Captures issues exclusivement de tests isolés.

## 21 décembre 2026 · GA Coaching · Calendrier communautaire

- Conservation du lot local de partage des anniversaires, événements collectifs, compétitions, tentatives de PR et annonces quotidiennes dans l’accueil. Migration additive, cinq pictogrammes PixelLab et [parcours QA](docs/screenshots/calendar-community/).

## 21 décembre 2026 · Profils cinématographiques

- Nouvelles bannières PixelLab originales : canyon de Carl, frontière western de Marvin, sanctuaire céleste de Camille. Palettes spécifiques, cadrage responsive, nom dynamique, pixels nets. Les trois WebP sans perte pèsent ensemble environ 183 Kio.
- Carl reçoit un avatar Idle en APNG à partir de quatre frames PixelLab, une variante fixe pour la réduction des animations et huit directions dans l'export original. Son identifiant local `carl` alimente le registre commun des sprites. Le compte distant et la ressemblance physique restent à confirmer. Les sprites de Marvin et Camille sont conservés.
- Rendu vérifié dans les écrans de séance et le mode concentré sur mobile 390 × 844 et ordinateur 1280 × 900. Profil sans programme de Carl vérifié aux deux formats. Compilation Vite et 486/486 tests automatisés réussis. [Registre](docs/athlete-art/README.md) · [Captures](docs/screenshots/athlete-cinematic/).

## 17 décembre 2026 · Refonte pixel Calendrier et RDV

- Rubrique renommée **CALENDRIER ET RDV**, huit véritables icônes PixelLab, cadre modulable et police pixel intégrés. [Registre des créations](docs/calendar-design/README.md).
- Vue coach hebdomadaire par défaut, grille horaire sur ordinateur et bande des jours sur téléphone. Affichage privé des événements de l'agenda principal Google, dates et heures, lieux, filtres par source et dédoublonnage des RDV GA. Les événements Google sont consultables depuis l'application avec un lien vers Google Agenda.
- Vérification via navigateur aux formats mobiles et ordinateur, tests du service avec Google simulé (dont refus des accès athlètes et dédoublonnage). Autorisation Google réelle toujours à configurer. [Captures](docs/screenshots/calendar-pixel/) et [configuration](docs/CALENDAR_SETUP.md).

## 17 décembre 2026 · Calendrier intelligent

- Ajout du calendrier coach/athlète et du profil de naissance, des anniversaires récurrents (29 février reporté au 28 hors année bissextile), des événements et filtres de visibilité.
- Réservations fondées sur les disponibilités définies par le coach et les plages occupées Google, verrous transactionnels anti-chevauchement, rapprochement des modifications et annulations, OAuth avec PKCE et jetons chiffrés. Notifications internes dédoublonnées et rappels natifs programmés.
- Cinq planches PixelLab couvrant dix écrans ; interface adaptée du thème noir et or de GA Coaching. [Références](docs/calendar-design/README.md) · [captures de test](docs/screenshots/calendar/).
- Migration dédiée et fonction Edge déployées, tâche périodique vérifiée (HTTP 200). Tests PostgreSQL isolés, intégration Google simulée et parcours tactile/desktop réussis (487/487 tests, build Vite et APK Android). Démarrage natif confirmé sur API 34/WebView 113 ; API 30/WebView 83 bloque sur la syntaxe JavaScript du bundle global. Google Cloud et consentement coach restent nécessaires ; aucun vrai rendez-vous Google ni notification push distante n'a été testé. [Configuration](docs/CALENDAR_SETUP.md).

## 16 décembre 2026 · Récupération du compte et validation des accessoires

- Le formulaire de connexion propose « Mot de passe oublié ? ». Supabase envoie un lien de récupération ; une page HTTPS isolée vérifie le lien et permet de choisir puis confirmer le nouveau mot de passe sans recréer le compte. Les liens expirés proposent un nouvel envoi.
- Les séries accessoires disposent de deux zones tactiles distinctes pour VALIDER et SKIP. La validation ne requiert pas de RPE ; la synchronisation et le chemin XP existants sont conservés. Une série passée reste distinguée d’une série réussie. Aucune ancienne donnée n’a été modifiée.
- Vérification locale : 22 tests ciblés réussis et compilation Vite réussie. La suite intégrale (335/429) est limitée par un checkout partiel sans ressources publiques du jeu ; tests physiques et réception effective du courriel restent à confirmer. La page HTTPS déployée et ses modules répondent en HTTP 200, identiques aux sources ; un lien expiré redirige correctement vers un nouvel envoi. Une demande réelle a été acceptée par Supabase (HTTP 200 et horodatage de récupération enregistré), sans modification du mot de passe.

## 10 décembre 2026 · Pression des boss et dangers des biomes

- Les boss de combat gagnent de 50 à 90 % de PV de référence. Les quatre paliers de PV sont visibles sur les barres et changent la sélection des attaques, les enchaînements et les temps de réaction. Le Sans-Nom conserve son unique PV. Les sauvegardes recalculent les plafonds une fois en gardant la proportion de PV restante.
- Les Jumeaux ajoutent Dernier décollage, Menu gargantuesque et Liquidation totale. Portier gagne une fausse propulsion. La forme solaire de Yannick peut dérouler cinq attaques, chacune précédée de son propre avertissement. Jonathan, Célia, Flop, Louis et Maxence ont chacun leur rotation et des suites propres.
- Onze dangers de terrain couvrent la forêt, les Catacombes, les Terres de Cendre et le Néant. Le moteur vérifie une issue praticable pour chaque joueur avant l’annonce. Les dangers de l’arène de boss respectent les attaques déjà engagées et les fenêtres de riposte. Les salles de lave peuvent annoncer deux météores successifs.
- Serena rejoint l’arène d’Amore en duel d’entraînement après Jonathan. L’affrontement reprend ses huit orientations PixelLab et reste sans gains persistants. Célia reçoit une marche et une incantation générées dans PixelLab. Un geste boréal dédié accompagne les attaques de Serena.
- Simulation isolée des attaques sur 45 s, avec cible fixe et quatre ratios de PV par boss du chapitre. Les déclenchements progressent selon la situation. Par exemple, à 20 % de PV, Célia passe de 12 à 21 attaques et Portier de 20 à 26 dans ce scénario. La cadence globale de +50 % reste un objectif pour les combats moins rapides.

## 10 décembre 2026 · Entrées de salle plus rapides

- La Forêt des Malices, les Catacombes et les Terres de Cendre préparent les salles proposées pendant le temps disponible entre deux images. La préparation utilise l’étage, la graine, la salle précédente et le type de porte. Le rendu forestier réutilise les couches préparées et répartit le dessin du sol par rangée.
- Le passage physique d’une porte conserve le joystick et la direction clavier. La nouvelle salle écarte les actions mises en attente dans la salle précédente. Les cinématiques et le système de récupération du butin suivent leur parcours habituel.
- Mesure locale dans Edge à 844 × 390, processeur ralenti ×4, après 950 ms laissées à la préparation. Sur 12 transitions forestières, le délai médian entre la validation et la présentation passe de 92,8 à 42,6 ms. Sur les 13 autres transitions échantillonnées, il passe de 66,6 à 44,1 ms. Le joystick a également été vérifié lors du franchissement des portes vers les étages 2, 17 et 32 sur émulateur Android 11.

## 10 décembre 2026 · Refonte PvE des Catacombes et des Terres de Cendre

- Huit salles PixelLab rejoignent la sélection prédéfinie du Donjon Ultime. Le raccord des portes conserve les cheminements du moteur. Les embuscades placent leurs premiers adversaires de part et d’autre de l’axe d’entrée lorsqu’un emplacement valide le permet. Les arènes dédiées et les plans de secours restent disponibles.
- Les esquives sont accessibles dans ces chapitres avec une recharge de 2,55 s si Roulade reste à débloquer. Les grosses attaques ont leur propre avertissement, leur moment d’impact et une ouverture visible. Les effets de sol, traînées, cris et vibrations se déclenchent sur les événements du combat.
- Joé adapte ses tirs à la distance et au mouvement. Noan alterne charges et attaques de zone. Ils se relaient dans leurs séquences de duo et accélèrent quand leurs PV baissent. Portier enchaîne les charges et les retours retardés à mesure qu’il s’essouffle. Yannick conserve sa métamorphose et ajoute deux paliers solaires.
- Navigabilité contrôlée sur 540 étages et graines, avec tests dédiés à chaque attaque de Portier et Yannick et aux attaques des Jumeaux. Dans Edge en paysage, le joystick reste actif pendant la roulade. Dans une même zone de Portier, le joueur immobile et la roulade trop précoce ont subi l’impact. La roulade tardive a conservé les PV et affiché l’ouverture.
- L’APK de débogage passe le contrôle tactile sur Android émulé. Cinq attaques ont été enregistrées pendant le maintien du joystick. La WebView 83 de cet émulateur signale toujours une erreur de syntaxe dans le bundle de démarrage de Coaching, distinct du moteur du Donjon testé directement.

## 9 décembre 2026 · Lancement automatique des films

- Les 14 MP4 originaux se lancent aux moments prévus dans les expéditions solo du Donjon Ultime. Une nouvelle expédition joue l’introduction, puis La Forêt des Malices. Les autres films accompagnent les boss, leurs défaites, le vol de la couronne et la transformation de Yannick.
- Le bouton Passer et la touche Échap écourtent la scène. Les films déjà vus ou passés restent mémorisés dans l’expédition. Le bouton Voir la scène permet de les revoir.
- Chaque fichier intégré correspond exactement au MP4 fourni dans l’archive WeTransfer. Dans Edge, les 14 films ont été lus dans le moteur, avec vérification du lancement depuis le portail, de la fin de lecture, du passage manuel, de la reprise et des dialogues conservés. [Capture de l’introduction](docs/screenshots/cinematique-introduction.png)

## 9 décembre 2026 · Commandes, Lucine et salles du Donjon Ultime

- Captures tactiles indépendantes pour le joystick, l’attaque, l’esquive et la technique. Esquive et technique bénéficient d’une mémoire d’entrée courte. Le hitstop ne fige plus la simulation. La Frappe sismique touche après 270 ms, à la position réelle d’Anzalone.
- HUD avec PV retardés visuellement, progression XP chiffrée, détails des buffs au toucher et feedback critique renforcé. Lucine enseigne le Parangon après son sauvetage et valide une Frappe sismique réussie. L’emplacement de technique et l’avancement du tutoriel sont sauvegardés.
- Trente plans composés pour les étages 16 à 45, avec validation des accès et des points d’apparition. Le jeu peut préparer une couche du prochain étage pendant un temps libre du navigateur.
- Joé et Noan progressent vers des enchaînements de duo plus fréquents. Les PV solo de référence passent à 520 pour Joé et 675 pour Noan. Portier passe à 2 410 PV et 70 unités de déplacement par seconde, avec davantage de pression sous 65 % et sous 30 % de PV.
- La musique de chaque biome continue entre combat, repos et élite. La première interaction tactile peut débloquer la musique au relâchement. Quatorze vidéos WeTransfer sont accessibles depuis les scènes correspondantes. [Audio](VALEBRUME_AUDIO.md) · [Captures](docs/screenshots/README.md#gameplay-et-salles-du-9-décembre-2026)

Mesure comparative dans Edge sur PC, écran émulé 844 × 390, salle élite 42 et trois adversaires, pendant cinq secondes. Le scénario appelle la simulation et le rendu en pas fixes via requestAnimationFrame. Le compteur de mémoire couvre le tas JavaScript du navigateur. Les transitions mesurées comprennent le premier rendu forcé et enchaînent les étages sans laisser de temps de préchauffage au navigateur.

| Mesure | Avant | Après |
|---|---:|---:|
| Fréquence moyenne | 59,9 i/s | 60,0 i/s |
| Intervalle RAF maximal | 33,4 ms | 17,1 ms |
| Temps CPU par image, moyenne | 3,32 ms | 3,37 ms |
| Temps CPU par image, p95 | 7,70 ms | 7,90 ms |
| Images avec CPU supérieur à 16,7 ms | 1 | 2 |
| Pic du tas JavaScript | 9,09 Mo | 9,19 Mo |
| Temps médian de transition, Catacombes | 14,9 ms | 16,9 ms |
| Temps médian de transition, Terres de Cendre | 13,7 ms | 17,2 ms |

Deux contacts tactiles simulés ont confirmé qu’après une attaque, un appui sur la technique est exécuté au septième pas de simulation une fois la frappe disponible. Anzalone avançait pendant l’attente et pendant le hitstop. Le même objet MP3 a continué entre les étages 16 et 17 en élite. La transition vers l’événement a utilisé deux lecteurs pendant le fondu, puis un seul.

Un scénario séparé avec dix-huit adversaires sur le même écran a relevé 59,9 images/s sur cinq secondes, 4,83 ms de CPU moyen et 10,50 ms au p95. Le pic de tas JavaScript était de 11,03 Mo. Les mesures sur téléphone physique restent à effectuer.

Une deuxième mesure avec dix-huit adversaires a relevé en moyenne 3,39 ms pour le dessin Canvas et 0,57 ms pour la simulation. Les sauvegardes synchrones instrumentées dans ce banc d’essai ont pris jusqu’à 0,80 ms. Les transitions immédiates sur deux passages variaient entre 12,9 et 16,9 ms de médiane dans les Catacombes et entre 12,6 et 17,2 ms dans Lava.

Build web, APK Android de débogage et 466 tests automatisés réussis. Sur l’émulateur Android 11 et sa WebView, cinq frappes puis une Frappe sismique ont été déclenchées avec le joystick maintenu. L’appui long ne sélectionnait aucun texte, le zoom est resté à 1 et la sortie a restauré le portrait. Les essais du moteur dans Edge ont vérifié le tutoriel, sa reprise, la fin des deux combats assistés, la lecture de la scène de Portier et le changement de piste par contexte.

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
