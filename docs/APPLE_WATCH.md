# GA Coaching · Séance au poignet

## Utilisation

Ouvre ton programme personnel sur l’iPhone jumelé et sélectionne la journée à réaliser. Attends que l’exercice s’affiche une première fois sur la montre. Si la séance est déjà commencée, la montre prend la première série encore à faire parmi les exercices affichés. Les séries validées, échouées ou retirées par une adaptation sont écartées.

Sur la montre, touche **kg** ou **Reps faites**. Tourne la couronne ou utilise les deux boutons, puis touche **Appliquer**. Le pas est de 0,25 kg ou d’une répétition. Pour une fourchette, le premier nombre est proposé au départ. Ajuste le nombre effectué avant de valider. Une prescription sans cible numérique demande une saisie. Une durée reste affichée comme durée.

- Squat, développé couché et soulevé de terre utilisent le sélecteur du téléphone, de 6 à 10 par demi-point. Toucher un RPE valide immédiatement.
- Pour les accessoires, **Valider la série** ne produit aucun RPE. La vibration confirme l’écriture locale sur la montre.
- L’écran avance sur la prochaine série et montre le temps restant, calculé à partir de la date de fin. Un repos désactivé ou la fin de la séance ne lance pas un autre repos.
- Une saisie en attente reste sur la montre. La réception native sur le téléphone et l’inscription dans le journal sont deux étapes. Si la séance a changé, rouvrir le bloc, la semaine et le jour d’origine. Un conflit indique la saisie refusée et conserve la correction iPhone. Vérifier la série avant toute nouvelle validation.
- L’enregistrement dans le journal de l’iPhone suffit à confirmer la synchro montre. La file cloud de GA Coaching peut encore attendre Internet.

## Ouvrir et tester sur le matériel

Sur un Mac avec Xcode et les SDK iOS et watchOS, depuis `v2/`, utiliser la version Node du projet puis exécuter :

```sh
npm ci
npm run build
npx cap sync ios
open ios/App/App.xcodeproj
```

1. Préparer l’iPhone approuvé par le Mac et son Apple Watch jumelée. Activer le mode développeur sur les deux appareils. Vérifier leur présence dans **Window → Devices and Simulators**.
2. Choisir la même équipe de développement dans **Signing & Capabilities** pour App, RestTimerWidget et GAWatch. Vérifier les profils de développement, les capacités iPhone existantes et la correspondance entre l’identifiant du compagnon et celui de l’app. La cible unique SwiftUI vise watchOS 9 ou ultérieur.
3. Choisir le schéma **App** et l’iPhone physique. Lancer avec **Run**. Au besoin, installer GAWatch depuis l’application Watch de l’iPhone. Choisir ensuite le schéma **GAWatch** et la montre jumelée, puis **Run**.
4. Utiliser un profil de recette isolé. Ouvrir **Entraînement** sur son propre profil. Vérifier qu’une première validation sur iPhone fait passer la montre à la série 2. Un accès coach à un autre profil ne transmet pas les séries de cet athlète.
5. Pour vérifier véritablement le verrouillage, arrêter le débogueur, relancer les deux apps depuis leurs icônes et verrouiller l’iPhone une fois la séance chargée. Ne pas forcer sa fermeture. Valider à RPE 8 au poignet. Vérifier la vibration, le repos immédiat et la série suivante. Déverrouiller, remettre la séance au premier plan et comparer l’heure de fin, les kg, les reps et le RPE. Il doit y avoir une seule validation et une seule ligne cloud pour l’index.
6. Refaire le test hors de portée, avec le Wi-Fi et le Bluetooth réellement déconnectés sur la montre. Valider deux séries, relancer la montre, rétablir les liaisons et toucher **Synchroniser**. Vérifier qu’un repos déjà écoulé ne redémarre pas. Refaire sans Internet mais avec la liaison Bluetooth disponible, et vérifier la reprise cloud après reconnexion.
7. Appuyer deux fois rapidement sur 8. Vérifier qu’une seule série avance. Puis hors connexion, modifier la même série sur le téléphone et la montre. Au retour, contrôler la mention de conflit et la correction iPhone. Vérifier aussi un accessoire sans RPE et une série à RPE 8,5.

## Fonctionnement et limites

Le projet existant contient un iPhone Capacitor et une extension de repos. GAWatch est un compagnon SwiftUI embarqué avec **Embed Watch Content**. WatchConnectivity transmet le dernier état via le contexte d’application, les messages instantanés quand ils sont disponibles et les actions en file de fond. La montre conserve un instantané, les actions en attente et l’échéance sur disque. Un accusé de réception de transport ne commande jamais une deuxième écriture métier.

Le récepteur iOS démarre dans AppDelegate, indépendamment de la WebView. Il écrit avant de répondre. Sur iPhone verrouillé, après le premier déverrouillage suivant son démarrage, iOS peut réveiller ce récepteur. Le système décide quand transférer les données. Une WebView suspendue peut attendre le retour dans la séance avant de matérialiser les actions dans le journal. La montre est utilisable avec la dernière copie reçue. Le timer utilise l’instant au poignet, y compris si l’iPhone traite l’action en retard. Une Live Activity dépend de l’autorisation déjà donnée sur l’iPhone.

Le contrôleur de séance réutilise la clé de progression programme/bloc, l’identité de session existante, la clé source de la série et son index global pour la file cloud. Identifiant de séance opaque, révision de série et reçus sont conservés dans le même document local que les séries. Chaque validation porte son propre UUID. À réception, l’iPhone vérifie la séance, le droit d’écriture, le jeton et les valeurs. Il passe par le même contrôleur de validation que le bouton iPhone. Les répétitions prescrites restent dans `reps`, les répétitions réalisées dans `actual_reps`. Le repos reprend le réglage de l’exercice validé. La montre ne se connecte jamais à Supabase.

## Contrôles locaux

Depuis `v2/`, exécuter `node --test`, `npm run build` et `npx cap copy ios`. Pour le parcours d’intégration :

```powershell
node scripts/watch-workout-check.mjs
$env:QA_WATCH_BROWSER='webkit'
node scripts/watch-workout-check.mjs
```

Le script utilise le vrai contrôleur, le DOM tactile, le stockage et la file de sortie. Il remplace la frontière native par une boîte de réception de test dans un profil fictif et bloque le réseau externe. Les requêtes d’historique en erreur hors ligne sont attendues. La [capture iPhone simulée](screenshots/watch/phone-after.png) montre les répétitions réalisées et la récupération après 19 secondes de délai simulé.

Résultats Windows · 513 tests Node réussis. Parcours Chromium et WebKit réussis. Structure du projet Xcode, analyse syntaxique de sept sources Swift, build web et copie Capacitor iOS vérifiés. À valider sur Mac et paire physique : compilation et signature des cibles, interface watchOS, couronne, retour haptique, délais réels de WatchConnectivity, verrouillage, reprise système et écriture cloud authentifiée. Aucune publication.
