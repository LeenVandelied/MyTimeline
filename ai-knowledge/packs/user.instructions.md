---
pack: user
kind: domain
name: Utilisateur et authentification
generated_at: 2026-12-07T10:05:56Z
generator: synth/1
base_sha256: 25beb16af619059c9f2b07f807db2f55900cd120a9c15bd319a4736595f2b456
facts_in_base: 552
facts_in_pool: 669
facts_cited: 80
sections: user.sections.json
details: [user.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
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
| tier | Palier d'abonnement de l'utilisateur, FREE par défaut, stocké en chaîne non nulle de 16 caractères. | [#4fd11f4b4bc83fea-2] [#692f303e5cf75a7d-1] |
| Jeton de réinitialisation | Modèle de domaine immuable avec date d'expiration et date d'usage, persisté dans la table password_reset_tokens avec une valeur unique. | [#2ed092cfa6c08b1d-1] [#3d8dced783bb55e1-1] [#ca1bdcf91a964b81-1] |
| version du jeton | Verrou optimiste qui protège la consommation du jeton de réinitialisation. | [#ae4a627b02fcf505-1] |
| Validité du lien | Le corps FR de l'email annonce 15 minutes pour le lien de réinitialisation. | [#1e15e386658d0266-2] |
| Préférence de thème | Choix d'affichage porté par une valeur externe en minuscules, nullable en base et convertie par un convertisseur dédié. | [#e7017d7d151af727-1] [#a7e439b586fee252-1] |
| Export de données | Snapshot immuable du profil, des catégories et des produits avec sa date de génération, utilisé pour l'export des données personnelles. | [#e8be31c1360b78e8-1] |

## 3. Règles {#rules}

### Réinitialisation du mot de passe
- resetPassword lève la même InvalidPasswordResetTokenException pour un token non UUID, expiré, consommé, de compte disparu ou en conflit de verrou. [#f161b00db820f46b-1] [#ff14c981b945f4fa-3] [#ff14c981b945f4fa-2] [#ff14c981b945f4fa-1]
- requestReset sur un email inconnu ne crée ni token ni email et ne lève rien. [#8d2a9c9d767afb41-1]
### Mot de passe
- StrongPassword exige 8 à 100 caractères, une majuscule et un chiffre, et accepte null. [#e2385a30ad2b3acd-1] [#bd040f4c8fa54886-2]
- Il s'applique à l'inscription, au reset et au nouveau mot de passe, pas au login ni à l'ancien mot de passe. [#b73146529462ac20-1] [#8fc6b2aa851360e4-1] [#3f255ce5de6bd69b-1] [#aebf5f8226e56be2-1] [#7ab4a75c001b5f4a-2]
- changePassword lève InvalidCredentialsException si l'ancien est faux, puis SamePasswordException si le nouveau égale le hash courant. [#6d9644d06bc8f672-3] [#6d9644d06bc8f672-2]
### Sessions et connexion
- Un identifiant inconnu et un mot de passe faux donnent le même 401 unauthorized. [#06585e8b4c5db0af-2]
### Compte et préférences
- deleteAccount lève AccountDeletionMismatchException si le username de confirmation est nul ou différent, avant toute écriture. [#0ec9a144d275a5ac-2]
- themePreference n'accepte que light, dark ou system en minuscules (400 sinon), et PUT /api/me/preferences est limité à 30 requêtes par minute et par utilisateur. [#bf3a08573de2927d-1] [#723a0620e947d336-2] [#f4e96f1b78ded9c0-1]
- Le chemin de mise à jour par save ne recopie ni themePreference ni tier. [#ed054f1d39bfd793-1]
### Vérifié dans le code
- Le nouveau mot de passe de réinitialisation est validé par @StrongPassword sur ResetPasswordRequest.newPassword (8 à 100 caractères, majuscule, chiffre), pas par le seuil de 6 de la javadoc de PasswordResetService.resetPassword [#backend-core/b17897a6e7693642-1] [#8fc6b2aa851360e4-1] `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ResetPasswordRequest.java:20-22`.
- La colonne tier de UserEntity correspond à la migration V17__user_tier.sql et theme_preference à V16__user_theme_preference.sql [#backend-core/08e56129443b6fcf-1] [#692f303e5cf75a7d-1] [#67dae526ac0f015c-1] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/UserEntity.java:47-51`.
- users.username est unique en base via uq_users_username (V2) ; le commentaire de UserController sur la contrainte non posée est périmé [#migrations/51d3cbc0f484b438-1] `backend:src/main/resources/db/migration/V2__unique_constraints.sql:14`.

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| AuthController.login | Route POST /api/auth/login qui authentifie le couple username et mot de passe via AuthenticationManager. | L111-112 | [#b8df8b0ebcd1dac4-1] |
| AuthController.login | Après authentification, le JWT est posé uniquement dans le cookie jwt, le corps de réponse ne contient qu'un message de succès. | L125-131 | [#06585e8b4c5db0af-1] |
| AuthController.getUserDetails | Route GET /api/auth/me qui lit le cookie jwt et renvoie le UserResponse de l'utilisateur si le token est valide. | L145-146 | [#13fb544c823637c3-1] |
| AuthController.register | Route POST /api/auth/register qui crée un compte avec le rôle ROLE_USER. | L209-210 | [#f94eac9e6a1acea9-1] |
| AuthController.logout | Route POST /api/auth/logout qui révoque la session du jti courant et efface le cookie jwt. | L250-251 | [#e1bc96480b3ef4c3-1] |
| AuthController.logout | Le logout révoque le jti courant en base via revokeSessionSilently, puis efface le cookie jwt en lui appliquant les mêmes attributs. (partiel) | L255-261 | [#authorization/0f5088adcf6210ee-1] |
| AuthController.refreshToken | Route POST /api/auth/refresh qui émet un nouveau token pour un token courant valide et non révoqué. | L269-270 | [#aabb86633e0d2592-1] |
| AuthController.refreshToken | Au refresh, l'ancien jti est révoqué puis le jti du nouveau token est enregistré, ce qui fait tourner la session. (partiel) | L319-324 | [#c62478f0f1a3cf17-1] |
| AuthController.refreshToken | Lors d'un refresh réussi, l'ancien jti passe à révoqué via revokeSessionSilently, puis le nouveau jti est enregistré via registerSession. (partiel) | L321-326 | [#authorization/1b96ea31a014d92e-1] |
| AuthController.forgotPassword | Route POST /api/auth/forgot-password qui délègue à requestReset puis renvoie 200 avec un message neutre identique dans tous les cas. | L354-360 | [#fc21364fe89b1478-1] |
| AuthController.resetPassword | Route POST /api/auth/reset-password qui délègue à resetPassword avec le token et le nouveau mot de passe. | L368-370 | [#561d6d907e4908a6-1] |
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

- Les points d'entrée sont `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java:111-370` pour les routes /api/auth et `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/UserController.java:81-283` pour /api/me, appelés côté front par `frontend:services/userService.ts:37-117` [#b8df8b0ebcd1dac4-1] [#98a5f01006883445-1] [#ddebc1e226af208f-1].
- Le profil se lit par deux routes différentes, GET /api/auth/me (cookie jwt lu à la main) et GET /api/me (401 si non authentifié), et le front utilise la première [#13fb544c823637c3-1] [#98a5f01006883445-1] [#569886aa8c83bc9b-1].
- forgot-password répond 200 avec un message neutre identique dans tous les cas, et l'échec d'envoi Brevo est journalisé sans être propagé, donc l'appelant ne peut jamais savoir si le mail est parti [#fc21364fe89b1478-1] [#integrations/825c5740d504fe2d-2].
- La suppression de compte (DELETE /api/me) exige un corps avec le username, que le front envoie dans la clé data, puis efface le cookie jwt et renvoie 204 [#4b311aa3577f75bf-1] [#b173896ffc2c5373-1].
- Côté service, deleteAccount révoque toutes les sessions puis supprime événements, produits, catégories et utilisateur dans une seule transaction, et la ligne users part par SQL natif sans chargement d'entité [#c65286231ca612ed-1] [#0ed658fa89582551-2].
- Le logout front relance l'erreur si l'appel échoue et ne redirige ni ne purge rien en local, ce qui laisse ce travail à l'appelant, alors que le backend révoque la session du jti courant [#7b8a1dc998960e7e-1] [#e1bc96480b3ef4c3-1].
- PUT /api/me/preferences pose le thème du caller et lève UserNotFoundException si l'utilisateur est introuvable, et change-password renvoie 204 sans contenu [#27f0b20b5e41b4ae-1] [#6d59e8e49740b992-1] [#cf512413e3a1ad31-1].
- L'upload d'avatar attend une part multipart nommée file et renvoie le UserResponse rechargé, tandis que GET /api/me/avatar renvoie les octets avec le Content-Type stocké [#f89dbbadc558a9d9-1] [#9cb59a02980f65cc-1].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 85), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java` | 33 | business_rule 10, endpoint 8, validation 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/UserController.java` | 24 | endpoint 8, validation 6, business_rule 4 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetServiceImpl.java` | 14 | validation 4, business_rule 3, convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoEmailService.java` | 19 | business_rule 4, other 4, config 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java` | 18 | convention 10, persistence_query 4, service_method 2 |
| `frontend:services/userService.ts` | 18 | service_method 6, validation 4, convention 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/UserControllerTest.java` | 34 | test_case 27, convention 3, business_rule 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthControllerLegacyPasswordLoginTest.java` | 15 | business_rule 4, test_case 3, convention 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthControllerSecurityTest.java` | 31 | test_case 27, suspicious 2, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/UserServiceImpl.java` | 13 | service_method 6, validation 4, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java` | 10 | business_rule 5, config 2, convention 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| authorization | 45 | 37 |  |
| backend-core | 56 | 17 |  |
| integrations | 25 | 13 |  |
| frontend-core | 13 | 5 |  |
| batch | 7 | 5 |  |

## 8. Tests attendus {#tests}

- Les tests fixent qu'un email inconnu ne crée aucun token, n'envoie aucun email et répond 200 [#c72c07371932fb96-1] [#881306212b0fb628-1].
- Les tests fixent la sixième tentative sur un même token à 429 malgré des IP changeantes [#e7361cf7a9194ecd-1].
- Les tests fixent que la politique de mot de passe est la même sur register, reset et change-password, absente du login et de oldPassword [#829273ea1e1f5554-1] [#1d0c91a5f7948ea6-1] [#8ade2927957a6d9c-1].
- Les tests fixent que la thème est stockée en minuscules, jamais écrite par save, et rejetée hors ensemble en 400 [#14b92963685df49d-1] [#3cb365d7ae6b762e-1] [#02ade4e9d322c902-1].

## 9. Questions ouvertes {#questions}

Aucun fait de la base ne relève de cette section.

## 10. Alertes {#alerts}

- Sans clé API Brevo, l'envoi du mail de réinitialisation est ignoré avec un simple warning, y compris hors dev [#755445cce62d61e8-1] [#4db21754de87e441-1], et le catch de requestReset avale toute RuntimeException en ne journalisant que son nom de classe [#a25ca47659aef3f2-2]. Un mail jamais envoyé reste invisible pour l'utilisateur et pour le contrôleur, donc vérifier la configuration de la clé et ne pas compter sur une erreur remontée.
- registerUser côté frontend renvoie la promesse sans await dans le try [#775e9e7033a036d2-2]. Le catch ne capte pas un rejet asynchrone, donc ne pas y placer de traitement d'erreur sans corriger l'await.
- Les contraintes name, username et email sont dupliquées à l'identique entre UserUpdateRequest et RegisterRequest, sans base commune [#backend-core/b37dcc376a256425-1]. Modifier l'une sans l'autre les fait diverger, donc changer les deux ensemble.
- Le test forgotPassword avec email inconnu annonce aucun envoi d'email dans son nom et sa javadoc, mais ne vérifie que le statut 200 et l'absence d'exception [#80b68d0409b633b8-1] [#batch/9c0729d39059d8b1-1]. Il ne protège pas contre un envoi, donc ajouter la vérification sur emailService avant de s'y fier.
- Deux tests AuthControllerSecurityTest portent notFound dans leur nom alors qu'ils attendent un 401 [#fa60a46d6dd6e480-1] [#b5b6fed9ee4b11a1-1]. Se fier à l'assertion, pas au nom.
- L'en-tête de userService.ts annonce un endpoint stub GET /api/me/export non livré, alors que le bloc de fin dit que ce stub a été retiré ⇒ Ne pas s'appuyer sur l'en-tête et le corriger [#1f17439d94ef0a01-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 84 ; avec au moins un fait en base : 84 ; sans fait après remise en file : 0.
- Faits en base : 552, repris d'autres packs : +223, hors périmètre : -0, doublons écartés à la déduplication : -106, soit 669 dans le pool.
- Faits du pool venus d'un autre pack : 146 (par pack : section Relations).
- Destination des 669 faits du pool : Lexique 13 ; Règles 101 ; Endpoints et écrans 63 ; Tests attendus 215 ; Alertes / Questions ouvertes 57 ; annexe seule 160 ; écartés (sorte `other` ou inconnue) 60.
- Base : sha256 25beb16af619…, générée le 2026-12-07.
