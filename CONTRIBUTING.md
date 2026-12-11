# Contribuer à MyTimeline

Ce guide explique comment proposer une modification : le format des commits, la place du code dans le backend, les tests à lancer et le parcours d'une contribution. Pour installer et lancer le projet, voir le [README](README.md).

## Convention de commit

Chaque message commence par un gitmoji, suivi du type conventionnel et d'un scope entre parenthèses, puis d'un sujet en français à l'indicatif ou à la forme nominale.

```
:gitmoji: type(scope): sujet court
```

Le gitmoji dit la nature du changement d'un coup d'œil. Le type reprend les types de Conventional Commits (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`). Le scope désigne la zone touchée, par exemple `product`, `timeline`, `e2e` ou `security`. Un numéro de ticket peut terminer le sujet, sous la forme `(#804)`.

Voici des commits réels de l'historique, que vous pouvez retrouver avec `git show <sha>`.

```
321dd86a :sparkles: feat(event): palier d'abonnement et quota d'événements, désactivés par défaut
6faaa4ef :bug: fix(frontend): densité persistée appliquée sur toutes les pages dès le chargement (#898)
f0fdf49b :lock: feat(security): changer la clé de connexion sans déconnecter tout le monde
6f12f93e :recycle: refactor(product): un seul contrôle d'appartenance pour les actions sur un produit
ec87d1c8 :white_check_mark: test(e2e): l'export attend que le faux serveur ait reçu le téléchargement
7b4c9f8a :memo: docs(security): justifier la constante CORS publique
c9cc5afb :lipstick: fix(ui): les fenêtres modales génériques passent au palier modal
```

Les gitmojis les plus courants dans l'historique sont `:memo:` pour la documentation, `:white_check_mark:` pour les tests, `:bug:` pour les corrections, `:sparkles:` pour les nouvelles fonctionnalités, `:recycle:` pour les refactorisations, `:lock:` pour la sécurité et `:lipstick:` pour l'interface.

## Architecture hexagonale du backend

Le backend (`backend/src/main/java/com/matimeline/eventmanager/`) suit une architecture hexagonale stricte. Le code d'une nouvelle fonctionnalité se répartit entre trois couches.

- `domain/` reçoit les modèles métier (`domain/models`), les exceptions métier et les ports, c'est-à-dire les interfaces que le reste du code implémente (`domain/ports/repositories` et `domain/ports/services`).
- `application/` reçoit les services qui implémentent les ports de service, ainsi que les DTO, les mappers et les règles de validation.
- `infrastructure/` reçoit les controllers et les adaptateurs de repository (`infrastructure/adapters`), les entités JPA (`infrastructure/entities`), la configuration et la sécurité.

Pour ajouter une fonctionnalité, on part du domaine (modèle et port), puis on écrit le service dans `application/`, et enfin le controller, l'entité et l'adaptateur dans `infrastructure/`. Une migration Flyway accompagne tout changement de schéma, dans `backend/src/main/resources/db/migration/`.

Les imports suivants sont interdits, et le test `ArchitectureTest` fait échouer la build s'ils apparaissent.

- `domain/` n'importe ni Spring ni Jakarta (seul `jakarta.validation` est toléré), ni `application/`, ni `infrastructure/`.
- `application/` n'importe rien de `infrastructure/`.
- Les controllers ne dépendent pas des implémentations concrètes des services, seulement des ports.
- Les adaptateurs JPA ne dépendent pas les uns des autres.
- Le code de production n'utilise pas `HttpSession`.

Les décisions d'architecture sont consignées dans [`docs/adr/`](docs/adr/).

## Tests

Avant de proposer une modification, lancez les tests qui la concernent. Les commandes pour le serveur, l'interface et le bout en bout sont décrites dans la section Tests du [README](README.md#tests), avec le script `scripts/test-quiet.sh` et les équivalents directs. Le README signale aussi les précautions à prendre avant la suite E2E.

Un changement de comportement s'accompagne d'un test. Les tests de la CI sont les mêmes que ceux du README, ce qui permet de reproduire un échec en local.

## Parcours d'une contribution

1. Créez une branche depuis `dev`, avec un nom qui décrit le sujet (par exemple `feature/issue-39` ou `fix/e2e-export-download-race`).
2. Committez par étape logique, en suivant la convention ci-dessus.
3. Lancez les tests concernés, puis poussez la branche.
4. Ouvrez une proposition de fusion (pull request) vers `dev`, pas vers `main`. La CI s'exécute sur la proposition.
5. Le propriétaire du dépôt relit la proposition, puis la fusionne ou demande des changements.

Les relecteurs par zone sont déclarés dans [`.github/CODEOWNERS`](.github/CODEOWNERS). Le dépôt n'a aujourd'hui qu'un seul propriétaire, qui relit toutes les zones.

Si vous n'avez pas les droits d'écriture sur le dépôt, vous pouvez le forker, travailler sur une branche de votre fork, puis ouvrir la proposition vers `dev` depuis ce fork. Le reste du parcours est identique.
