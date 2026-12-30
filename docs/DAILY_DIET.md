# Daily Diète · GA Coaching

Depuis l’accueil, ouvrir **Diète** et choisir **Daily Diète** ou **CUT**. Le second bouton reprend le parcours de compétition existant. Les pesées de Daily Diète sont indépendantes. Depuis Coach HQ, ouvrir **Daily Diète**, puis le suivi d’un sportif.

## Utilisation

### Composition nutritionnelle · 30 décembre 2026

**Diagnostic.** Un ancien import conservait quatre données par aliment et laissait systématiquement la cinquième à null. Aucune correspondance de marque ou de préparation ne peut être déduite des seules calories. Le moteur repère les fiches par identifiant, nom et base. La migration ajoute uniquement les fibres manquantes vérifiables des modèles importés, des menus modifiables et des journées correspondantes. Elle conserve chaque quantité, repas, statut et valeur déjà présente. Les références génériques et leur code [Anses Ciqual 2025](https://ciqual.anses.fr/) figurent sur les lignes corrigées. Les instantanés plus anciens sont aussi résolus à la lecture. Les recettes sans détail exploitable gardent leur incertitude.

**Calcul.** Valeurs de la fiche pour 100 g, 100 ml ou une portion, multipliées par la quantité ramenée à cette même unité. Pour passer d’une masse à un volume, il faut une masse volumique connue. Un poids ou volume par portion est requis pour convertir une étiquette à la portion. Aucune conversion g/ml implicite. Les aliments prévus sont séparés du consommé. Les mesures sont accumulées avant l’arrondi. La répartition P/G/L utilise 4/4/9 kcal par gramme, puis la méthode des plus grands restes pour les pourcentages affichés. L’énergie totale conserve les kcal de référence qui peuvent inclure d’autres composants. La répartition est masquée lorsqu’une des trois macros manque.

**Valeurs absentes.** Le zéro explicite est mesuré. Les traces, limites « inférieur à » et données inconnues restent distinctes dans le volet d’information. La quantité chiffrée des ingrédients connus d’une recette partielle reste comptée au prorata. Les moyennes continuent d’exclure les mesures incomplètes. Le sportif peut compléter les fibres depuis « Modifier » ou l’aperçu d’import, pour la base indiquée sur l’étiquette. Effacer rétablit le statut antérieur. Cette correction est locale à la ligne enregistrée. Un mélange sans composition, une référence de marque imprécise ou une unité incompatible demandent une vérification.

**Distribution.** La fonction Supabase `diet` v4 traite les valeurs non chiffrées des nouvelles recherches par code-barres. Son point d’entrée et son contrôle de session sont inchangés. Pour le serveur, pas de réimport à faire. Le calcul à la lecture, les arrondis et les explications sont dans le client Vite. Les clients natifs avec fichiers embarqués doivent recevoir la nouvelle interface web lors d’une mise à jour.


### Planning, validation et régularité · 30 décembre 2026

- **Mon journal → Ma semaine**. Programmer du lundi au dimanche à partir de la date choisie. Choisir un modèle, composer une journée ou dupliquer les repas sur plusieurs jours. Les copies sont indépendantes. Les repos hebdomadaires se règlent séparément. La semaine se répète jusqu’à la prochaine version.
- **Historique**. `diet_weeks` conserve une copie datée des sept menus. La migration reconnaît les ensembles privés complets numérotés de 01 à 07 avec une même page source. La première saisie fige les repas dans le journal existant. Une révision concurrente est refusée. Les jours déjà saisis restent prioritaires. « Adapter au planning du jour » demande confirmation et préserve les repas commencés.
- **Consommation**. Une ligne en attente (`pending: true`) reste hors du total consommé et des tendances. Les anciennes lignes et les ajouts manuels comptent dès la saisie. Cocher puis décocher un repas modifie les mêmes lignes, quantités comprises. Une saisie manuelle du même aliment et du même repas remplace la portion prévue. Deux collations horodatées restent indépendantes. En cas d’adaptation, « Garder uniquement ma saisie » retire le reliquat prévu de ce repas. Les jours à venir sont modifiables en prévision.
- **Calendrier**. Toucher une date pour consulter son détail. Toucher une flamme pour retrouver les périodes, le record et les paliers 3, 7, 14, 30, 60, 100 et 365. Une ligne consommée suffit pour le suivi alimentaire. Une journée partielle reste identifiée. L’activité réunit les dates de suivi ou de séance sans cumul. Les repos indiqués dans la semaine ou par « Repos du jour » protègent la série sportive sans augmenter le nombre de séances. Les anciens programmes sans repos daté nécessitent une indication de repos. Une séance terminée prime sur un repos.
- **Dates**. Le fuseau initial est celui de l’appareil pour un nouveau profil, Paris pour les réglages antérieurs. Réglage dans **Accès coach**. Les dates civiles du journal restent fixes. La fonction `diet_activity` déduplique les dates de séance terminée des trois sources d’entraînement dans ce fuseau. Recalcul des séries à partir de l’historique, y compris après correction. La journée en cours reste ouverte jusqu’à minuit.
- **Coach HQ**. Ouvrir le dossier pour consulter les repas, les tendances et, avec l’autorisation journal, le calendrier, le planning et les séries. L’athlète conserve la validation. Le consentement poids reste indépendant. Les règles RLS des séances s’appliquent en plus des droits nutrition. Les annonces publiques et les modèles partagés n’ouvrent aucun accès au calendrier.

- **Mon journal** propose six repas renommables, des objectifs datés, un calendrier, les portions, la duplication, le déplacement et la suppression. Les aliments sont figés au moment de la saisie. Les repas modifiés conservent leur révision pour signaler les modifications concurrentes.
- **Tendances** compare 7, 30 ou 90 jours avec les objectifs applicables chaque jour. À date identique, la prescription du coach prime. Un jour vide est exclu des moyennes. Chacune des cinq mesures distingue les données complètes et partielles.
- **Mes diètes** contient les recettes, les aliments personnels, les modèles, la création par préférences, l’import et les modèles attribués. Une attribution du coach laisse le journal intact. Le sportif peut dupliquer un modèle avant édition.
- Lorsqu’un modèle privé provient d’une page HTML de GA Coaching, **Ouvrir le plan complet** renvoie au document d’origine. Plusieurs modèles issus de la même page partagent un seul raccourci. L’accès exige la propriété du modèle et une page HTTPS à la racine du site de coaching. La lecture du document et des modèles laisse le journal intact. **Ajouter au journal** demande une date et une confirmation.
- **Communauté** recherche par auteur, favoris, détail et copie indépendante. Un retrait de publication coupe immédiatement l’accès serveur à l’original. Les copies déjà faites restent chez leurs titulaires.
- **Coach HQ** propose la vue équipe sur 30 jours et le suivi individuel. Le sportif peut partager une journée ou un modèle, ou autoriser durablement la lecture du journal et des objectifs. L’accès aux pesées est indépendant. Les commentaires restent entre le coach et l’athlète. Les noms personnalisés de repas restent privés.

### Données alimentaires

[Anses, Table de composition nutritionnelle des aliments Ciqual 2025, novembre 2025](https://ciqual.anses.fr/#/cms/telechargement/node/20). Extrait des colonnes code, libellé, énergie, protéines N × 6,25, glucides, lipides, fibres et groupe sur 3 484 lignes. 3 483 fiches comportent au moins une grandeur exploitable. 3 006 chiffrent l’énergie et les trois macronutriments. Pour reproduire la table depuis `v2/`, lancer `node scripts/ciqual-import.mjs` ou donner le chemin du XLSX original en argument. L’import contrôle son empreinte et les identifiants. Les valeurs sous un seuil, les traces et les informations absentes restent signalées. Les calculs utilisent des quantités par 100 g, par 100 ml ou par portion. Le passage entre volume et masse exige une densité fournie.

[Open Food Facts](https://world.openfoodfacts.org/terms-of-use) · base contributive sous ODbL. La fonction serveur interroge le produit par code-barres ou le moteur de recherche par nom. Le cache partagé d’une instance expire après une heure. Les photos sont décodées sur l’appareil, seul le code est transmis. En cas d’échec, saisie du code ou création d’une fiche manuelle. Vérifier les unités et l’emballage. Les données de marque restent identifiables séparément de Ciqual.

### Import et modèles

L’analyse locale accepte des repas titrés et une ligne par aliment, avec unités et séparateurs décimaux. Le modèle local choisit des portions parmi des compositions Ciqual variées, végétariennes ou végétales en tenant compte des objectifs disponibles et des termes exclus. Les exclusions lexicales ne permettent pas de détecter toutes les allergies, traces ou synonymes. La prévisualisation est obligatoire. Une ligne sans quantité, sans correspondance ou sans macronutriments chiffrés bloque la confirmation. Le sportif peut corriger une ligne, réassocier un produit, retirer ou ajouter un aliment. Les calculs utilisent les fiches du catalogue ou de la bibliothèque personnelle.

## Exploitation et sécurité

Migrations appliquées dans cet ordre sur le projet lié à l’application, reprises sous leurs horodatages distants :

1. `v2/supabase/migrations/20261229142332_daily_diet.sql`
2. `v2/supabase/migrations/20261229143213_diet_meal_names.sql`
3. `v2/supabase/migrations/20261230001846_diet_weekly_journal.sql` · appliquée au projet Supabase. Conserver cette version dans l’historique des migrations.
4. `v2/supabase/migrations/20261230015757_diet_ciqual_fibers.sql` · appliquée au projet Supabase. Vérification des correspondances et de la seconde exécution dans `tests/diet-nutrition.test.mjs` et `tests/diet-db.test.mjs`.

Le journal utilise Supabase Auth et les rôles existants de `app_users`. Les dix tables `diet_*` ont RLS activé. Les journées et modèles sont atomiques. Unicité par jour et par compte, révision incrémentée côté base, protection contre les conflits par filtre de révision. Les aliments, recettes et instantanés ne dépendent pas de CUT. La fonction `diet` vérifie le jeton avec `auth.getUser` et relit le rôle avant chaque action. Lecture communautaire limitée aux contenus publiés. Le compteur IA est réservé au service et exclut tout accès client. La fonction limite les analyses à huit par compte par heure civile.

**Activation de l’IA** — Dans le tableau de bord Supabase du projet, ouvrir [Edge Functions → Secrets](https://supabase.com/docs/guides/functions/secrets) et créer `OPENAI_API_KEY` à partir d’une clé de projet serveur. Modèle facultatif `OPENAI_DIET_MODEL`, valeur par défaut [gpt-5.4-mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini). Le client interroge la configuration à l’ouverture du formulaire. L’option IA apparaît avec un consentement obligatoire et ne transmet que le texte choisi, ainsi que les préférences et objectifs nutritionnels pour une génération. L’appel Responses utilise un schéma strict et `store:false`. Aucun secret dans les fichiers du client. Ne saisir aucun identifiant dans les préférences. La réponse est un brouillon. Une réponse incomplète ou indisponible conserve l’accès à l’analyse locale.

Pour réinstaller, comparer d’abord l’historique SQL local et distant, puis appliquer les deux fichiers au projet de test dans l’ordre et déployer `supabase functions deploy diet --use-api --no-verify-jwt` depuis `v2/`. La vérification de session est effectuée dans la fonction. Si un repli est nécessaire, restaurer le client et la fonction précédemment validés en conservant toutes les tables et les journaux. Réserver les essais avec des comptes de démonstration à une instance isolée.

## Vérification du 29 décembre 2026

Depuis `v2/` après `npm ci` :

- `npm run test:diet` vérifie calculs, conversions, historiques, import, normalisation des produits, assistant simulé et migrations PostgreSQL isolées (PGlite). Rôles, consentement, confidentialité, révisions et quota font partie du test.
- `npm run test:diet:browser` utilise Edge. Installer les moteurs nécessaires avec `node node_modules/playwright-core/cli.js install chromium webkit`. Utiliser `GA_DIET_BROWSER=webkit` pour WebKit ou `GA_DIET_BROWSER=chromium` pour Chromium. Les données et transports sont isolés dans le serveur Vite de contrôle.
- `node --test`, `npm run build`, `npx deno check supabase/functions/diet/index.ts`, `npm run test:calendar:browser`. Sous Windows, `npx cap sync android` puis `android\\gradlew.bat -p android assembleDebug --offline` avec le SDK et les dépendances disponibles.
- [Captures](screenshots/daily-diet/) Chromium, WebKit et émulateur Android 14. La WebView de l’APK de débogage a chargé le module compilé avec l’adaptateur de test isolé.
- Vérification distante de la présence des migrations, des RLS et des refus sans session. Les vérifications d’écriture, de retrait de visibilité et de lecture croisée ont utilisé PostgreSQL isolé. Les deux endpoints Open Food Facts ont répondu à des requêtes réelles. Restent à valider avec des comptes de recette Supabase autorisés : écriture puis lecture sur deux appareils, fonction communautaire authentifiée, appel OpenAI avec clé, lecture par appareil photo et builds sur téléphones physiques. Les essais ne touchent aucune donnée d’athlète.

## Registre PixelLab

20 fichiers PNG individuels 64 × 64 à fond transparent, conservés dans `v2/public/diet-pixel/`. Thème commun : pixel art d’inventaire RPG, contours nets, or et vert sur fond sombre, sujet unique centré sans texte. Le cadre `calendar-pixel/frame.png`, la police PixelLab du calendrier, le sprite CUT et les sprites des sportifs proviennent des registres existants.

| PNG | Sujet demandé | Job PixelLab | Création PixelLab |
|---|---|---|---|
| `produce.png` | ripe red apple beside a bright orange carrot with green leaves | `6251b170-4fc7-420f-b883-e2060a6f71a2` | `cfa83a9a-7d49-51ce-8ceb-dc64728cf7c8` |
| `meat.png` | grilled beef steak and small salmon fillet with fresh herbs | `709ecca7-49dd-4e71-a9ac-7225ea86745f` | `9c7d5041-8964-5f54-a782-20cbce9e68fc` |
| `starch.png` | bowl of fluffy white rice with ripe golden wheat | `2a03830d-2136-4804-bca1-2e1c56504546` | `ea642650-a5fa-50f7-855b-d409dbc27ee8` |
| `dairy.png` | ivory milk bottle next to yellow cheese wedge | `a85a981c-de04-4aea-a95d-13d8d2192fd1` | `5d280338-5d22-5e94-91f7-ce6ed229dea9` |
| `drink.png` | blue glass carafe with spring water and small glass | `7b5c3a94-f08c-4a29-97ad-630b78fd454d` | `54d577be-868a-532c-a255-3bfc2b193edc` |
| `dish.png` | delicious plated roasted chicken with green vegetables and potatoes | `bba77f05-a02d-42e0-902c-df0273c6a525` | `99f2eb97-182f-53b3-97c6-a34757dcd721` |
| `book.png` | open recipe cookbook with tiny leaf and wooden spoon illustration, worn leather and brass binding | `4ac4a430-8c63-406a-b68a-3e63b2b0ffbf` | `ebec118b-730c-55c8-88ad-f9251fbdd969` |
| `scale.png` | athlete bathroom weighing scale with brass dial and green footpads | `809bc0bd-aea4-4053-b9b6-299356089b14` | `c1a9f410-1185-5492-ae5b-d17c6a2706f0` |
| `diet.png` | large ornate dark green leather food journal with golden wheat emblem clasp, red apple and cooking spoon | `0fa2555d-e11d-44b3-b19a-0cf0b96cd115` | `bd50f384-1874-59f7-b1dc-2739a3d5dd9d` |
| `energy.png` | brilliant amber and emerald burning flame with dark golden outline | `21134b3f-a4c7-42d9-8846-e57315d8eb5c` | `d7aaf368-d30d-5bdf-b168-944db4db787c` |
| `protein.png` | muscular flexing strong arm with leather and golden wrist cuff | `13e1f50a-8997-4c92-b855-8a1d50ba8853` | `8c198126-f5e1-5640-9f74-4d1125dd652f` |
| `carbs.png` | golden braided loaf of bread with ripe wheat stalk | `dd61887d-aca3-4258-8ae4-185a6179e4b4` | `30923b31-7e01-5e31-aeb9-2998e2476202` |
| `fat.png` | half green avocado with a single big brown pit | `24670449-53be-42ae-bb03-6d8f4cfc3ebe` | `037d9acd-8732-5c14-afcc-ba30c80fd5af` |
| `fiber.png` | fresh broccoli with a pea pod | `1c064509-ffdc-4575-80ce-c4eb3ceca1f1` | `3d684885-e385-516e-807b-947b046f9650` |
| `breakfast.png` | two sunny fried eggs on toast with morning rays | `a4c5fb5c-d74b-4add-bdca-428c39ced622` | `f15f4397-6742-5cc0-991f-4f4adb33433f` |
| `lunch.png` | hearty wooden bowl of colorful salad with chopped chicken | `a5853a9f-0159-463c-b3ec-9585b2358d78` | `6b6507ea-79ee-5aee-9c49-4cba16b010ee` |
| `dinner.png` | hot stew in rustic iron cauldron with ladle | `462c9ff4-bd8d-4780-ab23-140c60de49dc` | `2bb02506-2be8-5b1a-896f-a0e5ddbbc0da` |
| `snack.png` | green pear with a handful of almonds | `c068a524-41cb-4627-b475-56ea24c7ccfa` | `9b84dd38-f567-5941-9666-35bbf063455d` |
| `pre.png` | ripe curved yellow banana and tiny golden bolt of energy | `90aeedb6-15e9-45ac-b5df-59344184444c` | `9c7b6453-c4c8-5239-8978-2408020d74b6` |
| `post.png` | sports nutrition shaker with dark green cap and tiny gold star | `e059c8b3-f628-473c-9be7-bbf144323392` | `e0d91c38-e963-5ab1-9133-ca03dab5ccfc` |
