import { defineConfig, devices } from '@playwright/test'

/**
 * Config Playwright E2E. Les specs vivent dans `e2e/` (28 fichiers `*.spec.ts`
 * au S65, ~240 tests). `webServer` démarre Next en local (réutilise un serveur
 * déjà lancé en dev).
 *
 * #470 — `npm run test:e2e` (frontend/package.json) ne porte PLUS
 * `--pass-with-no-tests` depuis le S65. À l'origine (#29, dépôt sans aucun
 * spec) le flag évitait un exit non-zéro sur suite vide légitime. Ce cas n'a
 * plus cours : la suite n'est jamais vide aujourd'hui, et le flag masquait un
 * vrai risque — un filtre de sélection qui ne matcherait aucun test laisserait
 * la passe 1 CI (.github/workflows/ci.yml) VERTE sans avoir rien exécuté. Sans
 * le flag, une suite vide fait échouer Playwright (comportement voulu).
 */
const PORT = 3000
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${PORT}`

/**
 * #427 — ÉCHEC IMMÉDIAT quand le `webServer` local n'a pas ses variables.
 *
 * LE DÉFAUT CORRIGÉ. `webServer` lance `npm run dev` en héritant simplement de
 * l'environnement du process Playwright. Si `E2E_API_PROXY_TARGET` ou
 * `NEXT_PUBLIC_API_URL` y manque, Next démarre SANS le rewrite `/api/*` : le
 * `POST /api/auth/register` du projet `setup` part en **404**, et le message qui
 * remonte oriente vers le rate-limit, le CORS ou un 409 — trois conclusions
 * fausses. Ce piège a fait dérailler les sprints **47, 56 et 57**
 * ([[PIT-S56-005]], [[PIT-S62-012]], [[PIT-S57-003]]) et coûtait ~40 s avant de
 * produire un symptôme trompeur. On échoue donc en < 1 s, avec la marche à suivre.
 *
 * POURQUOI PAS UN BLOC `env` DANS `webServer` (piste principale de l'issue,
 * ÉCARTÉE). Poser les variables ici les rendrait INVENTÉES : `E2E_API_PROXY_TARGET`
 * dépend du port réel du backend du poste (8080 en local nu, 8086 pour le
 * conteneur e2e frère — [[PIT-S56-004]]), et une mauvaise valeur redonne
 * exactement le 404 qu'on prétend supprimer, en plus silencieux puisque la
 * variable semblerait posée. [[PIT-S55-001]] : un défaut non vide défait le
 * garde-fou qu'il documente. On exige donc une valeur explicite du lanceur.
 * (Pour un `next build` la question ne se pose même pas : les rewrites sont
 * sérialisées dans `routes-manifest.json` AU BUILD — [[PIT-S58-003]].)
 *
 * PORTÉE. Ce garde-fou ne s'arme QUE sur le chemin où Playwright démarre Next
 * lui-même, c.-à-d. `PLAYWRIGHT_BASE_URL` absente. En CI depuis #462, cette
 * variable est posée par `ci.yml` et `webServer` vaut `undefined` : aucun effet.
 *
 * CE QU'IL N'ATTRAPE PAS : une valeur PRÉSENTE mais FAUSSE (mauvais port backend,
 * backend éteint). Seul l'oracle réseau tranche —
 * `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/api/auth/me`
 * doit rendre **401** ; un **404** signifie que le proxy n'est pas en place.
 */
const WEBSERVER_REQUIRED_ENV = ['NEXT_PUBLIC_API_URL', 'E2E_API_PROXY_TARGET'] as const

