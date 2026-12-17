# Calendrier GA Coaching · préparation et connexion Google

## État du module

Le calendrier utilise les comptes et les rôles existants de GA Coaching. Le schéma dédié et la fonction Edge `calendar` sont déployés sur le projet Supabase lié. Les préférences, informations de naissance, événements et réservations sont stockés côté serveur. Les notifications internes et la programmation des rappels sont indépendantes de la connexion Google.

La connexion de l'agenda Google du coach nécessite encore les deux identifiants OAuth Google Cloud et son consentement. Les réservations sont indisponibles tant qu'aucun agenda connecté et aucune disponibilité réelle ne sont configurés.

## Connexion Google Cloud

1. Ouvrir [Google Cloud Console](https://console.cloud.google.com/) et créer ou sélectionner un projet prévu pour GA Coaching.
2. Dans **API et services → Bibliothèque**, activer **Google Calendar API**.
3. Dans **Google Auth Platform**, configurer le nom de l'application, les contacts de support et l'audience OAuth. Pour un essai en mode Test, ajouter l'adresse Google du coach comme utilisateur de test. Google peut limiter la durée des jetons de renouvellement dans ce mode.
4. Créer un client OAuth de type **Application Web**. Enregistrer exactement cette URI de redirection autorisée :

   `https://vqxlymvxndpttitbfwoj.supabase.co/functions/v1/calendar`

5. Dans [Edge Functions du projet Supabase](https://supabase.com/dashboard/project/vqxlymvxndpttitbfwoj/functions), ouvrir **Secrets**, puis ajouter `CALENDAR_GOOGLE_CLIENT_ID` et `CALENDAR_GOOGLE_CLIENT_SECRET` avec les valeurs de ce client. Le secret reste privé côté serveur. `CALENDAR_ENCRYPTION_KEY` et `CALENDAR_CRON_SECRET` ont déjà été générées et enregistrées pour ce déploiement. Ne pas les remplacer après la connexion d'un agenda sans prévoir de migration des jetons chiffrés.
6. Dans l'application (compte coach), ouvrir **CALENDRIER ET RDV → Disponibilités & Google → Connecter Google**. Sélectionner le compte du coach, autoriser l'accès et revenir à GA Coaching. Actualiser le statut si nécessaire.
7. Ajouter les plages hebdomadaires, les absences, les préavis, le tampon et les types de rendez-vous désirés. Les athlètes voient ensuite les créneaux calculés à partir de ces réglages.

Le serveur identifie l'agenda principal via Google et utilise les intervalles occupés de cet agenda. La vue coach **CALENDRIER ET RDV** charge également ses événements personnels depuis Google en lecture seule sur la période affichée (instances récurrentes, dates, heures, lieux et jours entiers). Les RDV GA déjà connus sont dédoublonnés. La vue semaine affiche un planning horaire sur ordinateur et une bande de sept jours avec l'agenda du jour sur mobile ; les sources sont filtrables. Les autorisations demandées sont `calendar.events.owned` (événements de l'agenda détenu), `calendar.freebusy` (disponibilités) et `calendar.calendars.readonly` (identification de l'agenda). Aucun détail d'un événement personnel Google n'est transmis aux athlètes. Le lien OAuth utilise un état aléatoire à usage unique et PKCE. Le jeton de renouvellement Google est chiffré AES-GCM côté serveur. [Lecture des événements Google](https://developers.google.com/workspace/calendar/api/v3/reference/events/list).

Références : [Google OAuth 2.0 serveur](https://developers.google.com/identity/protocols/oauth2/web-server), [FreeBusy](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query), [création d'événements](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert).

## Déploiement et exploitation

- Migration : `v2/supabase/migrations/20261217124052_intelligent_calendar.sql` (appliquée et enregistrée sur le projet lié).
- Fonction : `v2/supabase/functions/calendar/` et modules partagés `_shared/calendar-*.mjs`. Redéploiement depuis `v2/` :

  ```powershell
  npx supabase functions deploy calendar --use-api --no-verify-jwt
  ```

  Le callback OAuth public et la tâche périodique utilisent leur propre authentification. Les actions applicatives exigent un jeton de session Supabase valide et relisent les rôles dans `app_users`.
- Tâche `ga-calendar-maintenance` toutes les cinq minutes, définie dans `v2/supabase/calendar-maintenance.sql`. Les valeurs Vault `ga_calendar_url` et `ga_calendar_cron_secret` sont requises. La tâche vérifie les événements Google connus, réconcilie les opérations interrompues et publie les rappels dus dans la boîte de notifications. Le job et les secrets sont configurés sur le projet lié. [Planification Supabase](https://supabase.com/docs/guides/functions/schedule-functions).
- En cas de redéploiement depuis une autre base, appliquer seulement les migrations manquantes vérifiées. L'historique de migrations du projet lié contient des entrées historiques distinctes des fichiers locaux ; ne pas lancer une réparation globale de cet historique.

## Règles fonctionnelles

- Un anniversaire du 29 février est affiché le 28 février durant les années non bissextiles. La date de naissance complète reste accessible uniquement au titulaire du profil ; le coach reçoit les occurrences annuelles.
- Une journée entière possède une fin exclusive en base ; l'interface demande la dernière journée incluse. Les séries hebdomadaires/mensuelles/annuelles respectent l'heure locale. Une occurrence mensuelle ou annuelle sur un jour inexistant est omise ; les anniversaires disposent de leur propre règle.
- Les créneaux couvrent 90 jours et sont calculés dans le fuseau du coach. Les horaires inexistants lors du passage à l'heure d'été sont exclus. Lors du retour à l'heure d'hiver, la première occurrence locale est choisie.
- Une réservation prend un verrou transactionnel PostgreSQL par coach. Une réservation en attente conserve son créneau, et un déplacement en attente conserve ses deux créneaux. L'identifiant Google est déterministe. Une erreur ambigüe après un appel d'écriture est réconciliée en interrogeant cet identifiant. Le client affiche un état en attente jusqu'à confirmation par Google.
- Le contrôle SQL empêche le chevauchement entre réservations GA. Le service vérifie également les événements Google et les événements GA du coach avant création. Une modification faite directement dans Google entre ce contrôle et la création ne peut pas être verrouillée par GA Coaching ; la réconciliation reflète les modifications et suppressions de l'agenda.
- Les notifications de réservation et d'événement sont enregistrées transactionnellement avec chaque modification et dédoublonnées. Les rappels sont planifiés sur l'appareil après autorisation des notifications locales ; les appareils synchronisent les rappels lorsqu'ils ouvrent l'application/calendrier. La boîte interne est maintenue côté serveur. Le service actuel ne dispose pas de livraison push distante APNs/FCM : un nouvel événement distant arrive dans la boîte serveur immédiatement, avec une notification locale à la prochaine session. Les modifications distantes d'un rappel déjà planifié sont prises en compte lors de la prochaine synchronisation de l'appareil.

## Validation locale

Depuis `v2/` :

```powershell
npm run dev -- --host 127.0.0.1
npm run test:calendar
npm run test:calendar:browser
npm run build
node --test
```

Le test navigateur utilise Edge et un profil fictif avec une API simulée (390 × 844, 412 × 915, 1280 × 720). La base PostgreSQL embarquée des tests exécute la migration et les fonctions SQL réelles ; la simulation de Google permet de contrôler les conflits, la création, le déplacement, la suppression, la perte de réponse après écriture et l'expiration OAuth sans modifier un vrai agenda. La suite intégrale a réussi 487 tests sur 487. La compilation Vite et l'APK Android de débogage ont réussi.

L'APK a été installé dans deux émulateurs isolés. Android API 34 avec WebView 113 a affiché l'écran de connexion ; l'émulateur API 30 possède WebView 83 et rejette la syntaxe JavaScript moderne du bundle global. Le test du calendrier après connexion dans la WebView reste à effectuer sur un appareil à jour. Windows ne permet pas de lancer le simulateur iOS.

La validation finale Google réelle doit se faire dans un compte autorisé, avec un type de rendez-vous et une plage réservés aux essais. Vérifier la création dans l'agenda, un déplacement dans Google, le résultat après synchronisation, puis l'annulation. Les tests iOS/Android sur appareils physiques et la notification distante nécessitent encore un appareil et les autorisations appropriées.

Les maquettes PixelLab se trouvent dans [calendar-design](calendar-design/README.md). Les captures de l'interface intégrée avec données fictives sont dans [screenshots/calendar](screenshots/calendar/).
