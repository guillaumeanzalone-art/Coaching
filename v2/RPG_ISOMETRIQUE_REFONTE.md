# GA Coaching — transition TCG vers RPG d'exploration

## Statut de migration

La **phase 0** (archivage du TCG en façade et arrêt des boosters automatiques) est terminée. La nouvelle exploration est la phase 1 ; les migrations SQL historiques restent inchangées.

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

## Références techniques consultées (29/11/2026)

- [MrAntares/roBrowserLegacy](https://github.com/MrAntares/roBrowserLegacy) : client web Vite/WebGL, modèles de déplacement et interfaces classiques de MMORPG.
- [uaOpenKore/BornRok](https://github.com/uaOpenKore/BornRok) : architecture C++20 multiplateforme, séparation du monde, du pathfinding, des ressources et du moteur graphique.
- **Les deux projets sont sous GPLv3.** Notre monde et ses mécaniques ci-dessous ont été implémentés indépendamment, sans intégrer leurs fichiers sources ni leurs ressources Ragnarok.

## Phase 1 — Valebrume : exploration jouable

En place dans `v2/src/rpg-world.js`, `v2/src/rpg-world.css` et l'onglet **Explorer** de `v2/src/rpg.js` :

- Rendu original en **tuiles isométriques** sur Canvas, caméra centrée, relief visuel, maisons, forêt et village ; aucun téléchargement d'assets tiers.
- Déplacements à la souris / au toucher, **A\*** évitant les obstacles, commandes tactiles et clavier.
- Trois PNJ avec dialogues, trois types de créatures originales, ciblage et auto-attaque, PV, riposte et soins au village.
- Position et compteur de monstres vaincus sauvegardés **uniquement dans localStorage**, par athlète et par appareil. Aucun accès à Supabase depuis ce prototype.
- Lien vers les combats **officiels** de l'ancien RPG dans l'onglet Progression, en conservant les récompenses et le profil existants.
- Contrôles automatisés dans `v2/tests/rpg-world.test.js`.

**Limites explicites de cette bêta :** pas encore de multijoueur, de synchronisation de l'exploration, de véritable sprite-sheet 8 directions, d'attribution de loot ni d'intégration du combat du monde aux RPC officielles. Les ennemis et gains de cette zone sont des simulations locales distinctes des statistiques de coaching et des objets du RPG officiel.

## Prochaines étapes

1. Remplacer les formes dessinées par des **sprites pixel art originaux animés en 8 directions**, atlas optimisés et effets de magie.
2. Élargir la carte : régions et donjons, transitions entre zones, mini-carte, quêtes PNJ et dialogues contextuels.
3. Relier les combats du monde au système RPG existant par des **opérations serveur vérifiées**, sans distribuer de doublons XP/loot.
4. Ajouter équipement visible sur personnage, compétences, boss en instance puis présence multijoueur sécurisée.
