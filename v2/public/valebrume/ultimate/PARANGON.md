# Donjon Ultime — Parc de Saint Cyr et Parangon permanent

## Lancement
Dans le menu RPG de l’application, ouvrir Donjon Ultime. Le refuge est Saint Cyr : marcher sur le pont jusqu’à la maison de Lou, puis choisir Donjon Ultime, Parangon, Forge ou Sac. Le retour après une mort ou un palier utilise le même refuge et le même profil. Le prototype indépendant reste dans les sources, mais n'a plus d'onglet.

## Progression
Les 16 seuils sont dans `paragon.js`, constante `thresholds`. Le premier vaut 1, le deuxième 33 (17 récompenses des monstres et 16 de butin de salle sur les cinq premiers étages, sans bonus historiques). Le total est compté à l'attribution de chaque récompense et sauvegardé immédiatement ; la sécurisation du butin n'est pas une nouvelle attribution. Les invocations de Jonathan ne sont pas admissibles.

Le cœur est gratuit ; chaque branche a cinq runes communes et une majeure. Les points disponibles sont dérivés des seuils moins le coût des runes acquises. Aucun XP ni multiplicateur de drop supplémentaire. Le premier reset est gratuit ; les suivants coûtent de 1 à 5 sceaux royaux existants, sans modifier l'essence ni le compteur cumulé.

## Migration
La clé de sauvegarde par profil ne change pas. `paragonV3` est une section distincte ; les anciens rangs et avantages sont conservés sans les convertir en points. L'ancien jeu ne conserve pas de journal cumulatif de gains : ni le solde d'essence ni le record d'étage ne sont convertis en gains historiques. Les personnages sans total vérifiable démarrent le nouveau compteur à leur prochain gain réel. Magicarpe est désormais accessible au refuge après le palier 30. La réincarnation conserve `paragonV3` intact, coûte 100 essences et referme les accès de Lou.

## Vérification manuelle
1. Ouvrir un profil neuf, atteindre la maison et lancer l'étage 1.
2. Vaincre un monstre : notification non bloquante, compteur 1/33 et un point.
3. Ouvrir le plateau pendant le combat : achat impossible.
4. Mourir puis revenir au parc. Acheter une rune voisine du cœur.
5. Recharger : rune, points et compteur inchangés. Dépenser l'essence à la forge : aucun point perdu.
6. Tester sur téléphone le joystick, la caméra, le pincement, le déplacement et le recentrage du plateau.
7. Le mode coopération privé transmet maintenant à l'invité les essences, le compteur cumulatif et les coffres de palier via un registre anti-doublon. La simulation reste contrôlée par le chef de groupe.

Des tests JavaScript isolés avec DOM simulé ont vérifié le vrai cycle de récompense de combat, la mort via le gestionnaire de dégâts, le retour, l'achat, le rechargement, la migration et les quatre déclencheurs majeurs. La compilation de l'application complète et le rendu sur téléphone physique restent à valider.
