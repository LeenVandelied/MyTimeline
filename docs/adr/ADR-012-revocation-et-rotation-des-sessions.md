# ADR-012 : Révocation et rotation des sessions

- Statut : Accepté (validé par le propriétaire du projet le 2026-12-24)
- Date : 2026-12-24
- Contexte : sessions persistées, une ligne par session, désignée par le `jti` du jeton
- Domaine impacté : `auth` (sessions, mot de passe, renouvellement du jeton)

## Contexte

Chaque requête authentifiée retrouve sa session par le `jti` de son jeton. La session désigne le
compte. Trois règles restaient à fixer : ce que devient une session quand le mot de passe change,
comment une session passe d'un jeton au suivant, et dans quel ordre s'écrivent le compte et ses
sessions.

## Décision

### 1. Un nouveau mot de passe révoque des sessions

- **Changement de mot de passe** (`POST /api/me/change-password`) : la session courante est
  gardée, les autres sessions du compte sont révoquées.
- **Réinitialisation** (`POST /api/auth/reset-password`) : toutes les sessions du compte sont
  révoquées. La révocation vient après la consommation du jeton de réinitialisation. Un jeton
  refusé ne révoque rien.

La révocation et le nouveau mot de passe sont enregistrés dans la même transaction. Le compte
s'écrit d'abord, ses sessions ensuite.

### 2. Le renouvellement change le `jti` sur la même ligne

`POST /api/auth/refresh` exécute un seul `UPDATE` conditionnel. Il cible la ligne qui porte
l'ancien `jti`, non révoquée et non expirée. Il remplace le `jti`, l'appareil, l'adresse IP
anonymisée, la dernière activité et l'expiration.

- L'id de la session, son compte et sa date de création ne changent pas.
- L'ancien `jti` n'est pas conservé.
- Si aucune ligne n'est touchée, la réponse est le 401 générique. Aucun cookie n'est posé ni
  effacé.

### 3. La connexion revérifie le compte

La connexion relit le mot de passe haché du compte sous un verrou partagé, dans la transaction qui
enregistre la session. S'il a changé depuis l'authentification, ou si le compte n'existe plus, la
réponse est le 401 des identifiants refusés. Aucune session n'est ouverte et aucun cookie n'est
posé.

### 4. La déconnexion suit la session

La déconnexion cible la ligne de la session par son id. Si elle attend un renouvellement en cours,
elle s'applique à la session renouvelée.

## Alternative écartée

**Révoquer l'ancienne session puis en insérer une nouvelle.** Une révocation globale simultanée
ne voit pas une ligne en cours d'insertion. Il faudrait poser un verrou sur le compte à chaque
renouvellement et à chaque révocation. Avec une seule ligne, le verrou de ligne de PostgreSQL
suffit : la révocation attend le renouvellement, puis s'applique à la session renouvelée.

## Conséquences

- Une connexion et un nouveau mot de passe simultanés passent l'un après l'autre. La session est
  soit refusée, soit ouverte puis révoquée.
- Deux renouvellements simultanés du même jeton donnent un 200 et un 401. Le second appelant
  doit utiliser le cookie reçu par le premier.
- La liste des sessions garde une seule entrée par connexion, avec le même id après un
  renouvellement.
- La table ne garde pas l'historique des renouvellements.
- Si la session courante est renouvelée pendant un changement de mot de passe, elle peut être
  révoquée avec les autres. L'utilisateur se reconnecte alors avec son nouveau mot de passe.
- Aucune migration n'est nécessaire.
