# Le Royaume de la Fonte · V1 locale

## Accès direct sur le PC de développement

Sur [localhost:5173](http://localhost:5173/) avec `npm run dev`, ouvrir **Leaderboards → Royaume de la Fonte**. Le classement classique reste sélectionné à l’entrée. Quand `VITE_RPG_ENABLED` est absent, Vite sur localhost ou une adresse de bouclage affiche « Mode RPG · Aperçu local » aux coachs et athlètes connectés. Seul l’onglet XP utilise les scores fictifs du profil Atlas. Son interrupteur est réinitialisé à chaque entrée et ne modifie aucune préférence réelle. Les données de démonstration sont exclues du build. Une valeur explicite `false` masque le mode, `true` utilise exclusivement le serveur configuré.

Pour actualiser les scores fictifs depuis la même base de test que le serveur isolé, exécuter `node scripts/fonte-preview.mjs --snapshot`. Pour vérifier l’accès depuis l’accueil, garder le serveur habituel démarré puis lancer `node scripts/fonte-local-check.mjs` dans un autre terminal. Le test substitue une identité fictive dans son navigateur et bloque les requêtes externes. Utiliser `QA_WEBKIT=1` pour WebKit ou `QA_CAPTURE=1` pour la capture.

## Démonstration indépendante

Depuis `v2/`, lancer `npm run preview:fonte` puis ouvrir [la Taverne](http://127.0.0.1:5263/#royaume) ou [le choix du classement](http://127.0.0.1:5263/). Le serveur écoute uniquement sur ce PC. Il utilise le vrai rendu de l’application et des profils fictifs. L’athlète de démonstration a déjà activé le mode. Le classement XP et sa préférence utilisent une base PostgreSQL en mémoire. Les classements classiques reçoivent des lignes d’essai. Arrêter le processus réinitialise ces données. Aucune connexion au compte personnel.

## Essai isolé

Depuis `v2/` avec Node 24, après `npm ci`, lancer les commandes PowerShell suivantes. Les contrôles navigateur utilisent Edge et le navigateur WebKit de Playwright. Ils bloquent le réseau externe, utilisent un profil fictif et ne modifient aucun compte. Le banc d’essai démarre Vite puis le ferme.

```powershell
node --test tests/fonte-db.test.mjs tests/fonte-board.test.mjs
node scripts/fonte-check.mjs
$env:QA_WEBKIT='1'
node scripts/fonte-check.mjs
Remove-Item Env:QA_WEBKIT
$env:QA_FONTE='off'
node scripts/fonte-check.mjs
Remove-Item Env:QA_FONTE
$env:VITE_RPG_ENABLED='true'
node scripts/watch-workout-check.mjs
npm run build
node --test
```

[Capture mobile](screenshots/fonte/classement.png) · [Classification](FONTE_EXERCICES.md) · [Registre PixelLab](../PIXELLAB_ASSETS.md)

## Activation contrôlée

- Aucun déploiement. La [migration à relire](../v2/supabase/migrations/20270101150000_fonte.sql) doit être appliquée uniquement sur une base **de test** possédant le schéma historique GA. Elle requiert notamment `auth.users`, `app_users`, `can_edit_athlete(text)`, `program_versions_v2` et `workout_sets`. Vérifier les prescriptions actives avant application. Le test PGlite les simule sans dépendre d'une instance distante.
- Le flag global `RPG_ENABLED` lit `VITE_RPG_ENABLED=true` à la compilation. Par défaut, la version classique est seule disponible. Pour une instance de recette isolée, pointer le client Supabase vers cette instance, puis mettre `fonte.settings.enabled` à vrai avec le rôle administrateur. Ne pas utiliser le projet de production comme environnement de test. La préférence individuelle ne peut pas activer un serveur désactivé.
- Dans **Leaderboards**, activer **Mode RPG**, puis choisir **Royaume de la Fonte**. L’activation laisse l’onglet classique affiché. La préférence serveur est mise en cache par compte. Une désactivation retire l’athlète de la liste publique et conserve son historique. Une réactivation crée un nouvel identifiant de participation.
- Configuration SQL de recette, après examen des affectations et des permissions. La borne finale est exclue. Sans configuration, la saison est l’année civile de l’installation. Changer les dates pour chaque saison.

```sql
update fonte.settings set enabled=true, season_start=date '2027-01-01', season_end=date '2028-01-01'
where singleton;
```

Pour suspendre le mode sans perte, désactiver le flag serveur et recompiler sans le flag client. Conserver les tables et les révisions pour les files en attente.

## Données, permissions et calcul

Le classement ouvert depuis l’accueil est celui de `src/main.js`, partagé par le Web et Capacitor. GL utilise les PR SBD, les données GL et le profil. Steps utilise les pas synchronisés, Difficulté les blocs et semaines. Le classement du monde RPG historique est distinct. Les calculs classiques et le périmètre de `visibleAthletes()` sont conservés.

Le contrôle du schéma a été réalisé en lecture seule. `app_users` fait foi pour le rôle et le rattachement au compte. Le chemin actif de publication passe par `program_versions_v2`, les anciens blocs par `athlete_program_blocks_v3`. La table historique `athlete_programs` ne pilote pas ce journal. Aucun réglage individuel ni calendrier de saison propre à ce mode n’a été trouvé.

`award_set_xp_v71`, le bonus de pas, les packs, les badges, `xp_transactions` et `athlete_progress` restent inchangés. Ils utilisent notamment des facteurs GL et collection incompatibles avec le barème sportif. `fonte.events` est une projection réversible des séries pour le classement. Elle ne verse rien au solde du jeu. Le niveau du Royaume réutilise `xpProgressFromTotal` de `src/xp.js` sur ce cumul, avec un coût par niveau de 50 × 1,2 à la puissance niveau moins un, arrondi à l’entier. Les titres changent aux niveaux 5, 10, 20, 30 et 40.

- `fonte.snapshot` fige les coordonnées, les identifiants, les cibles et les tailles de séances des versions actives lors de l’installation puis lors des publications authentifiées du coach. Une publication par un athlète ou un import administratif sans session coach nécessite une approbation explicite par l’administrateur avant éligibilité. Les publications précédemment figées restent disponibles hors ligne. Les archives antérieures à l’installation ne sont pas importées. Utiliser une nouvelle `sourceKey` pour un nouveau bloc, comme l’exige déjà le journal. Deux versions modifiant le même emplacement ne créent pas un deuxième crédit. Le bonus complet est réservé aux séries d’une même version.
- Correspondance serveur par slug du compte, clé du bloc, version, semaine, jour, index global de série, identifiants d'exercice et de série. Sans numéro de version, seule une correspondance unique est retenue. Les ajouts locaux de préparation non prescrits côté serveur ne rapportent rien. Les décalages et retraits de `program-enhancements.js` sont couverts par un test de parité.
- La première validation réussie fixe l’éligibilité. Un échec ne vaut aucun point. La file conserve l’identifiant de participation valable à la saisie, y compris au poignet. Le serveur compare cet identifiant à celui du compte à la réception. Une validation reçue après une désactivation, même suivie d’une réactivation, reste dans le journal sportif sans nouveau crédit. Même règle sans preuve locale ou avec une ancienne montre. Pas de rattrapage. La date de crédit est celle du serveur. Lundi à minuit à Paris, fin exclusive au lundi suivant. Aucune remise à zéro. Correction et revalidation conservent la date initiale.
- `fonte_save` utilise les droits du demandeur et la RLS existante. Révision serveur et UUID d’opération protègent des relectures. Une ancienne révision en conflit conserve la série serveur et redemande le journal. Le trigger évalue les changements dans la transaction de la série. Un échec SQL laisse la file locale en attente. L’ancien chemin de sauvegarde fonctionne sans la migration. Les clients historiques n’ont pas le contrôle de révision de la V1.
- Barème par série selon le code et les exceptions de `fonte.classify` (30, 20, 10, 5 ou 2). Cible explicite `targetRpe`, `rpeTarget` ou intensité de type `@7,5` / `RPE 8`. Une fourchette ambiguë ou un pourcentage ne donnent aucun bonus. Bonus si écart absolu ≤ 0,5, arrondi par série à l’entier le plus proche, demi vers le haut. Les complétions +50 et +150 sont dérivées une fois par jour et semaine de programmation à la date du dernier crédit nécessaire. Elles ne sont attribuées à aucune région. Changer les montants de complétion recalcule les périodes historiques. Bonus PR désactivé, le parcours de validation historique ne prouve pas ce PR au serveur.
- `fonte_board` ne renvoie que le prénom d’affichage, la clé d’avatar autorisée, la région favorite, le rang, les deux XP et l’indication de sa propre ligne. Le détail régional est personnel. Sans XP SBD, la région est à découvrir. À égalité régionale positive, priorité squat, bench, deadlift. Rangs SQL de compétition, par exemple 1, 2, 2, 4. À 0 XP de période, la ligne personnelle reste hors podium.
- Le schéma privé est inaccessible aux clients. Les politiques historiques de lecture de `program_versions_v2` et `xp_transactions` sont larges pour les rôles connectés. Auditer leurs consommateurs séparément avant un déploiement. La V1 n’étend pas ces droits et n’utilise pas ces tables pour exposer des données privées dans le classement.

## Portée de la vérification

Le test de navigateur monte le vrai contrôleur de séance et le vrai leaderboard. Il remplace la connexion et le transport RPC par un adaptateur local vers PostgreSQL embarqué. Il ne valide pas PostgREST distant ni les droits d’un compte réel. La montre et la liaison native sont simulées dans le test dédié. Sur Mac, suivre [la procédure Apple Watch](APPLE_WATCH.md) avec le serveur de recette, puis vérifier un doublon iPhone et montre, une correction de RPE, une perte de portée et une réactivation du mode. Tester séparément Safari sur iPhone et les deux WebView natives.

Le rapport est reproductible avec `node scripts/fonte-audit.mjs` en lecture seule. Les cas « Oui » nécessitent une revue métier avant ouverture du classement. Ils utilisent provisoirement la catégorie indiquée. Les libellés historiques sont conservés, y compris leurs défauts d’encodage.
