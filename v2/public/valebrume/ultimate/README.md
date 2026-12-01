# Valebrume — Le Donjon Ultime (prototype roguelite v0.1)

Copie autonome et isolée du RPG Coaching. Aucun accès Supabase, aucune modification du dépôt existant, aucune migration. La clé `valebrume-ultimate-roguelite-v1` est indépendante de la sauvegarde du RPG actuel. Aucun téléchargement ni dépendance externe à l’exécution.

## Lancer

- Version autonome : ouvrir `Valebrume-Dungeon-Ultime.html` dans un navigateur. Le fichier contient le CSS, le JS et le PNG intégrés. Sur mobile, certains lecteurs de fichiers ne permettent pas d'exécuter JavaScript : utiliser un vrai navigateur ou héberger les fichiers.
- Sources : ouvrir `index.html` après avoir extrait l'archive, en laissant les quatre fichiers ensemble. Pour une utilisation fiable, lancer `python -m http.server 8080` dans le dossier, puis ouvrir `http://localhost:8080`. Sur téléphone connecté au même Wi-Fi, ouvrir `http://ADRESSE_IP_DU_PC:8080` (autoriser le pare-feu local si nécessaire). Ne pas exposer le serveur à Internet.

## Jouer

Joystick tactile ou ZQSD/WASD/flèches. Espace ou bouton Esquive pour esquiver pendant le combat. E ou bouton contextuel pour interagir. Pause : Échap ou bouton II. Archer : immobilise-toi pour tirer automatiquement ; Guerrier Anzalone : attaque automatiquement à portée de mêlée. Choisis la classe en ville. Le jeu est suspendu pendant tous les menus.

1. Rejoins le portail au nord du village et entre.
2. Vide la salle. Lors d'une montée de niveau, choisis un pouvoir parmi trois. Une fois les huit pouvoirs connus, les choix proposent des rangs supplémentaires.
3. Rejoins la sortie en haut de la salle ; tous les cinq étages, combats le Gardien. Il alterne une explosion ciblée au sol et une attaque de zone en ligne. Sa cadence augmente sous 50 % PV.
4. À la victoire, rentre ou continue. Chaque boss dépassé augmente de 25 points de pourcentage le multiplicateur de butin. Les essences gagnées directement à la fin des salles sont conservées même après une défaite. Retour victorieux : tout le butin est sécurisé ; mort ou abandon : 25 % du butin non sécurisé est conservé.
5. En ville, va à la forge à droite. Achète +3 dégâts ou +12 PV max. Repars avec tes améliorations. Le record de profondeur atteinte, les essences, la classe et les rangs de forge sont conservés dans le stockage local du navigateur (par origine). Une run en cours n'est pas reprise après rechargement ; ses pouvoirs et son butin non sécurisé ne sont pas sauvegardés.

## Architecture

- `index.html` : HUD et contrôles accessibles.
- `style.css` : mise en page portrait et fenêtres de choix.
- `game.js` : boucle de simulation, états du jeu, trois modèles de salle, IA, collisions circulaires et par balayage, choix et progression, rendu Canvas.
- `anzalone-atlas.png` : atlas transparent 960 × 256, dérivé de la planche d'Anzalone validée précédemment. Archer et ennemis : placeholders originaux dessinés par Canvas ; le remplacement de `heroArt`/`enemyArt` permet d'intégrer des atlas définitifs.

## Vérifications réalisées

Contrôle syntaxique Node. Deux scénarios de simulation dans Chromium (viewport mobile 390 × 844) avec commandes de déplacement et esquive, le même moteur de jeu, sans augmentation artificielle des PV/dégâts/butin : victoire étage 5, poursuite et salle 6 vidée ; victoire étage 5, retour en ville, achat du rang 1 de dégâts, nouvelle run avec 22 dégâts au lieu de 19. Les deux attaques du boss ont été observées. Les menus et le Canvas ont été exécutés dans Chromium. L'environnement bloquant la navigation directe vers une URL locale, la page a été chargée par injection de son contenu avec un stockage local simulé ; persistance réelle, ergonomie tactile et performances sur appareils physiques restent à vérifier. Pas de campagne CI ni déploiement.

## Limites de cette première version

3 salles dessinées à la main réutilisées, 3 ennemis, 1 boss récurrent, obstacles et danger de sol supplémentaire à partir de l'étage 6. Les groupes et certains patterns se renforcent aux paliers ; difficulté profonde à équilibrer. Pas de carte ouverte de l'ancien RPG, équipement détaillé, multijoueur, synchronisation cloud, sons ni migration des anciennes sauvegardes. Le jeu ne contient pas de dernier étage programmé, mais les modèles et certaines courbes de difficulté ont des limites volontaires. Prototype sans asset externe ; les illustrations provisoires ne sont pas la DA finale.


## Intégration Coaching
Le Donjon Ultime est accessible dans le menu RPG. Le profil actif est transmis en paramètre `profile`, uniquement pour séparer les sauvegardes locales. Le RPG historique reste dans Valebrume classique. L’atlas est partagé avec le jeu existant via `../actors/anzalone-atlas.png`. Aucune synchronisation Supabase.
