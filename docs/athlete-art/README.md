# Profils cinématographiques · 21 décembre 2026

## Créations PixelLab

Trois paysages Pro en pixel art, exportés en PNG dans leur résolution native de 792 × 336 pixels. Les fichiers d'exécution WebP sont encodés sans perte. Les pixels décodés ont été comparés aux PNG d'origine et sont identiques.

| Athlète | Identifiant de création | Tâche PixelLab | Fichier d'exécution | Poids |
|---|---|---|---|---:|
| Carl | `7f3ea523-ad18-5862-b5cc-cebcba801e88` | `0a341779-dde5-47ec-b602-67db7b751226` | `v2/public/athlete-banners/carl-cinematic.webp` | 63 516 octets |
| Marvin | `b60a1135-a406-58bb-a4f7-0f8e9a098045` | `46b4c70c-e980-471d-8364-ac5d19515e58` | `v2/public/athlete-banners/marvin-cinematic.webp` | 60 698 octets |
| Camille | `b5727135-eb22-51d9-9406-50ac46fe5297` | `c762e333-6e8d-43b5-ba96-da1436892a75` | `v2/public/athlete-banners/camille-cinematic.webp` | 63 590 octets |

Carl : canyon orange et or, rochers fracturés en lévitation et araignée XI gravée dans la roche. Marvin : paysage western rouge et terre brûlée, cabane, cheval au loin et braises. Camille : sanctuaire au-dessus des nuages, anneaux dorés, vitraux et lumière angélique, sans personnage. Les trois paysages sont des compositions originales.

## Personnage de Carl

- [Création PixelLab](https://www.pixellab.ai/create-character/a58ae013-91af-41f4-87ff-f499df64bf8d), identifiant `a58ae013-91af-41f4-87ff-f499df64bf8d`.
- Animation `breathing-idle`, groupe `7eaf5279-f03c-4ba3-94cf-306b8e932dcb`, tâche `99cf3f00-1e01-47ee-8066-1df7c53d5ece`.
- Huit directions statiques, quatre frames Idle sud en 96 × 96 pixels, ancrage des pieds commun à y=80. Le [ZIP original PixelLab](carl-pixellab.zip) contient les rotations, les frames et les métadonnées.
- `v2/public/athlete-sprites/carl.png` assemble les quatre frames en APNG avec un intervalle de 250 ms, en boucle. `carl-still.png` sert à la réduction des animations. Le délai a été choisi pour l'interface d'athlète, les métadonnées exportées ne donnant pas de durée.
- Carl est référencé localement sous `carl` dans `v2/src/athletes.js`, avec un poids inconnu et aucune programmation inventée. Les lectures des profils et comptes Supabase n'ont retrouvé aucune identité Carl. Aucun compte distant n'a été créé. En l'absence de photo de référence, l'avatar est un guerrier original provisoire, dans les proportions des sprites existants.
- Les sprites de Camille et Marvin sont conservés. Le registre d'avatars existant réutilise automatiquement le sprite de Carl dans les composants de profil, d'entraînement, de progression et de records qui s'appuient sur le registre.

## Intégration et validation

Les palettes et chemins sont définis dans `v2/src/athlete-themes.js`. Le rendu partagé concerne la page d'entraînement et le profil sans programme, avec une composition responsive, un cadrage par athlète, du texte dynamique et le filtrage pixelisé. Le mode séance concentré conserve son comportement.

[Captures du rendu](../screenshots/athlete-cinematic/) prises dans Microsoft Edge sur les écrans d'entraînement réels, alimentés par une séance fictive et sans accès réseau distant. Deux formats, 390 × 844 et 1280 × 900. Le profil de Carl sans programme est aussi capturé dans les deux formats. `node scripts/cinematic-athlete-browser-check.mjs` permet de reproduire cette vérification depuis `v2/`.

Compilation `npm run build` réussie (avertissement Vite sur la taille du bundle principal). Suite complète `node --test` réussie, 486 tests sur 486. Contrôle navigateur réussi. Les appels Supabase du profil fictif ont été volontairement bloqués. La vérification sur comptes authentifiés et appareils physiques reste à effectuer.

La génération a utilisé le quota PixelLab existant. Les identifiants sont les références publiques des créations. Les originaux des trois paysages sont conservés dans la bibliothèque PixelLab, et leurs pixels sont inclus dans les WebP de production.
