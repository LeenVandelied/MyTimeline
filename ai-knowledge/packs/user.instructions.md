---
pack: user
kind: domain
name: Utilisateur et authentification
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: d6b554a841763ef6ce0fba34e4f34e107648c0ff783c4decb9b380899ccbb744
facts_in_base: 581
facts_in_pool: 715
facts_cited: 97
sections: user.sections.json
details: [user.details.md]
lang: fr
curated_at: 2026-12-16T10:00:00Z
curation: user.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : user, utilisateur, auth, login, register, password, mot de passe, avatar, email, theme, preference
- Routes : `/api/auth`, `/api/me`, `/api/test-support`, `api/me`, `api/me/avatar`, `api/me/export`, `me`, `me/avatar`, `me/export`
- Entités : UserEntity

## 2. Lexique {#lexicon}

| Terme | Sens dans ce projet | Faits |
|---|---|---|
| Préférence de thème | Choix d'affichage du compte, avec une valeur externe en minuscules, nullable en base et converti par un convertisseur dédié. | [#e7017d7d151af727-1] [#a7e439b586fee252-1] |
| Jeton de réinitialisation | Modèle de domaine immuable qui porte une date d'expiration et une date d'usage, sans dépendance framework. | [#2ed092cfa6c08b1d-1] |
| Validité du lien | Selon l'email FR, le lien de réinitialisation est valable 15 minutes. | [#1e15e386658d0266-2] |
| Version du jeton | Champ de verrou optimiste qui protège la consommation du jeton, dont la colonne token est unique et non nulle. | [#ae4a627b02fcf505-1] [#ca1bdcf91a964b81-1] |
| Export de données | Snapshot immuable des données personnelles (profil, catégories, produits) daté par sa génération. | [#e8be31c1360b78e8-1] |

## 3. Règles {#rules}

### Réinitialisation du mot de passe
- Le token de reset expire à maintenant plus tokenValidity (15 minutes dans le test du service), et il n'est utilisable que s'il n'est pas consommé et si expiresAt est strictement postérieur à now. [#8d2a9c9d767afb41-2] [#f7cc1db7ea1eb15f-2] [#c030f2a7fb2f14fb-1]
- resetPassword lève la même InvalidPasswordResetTokenException pour un token non UUID, expiré, déjà consommé, au compte disparu ou en conflit de verrou optimiste, sans révéler la cause. [#f161b00db820f46b-1] [#ff14c981b945f4fa-3] [#ff14c981b945f4fa-2] [#ff14c981b945f4fa-1]
- requestReset sur un email inconnu ne crée ni token ni email et ne lève rien, et sans clé API Brevo l'envoi est ignoré sans erreur. [#8d2a9c9d767afb41-1] [#4db21754de87e441-1]
- La purge planifiée tourne en fixedDelay (24 h, premier passage après 5 min par défaut) et supprime les tokens consommés ou expirés avant now moins la rétention. [#batch/99a2df300c170ed7-1] [#a2feb23931e84982-2]
### Politique de mot de passe
- StrongPassword exige 8 à 100 caractères, une majuscule et un chiffre, et accepte null. [#e2385a30ad2b3acd-1] [#bd040f4c8fa54886-2]
- Elle s'applique à l'inscription, au newPassword du changement et du reset, mais pas au login ni à oldPassword. [#b73146529462ac20-1] [#3f255ce5de6bd69b-1] [#8fc6b2aa851360e4-1] [#aebf5f8226e56be2-1] [#7ab4a75c001b5f4a-2]
- changePassword vérifie d'abord l'ancien mot de passe (InvalidCredentialsException), puis refuse un nouveau identique (SamePasswordException). [#6d9644d06bc8f672-3] [#6d9644d06bc8f672-2]
### Connexion et sessions
- /me renvoie 401 si le jti n'est plus actif ou si l'utilisateur n'existe plus. [#badc1ab0e710d816-1] [#72fdae6a021c1eda-1]
- Le refresh refuse un token invalide ou au jti révoqué, puis révoque l'ancien jti et enregistre le nouveau. [#502d18fb990a7103-1] [#502d18fb990a7103-2] [#authorization/1b96ea31a014d92e-1]
### Compte et préférences
- Un username ou email en doublon à l'inscription renvoie 409 conflict, y compris sur la course concurrente. [#85963bd8c274bb03-1] [#85963bd8c274bb03-2]
- La mise à jour du profil ne contrôle l'unicité du username que s'il change, et renvoie 409 s'il est pris. [#f1e8c7982ae29cba-1] [#f5db57cd5ddb27bd-1]
- deleteAccount refuse avec AccountDeletionMismatchException un username de confirmation nul ou différent, avant toute écriture. [#0ec9a144d275a5ac-2]
- La sauvegarde d'un utilisateur existant ne recopie ni themePreference ni tier, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java:122-129`. [#ed054f1d39bfd793-1]
- PUT /api/me/preferences est limité à 30 requêtes par minute et par utilisateur, avec 429 et Retry-After au-delà. [#f4e96f1b78ded9c0-1] [#2c92a4e81594cd94-2]
### Vérifié dans le code
- users.username est protégé par la contrainte uq_users_username (V2) en plus du contrôle applicatif de UserController.updateCurrentUser [#migrations/51d3cbc0f484b438-1] `backend:src/main/resources/db/migration/V2__unique_constraints.sql:14`.

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| AuthController.login | Route POST /api/auth/login qui authentifie le couple username et mot de passe via AuthenticationManager. | L111 | [#b8df8b0ebcd1dac4-1] |
| AuthController.login | Après authentification, le JWT est posé uniquement dans le cookie jwt, le corps de réponse ne contient qu'un message de succès. | L126 | [#06585e8b4c5db0af-1] |
| AuthController.getUserDetails | Route GET /api/auth/me qui lit le cookie jwt et renvoie le UserResponse de l'utilisateur si le token est valide. | L145 | [#13fb544c823637c3-1] |
| AuthController.register | Route POST /api/auth/register qui crée un compte avec le rôle ROLE_USER. | L209 | [#f94eac9e6a1acea9-1] |
| AuthController.logout | Route POST /api/auth/logout qui révoque la session du jti courant et efface le cookie jwt. | L252 | [#e1bc96480b3ef4c3-1] |
| AuthController.logout | Le logout révoque le jti courant en base via revokeSessionSilently, puis efface le cookie jwt en lui appliquant les mêmes attributs. (partiel) | L258 | [#authorization/0f5088adcf6210ee-1] |
| AuthController.refreshToken | Route POST /api/auth/refresh qui émet un nouveau token pour un token courant valide et non révoqué. | L271 | [#aabb86633e0d2592-1] |
| AuthController.refreshToken | Lors d'un refresh réussi, l'ancien jti passe à révoqué via revokeSessionSilently, puis le nouveau jti est enregistré via registerSession. (partiel) | L324 | [#authorization/1b96ea31a014d92e-1] |
| AuthController.refreshToken | Au refresh, l'ancien jti est révoqué puis le jti du nouveau token est enregistré, ce qui fait tourner la session. (partiel) | L325 | [#c62478f0f1a3cf17-1] |
| AuthController.forgotPassword | Route POST /api/auth/forgot-password qui délègue à requestReset puis renvoie 200 avec un message neutre identique dans tous les cas. | L357 | [#fc21364fe89b1478-1] |
| AuthController.resetPassword | Route POST /api/auth/reset-password qui délègue à resetPassword avec le token et le nouveau mot de passe. | L371 | [#561d6d907e4908a6-1] |
#### backend:src/main/java/com/matimeline/eventmanager/domain/models/PasswordResetToken.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| PasswordResetToken.consume | consume renvoie une nouvelle instance portant usedAt renseigné, l'instance d'origine n'est pas modifiée. (partiel) | L68-74 | [#e422b66cd438a960-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/UserController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| UserController.getCurrentUser | Route GET /api/me qui renvoie le profil de l'utilisateur courant via UserResponse, ou 401 si non authentifié. | L81-82 | [#98a5f01006883445-1] |
| UserController.updateCurrentUser | Route PATCH /api/me qui met à jour name, username et email de l'utilisateur courant et renvoie le UserResponse. | L109-110 | [#184243d16ccf53c3-1] |
| UserController.updatePreferences | Route PUT /api/me/preferences qui pose la préférence de thème du caller via UserService.updateThemePreference et renvoie le UserResponse. | L160-161 | [#27f0b20b5e41b4ae-1] |
| UserController.changePassword | Route POST /api/me/change-password qui délègue à userService.changePassword puis renvoie 204 sans contenu. | L178-179 | [#cf512413e3a1ad31-1] |
| UserController.deleteCurrentUser | Route DELETE /api/me qui supprime le compte du caller après validation du body, puis efface le cookie jwt et renvoie 204. | L203-204 | [#4b311aa3577f75bf-1] |
| UserController.uploadAvatar | Route POST /api/me/avatar en multipart sur la part file, délègue à avatarService.uploadAvatar puis renvoie le UserResponse rechargé. | L233-234 | [#f89dbbadc558a9d9-1] |

## 5. Endpoints et écrans {#surface}

- Le login pose le JWT uniquement dans le cookie jwt, et le corps de réponse ne contient qu'un message de succès. [#06585e8b4c5db0af-1]
- Le profil courant existe sous deux routes, GET /api/auth/me (lue par le front dans getUserProfile) et GET /api/me. [#13fb544c823637c3-1] [#98a5f01006883445-1] [#569886aa8c83bc9b-1]
- POST /api/auth/forgot-password répond 200 avec le même message neutre pour toute requête au corps valide, que l'e-mail corresponde à un compte ou non, un corps malformé donnant 400 [#fc21364fe89b1478-1] [#integrations/20c09aee2ec1f179-1]
- L'envoi du mail de réinitialisation passe par Brevo, et une RestClientException est journalisée sans être propagée, donc un échec d'envoi ne remonte ni à requestReset ni à l'utilisateur. [#integrations/825c5740d504fe2d-2] [#726fc97ea7d3c5a5-1]
- DELETE /api/me valide le body, puis le service révoque les sessions et supprime événements, produits, catégories et utilisateur dans une seule transaction. Le contrôleur efface ensuite le cookie jwt et renvoie 204. [#4b311aa3577f75bf-1] [#c65286231ca612ed-1]
- Côté front, deleteAccount envoie le username dans le corps de la requête DELETE (clé data). [#b173896ffc2c5373-1]
- GET /api/test-support/password-reset-token renvoie le token de réinitialisation exploitable le plus récent pour un e-mail, ou 404 sans corps, et sert de canal aux tests E2E. [#8fb84ca2abcae011-1] [#c2ce208d813f5636-1]
- L'export de données lit les catégories par findByOwnerIdOrSystem, donc il inclut aussi les catégories système et pas seulement celles de l'utilisateur. [#d9c15c94a5cf4b16-1]
- L'autorité Spring reprend la valeur brute du rôle stocké, sans préfixe ajouté par CustomUserDetailsService. [#e4f0327a02c2b3fa-1]
- Lors d'une mise à jour d'utilisateur, le save du dépôt recharge l'entité gérée par son id, y recopie les champs mutables du modèle puis enregistre cette entité, et non une entité reconstruite, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java:84-87`. [#ad74d0967649e535-1]

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 88), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java` | 36 | business_rule 11, endpoint 8, other 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/UserController.java` | 24 | endpoint 8, validation 6, business_rule 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java` | 24 | convention 13, persistence_query 5, other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetServiceImpl.java` | 14 | validation 4, business_rule 3, convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoEmailService.java` | 19 | business_rule 4, other 4, config 3 |
| `frontend:services/userService.ts` | 18 | service_method 6, validation 4, convention 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/UserControllerTest.java` | 34 | test_case 27, convention 3, business_rule 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthControllerLegacyPasswordLoginTest.java` | 15 | business_rule 4, test_case 3, convention 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthControllerSecurityTest.java` | 34 | test_case 28, other 2, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/UserServiceImpl.java` | 13 | service_method 6, validation 4, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java` | 10 | business_rule 5, config 2, convention 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| backend-core | 75 | 26 |  |
| authorization | 46 | 39 |  |
| integrations | 31 | 19 |  |
| frontend-core | 13 | 5 |  |
| batch | 7 | 5 |  |

## 8. Tests attendus {#tests}

- Les tests fixent que resetPassword refuse un token inexistant, expiré, consommé, mal formé ou à expiration exacte [#703d8aa3fdffff7e-1] [#2494870e3d79be57-1] [#888702910ac3f2b4-1] [#69d90637268b646a-1] [#9d473c35f25d3e61-1].
- Les tests fixent que le plafond de PUT /api/me/preferences est par utilisateur, compte les variantes de chemin et refuse en 401 un principal inattendu [#authorization/7766521a36087fc7-1] [#dc88c640b363c231-2] [#authorization/525f7db1c48296a2-1].
- Les tests fixent qu'un cookie jwt vide sur /api/auth/me renvoie 401 unauthorized et non 500, jwtService levant alors une MalformedJwtException [#bb1f5ddbfd93b4c9-1] [#authorization/6f069449c511560e-2].
- Les tests fixent que register renvoie 201 avec un User sans id préassigné, et 409 conflict quand createUser lève une DataIntegrityViolationException [#d9c94c8802d88e06-1] [#7647d870d6273f0e-1].

## 9. Questions ouvertes {#questions}

- Quel minimum de mot de passe vaut au reset ? La javadoc de resetPassword dit au moins 6 caractères contrôlés par le DTO [#95c9f387250b23ad-1], alors que StrongPasswordValidator impose 8 à 100 [#e2385a30ad2b3acd-1], et la base ne dit pas quel DTO applique quoi.
- Le commentaire de UserEntity rattache le palier à la migration V17 [#67dae526ac0f015c-1]. La base ne montre aucun fichier de migration pour confirmer ce numéro.

## 10. Alertes {#alerts}

- Le catch de requestReset avale toute RuntimeException et ne journalise que le nom de classe [#a25ca47659aef3f2-2]. Sans clé API Brevo, l'envoi est ignoré avec un simple warning, y compris hors dev [#755445cce62d61e8-1] [#4db21754de87e441-1], donc un mail non parti ne produit aucune erreur côté appelant, et il faut lire les logs et vérifier la clé.
- registerUser retourne la promesse d'apiClient.post sans await dans le try . Le catch ne capte pas un rejet asynchrone, donc il ne faut pas y compter pour gérer l'erreur [#775e9e7033a036d2-2]
- Le mapping de themePreference et tier se fait après userMapper.toDomain, hors UserMapper, car selon la javadoc ArchitectureTest gèle déjà la dépendance application vers infrastructure [#backend-core/c80d27d6b30ff41c-1] [#backend-core/8e02cfb568502cc0-1]. PasswordResetTokenMapper importe déjà une entité JPA [#backend-core/4f2220ade3e1f28a-1], donc ne déplace pas ce mapping dans le mapper et n'ajoute pas d'autre import infrastructure.
- Les contraintes name, username et email sont dupliquées entre UserUpdateRequest et RegisterRequest, sans base commune [#backend-core/b37dcc376a256425-1]. Modifier une règle dans un seul DTO crée un écart, donc il faut changer les deux, et les messages d'AuthRequest restent en anglais alors que celui de StrongPassword est en français [#backend-core/7b325878a35f1cd9-1].
- Le test forgotPassword_unknownEmail annonce aucun email envoyé mais n'assertit que le statut 200 et l'absence d'exception [#batch/9c0729d39059d8b1-1] [#80b68d0409b633b8-1]. Il ne protège pas contre un envoi pour un email inconnu, donc il faut ajouter une vérification sur emailService avant de s'y fier.
- Deux tests d'AuthControllerSecurityTest portent notFound dans leur nom alors qu'ils attendent un 401 [#fa60a46d6dd6e480-1] [#b5b6fed9ee4b11a1-1]. Ne déduis pas un 404 du nom, lis l'assertion.
- Le finder de token E2E trie par expiresAt puis id, et selon le commentaire ce n'est un proxy de récence que si la durée de vie est constante [#b16bd0bce0346990-1] [#3d1628e53d4b29db-1]. Changer la durée de vie du token peut renvoyer un token qui n'est pas le dernier émis, donc il faut revoir ce tri.

## 11. Couverture {#coverage}

- Fichiers du pack : 87 ; avec au moins un fait en base : 87 ; sans fait après remise en file : 0.
- Faits en base : 581, repris d'autres packs : +266, hors périmètre : -0, doublons écartés à la déduplication : -132, soit 715 dans le pool.
- Faits du pool venus d'un autre pack : 172 (par pack : section Relations).
- Destination des 715 faits du pool : Lexique 13 ; Règles 102 ; Endpoints et écrans 64 ; Tests attendus 234 ; Alertes / Questions ouvertes 57 ; annexe seule 174 ; écartés (sorte `other` ou inconnue) 71.
- Base : sha256 d6b554a84176…, générée le 2026-12-16.
