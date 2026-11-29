# GA Coaching — transition TCG vers RPG d'exploration

## Statut de migration

- Le jeu de cartes TCG est **retiré de la navigation** et son code est conservé en archive dans `v2/src/tcg-*`, `v2/public/tcg` et les migrations SQL déjà appliquées.
- Les récompenses de boosters TCG **ne sont plus déclenchées automatiquement** lorsqu'une séance est terminée.
- Les cartes, packs, decks, collections, récompenses passées et données Supabase ne sont pas supprimés. Une éventuelle reconversion de ces objets nécessitera une migration séparée, tracée et réversible.
- Le calendrier de l'Avent est **toujours masqué**. Le vote du jour 19 conserve pour le moment son brouillon historique ; il sera renommé au moment de la reprise du calendrier.
- Le bouton de jeu de l'accueil ouvre directement le RPG préexistant, en attendant sa reconstruction ; il **n'est pas encore** un clone de Ragnarok Online.

## Direction artistique

Un RPG original Team GA, inspiré de la lisibilité et du sentiment de découverte des MMORPG 2D isométriques classiques :

- Monde en tuiles isométriques, sprites 2D animés dans 8 directions, déplacements au clic/toucher.
- Ville de départ vivante avec PNJ, marchands, portail, forge, inventaire, accès aux régions et un tableau de quêtes.
- Prairies, ruines, forêts et donjons originaux, monstres identifiables, boss visuellement mémorables.
- Cohérence avec GA Coaching : palette sombre et or dans les menus, couleurs plus riches dans l'univers du jeu.
- Aucun sprite, map, personnage, musique, nom de classe propriétaire ou autre asset provenant de Ragnarok Online.

## MVP jouable — ordre de construction

1. **Moteur d'exploration mobile** : tuiles, collisions, caméra, joystick tactile + tap-to-move, animations, qualité graphique adaptable, 60 fps ciblés.
2. **Village et zone d'aventure** : personnage sauvegardé, carte, PNJ, portes et 3 monstres originaux avec comportements simples.
3. **Combat temps réel léger** : auto-attaque sur cible, compétence à cooldown, jauges PV/PM, dégâts, retour au village, aucune perte irréversible.
4. **Progression** : conserver les comptes et l'XP existante, classes de départ et arbres de compétences, équipement/inventaire, drops raisonnables et non liés au hasard payant.
5. **Donjon et boss** : instance courte et rejouable, loot de groupe, progression visuelle.
6. **Social** : présence des athlètes, chat d'équipe, coopération/raids ; à construire avec validation côté serveur pour les échanges, le loot et les combats partagés.

## Intégration au coaching

- La pratique réelle peut accorder une récompense ou de l'XP de jeu, sans encourager des charges excessives, des séries inutiles ni le surentraînement.
- Les journées de repos et la réhabilitation ne doivent pas pénaliser la progression.
- Aucune logique de validation des séries, RPE, chrono, programmation ou récupération ne doit être modifiée par le RPG.
- Les sauvegardes de personnages sont isolées des données sportives.
- Pour le multijoueur, prévoir une autorité serveur et des contrôles anti-double récompense ; Supabase Auth peut assurer l'identité, mais l'état de combat ne doit pas reposer sur le client seul.

## Ce qui reste à faire

La suppression du TCG en façade est la **phase 0**. Les cartes isométriques, les déplacements et les monstres de ce futur RPG n'existent pas encore dans le nouveau moteur. Les fonctionnalités du RPG historique sont conservées uniquement comme base de migration.
