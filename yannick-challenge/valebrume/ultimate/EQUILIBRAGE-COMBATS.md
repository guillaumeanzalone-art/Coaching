# Valebrume · Équilibrage des combats

Les valeurs sont des PV solo à l’entrée du combat. [encounter-health.js](encounter-health.js) contient la configuration appliquée aux ennemis. Les mobs ordinaires prennent 0,9 % de PV par étage au-delà du début de leur biome, avec un plafond de 36 %. Une salle élite distingue un chef et ses escortes. Le chef suit un budget plafonné, les escortes prennent 10 % avant leur affixe. Les PV en cours sont migrés en conservant leur proportion et les ennemis vaincus restent vaincus.

## Comparatif des boss

| Étage ou rencontre | Boss | Avant | Après | Motif |
|---|---|---:|---:|---|
| 6, facultatif | Sentinelle Colon Beau oubliée | 235 | 385 | Laisser jouer plusieurs cycles de télégraphie dans la chambre. |
| 8 | Blop Violet | 245 | 520 | Donner de la place aux quatre attaques et à sa phase finale face à une première épée. |
| 15 | Roi Blop | 520 | 760 | Faire jouer les trois phases, avec une réserve mesurée pour tenir compte des gardes et des invocations. |
| 16, exemple facultatif | Oracle des cendres | 534 | 665 | Budget propre pour le gardien secret. |
| 20 | Joé | 100 | 250 | Le pilote consacre déjà une partie du combat au repositionnement. |
| 20 | Noan | 100 | 365 | Plus de présence en mêlée et une réserve supérieure. |
| 20 | Jumeaux réunis | 200 | 615 | Une réserve commune de référence divisée entre deux barres. La rage garde les PV restants du survivant. |
| 25 | Gardien du Seuil | 448 | 1 680 | Caler le gardien intermédiaire entre les Jumeaux et Jonathan. |
| 30 | Jonathan | 720 | 3 280 | Permettre à la seconde phase et à ses invocations de peser face aux combos et bonus accessibles à cet étage. |
| 35 | Titan de Cendre | 660 | 2 220 | Reprendre une progression régulière après le combat majeur de l’étage 30. |
| 40 | Mère des Flammes | 790 | 2 420 | Progression graduelle dans la cendre. |
| 45 | Roi des Cendres | 950 | 2 630 | Augmentation régulière du budget de boss. |
| 50 | Veilleur Astral | 1 120 | 2 840 | Budget du Néant pour un build d’expédition plus avancé. |
| 55 | Dévoreur du Vide | 1 320 | 3 050 | Même progression par palier. |
| 60 | Le Sans-Nom | 1 600 | 3 260 | Fin de la courbe principale et base de la progression infinie. |
| 65, Cauchemar | Le Geôlier des songes | 2 277 | 3 480 | Réserve fixée par boss. |
| 70, Cauchemar | L’Éclipse vivante | 2 935 | 3 650 | Progression limitée à 170 PV entre boss Cauchemar. |
| 75, Cauchemar | Le Roi des cauchemars | 3 831 | 3 820 | Durabilité proche de la valeur précédente. |
| 65, expédition normale | Gardien tardif | 1 750 | 3 320 | +12 PV par étage après 60 et plafond de 4 580 PV. |
| Bosquet des racines | Le Sylvain pétrifié | 210 | 590 | Faire jouer les annonces et les contres du gardien. |
| Ossuaire des serments | Le Gardien des serments | 540 | 1 120 | Réserve adaptée au deuxième donjon secondaire. |
| Faille de l’éternité | L’Architecte du Vide | 2 250 | 1 740 | Raccourcir ce donjon secondaire de trois salles. |

## Mesures du guerrier

Mesures de la boucle du jeu en pas de 1/60 s avec entrées et aléatoire contrôlés. Les profils reprennent de vraies pièces, nœuds de Parangon et préparations. Les dégâts de la première frappe sont sans critique. La fenêtre de 10 s utilise les enchaînements disponibles, le hitstop et la consommation de maîtrise. Elle indique la capacité offensive à portée continue.

| Profil de mesure | Dégâts de base | Première frappe | Dégâts cumulés en 10 s |
|---|---:|---:|---:|
| Anzalone neuf, mains nues | 19 | 11 | 336 |
| Épée commune | 22 | 22 | 462 |
| Étage 8, épée commune et bonus de run | 22 | 25 | 567 |
| Étage 15, arme et Parangon intermédiaires | 26,9 | 33 | 898 |
| Étage 20, équipement courant et combos | 27,2 | 34 | 908 |
| Étage 30, épée rare renforcée et quatre maillons | 33,5 | 42 | 1 115 |
| Profil avancé, épée, Parangon et préparations de Camille | 50,4 | 63 | 1 852 |

Les essais d’arène commencent à distance. Le guerrier se déplace, évite les zones et lance des attaques pendant les ouvertures. Les essais défensifs peuvent utiliser des potions et l’esquive lorsqu’elle est acquise. Les temps sont ceux d’un test automatisé sur une graine, avec des politiques d’approche distinctes.

| Ennemi | Référence | Observations sur une tentative gagnée |
|---|---:|---|
| Blop rose, 44 PV | 2–5 s | 2,1–3,1 s à mains nues. Le profil avancé a dépassé 44 dégâts en première frappe et a éliminé les roses en un coup chacun. |
| Blop ambre, 116 PV à l’étage 5 | 5–10 s | 7,0 s en gardant la distance pendant les annonces. |
| Chef élite, 633 PV à l’étage 12 | 15–30 s | 15,3 s en temporisant les attaques annoncées. |
| Sentinelle, 385 PV | 30–60 s | 30,2 s avec des reculs pendant ses annonces. |
| Blop Violet | 45–75 s | 21,0–35,9 s avec épée commune. Le profil avancé l’a éliminé plus vite. |
| Roi Blop | 60–100 s | 19,7 s en exploitant chaque ouverture. L’approche qui recule systématiquement a échoué. |
| Joé et Noan | 75–120 s | Environ 49–123 s selon le temps laissé aux avions et aux charges. |
| Jonathan | 90–150 s | 118,1 s dans l’essai qui laisse les invocations actives et utilise les roulades. |

Les résultats des Blops et des Jumeaux varient fortement selon le temps passé au contact. La fenêtre d’équilibrage du Roi reste la plus éloignée de la cible. Les PV sont indépendants des bonus d’Anzalone et de l’équipement qu’il porte.

## Sources des visuels

Les planches WebP conservent les pixels des exports locaux de `Characters`. L’export de Noé/Nolan contient des avions dans ses images d’action. L’export de Jolan contient l’animation de repas et de frénésie. Le jeu associe ces visuels aux rôles actuels de Joé le pilote et Noan le gastronome. Les portraits sont cadrés depuis la rotation Sud de la même source. Jonathan utilise ses huit rotations de 96 px à taille native et un rayon de collision de 24 px. Son export contient les poses directionnelles et la mise en scène du coup utilise ces poses et le télégraphe du jeu.