function assertWebServerEnv(): void {
  // Une variable EXPORTÉE VIDE (`E2E_API_PROXY_TARGET=`) est traitée comme
  // absente : elle ne produit aucun rewrite, seulement l'illusion d'être posée
  // ([[PIT-S55-001]]).
  const missing = WEBSERVER_REQUIRED_ENV.filter((name) => (process.env[name] ?? '') === '')
  if (missing.length === 0) return

  throw new Error(
    [
      `E2E — variable(s) manquante(s) pour le serveur Next que Playwright va démarrer : ${missing.join(', ')}.`,
      '',
      'Sans elles, `next dev` ne pose PAS le rewrite `/api/*` : le POST /api/auth/register du projet',
      '`setup` part en 404, et le diagnostic accuse ensuite le rate-limit, le CORS ou un 409 — trois',
      'conclusions fausses qui ont coûté les sprints 47, 56 et 57.',
      '',
      'DEUX FAÇONS DE REPARTIR (remplacer 8080 par le port RÉEL du backend) :',
      '',
      '  1) Laisser Playwright démarrer Next — ce chemin (`webServer` ci-dessous) :',
      '       cd frontend && NEXT_PUBLIC_API_URL=/api \\',
      '         E2E_API_PROXY_TARGET=http://localhost:8080 npm run test:e2e',
      '     ⚠ passe par `npm run dev`, donc `next dev` = Turbopack (défaut de Next 16). En WORKTREE (plusieurs',
      '       lockfiles), turbopack infère un mauvais workspace root : toutes les pages',
      '       rendent 500 et AUCUNE spec ne tourne (PIT-S61-007). Dans ce cas, prendre 2).',
      '',
      "  2) Viser un serveur DÉJÀ lancé (Playwright n'en démarre alors aucun) :",
      '       NEXT_PUBLIC_API_URL=/api E2E_API_PROXY_TARGET=http://localhost:8080 \\',
      '         npx next dev --webpack -p 3000   # webpack — la recette diffère de 1) EXPRÈS :',
      '                                          # Turbopack est le défaut de `next dev` depuis Next 16.',
      '       PLAYWRIGHT_BASE_URL=http://localhost:3000 npx playwright test',
      '',
      'ORACLE AVANT TOUTE AUTRE HYPOTHÈSE — 401 = proxy OK, 404 = proxy absent :',
      `       curl -s -o /dev/null -w '%{http_code}\\n' ${baseURL}/api/auth/me`,
    ].join('\n'),
  )
}

