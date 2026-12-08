# Consignes permanentes · GA Coaching et Valebrume

GitHub est la source de vérité partagée entre ChatGPT, Codex et les autres contributeurs. La branche de développement de référence est `develop/valebrume`. `release-valebrume` porte l’historique de préparation iOS. Le code actif se trouve dans `v2/`. Les fichiers historiques à la racine restent utiles pour l’archéologie du projet.

## Avant chaque tâche

1. Consulter les fichiers de mémoire partagée. Commencer par [PROJECT_STATE.md](PROJECT_STATE.md), [ROADMAP.md](ROADMAP.md) et le [CHANGELOG](CHANGELOG.md), puis lire les sections pertinentes dans [le lore](VALEBRUME_LORE.md), [le gameplay](GAME_DESIGN.md), [les assets PixelLab](PIXELLAB_ASSETS.md) et [les versions](RELEASE.md).
2. Depuis le dépôt, exécuter `git status --short --branch`, `git branch -vv` et `git fetch origin`. Comparer la branche locale à sa branche distante avec `git log --left-right --oneline "HEAD...@{upstream}"` si un amont existe.
3. Sur un arbre propre et simplement en retard, utiliser `git merge --ff-only origin/develop/valebrume` si c’est la branche de travail. En présence de changements locaux, les inventorier et les préserver par un commit local vérifié ou un worktree séparé avant d’intégrer. En cas de divergence, examiner les deux côtés et résoudre les conflits explicitement.
4. Suivre les décisions déjà validées. Demander une clarification pour un choix de produit qui contredit une décision existante ou pour une action irréversible.

## Après chaque modification significative

1. Vérifier le diff, inclure le code et les assets nécessaires, et exécuter les tests adaptés depuis `v2/`. Pour une livraison ou une modification transversale, exécuter `npm run build` et `node --test`.
2. Mettre à jour la mémoire concernée dans le même lot. Distinguer **implémenté**, **vérifié** avec méthode et résultat, **à vérifier** et **prévu**. Actualiser le [registre des captures](docs/screenshots/README.md) si le rendu change.
3. Créer un commit qui décrit le résultat. Appliquer les changements sur la branche de développement appropriée. Pour un chantier parallèle, pousser une branche dédiée et intégrer par fusion ou pull request après vérification.
4. Pousser sans force et vérifier le SHA distant avec `git ls-remote origin refs/heads/develop/valebrume` ou l’équivalent pour la branche choisie. Signaler les fichiers encore locaux, les tests en attente et les conflits.

## Périmètres et protections

- Le Donjon Ultime est le moteur Canvas servi par `v2/public/valebrume/ultimate/`. Les modules `v2/src/rpg-world-*` concernent le monde RPG de l’application. Identifier le moteur touché avant une correction.
- Préserver les fonctionnalités de coaching, les données existantes, les sauvegardes et la compatibilité des migrations. Garder les captures et jeux de test dans des profils fictifs et isolés.
- Ne pas effectuer de force push, de nettoyage destructif ni d’écrasement du travail d’un autre contributeur. Garder les worktrees de prévisualisation hors des commits de production.
- Ne committer aucun secret, jeton, URL d’export signée, fichier de signature, mot de passe, capture de compte ni donnée personnelle sensible. Les identifiants publics des créations PixelLab peuvent être consignés.
- Pour les visuels de Valebrume, réutiliser les assets validés. Quand PixelLab est requis, conserver les identifiants, les fichiers de production et le statut des variantes.
- Ne jamais publier automatiquement sur les stores. La branche de développement sert au code partagé et aux builds de contrôle. Sur `release-valebrume`, le workflow iOS historique peut envoyer une version à Apple si son fichier change sur cette branche. Consulter [RELEASE.md](RELEASE.md) avant toute opération de distribution.

Un assistant qui reprend le projet ouvre explicitement la branche de référence et lit ces documents. La synchronisation repose sur Git et sur les accès au dépôt, sans dépendance à l’historique des conversations.
