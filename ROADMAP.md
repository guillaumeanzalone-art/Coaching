# Feuille de route · 8 décembre 2026

## PIXEL SPIDER · 2 janvier 2027

- **Intégré dans v2** · composants pixel art communs, accès de l’accueil, séance, profil d’entraînement, chronos, classements de guilde et Royaume de la Fonte.
- **À vérifier** · matériel iOS et Android, clavier logiciel, encoches, rappels en arrière-plan et personnalisation de chaque profil. Le filtre GL ×10 reste en lecture seule. La saisie de PR ×10 nécessiterait une décision distincte sur les règles de programmation et le stockage.
- **Suite graphique** · poursuivre l’adoption des composants par les écrans secondaires et les thèmes personnalisés. Aucun changement de programme ou de moteur XP requis.

## Royaume de la Fonte · GA Coaching

- **Activé** · Supabase et portail web. La démonstration a été retirée.
- **À vérifier** · séances sur téléphones physiques, authentification interactive et Watch, cas de classification ambigus, lecture des programmes historiques. Bonus PR suspendu en l’absence de preuve serveur.

## Séance Apple Watch · GA Coaching

- **Intégré** · Affichage de la prochaine série, charge et reps à la couronne, RPE direct, accessoires sans RPE, repos absolu, reprise et détection de conflits. [Recette](docs/APPLE_WATCH.md).
- **À vérifier avant distribution** · Paire physique, exécution en veille et profils de signature distincts iPhone, widget et montre. Vérifier la file cloud sur un profil de recette isolé.

## GA Coaching · Nutrition · 29 décembre 2026

- **Correction des fibres** — Correspondances exactes des références importées, conservation des zéros et limites, édition d’après l’étiquette, borne basse et répartition arrondie. Données Supabase et lecteur de produits corrigés. Reste la distribution du client natif et la vérification des références produit ambiguës.


- **Livré le 30 décembre** — Planning daté, repas cochables, repos, trois séries, calendrier et suivi individuel avec consentement. Migration et activation de la semaine privée vérifiées dans Supabase.
- **À vérifier** — Deux appareils connectés simultanément avec des profils de recette et reprise après minuit sur iPhone physique. Les repos sans date dans un programme sont à préciser dans le planning.

- **Intégré** — Journal, six repas personnalisables, éditeur et suivi, modèles privés ou publiés, recherche communautaire, attribution et prescriptions du coach. Accès CUT maintenu.
- **Vérifié** — Calculs et RLS sur PostgreSQL isolé, parcours tactiles Chromium et WebKit, module compilé dans la WebView d’un émulateur Android 14. [Protocole](docs/DAILY_DIET.md).
- **À vérifier** — Saisie synchronisée entre deux sessions réelles de recette, import OpenAI après configuration du secret, scan en conditions physiques, iPhone et Android réels.

## Implémenté dans la branche de référence

- Coaching · profils cinématographiques Carl, Marvin et Camille, trois paysages PixelLab, palettes et avatar Idle de Carl. Rendu mobile et ordinateur vérifié localement. Association du compte Carl et ressemblance sur photo à confirmer lorsque les références seront disponibles. [Registre](docs/athlete-art/README.md).

- Coaching · programmes et suivi de séance, bilan à jauges, PR, activité, espace coach, La Toile, Water Cut et bibliothèque de cours.
- Coaching · calendrier intelligent, dates de naissance, anniversaires, événements partagés, agenda et réservations, paramètres de disponibilité, notifications internes et rappels locaux. Backend dédié déployé ; connecter Google via OAuth et vérifier sur un compte autorisé avant distribution. [Configuration](docs/CALENDAR_SETUP.md)
- Coaching · refonte pixel de Calendrier et RDV, vue planning hebdomadaire et affichage privé de l'agenda principal Google (connexion OAuth réelle à terminer). [Assets et captures](docs/calendar-design/README.md).
- Amore · terrain et transitions modulaires, HUD paysage, accès aux services selon les sauvetages, forge, enchantements, entraînement, Magicarpe, Marvin et export PNG local.
- Donjon · progression des Blops jusqu’au Roi de l’étage 15, morts-vivants dès le 16, Jumeaux, Catacombes, Jonathan, Terres de Cendre et la chronologie actuelle jusqu’à Maxence. Layouts déterministes, sorties et menu des portes refermable.
- Combat et progression · poings et épée, maîtrise, Overshoot, effets de run, synergies, Parangon, sauvegardes, loot au sol, inventaire et bestiaire, cartes, statues, Tourments et événement de Clémence.
- Présentation · art de portail, choix de portes, interfaces et résultats, sprites animés selon les ressources effectivement disponibles. Les captures d’initialisation sont indexées. [Galerie](docs/screenshots/README.md)

