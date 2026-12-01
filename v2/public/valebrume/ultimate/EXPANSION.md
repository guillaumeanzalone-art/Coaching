# Valebrume — Extension Donjon Ultime

## Jouer
Menu RPG > Donjon Ultime. Traverse le pont de Saint Cyr et ouvre la maison. Les raccourcis donnent accès à la forge, au Parangon, à Lou, à Magicarpe, au défi quotidien et à la sauvegarde cloud. « Visiter la maison » ouvre un intérieur jouable en solo, avec stations d'interaction et sortie. Après une run, retour près de la maison.

- Joystick ou ZQSD/flèches ; E pour interagir ; espace pour esquiver ; F pour la technique active ; R pour l'ultime.
- Archer, guerrier et mage. Coopération existante : archer et guerrier. Le mage reste solo.
- 40 pouvoirs (8 historiques, 32 nouveaux dont deux fusions). Les effets et coefficients sont dans expansion.js, les événements de combat dans game.js.
- 30 configurations de salles, sélectionnées par graine de run. Choix de routes avant les étages non obligatoires : combat, élite, repos, trésor, événement. Les paliers et boss sont obligatoires. Les salles non combattues ne créditent pas d'essence artificielle.
- Blops 1–15 ; Crypte 16–30 ; Cendre 31–45 ; Néant 46–60. Les Jumeaux et Jonathan sont préservés. Six boss supplémentaires, avec variantes de salves, cercles, lignes et attaques radiales. Les six nouveaux ennemis et six boss disposent de silhouettes pixel-art procédurales originales, dessinées dans art.js ; l'Ombre fracturée se téléporte. Au-delà de 60, mode infini avec rencontres génériques.
- Audio synthétisé localement (pas de ressources externes), impacts, critiques, particules, secousses désactivables via préférence système.

## Économie
Première arme de classe garantie au premier ennemi admissible. Drops ordinaires : arme 2,5 %, armure 2,5 %, carte 4 %, avant bonus. Les taux de rareté conditionnels historiques sont conservés. Premier coffre de boss au moins peu commun, et sceaux à certains paliers. Coffres élites et trésors supplémentaires. Le recyclage d'un objet non équipé et sans carte donne de la poussière de forge ; fabrication peu commune à 12 poussières. Enchantements et cartes restent compatibles avec les anciennes données. Les arcs et bâtons ont leurs propres emplacements.

Lou ne permet de repartir qu'après un palier effectivement vaincu depuis l'installation de cette version. Les étages sautés ne rapportent rien. Magicarpe : palier 30, 100 essences, +5 % XP et +2,5 % relatif de drop par rang (max. 10), ferme les accès de Lou et réinitialise les coffres de premier boss ; conserve équipement, Parangon et compteur de conquêtes. La réincarnation ne touche pas les données coaching.

## Sauvegardes et coopération
La clé locale historique est conservée. Le jeu enregistre un instantané solo avec récompenses et état de run dans le même objet, et restaure une expédition au rechargement. Les parties coop ne sont pas reprises hors connexion. Le cloud est volontairement explicite : en ville, choisir « Sauvegarde cloud », envoyer ou restaurer. Une révision optimiste empêche l'écrasement concurrent ; la restauration crée une copie locale de secours. La nouvelle table Supabase est isolée par compte et profil athlète via RLS. La synchronisation automatique n'est pas activée et les profils coach ne peuvent pas restaurer une sauvegarde athlète.

L'invité reçoit les essences et les conquêtes de salles réellement relayées par le chef, ainsi que les coffres de premier palier. Le registre par ID de run empêche le double crédit des mêmes instantanés ; le butin sécurisé ne rapporte aucune conquête. Le serveur existant contrôle la session et les membres mais ne simule pas les combats. Ce système n'est donc pas un classement compétitif anti-triche. Il faut un test réel à deux appareils, notamment si le chef ferme l'application avant la livraison du résultat. Les drops aléatoires individuels ne sont pas tous partagés.

## Défis et tests
Défi du jour : contrainte et graine de salles/itinéraire quotidienne, objectif étage 8, historique local des 20 dernières runs. Les combats et tirages restent aléatoires ; pas de classement mondial. Le mannequin est désormais jouable en arène, pendant 30 secondes ou en mode libre, avec le moteur de combat réel, le DPS mesuré, les critiques et le nombre d'impacts. Aucune récompense permanente.

Contrôles effectués avec le moteur réel dans un environnement JS à DOM/canvas simulés : 30 configurations uniques et accès sortie, 60 étages peuplés, anciens et nouveaux boss, premier loot, reprise sans duplication, mort et Parangon, repos et trésor, mage, compétences, Lou, Magicarpe et registre coop. Tests RLS avec deux profils existants dans une transaction annulée : accès propriétaire, isolation inter-athlètes, contrôle de révision. Aucun compte de test ni donnée de sauvegarde factice n'a été conservé. La compilation native, le rendu et les gestes tactiles sur téléphone physique, l'audio réel et la coopération réseau restent à tester.

Le fichier v2/valebrume-ultimate-private-backup-v1.sql documente la migration déjà appliquée sur le projet Coaching. Ne pas l'exécuter à nouveau sur cette base.

