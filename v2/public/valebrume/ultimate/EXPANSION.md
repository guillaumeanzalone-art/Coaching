# Valebrume — Extension Donjon Ultime

## Jouer
Menu RPG > Donjon Ultime. Traverse le pont de Saint Cyr et ouvre la maison. Les raccourcis donnent accès à la forge, au Parangon, à Lou, à Magicarpe, au défi quotidien et à la sauvegarde cloud. « Visiter la maison » ouvre un intérieur jouable en solo, avec stations d'interaction et sortie. Après une run, retour près de la maison.

- Joystick ou ZQSD/flèches ; E pour interagir ; espace pour esquiver ; F pour la technique active ; R pour l'ultime.
- Archer, guerrier et mage. Coopération existante : archer et guerrier. Le mage reste solo.
- 40 pouvoirs (8 historiques, 32 nouveaux dont deux fusions). Les effets et coefficients sont dans expansion.js, les événements de combat dans game.js.
- 30 configurations de salles, sélectionnées par graine de run. Choix de routes avant les étages non obligatoires : combat, élite, repos, trésor, événement. Les paliers et boss sont obligatoires. Les salles non combattues ne créditent pas d'essence artificielle.
- Blops 1–15 ; Crypte 16–30 ; Cendre 31–45 ; Néant 46–60. Les Jumeaux et Jonathan sont préservés. Six boss supplémentaires, avec variantes de salves, cercles, lignes et attaques radiales. Les nouveaux ennemis réutilisent des silhouettes du moteur et des couleurs spécifiques ; l'Ombre fracturée se téléporte. Au-delà de 60, mode infini avec rencontres génériques.
- Audio synthétisé localement (pas de ressources externes), impacts, critiques, particules, secousses désactivables via préférence système.

## Économie
Première arme de classe garantie au premier ennemi admissible. Drops ordinaires : arme 2,5 %, armure 2,5 %, carte 4 %, avant bonus. Les taux de rareté conditionnels historiques sont conservés. Premier coffre de boss au moins peu commun, et sceaux à certains paliers. Coffres élites et trésors supplémentaires. Le recyclage d'un objet non équipé et sans carte donne de la poussière de forge ; fabrication peu commune à 12 poussières. Enchantements et cartes restent compatibles avec les anciennes données. Les arcs et bâtons ont leurs propres emplacements.

Lou ne permet de repartir qu'après un palier effectivement vaincu depuis l'installation de cette version. Les étages sautés ne rapportent rien. Magicarpe : palier 30, 100 essences, +5 % XP et +2,5 % relatif de drop par rang (max. 10), ferme les accès de Lou et réinitialise les coffres de premier boss ; conserve équipement, Parangon et compteur cumulé. La réincarnation ne touche pas les données coaching.

## Sauvegardes et coopération
La clé locale historique est conservée. Le jeu enregistre un instantané solo avec récompenses et état de run dans le même objet, et restaure une expédition au rechargement. Les parties coop ne sont pas reprises hors connexion. Le cloud est volontairement explicite : en ville, choisir « Sauvegarde cloud », envoyer ou restaurer. Une révision optimiste empêche l'écrasement concurrent ; la restauration crée une copie locale de secours. La nouvelle table Supabase est isolée par compte et profil athlète via RLS. La synchronisation automatique n'est pas activée et les profils coach ne peuvent pas restaurer une sauvegarde athlète.

L'invité reçoit les essences réellement relayées par le chef et les coffres de premier palier. Le registre par ID de run empêche le double crédit des mêmes instantanés ; le butin sécurisé ne recompte pas le Parangon. Le serveur existant contrôle la session et les membres mais ne simule pas les combats. Ce système n'est donc pas un classement compétitif anti-triche. Il faut un test réel à deux appareils, notamment si le chef ferme l'application avant la livraison du résultat. Les drops aléatoires individuels ne sont pas tous partagés.

## Défis et tests
Défi du jour : contrainte et graine de salles/itinéraire quotidienne, objectif étage 8, historique local des 20 dernières runs. Les combats et tirages restent aléatoires ; pas de classement mondial. Le mannequin fournit une simulation statistique de 10 frappes, pas un combat physique.

Contrôles effectués avec le moteur réel dans un environnement JS à DOM/canvas simulés : 30 configurations uniques et accès sortie, 60 étages peuplés, anciens et nouveaux boss, premier loot, reprise sans duplication, mort et Parangon, repos et trésor, mage, compétences, Lou, Magicarpe et registre coop. Tests RLS avec deux profils existants dans une transaction annulée : accès propriétaire, isolation inter-athlètes, contrôle de révision. Aucun compte de test ni donnée de sauvegarde factice n'a été conservé. La compilation native, le rendu et les gestes tactiles sur téléphone physique, l'audio réel et la coopération réseau restent à tester.

Le fichier v2/valebrume-ultimate-private-backup-v1.sql documente la migration déjà appliquée sur le projet Coaching. Ne pas l'exécuter à nouveau sur cette base.
