# Annexe : session

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java` | 34 | test_case 23, validation 7, convention 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java` | 30 | config 10, convention 6, role_check 6 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java` | 28 | convention 9, validation 6, business_rule 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java` | 18 | test_case 9, other 3, convention 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/KeyRotationSessionIntegrationTest.java` | 16 | test_case 10, convention 3, config 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionRevocationIntegrationTest.java` | 15 | test_case 7, convention 3, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java` | 14 | convention 6, business_rule 2, other 2 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/SessionServiceImplTest.java` | 14 | test_case 12, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/SessionRepositoryJpaImpl.java` | 12 | state_transition 4, other 3, persistence_query 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/SessionEntity.java` | 10 | other 4, entity 3, convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionController.java` | 9 | other 4, endpoint 3, convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionControllerTest.java` | 9 | test_case 4, other 2, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java` | 8 | service_method 4, business_rule 1, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtFilterTest.java` | 8 | test_case 3, convention 2, other 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/StatelessSessionGuardTest.java` | 7 | test_case 4, other 2, convention 1 |
| `frontend:services/sessionService.ts` | 7 | external_call 3, convention 2, other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/DevCorsStartupLogger.java` | 5 | convention 4, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/SessionResponse.java` | 4 | convention 2, other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksController.java` | 4 | config 2, endpoint 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/SessionMapper.java` | 3 | other 2, convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Session.java` | 3 | business_rule 1, entity 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/SessionRepository.java` | 3 | other 3 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/JwkResponse.java` | 2 | convention 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/JwksResponse.java` | 2 | convention 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/exceptions/SessionNotFoundException.java` | 2 | other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/SessionService.java` | 2 | entity 1, other 1 |

## Structure (suite) {#t-structure_overflow}

| Pointeur | Symbole | Énoncé | Fait |
|---|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java:71-84` | JwksEndpointIntegrationTest.jwks_isReachableAnonymously_andExposesOneRs256SigningKey | Le test vérifie que GET /.well-known/jwks.json répond 200 JSON sans cookie ni Bearer, avec Cache-Control contenant max-age=300 et une seule clé RSA de signature RS256. | [#integrations/55d8b6063ef603d7-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java:71-84` | JwksEndpointIntegrationTest.jwks_isReachableAnonymously_andExposesOneRs256SigningKey | Le test attend que GET JwksController.JWKS_PATH réponde 200 JSON sans authentification, avec Cache-Control contenant max-age=300 et une seule clé RSA de usage sig et d'algorithme RS256. | [#3118c08c3daf1a98-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionController.java:49-63` | SessionController.getActiveSessions | Expose GET /api/sessions : renvoie 401 si aucun utilisateur n'est résolu, sinon la liste des SessionResponse actives, avec current calculé sur le jti du token courant. | [#5b71784eb4015ed1-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionController.java:65-81` | SessionController.revokeOtherSessions | Expose DELETE /api/sessions/others : révoque les sessions du caller sauf celle du jti courant, répond 204, ou 401 sans utilisateur. | [#fe07a72c7029b105-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionController.java:83-93` | SessionController.revokeSession | Expose DELETE /api/sessions/{id} : délègue la révocation au service avec l'id du caller, répond 204, ou 401 sans utilisateur. | [#3554be20a6907020-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksController.java:61-66` | JwksController.jwks | Expose GET /.well-known/jwks.json en application/json et renvoie le résultat de jwtService.getPublicJwks(). | [#ff90bd1f8455cf75-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/SessionEntity.java:33-34` | SessionEntity.jti | La colonne jti est non nulle et unique. | [#5f9266f4536bd3d7-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/SessionEntity.java:36-37` | SessionEntity.userId | userId est un UUID simple, sans relation @ManyToOne vers l'utilisateur. | [#7f18ac021244ba2a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/SessionEntity.java:48-49` | SessionEntity.createdAt | createdAt est obligatoire et non modifiable après insertion. | [#fcc6db9146cf180a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Session.java:18` | Session | Modèle domaine POJO sans framework, porteur de id, jti, userId, deviceInfo, ipAddress, lastActivity, createdAt, expiresAt et revokedAt. | [#97667c4e427f282c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/SessionService.java:26` | SessionService | Port métier déclarant sept méthodes de gestion des sessions actives. | [#8347099ae7b68524-1] |

## Lignes rétrogradées {#t-demoted_lines}

| Section | Ligne | Motif |
|---|---|---|
| rules | - Une clé précédente de moins de 2048 bits, ou une clé privée collée à sa place, fait échouer l'initialisation avec une IllegalStateException sans reprendre la valeur. [#authorization/c6230b4b8d33fca0-1] [#authorization/587ab2d0fa63dd26-1] | deducible |
| rules | - Le filtre ignore les chemins qui commencent par /api/auth. [#fdd139bf8bd1a5f1-1] | deducible |
| rules | - Un jeton vérifié par la clé précédente est refusé sans jti, iat ou exp, ou si exp moins iat dépasse TOKEN_VALIDITY_MS. [#a01b1edabe5a3e57-2] [#authorization/ad43622d745c1d9e-1] | deducible |
| rules | - Un refresh avec un jti révoqué répond 401 avec error valant unauthorized. [#6a766398da9796d2-1] | deducible |
| surface | - Un utilisateur qui supprime la session d'un autre reçoit 404 et non 403, le service lève SessionNotFoundException si la session n'appartient pas à l'appelant (anti-énumération), et la session du propriétaire reste utilisable. [#b02b89ecab5f6e75-1] [#a91119d810dc7730-1] | deducible |
| tests | - Les tests fixent que, avec une clé précédente, un kid de la clé courante signé par la précédente est refusé, qu'un kid inconnu l'est aussi et qu'un jeton sans kid signé par une clé étrangère lève SignatureException [#authorization/1997b7fee73c7031-1] [#18cce7e80832deb9-1] [#8cd7a234dfd2d7c8-1]. | deducible |
| tests | - Les tests fixent que les jetons de la clé précédente sans jti ou sans iat sont refusés, alors que la clé courante sans jti reste acceptée [#483e95c36697e19d-1] [#d9421fd5495545ab-1] [#1a5bbfd246169d56-1]. | deducible |

## Règles métier {#t-business_rule}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java:65-68` | Une session trouvée par jti est considérée active seulement si expiresAt est absent ou postérieur à maintenant et si revokedAt est null, sinon le résultat est false. | [#6a0da51faf97aa4c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Session.java:86-89` | Une session est active si et seulement si revokedAt est null. | [#3f43cda45ff96445-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:80-85` | Le contexte de sécurité n'est authentifié que si validateToken réussit et si isSessionActive renvoie vrai pour le jti du token. | [#aea9c4e6ee386f14-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:106-108` | Le filtre ignore les requêtes dont le chemin commence par /api/auth. | [#fdd139bf8bd1a5f1-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:77-79` | Au démarrage, une paire RSA éphémère est générée si la clé privée configurée est vide ou blanche, sinon la paire est chargée depuis la configuration. | [#6769c7a7beb96ee0-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:308-316` | Si la vérification échoue avec la clé courante et que le jeton ne désigne pas de kid, la clé précédente est essayée. | [#a7bc18bee4ee1c08-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:329-346` | Un jeton vérifié par la clé précédente est refusé s'il n'a pas de jti, d'iat ou d'exp, ou si sa durée exp moins iat dépasse TOKEN_VALIDITY_MS. | [#a01b1edabe5a3e57-2] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionControllerTest.java:93-104` | Quand le cookie jwt et le header Authorization Bearer sont présents ensemble, le jti extrait du cookie est transmis à revokeOtherSessions. | [#923691090fc40de0-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionRevocationIntegrationTest.java:272-276` | Un refresh avec un jeton dont le jti est révoqué répond 401 avec le champ error valant unauthorized. | [#6a766398da9796d2-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtFilterTest.java:73-75` | Avec un cookie jwt vide, le SecurityContextHolder ne contient aucune Authentication. | [#d5bb78fb43ce00de-2] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:230-241` | Un jeton signé par la clé précédente dont la durée de vie dépasse TOKEN_VALIDITY_MS est refusé par IncorrectClaimException. | [#743f3d74522074df-1] |

## Validations {#t-validation}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:80-81` | Le filtre n'authentifie la requête que si la signature et l'expiration du jeton sont valides et si le jti du jeton est actif en session. | [#authorization/7592b341eaabca2a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:141-144` | La clé précédente identique à la clé courante est ignorée et ne sert pas à la vérification. | [#authorization/45a09dfc2fa60f7c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:280-283` | Un jeton null ou blanc est refusé avec une MalformedJwtException. | [#8c65c6d6ba12890e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:286-291` | Tout jeton dont l'algorithme d'en-tête n'est pas RS256 est refusé avec une UnsupportedJwtException. | [#f1306e305069dfd4-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:317-319` | Un jeton vérifié avec la clé précédente subit la contrainte de borne supplémentaire assertBoundedPreviousKeyToken. | [#authorization/ad43622d745c1d9e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:370` | Un kid absent des clés connues fait lever une SignatureException. | [#354c7d9d6d9e4ba3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:385-392` | validateToken renvoie vrai si le sujet correspond au nom d'utilisateur et si le jeton n'est pas expiré, et renvoie faux sur toute exception. | [#authorization/20744147a64efc6a-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:201-209` | Un jeton signé par la clé précédente sans claim jti est refusé avec MissingClaimException dont le message mentionne jti. | [#authorization/aa300c1d3f879b75-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:220-228` | Un jeton signé par la clé précédente sans claim iat est refusé avec MissingClaimException dont le message mentionne iat. | [#authorization/89924244597e60d2-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:230-241` | Un jeton signé par la clé précédente dont la durée de vie dépasse JwtService.TOKEN_VALIDITY_MS est refusé avec IncorrectClaimException. | [#authorization/90e951d5ccb9e4c0-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:300-310` | Une clé précédente de moins de 2048 bits fait échouer l'initialisation avec IllegalStateException, dont le message cite jwt.previous-public-key et 2048 sans reprendre la valeur. | [#authorization/c6230b4b8d33fca0-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:300-310` | Le test affirme qu'une clé publique précédente de 1024 bits fait échouer initKeyMaterial avec IllegalStateException, dont le message cite jwt.previous-public-key et 2048 sans reprendre la valeur de la clé, et sans cause. | [#6abc4f7da60d8587-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:312-324` | Une clé privée collée à la place de la clé précédente fait échouer l'initialisation avec IllegalStateException, sans reprendre la valeur. | [#authorization/587ab2d0fa63dd26-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:312-324` | Le test affirme qu'une clé privée PKCS#8 collée à la place de la clé publique précédente fait échouer le démarrage avec IllegalStateException, sans reprendre la valeur collée. | [#c8b1405ba801256b-1] |

## Contrôles de rôle {#t-role_check}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java:88-95` | Vérifie que la session ciblée appartient à userId, sinon lève SessionNotFoundException (anti-énumération) avant la révocation par id. | [#b02b89ecab5f6e75-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:82-83` | Les autorités de l'utilisateur chargé par UserDetailsService sont reprises telles quelles dans le jeton d'authentification du contexte. | [#authorization/5b34073031bd998e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:166` | Le chemin /actuator/health est accessible sans authentification. | [#ca4e294476944c3f-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:177` | Le point de publication JWKS (JwksController.JWKS_PATH) est accessible sans authentification. | [#ca4e294476944c3f-3] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:178` | Les chemins /api/auth/** sont accessibles sans authentification. | [#ca4e294476944c3f-4] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:179-187` | Commentaire : Les routes /api/products, /api/events, /api/users, /api/sessions, /api/me et /api/export exigent l'autorité ROLE_USER. | [#authorization/98b2cdbd7d200daa-4] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:188` | Commentaire : Toute autre requête exige une authentification. | [#ca4e294476944c3f-9] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:190-195` | Commentaire : Une requête non authentifiée reçoit un 401 et une requête refusée reçoit un 403, avec un corps JSON contenant une clé error. | [#4484e84ec6ec2278-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionControllerTest.java:107-116` | Si callerResolver.currentUser() est vide, DELETE /api/sessions/others répond 401 et sessionService n'est jamais appelé. | [#1f9ee4243fea0596-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionRevocationIntegrationTest.java:181-194` | Un utilisateur qui tente de supprimer la session d'un autre reçoit 404, et la session du propriétaire reste utilisable. | [#a91119d810dc7730-1] |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java:99-101` | Quand currentJti vaut null, le repository reçoit null comme exceptJti et révoque toutes les sessions du user, y compris la session appelante. | [#aadbb406fc45f69a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionController.java:100-103` | resolveToken traite un cookie jwt vide comme absent et bascule sur le Bearer, alors que JwtFilter.doFilterInternal ne bascule que si la valeur du cookie est null. | [#ff08c9e080d3cf26-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:78-79` | Selon le commentaire, un jeton révoqué laisse le contexte anonyme et SecurityConfig renvoie alors 401. | [#authorization/20661afcf565be41-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:150-152` | Le commentaire affirme que le profil prod refuse le mode éphémère, mais ce fichier ne contient aucun contrôle de profil. | [#006947cc53eba39f-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:205-216` | generateToken(String) émet un jeton sans claim jti, alors que la javadoc de generateToken(Authentication) affirme que chaque token émis en porte un. | [#18ac6a4eeb2d5d37-1] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/SessionServiceImplTest.java:3` | Ce test utilise les assertions JUnit, alors que EventCreationRequestContractTest utilise AssertJ, ce qui fait un écart entre les deux tests du lot. | [#backend-core/d468f061532819b7-1] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/SessionServiceImplTest.java:25-28` | La javadoc annonce une couverture de la rotation, mais aucun test de rotation ne figure dans ce fichier. | [#2731b3f667dbf6bb-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java:64-70` | Selon la javadoc, un 401 sur ce test signale que la whitelist de SecurityConfig a sauté, et l'assertion ne doit pas être modifiée. | [#e0b547f9c3a392c8-1] |

## Endpoints {#t-endpoint}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksController.java:25-26` | Javadoc : Selon la javadoc, SecurityConfig autorise ce chemin sans authentification (permitAll). | [#integrations/c219dcc0ad52c39c-1] |

## Méthodes de service {#t-service_method}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java:36-51` | Crée une session avec un id UUID aléatoire, lastActivity et createdAt à l'instant courant, revokedAt à null, puis la persiste via le repository. | [#015cc172ae17c133-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java:73-75` | Délègue au repository la liste des sessions actives du user. | [#8c3307ce437f84b4-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java:79-84` | Si le jti est null, ne fait rien. Sinon délègue la révocation par jti au repository. | [#2df1b0746c9671ed-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java:106-109` | Révoque toutes les sessions actives du user en passant null comme exceptJti et renvoie le nombre révoqué. | [#38af0486d696291c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:164-166` | Renvoie la clé publique de vérification encodée en SPKI Base64. | [#408e5a8d7f0de1b3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:242-247` | Renvoie null pour un jeton null, sinon le claim jti du jeton après vérification. | [#bf45aacd2052239c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:385-392` | Renvoie false pour toute exception, sinon vrai si le sujet correspond au username et que le jeton n'est pas expiré. | [#63afccc0b7927446-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:97` | Les mots de passe sont encodés avec un BCryptPasswordEncoder créé sans force explicite. | [#f86b818bdd5e682d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:101-107` | authenticationManager construit un DaoAuthenticationProvider avec le UserDetailsService et le PasswordEncoder, encapsulé dans un ProviderManager. | [#6f77a6fffc444044-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:246-248` | Commentaire : Le bean UserDetailsService est une instance de CustomUserDetailsService adossée au UserRepository. | [#7129008338cf280a-1] |

## Appels externes {#t-external_call}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend:services/sessionService.ts:14-17` | getActiveSessions appelle GET /sessions via apiClient et valide la réponse avec SessionListSchema.parse avant de la renvoyer. | [#495f2c265c65c644-1] |
| `frontend:services/sessionService.ts:19-21` | revokeSession appelle DELETE /sessions/{id} via apiClient avec l'identifiant fourni et ne renvoie rien. | [#0cb05e9daf90a1df-1] |
| `frontend:services/sessionService.ts:23-25` | revokeOtherSessions appelle DELETE /sessions/others via apiClient et ne renvoie rien. | [#5cb86769b9e92f35-1] |

## Requêtes de persistance {#t-persistence_query}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/SessionRepositoryJpaImpl.java:54-63` | findByJti exécute une JPQL qui sélectionne la session par jti, limitée à un résultat, et renvoie un Optional. | [#6307260e9bd7a1d7-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/SessionRepositoryJpaImpl.java:73-84` | findActiveByUserId sélectionne les sessions du user non révoquées et dont expiresAt est postérieur à maintenant. | [#7ea75b50e37269a6-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/SessionRepositoryJpaImpl.java:77` | Les sessions actives sont triées par lastActivity décroissant. | [#7ea75b50e37269a6-2] |

## Configuration {#t-config}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksController.java:42-64` | La réponse porte Cache-Control public avec max-age de 5 minutes, valeur de la constante CACHE_MAX_AGE. | [#integrations/5d81a492822fa1f4-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksController.java:43` | La durée de cache annoncée vaut 5 minutes. | [#d288e3edd411767d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/SessionRepositoryJpaImpl.java:19-22` | Javadoc : Selon la javadoc, la recherche par jti s'appuie sur l'index UNIQUE uq_sessions_jti (V10). | [#7d4ff89ae1dd9d77-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/DevCorsStartupLogger.java:25` | Le logger de démarrage CORS n'est actif qu'en profil dev hors profil e2e, déclaré par l'annotation @Profile. | [#backend-core/1dec19dbcf2e4e7e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:43` | La clé privée de signature se lit via @Value avec la propriété jwt.private-key, dont la valeur par défaut est vide, ce qui déclenche une paire RSA éphémère. | [#backend-core/891330b9b1514b8d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:52` | La clé publique précédente, utilisée pour la rotation, se lit via @Value avec la propriété jwt.previous-public-key et une valeur par défaut vide. | [#backend-core/4779a60e4f36c94a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:81` | La propriété app.cors.allowed-origins est lue par une expression de placeholder publique dont la valeur par défaut est http://localhost:3000. | [#backend-core/f6eff35f5e88fbf7-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:114` | La protection CSRF est désactivée sur la chaîne de filtres. | [#5c1b482224ff60aa-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:117` | L'en-tête X-Frame-Options est fixé à DENY. | [#5c1b482224ff60aa-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:126-127` | L'en-tête HSTS est émis sur toutes les requêtes avec une durée d'un an et les sous-domaines inclus. | [#5c1b482224ff60aa-3] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:149-159` | La Content-Security-Policy est définie directive par directive, avec frame-ancestors 'none' et object-src 'none'. | [#5c1b482224ff60aa-4] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:161` | La politique de session est STATELESS, aucune session HTTP n'est créée. | [#5c1b482224ff60aa-5] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:199-200` | Commentaire : rateLimitingFilter puis jwtFilter sont placés avant UsernamePasswordAuthenticationFilter dans la chaîne. | [#0b8854dd812e03a0-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:207` | Commentaire : userRateLimitingFilter est placé avant AuthorizationFilter, donc après l'authentification par jwtFilter. | [#0b8854dd812e03a0-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:219` | Commentaire : Les méthodes GET, POST, PATCH, PUT, DELETE et OPTIONS sont autorisées en CORS. | [#b59d39faaf63cbef-3] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:230` | Commentaire : Les en-têtes Set-Cookie et Retry-After sont exposés au navigateur en CORS. | [#b59d39faaf63cbef-2] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java:152-155` | Le test imbriqué WithPreviousKey enregistre une clé publique précédente générée en mémoire dans la propriété jwt.previous-public-key. | [#b2043481945dc6c0-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/KeyRotationSessionIntegrationTest.java:63-65` | La clé privée de la paire courante, encodée en Base64, est injectée dans la propriété jwt.private-key du contexte de test. | [#f2fa089e143b7c95-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/KeyRotationSessionIntegrationTest.java:66-67` | Seule la clé publique de l'ancienne paire est injectée dans la propriété jwt.previous-public-key. | [#f2fa089e143b7c95-2] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionRevocationIntegrationTest.java:55-57` | Commentaire : Selon le commentaire, la signature RS256 utilise une paire éphémère générée au boot, jwt.private-key étant vide en profil test. | [#c864fde175536f6f-1] |

## Changements de base {#t-db_change}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/SessionEntity.java:25` | L'entité JPA est mappée sur la table sessions. | [#8aa2c92b12bee978-1] |

## Conventions {#t-convention}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/JwkResponse.java:26-27` | Une projection JWK est un record Java dont les composants correspondent aux paramètres JSON de la clé publique. | [#backend-core/493cd604008288ec-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/JwksResponse.java:5-17` | Un DTO de sortie immuable de la couche application est écrit en record Java, documenté en Javadoc qui cite la RFC concernée. | [#backend-core/8870cb8fb2aa9b0e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/SessionResponse.java:11-13` | Javadoc : Un DTO de sortie n'expose jamais l'identifiant interne jti ni userId, seul l'id métier est renvoyé. | [#backend-core/795dadaac9fca189-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/SessionResponse.java:20-36` | Une projection de sortie peut être un record Java dont la méthode statique fromDomain reçoit en plus le contexte de la requête (currentJti) pour calculer le champ current. | [#backend-core/ebef872f478e286f-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/SessionMapper.java:12-41` | Un mapper de session de la couche application est annoté @Component et expose toDomain(entity) et toEntity(domain), chaque champ étant recopié un à un. | [#backend-core/4421b1e51c50d256-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionController.java:75-80` | revokeOtherSessions passe au service le jti extrait du token résolu (cookie puis Bearer), ou null si le token est absent. | [#integrations/0c4739f6d39c9521-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/SessionRepositoryJpaImpl.java:30-32` | L'implémentation JPA étend SimpleJpaRepository<SessionEntity, UUID> et implémente le port SessionRepository. | [#eec2d1f4aad5dd92-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/DevCorsStartupLogger.java:28` | Chaque classe déclare son logger SLF4J en constante private static final log, obtenu par LoggerFactory.getLogger avec la classe courante. | [#backend-core/e9ba893d85b464d8-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/DevCorsStartupLogger.java:32-34` | Les valeurs de configuration sont injectées par constructeur, avec @Value appliqué au paramètre et référence à une constante partagée de SecurityConfig. | [#backend-core/194e8d457b258769-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/DevCorsStartupLogger.java:37` | Un traitement de démarrage est une méthode void annotée @EventListener(ApplicationReadyEvent.class), déclenchée une fois l'application prête. | [#backend-core/bdf43df9f3adb6eb-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/DevCorsStartupLogger.java:39` | Le message de journalisation de démarrage préfixe la ligne par [BOOT dev] et passe la valeur à journaliser via un placeholder {}. | [#backend-core/bdf43df9f3adb6eb-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/SessionEntity.java:13-17` | Javadoc : Une table technique pilotée applicativement n'a ni @Version ni audit listener, et ses dates sont posées à la création ou par update ciblé. | [#backend-core/67d2218e4a53706e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/SessionEntity.java:29-31` | Commentaire : Un identifiant UUID assigné par l'application n'a pas de @GeneratedValue, comme dans PasswordResetTokenEntity. | [#backend-core/8709c8f2fd0a6b4e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:46-53` | Le filtre lit d'abord le jeton dans le cookie nommé jwt, en prenant le premier cookie de ce nom. | [#authorization/fef399d03b004ac4-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:55-60` | En l'absence de cookie jwt, le filtre lit le jeton dans l'en-tête Authorization au format Bearer. | [#authorization/fef399d03b004ac4-3] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:62-68` | Une requête sans jeton passe au filtre suivant en restant anonyme, et la trace de cette absence est journalisée au niveau debug. | [#authorization/fef399d03b004ac4-4] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:73` | Le filtre ne tente pas d'authentifier la requête si le contexte de sécurité porte déjà une authentification. | [#authorization/899c7ea5383e6ca6-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:92-96` | Une JwtException est journalisée au niveau debug et la requête reste anonyme, la suite de la chaîne étant appelée. | [#authorization/20661afcf565be41-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java:97-99` | Toute autre exception est journalisée au niveau error et la requête reste anonyme. | [#authorization/fef399d03b004ac4-5] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:29-32` | Un service JWT est annoté @Service et déclare son logger SLF4J comme constante statique nommée log, initialisée avec LoggerFactory.getLogger de la classe. | [#backend-core/bed04d0dbf37c4c9-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:34-36` | La durée de vie des jetons se déclare comme constante publique statique long exprimée en millisecondes, réutilisée par l'expiration et la vérification. | [#backend-core/ba79c292ff5ef085-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:75-76` | La validation de configuration se fait au démarrage dans une méthode annotée @PostConstruct, qui échoue en fail-fast, et les messages d'erreur ne reprennent ni la valeur configurée ni le message de l'exception sous-jacente. | [#backend-core/3372992d7afb3aab-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:110-119` | Les exceptions de configuration sont relancées sous forme d'IllegalStateException dont le message décrit le format attendu sans journaliser la valeur sensible. | [#backend-core/1e299e939b17e348-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:186-189` | Le JWKS publié contient toujours la clé courante en première position, suivie de la clé précédente si elle est chargée. | [#authorization/39ba5523b8433591-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:214` | Les jetons se signent avec l'algorithme RS256 passé explicitement à signWith, et la vérification fige aussi cet algorithme. | [#backend-core/0e3f907dd14ff23f-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:224-228` | Le constructeur de jeton qui reçoit un Authentication ajoute un identifiant jti unique généré par UUID.randomUUID, utilisé pour la révocation par session. | [#backend-core/0e3f907dd14ff23f-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:281-283` | La lecture des claims passe par un point d'entrée unique qui refuse un jeton nul ou blanc en levant MalformedJwtException, sous-type de JwtException que les appelants traitent déjà. | [#backend-core/d4b7e95551c98baf-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:385-392` | La validation booléenne d'un jeton capture toute Exception et renvoie false, sans propager l'erreur à l'appelant. | [#backend-core/b8bb9c95308ea011-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:41-44` | La classe SecurityConfig active @EnableWebSecurity et @EnableMethodSecurity, la sécurité des méthodes étant donc activée en plus de celle des requêtes HTTP. | [#authorization/6118b2628faba525-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:41-43` | La classe SecurityConfig active la sécurité web et la sécurité par méthode via des annotations. | [#9d5ef4fdac7f544b-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:74` | Javadoc : La constante ALLOWED_ORIGINS_EXPRESSION est la seule déclaration de l'expression d'origines CORS, réutilisée par @Value dans SecurityConfig et dans DevCorsStartupLogger. | [#backend-core/64ad286ed4c63f09-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:85` | JwtFilter est injecté avec @Lazy dans le constructeur de SecurityConfig. | [#9d5ef4fdac7f544b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:216-220` | Commentaire : La configuration CORS autorise les credentials, limite les méthodes HTTP et autorise les en-têtes Authorization, Content-Type et Cookie. | [#authorization/0364890f33983479-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:266-272` | writeJsonError écrit directement dans la réponse un corps JSON à la clé error, sérialisé par un ObjectMapper dédié. | [#4484e84ec6ec2278-3] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java:52-62` | Un test d'intégration web étend AbstractPostgresIntegrationTest, est annoté @SpringBootTest et @AutoConfigureMockMvc, et reçoit MockMvc et JwtService par @Autowired sur champs. | [#backend-core/6e374741eeb59c25-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java:56` | Les tests lisent le JSON de réponse avec une instance statique de tools.jackson.databind.ObjectMapper. | [#backend-core/14cf77e4ac1639bd-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/KeyRotationSessionIntegrationTest.java:92-95` | nextIp attribue une adresse distincte par appel dans le sous-réseau 10.89 pour éviter les collisions de bucket rate-limit. | [#a3bde9d2136d7a50-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/KeyRotationSessionIntegrationTest.java:99-107` | Les méthodes annotées @BeforeEach et @AfterEach vident le SecurityContextHolder avant et après chaque test. | [#302a4289ddd76da3-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/KeyRotationSessionIntegrationTest.java:120-132` | seedUser persiste un UserEntity dans une TransactionTemplate dédiée, avec le rôle ROLE_USER, puis renvoie l'entité. | [#94d902f8990b0033-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionControllerTest.java:51-55` | setUp construit SessionController en standaloneSetup avec des mocks de SessionService, CallerResolver et JwtService, sans chaîne Spring Security. | [#67d6ad21188825d9-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionRevocationIntegrationTest.java:58-60` | La classe de test porte @SpringBootTest et @AutoConfigureMockMvc et étend AbstractPostgresIntegrationTest, ce qui parcourt la chaîne Spring Security réelle. | [#b0e56d0b364d78e8-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionRevocationIntegrationTest.java:81-89` | nextIp attribue une adresse distincte dans le sous-réseau 10.73 à chaque appel, pour éviter les collisions de bucket rate-limit. | [#8150d865c8787387-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionRevocationIntegrationTest.java:113-127` | seedUser persiste un UserEntity dans une TransactionTemplate dédiée, id laissé à @GeneratedValue, et renvoie le username. | [#9030bb5aa5cc6432-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtFilterTest.java:26-32` | Javadoc : Selon la javadoc, la garde de JwtService.extractUsername convertit un jeton vide ou blanc en MalformedJwtException, garde partagée par JwtFilter. | [#authorization/46c1b01c60cf4cac-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtFilterTest.java:45-52` | setUp construit JwtFilter avec des mocks Mockito de JwtService, UserDetailsService et SessionService. | [#989f098b1f146e63-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:41-46` | Javadoc : Selon la javadoc, la classe couvre la sélection de la clé par kid, les bornes des jetons de la clé précédente, les garde-fous de chargement et le WARN de rotation, avec des tests purs sans contexte Spring. | [#authorization/2b91b1ee89246d6d-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:44` | Javadoc : Selon la javadoc, la classe de test est pure, sans contexte Spring, et génère ses paires de clés en mémoire. | [#5588640726042d30-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java:89-95` | L'helper service crée un JwtService, injecte la clé privée courante et la clé publique précédente par ReflectionTestUtils, puis appelle initKeyMaterial. | [#f7b8083e42524443-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/StatelessSessionGuardTest.java:36-38` | La classe étend AbstractPostgresIntegrationTest et s'exécute avec @SpringBootTest et @AutoConfigureMockMvc, sur la vraie chaîne de filtres Spring Security. | [#a3deef6d8aacba54-1] |
| `frontend:services/sessionService.ts:1-2` | Le service importe le client HTTP partagé apiClient et le schéma Zod SessionListSchema depuis @/types/settings. | [#e5ce23eecd9f55dc-1] |
| `frontend:services/sessionService.ts:14-17` | Les services de liste appellent apiClient.get avec un chemin relatif puis valident la réponse avec un schéma Zod de liste (SessionListSchema.parse). | [#frontend-core/0135de84623de5bb-1] |