- Nouvelle bande musicale en lecture différée depuis les MP3 existants, stable dans les salles normales, élites et de repos. [Catalogue](VALEBRUME_AUDIO.md)
- Commandes de combat avec multitouch, technique lancée en mouvement et mémoire d’entrée. HUD PV/XP, gestionnaire de techniques et tutoriel après le sauvetage de Lucine. Rééquilibrage des Jumeaux et de Portier, trente plans dessinés pour les Catacombes et les Terres de Cendre, quatorze cinématiques avec lancement automatique en solo et possibilité de passer.
- Refonte PvE · huit salles PixelLab prédéfinies, enchaînements et ripostes pour les Jumeaux, Portier et Yannick, signaux d’impact et esquive de base dans ces chapitres. L’équilibrage selon l’équipement et les Tourments reste à affiner sur des expéditions complètes.
- Pression évolutive à quatre phases pour les boss, onze dangers de terrain et duel d’entraînement de Serena à Amore après Jonathan.

## En attente d’assets ou de décision

- Le catalogue MCP expose sept espèces volcaniques. L’Adorateur du Soleil, un deuxième atlas de forteresse et des frames de magma n’ont pas été identifiés dans les exports accessibles. Le magma intégré est statique.
- Des clips dédiés restent à associer pour les attaques du Colosse et du Lion, les réactions et la défaite de Célia, les attaques de Flop/Honeypixel, le geste 6-7 et la projection du Sans-Nom, les gestes de Louis, le rire, le briquet et la collision de Portier, ainsi que les séquences du nouveau Roi Blop. Certains combats utilisent une pose disponible avec un télégraphe à côté du personnage.
- La transformation aquatique du palier 125 attend les deux formes et les animations spécifiques. Les étages exacts et les séquences de Clara Metaknight, Dorian et Kaoutar sont à confirmer. Les références récupérées sont dans [le manifeste](v2/public/valebrume/ultimate/chapter/animations.js).
- Shen reste à identifier. Le nom ne correspond à aucun combat, asset local ou personnage renvoyé par la recherche PixelLab.

## À vérifier avant une nouvelle publication

- Sur iPhone et Android physiques · démarrer depuis GA Coaching avec un compte de test, vérifier mise en arrière-plan, mode paysage, encoches, commandes simultanées et retour à l’orientation de l’application. Reprendre le test Android sur WebView récente.
- Tester deux comptes coop authentifiés depuis Amore jusqu’à une reprise de salle, puis vérifier la convergence des récompenses et des records de Tourment.
- Contrôler le classement commun par Tourment de bout en bout avant d’en annoncer l’accès. Les records par rang existent dans le profil.
- Mesurer la mémoire et la régularité des images sur un téléphone cible pendant une grosse salle. Les captures et tests de logique ne fournissent aucune mesure de FPS sur appareil réel.
- Affiner l’équilibrage des Jumeaux et de Portier avec plusieurs profils réels et des essais coop. Les combats assistés dans Edge ont vérifié leurs cycles et leur fin de combat.
- Vérifier les parcours authentifiés de coaching, notamment bilan de séance, reprise, Water Cut et La Toile. Les tests isolés ne requièrent pas d’accès aux données réelles.

## Chantiers prévus, à confirmer selon les prochaines missions

- Recenser les clips PixelLab qui ne figurent pas dans les manifests locaux. Achever les directions et les poses réellement manquantes, ainsi que les visuels dédiés des boss tardifs.
- Compléter les mesures de temps de combat et l’équilibrage des hauts Tourments avec plusieurs builds de référence.
- Ajouter des captures comparatives aux changements graphiques et renouveler le registre lors de chaque validation.
- Préparer un build de contrôle signé lors du prochain jalon de publication autorisé. [Procédure et état des versions](RELEASE.md)

Pour une fonctionnalité précise, suivre le code référencé dans [PROJECT_STATE.md](PROJECT_STATE.md), [GAME_DESIGN.md](GAME_DESIGN.md) et [VALEBRUME_LORE.md](VALEBRUME_LORE.md).
