# Parangon de Valebrume — voie des conquêtes

## Progression (version 4)
Le Parangon est indépendant de l'essence. Les 16 premiers seuils dans `paragon.js` (`thresholds`) restent 1, 5, 12, 22, 35, 50, 70, 95, 125, 160, 200, 245, 295, 350, 410, 480 salles de combat terminées. Une salle de combat ou d'élite effectivement vidée rapporte une conquête, boss compris. Une salle de repos, un trésor, un événement, un étage sauté ou un entraînement ne rapporte rien. Un kill isolé et la sécurisation du butin ne créditent pas le Parangon. Le joueur peut revenir en ville après une mort et conserver ses conquêtes.

Le cœur est gratuit ; la nouvelle rosace comprend 81 nœuds (80 runes achetables), huit voies et 12 runes majeures. 40 points maximum, runes communes à 1 point, majeures à 2. Les quatre voies d'origine sont prolongées, et Foudre (critique), Acier (réduction des dégâts), Sang (vol de vie) et Astres (cadence) partent du cœur. Les 24 nouveaux seuils vont de 520 à 2100 conquêtes. Le choix reste limité : aucun joueur ne peut acheter toutes les runes. Zoom jusqu'à ×7, glisser, recentrer. Le plateau est consultable en run et modifiable au Parc de Saint Cyr. Réinitialisation : premier reset gratuit, suivants en sceaux royaux (1 à 5) ; aucun coût d'essence ni perte de points.

## Migration
Même clé de sauvegarde et section `paragonV3`, désormais versionnée à 4. Les points gagnés selon les anciens seuils d'essence sont conservés comme `legacyPoints`, sans convertir le solde d'essence ni inventer de salles conquises. Le compteur `rooms` démarre à zéro pour les anciennes sauvegardes. Le prochain objectif correspond à l'écart depuis le dernier palier historique conservé. Exemple : 33 anciennes essences cumulées = 2 points acquis ; après migration, 7 vraies salles supplémentaires donnent le 3e point. Les runes, points non dépensés, rangs historiques, resets et monnaie restent intacts. La fraction d'ancien palier d'essence non atteint n'est pas convertie. L'extension conserve le schéma version 4, tous les identifiants des anciennes runes et les 16 premiers seuils ; aucune nouvelle conversion de sauvegarde. Magicarpe conserve toute la section.

## Coopération
Le chef transmet un compteur de salles terminées par run à l'invité présent. Le registre de reçus local ne comptabilise que les écarts positifs, et la sécurisation du butin ne redonne aucun point. Les anciens messages sans compteur de salles ne donnent aucune conquête. La simulation reste contrôlée par le chef ; pas de validation compétitive côté serveur.

## Tests
Depuis la racine : `node v2/scripts/valebrume-expansion-smoke.cjs`. Vérifie notamment premier kill sans point, salle terminée, mort, rune achetée au retour, recharge, migration, dépense d'essence, cap, Lou, Magicarpe, coop et absence de doublons. Tests avec moteur réel dans un DOM/canvas simulé ; téléphone physique et session réseau réelle non testés.
