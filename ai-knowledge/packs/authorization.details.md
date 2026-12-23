# Annexe : authorization

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java` | 21 | test_case 15, validation 4, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java` | 19 | test_case 12, validation 5, convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java` | 17 | validation 9, config 3, convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java` | 14 | convention 7, other 4, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthControllerSecurityTest.java` | 13 | test_case 13 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java` | 12 | convention 6, validation 2, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilterTest.java` | 11 | test_case 7, other 2, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenServiceTest.java` | 9 | test_case 6, config 1, convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java` | 7 | config 3, convention 2, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java` | 6 | convention 3, config 1, role_check 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java` | 6 | validation 3, convention 2, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingAndHeadersIntegrationTest.java` | 6 | test_case 4, config 1, convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/PreferencesUserRateLimitIntegrationTest.java` | 5 | test_case 4, convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtFilterTest.java` | 4 | test_case 2, convention 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java` | 3 | validation 2, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/AuthErrorContractIntegrationTest.java` | 3 | test_case 2, convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfigWriteJsonErrorTest.java` | 3 | other 2, test_case 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingFilter.java` | 2 | convention 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingDisabledIntegrationTest.java` | 2 | config 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/StatelessSessionGuardTest.java` | 2 | other 1, test_case 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/testsupport/E2eTestSupportSecurityConfig.java` | 1 | config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/CallerResolver.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/CustomUserDetailsService.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RateLimitConfig.java` | 1 | other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthControllerDevProfileCookieTest.java` | 1 | test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthControllerProdProfileCookieTest.java` | 1 | test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/KeyRotationSessionIntegrationTest.java` | 1 | test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/CallerResolverTest.java` | 1 | test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/CorsAllowedOriginsConfigIntegrationTest.java` | 1 | convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/PreferencesUserRateLimitPathVariantsIntegrationTest.java` | 1 | convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/ResetPasswordTokenRateLimitIntegrationTest.java` | 1 | other 1 |

## Lignes hors budget {#t-cut_lines}

| Section | Ligne |
|---|---|
| rules | - Le plafond de PUT /api/me/preferences est de 30 requêtes par minute et par utilisateur, désactivable par app.rate-limit.enabled. [#1d61137988d01278-1] [#4c6f499e43b70a14-1] |

## Lignes rétrogradées {#t-demoted_lines}

| Section | Ligne | Motif |
|---|---|---|
| rules | - Sous le profil e2e, /api/test-support/** est ouvert sans authentification. [#abec5e5b784c11ad-4] | deducible |
| tests | - Les tests fixent qu'un jeton HS256 forgé avec la clé publique, un jeton none ou un kid inconnu est refusé, même signé par la clé précédente. [#24de4698d7f1bcdb-2] [#5621feee827ec7d0-2] [#768160f3bbc9b294-1] | deducible |
| tests | - Le token d'export est refusé s'il est altéré, mal signé ou sans uid ni sub, et il n'est pas interchangeable avec le jeton d'authentification. [#e335961fc15aad08-1] [#b9f3b5c0b8e5b4c3-1] [#5822862f5a0bc9b4-1] [#fb56934486522018-1] | deducible |
| tests | - Le plafond de préférences est par utilisateur et non par IP, avec Retry-After sur le 429, et un principal étranger reçoit un 401. [#a6ccf2b05e781477-1] [#7766521a36087fc7-1] [#525f7db1c48296a2-1] | deducible |
| rules | - JwtService.parseClaims refuse un jeton null ou blanc par une MalformedJwtException. [#006c110809de4e75-1] | deducible |

## Validations {#t-validation}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:65-83` | validateSecret lève IllegalStateException au démarrage si le secret n'est pas du Base64 décodant à au moins 32 octets. | [#8848356f2c8c0732-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:113-122` | verify refuse un token dont le claim typ n'est pas export-download en renvoyant Optional.empty. | [#ca82dcefc6247794-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:113-136` | verify attrape toute RuntimeException et renvoie Optional.empty, sans détail d'erreur exposé. | [#ca82dcefc6247794-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:80-81` | Le filtre n'authentifie la requête que si la signature et l'expiration du jeton sont valides et si le jti du jeton est actif en session. | [#7592b341eaabca2a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:107` | Les requêtes dont le chemin commence par /api/auth ne passent pas par le contrôle du jeton JWT. | [#e18907b3ce64ed01-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:77-79` | Si la clé privée est absente ou blanche, une paire RSA éphémère est générée au démarrage au lieu de lever une erreur. | [#2acb131f0ebd7c9c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:141-144` | La clé précédente identique à la clé courante est ignorée et ne sert pas à la vérification. | [#45a09dfc2fa60f7c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:281-283` | Un jeton null ou blanc est refusé par une MalformedJwtException avant tout parsing. | [#006c110809de4e75-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:286-291` | Seul l'algorithme RS256 est accepté dans l'en-tête du jeton, tout autre algorithme lève une UnsupportedJwtException. | [#591cd24092b70532-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:308-316` | Après un échec de signature, la vérification est retentée avec la clé précédente, sauf si le kid désigne la clé courante. | [#23ecabbb7b430cab-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:317-319` | Un jeton vérifié avec la clé précédente subit la contrainte de borne supplémentaire assertBoundedPreviousKeyToken. | [#ad43622d745c1d9e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:329-346` | Un jeton de la clé précédente est refusé s'il n'a pas de jti, s'il lui manque iat ou exp, ou si exp moins iat dépasse TOKEN_VALIDITY_MS. | [#01f8eb0ca04f50da-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:360-373` | Un kid inconnu est refusé par une SignatureException, et un kid connu désigne la clé courante ou la clé précédente. | [#74bb72cbd9e8ffdd-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:385-392` | validateToken renvoie vrai si le sujet correspond au nom d'utilisateur et si le jeton n'est pas expiré, et renvoie faux sur toute exception. | [#20744147a64efc6a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java:72-77` | Une clé privée RSA sans paramètres CRT est rejetée par une GeneralSecurityException, faute de pouvoir en dériver la clé publique. | [#48e6f6949702d043-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java:184-190` | Une clé RSA dont le modulus est inférieur à 2048 bits lève une GeneralSecurityException. | [#105846cf9aaec1b8-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java:140-145` | Un appelant authentifié sans identifiant de compte reçoit un 401 unauthorized, en fail-closed, sans passer par la limitation. | [#7a92a5b41b351244-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenServiceTest.java:104-116` | Le test vérifie que validateSecret lève IllegalStateException pour un secret non Base64, en nommant EXPORT_TOKEN_SECRET sans reprendre la valeur configurée. | [#fc990fb7f770d8ce-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:201-209` | Un jeton signé par la clé précédente sans claim jti est refusé avec MissingClaimException dont le message mentionne jti. | [#aa300c1d3f879b75-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:220-228` | Un jeton signé par la clé précédente sans claim iat est refusé avec MissingClaimException dont le message mentionne iat. | [#89924244597e60d2-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:230-241` | Un jeton signé par la clé précédente dont la durée de vie dépasse JwtService.TOKEN_VALIDITY_MS est refusé avec IncorrectClaimException. | [#90e951d5ccb9e4c0-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:300-310` | Une clé précédente de moins de 2048 bits fait échouer l'initialisation avec IllegalStateException, dont le message cite jwt.previous-public-key et 2048 sans reprendre la valeur. | [#c6230b4b8d33fca0-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:312-324` | Une clé privée collée à la place de la clé précédente fait échouer l'initialisation avec IllegalStateException, sans reprendre la valeur. | [#587ab2d0fa63dd26-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java:275-283` | Une clé précédente mal formée fait échouer l'initialisation avec IllegalStateException, dont le message cite jwt.previous-public-key sans reprendre la valeur. | [#cb1af19c9f283162-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java:287-298` | Une clé privée mal formée fait échouer l'initialisation avec IllegalStateException, dont le message cite JWT_PRIVATE_KEY et PKCS#8 sans reprendre la valeur. | [#da5705e3190095f0-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java:300-310` | Une clé RSA de moins de 2048 bits fait échouer l'initialisation avec IllegalStateException, dont le message cite 2048. | [#64bec9020ef6d204-2] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java:314-330` | Javadoc : Selon la javadoc, parseClaims doit lever MalformedJwtException pour un jeton vide, au lieu de laisser fuiter l'IllegalArgumentException de jjwt. | [#e6f735354497862d-2] |

## Contrôles de rôle {#t-role_check}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java:220-227` | Commentaire : Selon le commentaire BR-AUT-006, le rôle est forcé à ROLE_USER à l'inscription, le RegisterRequest ne portant aucun champ de rôle ; le code passe la valeur littérale "ROLE_USER" au constructeur de User. | [#df03a16dfbbe9c89-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:82-83` | Les autorités de l'utilisateur chargé par UserDetailsService sont reprises telles quelles dans le jeton d'authentification du contexte. | [#5b34073031bd998e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:180` | Commentaire : Les routes /api/products, /api/events, /api/users, /api/sessions, /api/me et /api/export exigent l'autorité ROLE_USER. | [#98b2cdbd7d200daa-4] |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:78-79` | Selon le commentaire, un jeton révoqué laisse le contexte anonyme et SecurityConfig renvoie alors 401. | [#20661afcf565be41-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:205-216` | generateToken(String) produit un jeton sans claim jti, alors que generateToken(Authentication) en pose un et que la révocation s'appuie sur le jti. | [#c187525bec906cd0-1] |

## Configuration {#t-config}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java:82` | Les attributs Secure et Domain du cookie jwt sont injectés depuis les propriétés app.cookie.secure et app.cookie.domain. | [#576b8e44a57e017a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/testsupport/E2eTestSupportSecurityConfig.java:32-49` | La chaîne e2e est active uniquement sous le profil e2e et autorise sans authentification toutes les requêtes sur /api/test-support/**. | [#abec5e5b784c11ad-4] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:50-51` | Le secret HMAC des tokens d'export est lu depuis la propriété app.export.token-secret et utilisé en HS256 via getSigningKey. | [#cfd450177e31b9df-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:36` | La durée de validité des jetons est fixée à deux jours en millisecondes. | [#1d5bb827d7e881fd-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:43-44` | La clé privée de signature est lue depuis la propriété jwt.private-key, valeur vide par défaut. | [#9c8678588ef7b906-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:52-53` | La clé publique précédente est lue depuis la propriété jwt.previous-public-key, valeur vide par défaut. | [#d3efb86687b6fde7-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java:24-31` | Javadoc : Selon la javadoc, seule la clé privée courante est configurée (JWT_PRIVATE_KEY) et la clé publique en est dérivée, la clé publique précédente étant optionnelle (JWT_PREVIOUS_PUBLIC_KEY). | [#9f60a5905f689a63-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:80` | Les origines CORS autorisées sont lues depuis la propriété app.cors.allowed-origins, avec http://localhost:3000 comme valeur par défaut. | [#54930c3b746c841e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java:90-91` | Le plafond de PUT /api/me/preferences est fixé en constante à 30 requêtes par minute et par utilisateur. | [#1d61137988d01278-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java:98` | La map des buckets est bornée à 100 000 entrées avec éviction de l'entrée la moins récemment utilisée. | [#c9565e3232d203cd-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java:114-116` | Le filtre de limitation par utilisateur est désactivable par la propriété app.rate-limit.enabled, valeur par défaut true. | [#4c6f499e43b70a14-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenServiceTest.java:39-40` | Commentaire : Selon le commentaire, la clé de test est en Base64 standard, d'au moins 32 octets décodés, pour HS256, et ne constitue pas un secret. | [#2e2b8f858b3a07b5-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java:366-376` | Un matériau de clé vide ou blanc produit une paire RSA éphémère, et deux instanciations successives donnent deux clés publiques différentes. | [#de3d42ef1df5bea7-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingAndHeadersIntegrationTest.java:48` | La classe de test active la surcharge de définitions de beans (spring.main.allow-bean-definition-overriding=true) pour remplacer le bean TimeMeter du rate limiting par un bean de test. | [#4a8c252eb43b2db6-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingDisabledIntegrationTest.java:28-30` | La classe de test désactive le rate limiting via app.rate-limit.enabled=false, ce qui crée un contexte Spring distinct de la suite à limitation active. | [#b96b9b164721cd00-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilterTest.java:210-219` | Commentaire : Le test affirme qu'avec le commutateur désactivé (app.rate-limit.enabled=false) le filtre est inerte et laisse passer un principal étranger. | [#897f9342829e535e-1] |

## Conventions {#t-convention}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java:99` | Le cookie jwt est construit avec HttpOnly, Path /, SameSite Lax, et des attributs Secure et Domain lus depuis la configuration. | [#03a820aa895fbd68-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java:126` | Le login pose le JWT uniquement dans le cookie jwt, et le corps de réponse ne contient qu'un message de succès. | [#9807c0fff40d65d4-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java:404` | revokeSessionSilently ne fait rien si le token est null ou vide, et ignore les JwtException au lieu de les remonter. | [#6f4fd7175cc688af-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/CallerResolver.java:13-17` | Javadoc : Selon la javadoc, l'identité est lue depuis le SecurityContextHolder, peuplé par JwtFilter à partir du cookie jwt ou de l'en-tête Authorization Bearer. | [#82ced4a9a8092e82-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/CustomUserDetailsService.java:23-28` | loadUserByUsername lève UsernameNotFoundException si le username est absent, et donne au principal l'autorité issue du rôle du User. | [#57e7bd46761b02fc-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:94-103` | sign place dans le token les claims sub (jobId), uid (ownerId) et typ export-download, avec une expiration fournie et une signature HS256. | [#81394489244fcd13-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:114-119` | verify vérifie l'expiration en utilisant le Clock injecté dans le service. | [#f3622be2246a7523-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:46-53` | Le filtre lit d'abord le jeton dans le cookie nommé jwt, en prenant le premier cookie de ce nom. | [#fef399d03b004ac4-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:55-60` | En l'absence de cookie jwt, le filtre lit le jeton dans l'en-tête Authorization au format Bearer. | [#fef399d03b004ac4-3] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:62-68` | Une requête sans jeton passe au filtre suivant en restant anonyme, et la trace de cette absence est journalisée au niveau debug. | [#fef399d03b004ac4-4] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:73` | Le filtre ne tente pas d'authentifier la requête si le contexte de sécurité porte déjà une authentification. | [#899c7ea5383e6ca6-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:92-96` | Une JwtException est journalisée au niveau debug et la requête reste anonyme, la suite de la chaîne étant appelée. | [#20661afcf565be41-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:97-99` | Toute autre exception est journalisée au niveau error et la requête reste anonyme. | [#fef399d03b004ac4-5] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:186-189` | Le JWKS publié contient toujours la clé courante en première position, suivie de la clé précédente si elle est chargée. | [#39ba5523b8433591-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:224-234` | generateToken(Authentication) pose un jti aléatoire UUID, les autorités dans le claim role, et signe en RS256. | [#40d48297b0756461-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingFilter.java:99-100` | Javadoc : Selon le commentaire de javadoc de la classe, le filtre de limitation s'exécute avant le filtre d'autorisation, de sorte qu'une requête en dépassement est rejetée avant le parsing de la partie multipart. | [#98b599acaf72072e-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingFilter.java:114-115` | La classe est un composant Spring qui étend OncePerRequestFilter, ce qui la place dans la chaîne de filtres de sécurité. | [#98b599acaf72072e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:43` | La classe SecurityConfig active @EnableWebSecurity et @EnableMethodSecurity, la sécurité des méthodes étant donc activée en plus de celle des requêtes HTTP. | [#6118b2628faba525-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:113` | La chaîne de filtres de sécurité désactive la protection CSRF via csrf.disable(). | [#ad28b56cd87034dc-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:160` | La chaîne de filtres de sécurité applique une politique de session STATELESS, sans session serveur. | [#ad28b56cd87034dc-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:187` | Commentaire : Toute autre requête HTTP non listée exige une authentification via anyRequest().authenticated(). | [#98b2cdbd7d200daa-3] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:191` | Commentaire : Les échecs d'authentification et d'autorisation renvoient un corps JSON d'erreur, avec le code unauthorized pour le 401 et forbidden pour le 403. | [#ad28b56cd87034dc-3] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:199` | Commentaire : L'ordre des filtres place rateLimitingFilter puis jwtFilter avant UsernamePasswordAuthenticationFilter, et userRateLimitingFilter avant AuthorizationFilter. | [#ad28b56cd87034dc-6] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:215` | Commentaire : La configuration CORS autorise les credentials, limite les méthodes HTTP et autorise les en-têtes Authorization, Content-Type et Cookie. | [#0364890f33983479-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java:134-139` | Commentaire : Une requête anonyme ou non authentifiée n'est pas comptée par le filtre et passe au filtre d'autorisation aval. | [#7ec7fee86ff9e720-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java:148-149` | Le bucket de limitation est indexé par identifiant de compte suivi du méthode et chemin, dans une map LRU synchronisée. | [#8c0ce53d79d11153-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/AuthErrorContractIntegrationTest.java:20-26` | Javadoc : Selon la javadoc, la chaîne de filtres Spring Security doit distinguer 401 et 403 et ne doit jamais renvoyer de 500 ni de trace de pile. | [#ba6bfe07626e8ee1-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/CorsAllowedOriginsConfigIntegrationTest.java:229-234` | Le probe de test instancie la classe SecurityConfig de production et appelle sa méthode corsConfigurationSource, avec une classe annotée TestConfiguration pour éviter le scan des autres tests. | [#427229d3685c539b-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenServiceTest.java:178` | La fabrique de test pose le claim typ à export-download sur les tokens de téléchargement d'export. | [#8ed0c01b8d774a4e-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtFilterTest.java:26-32` | Javadoc : Selon la javadoc, la garde de JwtService.extractUsername convertit un jeton vide ou blanc en MalformedJwtException, garde partagée par JwtFilter. | [#46c1b01c60cf4cac-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:41-46` | Javadoc : Selon la javadoc, la classe couvre la sélection de la clé par kid, les bornes des jetons de la clé précédente, les garde-fous de chargement et le WARN de rotation, avec des tests purs sans contexte Spring. | [#2b91b1ee89246d6d-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:44-45` | Javadoc : Selon la javadoc, aucune clé n'est committée et toutes les paires de clés de test sont générées en mémoire. | [#2b91b1ee89246d6d-2] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java:23-34` | Javadoc : Selon la javadoc, la signature d'authentification passe de HS256 à RS256 pour permettre la vérification côté Edge sans publier de clé de frappe de jetons. | [#186206f32cc3a216-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/PreferencesUserRateLimitIntegrationTest.java:35-38` | Javadoc : Selon la javadoc, JwtFilter pose le principal et UserRateLimitingFilter le lit juste avant l'autorisation, à travers la vraie chaîne Spring Security. | [#f0db7050b8653b7c-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/PreferencesUserRateLimitPathVariantsIntegrationTest.java:97-111` | Le helper login lit le cookie jwt dans les en-têtes Set-Cookie de la réponse de /api/auth/login, puis le rejoue dans l'en-tête Cookie des requêtes suivantes. | [#b100540e83bf6583-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingAndHeadersIntegrationTest.java:38-42` | Javadoc : Selon la javadoc, la classe teste le rate limiting et les en-têtes de sécurité à travers la vraie chaîne de filtres Spring Security (@AutoConfigureMockMvc), afin que RateLimitingFilter et la configuration des en-têtes de SecurityConfig s'exécutent réellement. | [#a34e3a0605075d69-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilterTest.java:163-174` | Le helper retryAfterOf vérifie pour chaque 429 le statut, le corps too_many_requests, l'absence d'en-tête X-RateLimit-* et la présence de Retry-After. | [#4eedfeba9390561d-1] |