export default defineConfig({
  testDir: './e2e',
  // Purge `.auth/accounts.json` d'un run précédent avant le projet `setup`
  // (identités partagées setup <-> specs régénérées à chaque run). Cf. e2e/global-setup.ts.
  globalSetup: './e2e/global-setup.ts',
  // Libère le verrou de run posé par le globalSetup (un seul run Playwright à la
  // fois par worktree — `e2e/.auth/` est partagé). Cf. e2e/support/run-lock.ts.
  globalTeardown: './e2e/global-teardown.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // #469 — POURQUOI le parallélisme local est ROUVERT à 2 (il valait 1 depuis #465).
  //
  // HISTORIQUE EN DEUX TEMPS, à ne pas relire à l'envers.
  //
  // 1) #465 (S64) a borné les workers à 1 en LOCAL pour un motif de CHARGE.
  //    `docs/memory/audits/sprint-63-test-coverage.md` documente un run local complet
  //    à 168 passed / 62 failed dont la TOTALITÉ des échecs porte
  //    `NS_ERROR_CONNECTION_REFUSED` / `ECONNREFUSED ::1:3000` — le `next dev` local
  //    était mort en cours de run. Un SEUL serveur sert TOUS les workers, et
  //    `undefined` laissait Playwright en prendre la moitié des cœurs (5 sur 10).
  //    ⚠ LA CAUSE RACINE DE CETTE MORT N'EST TOUJOURS PAS CONNUE (fuite mémoire ?
  //    plafond de descripteurs ?) : elle n'a jamais été cherchée, ni au S64 ni ici.
  //    La borne reste un PLAFOND, pas une explication. Si le serveur remeurt parce
  //    que la suite a grossi, c'est la cause racine qu'il faut ouvrir — PAS cette
  //    valeur qu'il faut rebaisser une fois de plus en silence.
  //
  // 2) #465 n'est cependant PAS descendu de 2 à 1 pour la charge : à 2 workers,
  //    « 0 ECONNREFUSED » était DÉJÀ atteint. Il est descendu à 1 parce que 4 des
  //    5 échecs restants étaient [[PIT-S47-004]] — une course d'IDENTITÉS E2E, sans
  //    aucun rapport avec la charge. #469 corrige cette course à la source
  //    (`e2e/support/accounts.ts` : graine unique `E2E_RUN_ID` posée par le
  //    `globalSetup` AVANT le fork des workers + résolution paresseuse des
  //    identités), ce qui rend 2 de nouveau tenable. La borne de charge, elle,
  //    reste en vigueur : on ne remonte PAS au-delà de 2, seule valeur > 1 pour
  //    laquelle « 0 ECONNREFUSED » a été MESURÉ.
  //
  // ÉTAT DE LA VALIDATION #469 — À LIRE AVANT DE CROIRE CETTE VALEUR.
  //
  // Le mécanisme d'identités est corrigé et PROUVÉ : sur un run instrumenté, les 4
  // process workers (4 `pid` distincts) portent tous la MÊME graine
  // (`[e2e] identités — worker N (pid …) : E2E_RUN_ID=…`), et les specs `settings-*`
  // passent. Ce que la valeur 2 attend encore, c'est la preuve exigée par l'issue :
  // DEUX runs complets CONSÉCUTIFS verts sur les 4 specs `settings-*`.
  //
  // Mesures disponibles à ce jour (suite complète, 240 tests, serveur dev externe,
  // backend conteneur `:8086`) :
  //
  //   run 1 -> 231 passed / 1 failed / 8 skipped en 7 min 04 — `settings-*` VERTES,
  //            l'unique échec est `timeline-mobile.spec.ts:366` (hors périmètre)
  //   run 2 -> 227 passed / 5 failed / 8 skipped en 7 min 38 — `settings-*` ROUGES
  //
  // ⚠ LE RUN 2 A ÉTÉ INVALIDÉ, ET LA RAISON EST INSTRUCTIVE. Il portait la signature
  // `Expected sh7100651484725 / Received sh7238353220892`, soit MOT POUR MOT
  // [[PIT-S47-004]]. Ce n'en est pourtant pas : les DEUX valeurs sont des graines de
  // `globalSetup` complètes, appartenant à DEUX runs Playwright qui tournaient EN
  // MÊME TEMPS dans ce worktree — et aucun des deux garde-fous d'`accounts.ts` (graine
  // absente, identités divergentes) n'a levé, ce qu'une graine non propagée aurait
  // déclenché. Deux runs simultanés partagent `e2e/.auth/` : identités ET cookies
  // `storageState`. Le second run réauthentifie les specs du premier sur SES comptes.
  // D'où le verrou de run (`e2e/support/run-lock.ts`) qui refuse désormais le second.
  //
  // ✅ REJOUÉ ET ACQUIS (lead, S65, machine au repos, verrou de run actif). Les 2 runs
  // complets CONSÉCUTIFS exigés par #469 :
  //     run 1 — 232 passed / 0 failed / 8 skipped en 3 min 59
  //     run 2 — 232 passed / 0 failed / 8 skipped en 3 min 11
  // Un vérificateur a été ajouté à la mesure : le log de chaque run ne contient qu'UN
  // bloc `Running N tests using M workers`, ce qui atteste qu'aucune campagne
  // concurrente ne l'a pollué — c'est précisément le contrôle qui manquait au run
  // invalidé ci-dessus. Les 4 specs `settings-*` sont vertes sur les DEUX runs.
  // Repère : 9 min 0 à `workers: 1` (S64) → 3-4 min ici.
  //
  // ⚠ ACQUIS EN LOCAL SEULEMENT AU S65. La CI est restée à 1 jusqu'au S80 — c'est
  // #476 ci-dessous qui l'a mesurée, et qui l'a fait passer à 2.
  //
  // ⚠ CORRECTION #475 — L'ARGUMENT QUI FIGURAIT ICI ÉTAIT FAUX. Ce paragraphe
  // justifiait `workers: 1` en CI par « le budget `register` de la suite est DÉJÀ au
  // plafond (5 par run vs 5/min/IP) ». À l'époque le filtre était de toute façon
  // désarmé en E2E (`RATE_LIMIT_ENABLED=false`).
  //
  // ⚠ MISE À JOUR #547 — le filtre est désormais ARMÉ pendant les runs E2E. Le nombre
  // de workers reste SANS effet sur le budget : les seaux sont par IP et par minute,
  // et toute la suite compte sur UNE IP (le serveur Next) quel que soit le
  // parallélisme ; `workers` déplace les émissions dans le temps, il ne les multiplie
  // pas. Ce qui compte, ce sont les TOTAUX des deux passes CI, retries compris :
  // register 12 / 20 (pire cas), login 12 / 20, reset-password 4 / 12, contre des
  // plafonds e2e de 30 / 30 / 15 (application-e2e.properties). Recompté depuis les
  // sources par `src/__tests__/e2e-rate-limit-budget.test.ts`. Le 20 de register EXCLUT
  // les ré-émissions du setup sur 5xx / absence de réponse (borne 36 en les comptant) :
  // un 429 register sur un backend instable est un symptôme, pas un défaut de budget.
  // Le rate-limit n'est donc PAS une raison de rester à 1 worker en CI.
  //
  // Restait alors une SEULE inconnue, et c'est elle qui motivait la valeur 1 en CI :
  // la borne de CHARGE héritée de #465 (mort du serveur Next sous parallélisme, cause
  // racine jamais cherchée) n'avait été mesurée qu'en LOCAL. Rien ne démontrait que
  // 2 workers tiendraient sur un runner GitHub.
  //
  // ═══ #476 (S80) — CETTE INCONNUE EST MAINTENANT MESURÉE. LA CI PASSE À 2. ═══
  //
  // Protocole : PR jetable #554 (un seul fichier, une seule ligne : ce `workers`),
  // fermée depuis. La CI ne se déclenche que sur `pull_request` — un push de branche
  // ne lance rien, la PR jetable était donc le seul moyen d'obtenir la mesure.
  //
  // ⚠ LA BASELINE DU LEAD NE POUVAIT PAS SERVIR SEULE. Ses 3 runs `workers: 1`
  // (8 min 16 / 9 min 26 / 9 min 44) ont été pris sur `dev`, donc SANS #472 (S80,
  // sonde de pixels ramenée de 18 captures à 1). Les comparer au flip aurait mesuré
  // DEUX changements et crédité le parallélisme d'un gain peut-être dû à #472. D'où
  // une 3e PR jetable de CONTRÔLE (#555, diff VIDE vs la branche de sprint) qui isole
  // le confondant. Elle rend 8 min 19 — DANS la plage de la baseline : #472 n'a aucun
  // effet mesurable sur la durée du job. Le delta ci-dessous est donc bien le
  // parallélisme SEUL.
  //
  //   run                      | workers | job `e2e` | passe 1 (319 tests) | passe 2
  //   34059902914 (contrôle)   |    1    |  8 min 19 | 310 ✓ / 9 skip 5,5m | 13 ✓ 6,8s
  //   34059829246 tentative 1  |    2    |  5 min 47 | 310 ✓ / 9 skip 3,3m | 13 ✓ 5,9s
  //   34059829246 tentative 2  |    2    |  5 min 52 | 310 ✓ / 9 skip 3,4m | 13 ✓ 6,3s
  //
  //   → −2 min 30 sur le job (−30 %), −40 % sur la suite elle-même. Le reste du job
  //     (build backend, `npm ci`, `next build`, install des navigateurs) est
  //     incompressible par `workers` et explique l'écart entre les deux pourcentages.
  //
  // TROIS VÉRIFICATIONS SANS LESQUELLES CES VERTS NE VAUDRAIENT RIEN :
  //  1. `0 ECONNREFUSED` / `0 NS_ERROR_CONNECTION_REFUSED` sur les 3 runs. C'est LA
  //     signature de la mort du serveur de #465 : la borne de charge TIENT en CI.
  //  2. Le compte de tests est IDENTIQUE aux 3 runs (319 + 13 lancés, 310 + 13 passés,
  //     9 skipped). Un job vert dont le projet `setup` a échoué afficherait « N did not
  //     run » AVEC un exit 0 ([[PIT-S77-020]]) : ici la suite a bien tout joué.
  //  3. ZÉRO test `flaky` sur les 3 runs — donc aucun vert acheté par `retries: 2`.
  //     Sans ce contrôle, une instabilité de charge serait passée pour un succès.
  //
  // CE QUE CETTE MESURE NE DIT PAS. 2 runs consécutifs, c'est ce qu'exigeait #476 ;
  // ce n'est PAS une preuve de stabilité dans la durée, et la mort de serveur de #465
  // était intermittente. Si `ECONNREFUSED` réapparaît en CI, c'est la CAUSE RACINE
  // qu'il faut enfin ouvrir — PAS cette valeur qu'il faut rebaisser une fois de plus
  // en silence. Le mode d'échec LOCAL (compilation à la demande de `next dev`, #472)
  // n'existe pas ici : la CI sert un `next build` de production depuis #462.
  //
  // La borne de charge héritée de #465 reste par ailleurs en vigueur : on ne monte pas
  // au-delà de 2, seule valeur > 1 pour laquelle « 0 ECONNREFUSED » a été mesuré —
  // en local (#469) comme en CI (#476).
  workers: 2,
  // #461 — POURQUOI un reporter COMPOSITE en CI, et pas `github` seul.
  // Le reporter `github` n'écrit RIEN sur disque : il se contente de poster des
  // annotations dans l'interface Actions. `playwright-report/` restait donc vide
  // ou absent, et l'artefact uploadé par ci.yml était inexploitable — deux agents
  // du Sprint 63 ont conclu « indéterminé » sur un échec faute de contexte.
  // On garde donc `github` (annotations inline sur la PR) et on lui ADJOINT `html`,
  // qui écrit le rapport consultable dans `playwright-report/`. Depuis #686 il n'y a
  // plus de trace en CI (`trace: 'off'`, plus bas) : `test-results/` ne reçoit que les
  // captures d'écran d'échec, et ci.yml uploade LES DEUX dossiers en excluant les
  // archives `.zip` par précaution.
  // `open: 'never'` interdit toute tentative d'ouverture de navigateur sur le runner.
  // Le reporter local reste `list` — inchangé.
  // ⚠ Le typage ne protège RIEN ici : `ReporterDescription` accepte `[string, any]`
  // (reporters tiers), donc `['html', { open: 'jamais' }]` compile aussi — vérifié
  // par contrôle négatif au S64. Seul un run réel atteste ce bloc.
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  // #294 / correctif de revue S77 — LA TOLÉRANCE DU DIFF VISUEL N'EST PLUS ICI.
  //
  // Elle a été posée au S77 au niveau RACINE de ce fichier (`expect.toHaveScreenshot`),
  // ce qui en faisait le DÉFAUT DU DÉPÔT pour toute comparaison visuelle à venir. Or
  // elle a été calibrée sur deux surfaces précises et sur elles seules : le hero de la
  // landing (1280 x 747) et les cartes d'authentification — du texte sur fond plat. La
  // faire hériter en silence par une future spec (un graphe, une photo, une timeline
  // animée) serait une décision globale prise pour un besoin local, et personne ne la
  // relirait puisqu'elle s'appliquerait sans être écrite.
  //
  // Elle vit donc désormais AU POINT D'APPEL, dans la seule spec qui la demande :
  // `e2e/sprint-77-theme-visual.spec.ts`, constante `VISUAL_TOLERANCE`, accompagnée du
  // sweep de calibration qui la justifie et de ce qu'elle ne voit plus.
  //
  // DEUX PISTES PROPOSÉES EN REVUE, TOUTES DEUX ÉCARTÉES, ET POURQUOI :
  //  • Un PROJET Playwright dédié. Le gabarit de nom des références porte
  //    `{projectName}` : les 10 PNG committés se nomment `…-chromium-linux.png`. Un
  //    projet `visual` les renommerait donc TOUTES, et un simple déplacement de
  //    tolérance imposerait de les régénérer en conteneur.
  //  • `test.use({ expect: … })`. `expect` n'est déclaré que sur `TestConfig` et
  //    `TestProject` dans les types Playwright 1.61 (`playwright/types/test.d.ts`,
  //    L1127 et L180) — pas sur `TestOptions`, donc pas dans `test.use()`.
  //
  // Une prochaine spec de diff visuel pose SA tolérance, mesurée sur SA surface. Ne pas
  // remettre de clé `expect` globale ici sans cette mesure : elle vaudrait pour tout le
  // dépôt sans avoir été calibrée pour rien.
  use: {
    baseURL,
    // #686 — pas de trace en CI : elle embarque cookies de session et mots de passe de
    // test. En CI, les captures d'écran ne sont gardées qu'en cas d'échec. En local,
    // pas de capture et trace inchangée.
    trace: process.env.CI ? 'off' : 'on-first-retry',
    screenshot: process.env.CI ? 'only-on-failure' : 'off',
  },
  projects: [
    // Projet `setup` : provisionne UNE fois les comptes E2E fixes (register+login)
    // et sauvegarde leur storageState. Borne le budget rate-limit (filtre ARMÉ en
    // E2E depuis #547) : les specs réutilisent ces cookies via
    // `test.use({ storageState })` au lieu de register+login par test. Ne se rejoue
    // PAS sur retry de test. Cf. e2e/auth.setup.ts.
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      // N'exécute les specs qu'après provisioning des comptes.
      dependencies: ['setup'],
    },
    // Projet `firefox` VOLONTAIREMENT RESTREINT (#414, Sprint 62).
    //
    // POURQUOI il existe : #414 devait « rejouer la sonde sur Firefox 151 » et
    // « ne pas régresser sur WebKit », alors que ce fichier ne déclarait que
    // `setup` et `chromium` — le critère d'acceptation était INEXÉCUTABLE.
    //
    // POURQUOI il est restreint par `testMatch` à une seule spec : les 174 E2E
    // existantes n'ont JAMAIS tourné sur Gecko. Les exposer d'un coup à un
    // moteur jamais exercé transforme le sprint en chasse aux faux positifs
    // (sélecteurs, timings d'animation, `scrollIntoView`), pour un bénéfice nul
    // sur l'issue traitée. On ouvre donc le moteur là où la question se pose —
    // le rendu du focus d'un `Select` Radix — et nulle part ailleurs.
    //
    // Élargir ce `testMatch` est une DÉCISION DE SPRINT, pas un détail : chaque
    // spec ajoutée ici doit avoir été jouée verte sur Gecko au préalable.
    //
    // WebKit reste HORS PÉRIMÈTRE (#414) : non ajouté, donc non vérifié.
    {
      name: 'firefox',
      testMatch: /sprint-62-select-focus-indicator\.spec\.ts/,
      use: { ...devices['Desktop Firefox'] },
      // Même dépendance que `chromium` : les comptes E2E sont provisionnés une
      // fois (budget rate-limit, cf. projet `setup` ci-dessus) et leur
      // `storageState` est réutilisé tel quel — le cookie JWT n'est pas lié au
      // moteur.
      dependencies: ['setup'],
    },
    // #547 — PREUVE D'ARMEMENT du rate-limit sur le chemin réseau réel (proxy Next).
    //
    // Elle VIDE le seau `POST /api/auth/refresh`, partagé par toute la suite (une seule
    // IP derrière le proxy). D'où un projet DÉDIÉ qui dépend de `chromium` ET `firefox` :
    // il ne démarre qu'une fois toutes les specs terminées, jamais en concurrence avec
    // elles. Aucune spec ne consomme ce créneau (vérifié par
    // `src/__tests__/e2e-rate-limit-budget.test.ts`). Le suffixe `.proof.ts` le tient
    // hors du `testMatch` par défaut de `chromium` et hors du filtre de la passe 2 CI.
    // ⚠ Si une spec dont il dépend échoue, il ne tourne pas (« did not run ») : le
    // jouer seul avec `--project=rate-limit-armed --no-deps` (détail dans le fichier).
    {
      name: 'rate-limit-armed',
      testMatch: /rate-limit-armed\.proof\.ts/,
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['chromium', 'firefox'],
    },
  ],
  // #472 (Sprint 80) — CE QUE LE SERVEUR LOCAL COÛTE À LA SUITE, ET POURQUOI LA CI
  // N'EN PAIE RIEN. À LIRE AVANT D'ACCUSER UNE SPEC D'ÊTRE « FLAKY ».
  //
  // La recette locale (les DEUX branches ci-dessous) sert le front par `next dev`,
  // qui COMPILE chaque route App Router à la demande et l'ÉVINCE après inactivité.
  // Sur 5 runs complets du S80, le log du serveur donne des compilations de 6,5 s
  // (`/[locale]/products/[productId]`), 8,3 s puis 17,8 s (`/[locale]/settings`),
  // 9,7 s (`/[locale]/reset-password`) — et une route déjà compilée peut être
  // RE-compilée plus tard dans le MÊME run, l'éviction étant fondée sur le temps.
  //
  // Le budget par défaut d'un `expect` Playwright est de 5 s. Une compilation de
  // 6 à 18 s le dépasse donc systématiquement, et elle frappe DEUX victimes à la
  // fois : le test qui demande la route, et le test du worker VOISIN, dont les
  // chunks clients font la queue derrière la même compilation sérielle. C'est ce
  // qui produit, run après run, un ou deux rouges DIFFERENTS avec toujours la même
  // signature — `toBeVisible` « element(s) not found » ou `toHaveURL` inchangée,
  // expirés à 5 s. Membres observés au S80 : `products.spec.ts` (2 tests),
  // `golden-path.spec.ts`, `timeline.spec.ts`, et
  // `sprint-62-select-focus-indicator.spec.ts` sur le projet `firefox`.
  //
  // ⚠ CE N'EST PAS UN DÉFAUT DES SPECS, ET CE N'EST PAS UN DÉFAUT DE LA CI. #462 a
  // retiré `next dev` du job `e2e` POUR CETTE RAISON EXACTE, écrite dans
  // `.github/workflows/ci.yml` : la CI joue deux `next start` sur un build de
  // production, où aucune compilation à la demande n'existe. Le mode de panne est
  // donc STRICTEMENT LOCAL.
  //
  // CE QU'IL NE FAUT PAS EN FAIRE : relever le timeout d'`expect`, ajouter un
  // `retries` local ou un `test.slow()`. Cela achèterait du vert local avec du
  // budget de test, et le local perdrait le signal que la CI, elle, garde. La
  // parade propre — précharger les routes, ou desserrer l'éviction de `next dev`
  // pour la recette e2e — touche la configuration du serveur, pas ce fichier, et
  // n'a PAS été faite par #472, elle l'est par #558 (DEC-S80-002) : éviction desserrée
  // ci-dessous, préchauffage de la fiche produit dans `e2e/support/dev-warmup.ts`.
  //
  // webServer demarre uniquement si on n'utilise pas un baseURL externe.
  // #427 — `assertWebServerEnv()` s'execute AVANT la construction de l'objet :
  // sur ce chemin (et sur lui seul), l'absence de `NEXT_PUBLIC_API_URL` /
  // `E2E_API_PROXY_TARGET` fait echouer le chargement de la config en < 1 s au
  // lieu d'un 404 silencieux 40 s plus tard.
  // ⚠ En CI depuis #462, `PLAYWRIGHT_BASE_URL` est TOUJOURS posee (deux
  // `next start` de production, un par mode d'authentification) : cette branche
  // est devenue exclusivement LOCALE. C'est precisement pourquoi #427 n'est pas
  // caduque — le defaut qu'elle corrige survit entier sur le poste de dev.
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : (assertWebServerEnv(),
      {
        command: 'npm run dev',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        // #558 / DEC-S80-002 — desserre l'éviction de `next dev` (cf. next.config.mjs) :
        // posé ICI seulement, branche locale, jamais en CI ni dans les images. Playwright
        // fusionne cet `env` à `process.env` : les variables exigées plus haut restent celles du lanceur.
        // Limites : un serveur déjà ouvert et réutilisé (`reuseExistingServer`) ne reçoit pas ce
        // drapeau, et `PLAYWRIGHT_BASE_URL` vers un serveur local désactive le préchauffage.
        env: { E2E_LOCAL_DEV_CACHE: '1' },
      }),
})
