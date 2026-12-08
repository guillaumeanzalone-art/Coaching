# Feuille de route · 8 décembre 2026

## Implémenté dans la branche de référence

- Coaching · programmes et suivi de séance, bilan à jauges, PR, activité, espace coach, La Toile, Water Cut et bibliothèque de cours.
- Amore · terrain et transitions modulaires, HUD paysage, accès aux services selon les sauvetages, forge, enchantements, entraînement, Magicarpe, Marvin et export PNG local.
- Donjon · progression des Blops jusqu’au Roi de l’étage 15, morts-vivants dès le 16, Jumeaux, cimetière, Gwerotaur, Jonathan et biomes suivants. Layouts déterministes, sorties et menu des portes refermable.
- Combat et progression · poings et épée, maîtrise, Overshoot, effets de run, synergies, Parangon, sauvegardes, loot au sol, inventaire et bestiaire, cartes, statues, Tourments et événement de Clémence.
- Présentation · art de portail, choix de portes, interfaces et résultats, sprites animés selon les ressources effectivement disponibles. Les captures d’initialisation sont indexées. [Galerie](docs/screenshots/README.md)

## À vérifier avant une nouvelle publication

- Sur iPhone et Android physiques · démarrer depuis GA Coaching avec un compte de test, vérifier mise en arrière-plan, mode paysage, encoches, commandes simultanées et retour à l’orientation de l’application. Reprendre le test Android sur WebView récente.
- Tester deux comptes coop authentifiés depuis Amore jusqu’à une reprise de salle, puis vérifier la convergence des récompenses et des records de Tourment.
- Contrôler le classement commun par Tourment de bout en bout avant d’en annoncer l’accès. Les records par rang existent dans le profil.
- Mesurer la mémoire et la régularité des images sur un téléphone cible pendant une grosse salle. Les captures et tests de logique ne fournissent aucune mesure de FPS sur appareil réel.
- Vérifier les parcours authentifiés de coaching, notamment bilan de séance, reprise, Water Cut et La Toile. Les tests isolés ne requièrent pas d’accès aux données réelles.

## Chantiers prévus, à confirmer selon les prochaines missions

- Recenser les clips PixelLab qui ne figurent pas dans les manifests locaux. Achever les directions et les poses réellement manquantes, ainsi que les visuels dédiés des boss tardifs.
- Compléter les mesures de temps de combat et l’équilibrage des hauts Tourments avec plusieurs builds de référence.
- Ajouter des captures comparatives aux changements graphiques et renouveler le registre lors de chaque validation.
- Préparer un build de contrôle signé lors du prochain jalon de publication autorisé. [Procédure et état des versions](RELEASE.md)

Pour une fonctionnalité précise, suivre le code référencé dans [PROJECT_STATE.md](PROJECT_STATE.md), [GAME_DESIGN.md](GAME_DESIGN.md) et [VALEBRUME_LORE.md](VALEBRUME_LORE.md).