## Itération suivante — Art, entraînement et builds
- 12 silhouettes distinctes dans art.js ; personnages originaux et accessoires interactifs dans la maison de Lou, triés en profondeur avec le héros. Les sprites historiques sont conservés.
- Mannequin indestructible avec collision, attaques automatiques et techniques réelles ; ultime disponible au départ. Retour au point de départ après le bilan. L'entraînement ne modifie ni la progression, ni la sauvegarde de run.
- Premier niveau à 24 XP au lieu de 36. Les propositions de pouvoirs incluent une affinité avec les écoles déjà acquises et favorisent les fusions disponibles. Une relance par nouvelle expédition, sans répéter les trois choix si le catalogue le permet. Choix et relance sauvegardés ; anciens boutons désactivés logiquement pour éviter un double achat. Anciennes runs conservent leurs paramètres existants.
- Bouton Build pendant les runs solo ou chef de groupe : détail des pouvoirs, rangs et bonus temporaires. Orbes de mage différenciés visuellement.
- Reprise des dialogues Jonathan : sauvegarde de l'introduction et de l'activation après dialogue. Les anciens états avec Jonathan inactif sont récupérés.
- Tests reproductibles (depuis la racine du dépôt) : `node v2/scripts/valebrume-expansion-smoke.cjs`. 24 contrôles réussis avec DOM/canvas simulés, notamment entraînement archer/guerrier, zéro récompense, rechargement des choix, double clic, dialogue et rendu des étages 31–60. Pas de test physique ni de nouvelle compilation native.

## Itération conquêtes et équipement
- Nouveau Parangon indépendant de l'essence (voir PARANGON.md). Les anciennes runes et points sont conservés ; l'essence reste la monnaie de la forge et de Magicarpe.
- 8 affixes sur les nouveaux équipements : 1 pour peu commun/rare, 2 pour épique et plus. 4 traits légendaires possibles, réservés aux nouveaux objets légendaires/mythiques. Les anciens objets ne sont pas relancés. Les probabilités de drop et de rareté sont inchangées.
- Ensembles de deux pièces : arme de la classe et armure de même couleur. Sept bonus selon la couleur. La fiche du sac affiche les effets et la comparaison avec l'équipement actuel. Les effets sont appliqués au moteur au départ de la run.
- Collisions des boss, déplacement ralenti des boss et chevauchements de téléportation corrigés. Les nouveaux drops affichent leur véritable nom après génération.
- 49 contrôles du script smoke réussis, dont 25 supplémentaires sur les conquêtes et les équipements. Aucune nouvelle migration Supabase. Aucun test physique, compilation native ni session réseau réelle.

## Itération boss, récompenses et sac
- Les six boss des étages 35–60 utilisent désormais des séquences propres : Titan (séisme, croix, percée), Mère (météores, salve, onde), Roi (percée, croix, météores), Veilleur (onde, croix, salve), Dévoreur (gouffre, percée, météores), Sans-Nom (croix, onde, gouffre, salve). Les zones multiples n'infligent qu'un impact par résolution à chaque joueur ; l'onde annulaire comporte un centre et un extérieur sûrs. Les annonces et collisions utilisent les mêmes géométries, les délais diminuent en rage. Les attaques historiques sont conservées.
- La dernière élimination enregistre immédiatement la conquête, les XP et les récompenses de salle dans la même sauvegarde. Les anciens instantanés contenant uniquement des ennemis vaincus sont récupérés à la reprise. La simulation ne continue pas à traiter d'anciens projectiles après validation de la salle.
- Le bilan de run affiche les conquêtes, éliminations, durée, nombre de trouvailles et les 24 dernières récompenses effectivement obtenues. L'essence créditée respecte le plafond et le bilan signale l'excédent ; le gain de l'invité n'est plus limité par le solde du chef.
- Le sac possède quatre filtres : tous, ma classe, équipés, rare et plus. Aucune modification du taux de drop ni des paliers de Parangon.
- 63 contrôles du script de régression réussis (49 précédents + 14 nouveaux), notamment six séquences de boss exécutées via le moteur, centre sûr de l'onde et dégâts sur l'anneau, validation immédiate de salle, bilan sauvegardé, plafond d'essence et filtres. Environnement DOM/canvas simulé. Pas de nouvelle compilation native, test visuel physique ni session réseau réelle.

## Itération — Secrets et pactes
- Routes facultatives en solo uniquement : Sanctuaire interdit (20 % par proposition admissible à partir de l'étage 3) et Passage dissimulé (12 % à partir de l'étage 6). Tirage déterministe selon la graine et l'étage. Chaque type de route est accessible au plus une fois par expédition ; les paliers obligatoires ne sont jamais remplacés.
- Pactes : Marque de fragilité (+20 % dégâts reçus) ou Soif des ombres (−30 % soins, repos inclus), jusqu'à trois salles de combat réellement vidées. Refuser est gratuit ; accepter ne donne ni essence ni conquête. Trois victoires donnent un coffre épique ou mieux ; les salles non combattues ne décomptent pas la durée. La malédiction disparaît à la fin de la run.
- Boss secrets : Sentinelle oubliée avant l'étage 16 (croix, séisme, percée) et Oracle des cendres à partir de l'étage 16 (météores, onde, salve). Silhouettes originales, PV ajustés à l'étage. Chaque victoire vaut exactement une conquête, sans valider de palier supplémentaire.
- Première victoire par gardien et profil : Égide de la Sentinelle (armure légendaire, −12 % dégâts reçus) ou Écho de l'Oracle (arme légendaire de la classe, +12 % cadence). Affixes habituels additionnels, effets réels du moteur. Victoires suivantes : coffre rare ou mieux. Reliques exclues du loot ordinaire et protégées du recyclage. Découvertes conservées après Magicarpe ; visibles dans le journal.
- Les états de pacte, découvertes et récompenses sont sauvegardés ; 94 contrôles de régression réussis (63 précédents et 31 nouveaux). Tests JS avec DOM/canvas simulés, sans validation visuelle sur appareil physique, compilation native ni session réseau réelle. Aucun changement Supabase et aucun changement de seuil de Parangon.
