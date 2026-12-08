# Musique du Donjon Ultime

Le catalogue est dans [chapter/music.js](v2/public/valebrume/ultimate/chapter/music.js). Le moteur utilise les MP3 déjà servis par `v2/public/` et les mêmes réglages audio de Valebrume. Les affectations sont provisoires. Les morceaux d’athlètes et les sons destinés aux autres modes restent utilisables dans leurs usages antérieurs.

| Contexte | Fichier |
|---|---|
| Amore | `main-menu.mp3` |
| Forêt des Malices | `boss-1-9.mp3` |
| Catacombes | `boss-10-19.mp3` |
| Terres de Cendre | `sweatiershop-boss-theme.mp3`, version de niveau plus faible qu’au combat de Portier |
| Néant | `boss-50-59.mp3` |
| Combat à proximité | `combat-normal.mp3` |
| Élite | `mobs-epiques.mp3` |
| Repos et Camille | `test-degats.mp3` |
| Événement et vol de la couronne | `casino.mp3` |
| Jumeaux | `boss-20-29.mp3` |
| Jonathan | `boss-30-39.mp3` |
| Portier | `sweatiershop-boss-theme.mp3` |
| Boss et Yannick humain | `boss-40-49.mp3` |
| Transformation et Yannick solaire | `boss-100.mp3` |
| Célia | `boss-50-59.mp3`, niveau spécifique |
| Présentation du Sans-Nom | `palier-67.mp3`, coupure au coup fatal |
| Victoire et retour victorieux | `jackpot.mp3`, lecture unique |
| Défaite et fin d’expédition | `Abyssal.mp3`, lecture unique |

Les morceaux d’exploration reviennent après les combats ordinaires. Le gestionnaire garde deux lecteurs au plus pendant un fondu de 650 ms et n’instancie un MP3 qu’à la demande. Les variantes d’un même fichier peuvent changer de gain sans redémarrage. L’utilisateur débloque la lecture au premier geste. Le volume de musique, le volume SFX et le volume général sont appliqués par des canaux séparés. En arrière-plan, les lecteurs sont suspendus. Au retour, le morceau courant peut reprendre. Quitter vers GA Coaching suspend le lecteur.

Chaque entrée du catalogue contient un identifiant, un fichier, une catégorie, un contexte, un niveau de référence, un indicateur de boucle et une condition de déblocage optionnelle. L’amphithéâtre de Flop pourra réutiliser ce registre. La transformation de Magicarpe dépend encore des sprites aquatiques et n’a pas de transition active.

Les 19 entrées ont été vérifiées sur disque. Un essai avec de vrais MP3 dans Edge a vérifié le démarrage après geste, le passage d’Amore à Portier, la pause, la reprise et la coupure de la musique. Le test automatisé vérifie également le fondu, la libération de l’ancien lecteur et l’indépendance des SFX. Sur l’émulateur Android, un appui natif a démarré les vrais MP3 d’Amore et de Portier. Le passage par l’accueil Android a interrompu la lecture, puis le retour à l’application l’a rétablie. Le contrôle audio sur appareils physiques reste à faire. [Gestionnaire audio](v2/public/valebrume/ultimate/game-audio.js)
