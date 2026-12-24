# Indicateur de focus au clavier : surfaces mesurées pour le ticket 419

Mesures du 24 décembre 2026, sur un build de production, avec Chromium (Playwright 1.61.1). Aucun code de l'application n'a été modifié.

## Bilan

- Toutes les surfaces demandées portent un contour visible, au-dessus du plancher de 3:1 de la charte, dans tous les modes mesurés.
- Aucun défaut au regard des critères du ticket.
- Une observation reste à trancher : le contour perd son bord haut sur la deuxième langue de la liste (voir plus bas).
- La vérification sur un vrai Safari est à faire à la main, tâche à part.

## Méthode

Chaque commande est atteinte par de vraies frappes de Tab et son état de focus est vérifié. On capture ensuite la zone avec le focus, puis sans le focus. Ce qui change autour de la commande est le contour réellement peint, quel que soit le style déclaré. Chaque capture attend au moins 450 ms, le temps que les transitions se terminent. La densité d'écran réellement appliquée est vérifiée avant les mesures des surfaces du ticket.

Le fond comparé au trait est celui de l'interstice entre la commande et le contour. Quand l'arc d'un bouton rond mord sur cet interstice, le fond est lu juste au-delà du trait.

Le contraste publié est celui de la ligne de pixels la plus contrastée de chaque côté, c'est-à-dire le cœur du trait. Les lignes de bord, diluées par le lissage, sont moins contrastées. L'épaisseur compte les lignes dont au moins 60 % des pixels atteignent 3:1.

Une bande dont la couleur dominante couvre moins de 60 % des pixels fait échouer la mesure, au lieu de donner un contraste. Sur les surfaces mesurées, aucune ligne retenue n'est sous ce seuil.

Les quatre côtés doivent atteindre 3:1. L'épaisseur exigée dépend du mode :

- 2 px sur les trois commandes des réglages, en affichage normal à densité 1.
- 1 px partout ailleurs, y compris en contraste forcé sur ces trois mêmes commandes.

Les fichiers de mesure :

- `frontend/e2e/sprint-419-focus-surfaces.spec.ts` joue les mesures à chaque passage de la suite E2E.
- `frontend/e2e/support/focus-ring.ts` contient la sonde.
- `frontend/src/__tests__/e2e-focus-ring.test.ts` vérifie que la sonde refuse un contour absent, rogné, trop pâle, trop fin ou hétérogène.
- `frontend/src/components/ui/language-selector.mounts.test.ts` remonte les imports du sélecteur de langue jusqu'aux pages. Il signale tout composant ou toute page qui le propose sans figurer dans la table des mesures.

## Résultats par surface

Chaque case donne le contraste en thème clair, puis en thème sombre, et l'épaisseur entre parenthèses. Ce sont les valeurs du côté le moins favorable.

| Surface                                                     | Normal                | Contraste forcé         | Densité 1,25          | Densité 2             | Résultat |
| ----------------------------------------------------------- | --------------------- | ----------------------- | --------------------- | --------------------- | -------- |
| Réglages sur téléphone : rangée de chapitre                 | 5,93 / 6,94 (2,00 px) | 15,13 / 14,37 (2,00 px) | 5,93 / 6,94 (1,60 px) | 5,93 / 6,94 (2,00 px) | conforme |
| Réglages sur téléphone : bouton retour                      | 5,93 / 6,94 (2,00 px) | 15,13 / 14,37 (2,00 px) | 5,93 / 6,94 (1,60 px) | 5,93 / 6,94 (2,00 px) | conforme |
| Réglages sur téléphone : croix de la feuille de suppression | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |
| Inscription : bouton de langue                              | 5,93 / 6,94 (2,00 px) | 15,13 / 14,37 (2,00 px) | 5,93 / 6,94 (1,60 px) | 5,93 / 6,94 (2,00 px) | conforme |
| Inscription : langue surlignée                              | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |
| Mot de passe oublié : bouton de langue                      | 5,93 / 6,94 (2,00 px) | 15,13 / 14,37 (2,00 px) | 5,93 / 6,94 (1,60 px) | 5,93 / 6,94 (2,00 px) | conforme |
| Mot de passe oublié : langue surlignée                      | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |
| Réinitialisation : bouton de langue                         | 5,93 / 6,94 (2,00 px) | 15,13 / 14,37 (2,00 px) | 5,93 / 6,94 (1,60 px) | 5,93 / 6,94 (2,00 px) | conforme |
| Réinitialisation : langue surlignée                         | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |
| En-tête de l'accueil : bouton de langue                     | 5,93 / 6,94 (2,00 px) | 15,13 / 14,37 (2,00 px) | 5,93 / 6,94 (1,60 px) | 5,93 / 6,94 (2,00 px) | conforme |
| En-tête de l'accueil : langue surlignée                     | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |
| Menu mobile de l'accueil : bouton de langue                 | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |
| Menu mobile de l'accueil : langue surlignée                 | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |
| Barre latérale de l'application : bouton de langue          | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |
| Barre latérale de l'application : langue surlignée          | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |
| Tiroir mobile du tableau de bord : bouton de langue         | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |
| Tiroir mobile du tableau de bord : langue surlignée         | 6,08 / 6,48 (2,00 px) | 15,13 / 14,37 (2,00 px) | 6,08 / 6,48 (1,60 px) | 6,08 / 6,48 (2,00 px) | conforme |

### Connexion, mesurée au sprint 58

La page de connexion n'est pas remesurée ici. La source est le rapport du ticket 375, `docs/memory/sprints/sprint-58/issue-375-done.md`. Il a été retiré du dépôt depuis, et se lit avec `git show 61609a90^:docs/memory/sprints/sprint-58/issue-375-done.md`.

- Bouton de langue avec Chromium 149 : 5,93:1 en clair et 6,94:1 en sombre.
- Langue active avec Chromium 149 : 6,08:1 en clair et 6,48:1 en sombre.
- Firefox 151 et WebKit 26.5 donnent les mêmes valeurs. Sous WebKit, le bouton a reçu le focus par programme, pas au clavier.

Cette mesure portait sur le côté droit seulement, à 1280 px de large et à densité 1. Les trois autres côtés et les densités 1,25 et 2 ne sont donc pas couverts sur la page de connexion. En contraste forcé, la langue surlignée y est mesurée ici, comme entrée de menu, mais pas le bouton de langue.

## Sept familles de commandes en contraste forcé

Le plan retient sept familles : bouton, lien, champ, liste déroulante, onglet, entrée de menu et interrupteur. Un exemplaire de chacune est mesuré.

| Commande                                | Écran             | Contraste forcé         | Résultat |
| --------------------------------------- | ----------------- | ----------------------- | -------- |
| Bouton (bascule de thème)               | connexion         | 15,13 / 14,37 (2,00 px) | conforme |
| Lien (mot de passe oublié)              | connexion         | 15,13 / 14,37 (2,00 px) | conforme |
| Champ (identifiant)                     | connexion         | 15,13 / 14,37 (2,00 px) | conforme |
| Entrée de menu (langue)                 | connexion         | 15,13 / 14,37 (2,00 px) | conforme |
| Liste déroulante (langue)               | réglages, 1280 px | 15,13 / 14,37 (2,00 px) | conforme |
| Onglet (préférences)                    | réglages, 1280 px | 15,13 / 14,37 (2,00 px) | conforme |
| Interrupteur (archivage d'un événement) | fiche produit     | 21,00 / 21,00 (2,00 px) | conforme |

Trois autres familles présentes dans l'application ne sont pas mesurées en contraste forcé :

- la case à cocher (formulaire d'événement)
- la pastille de couleur (choix de couleur des catégories, produits et événements)
- la zone de texte (formulaire de catégorie)

## Défauts et tickets

| Surface                             | Mode | Mesure | Ticket |
| ----------------------------------- | ---- | ------ | ------ |
| Aucun défaut au regard des critères |      |        |        |

### Observation à trancher

Quand on descend avec la flèche sur la deuxième langue (English), le bord haut du contour disparaît. Il tombe sur l'aplat de la langue active, qui a la même couleur que lui.

- Le cas se produit aux sept emplacements, en clair et en sombre, aux densités 1, 1,25 et 2.
- Les trois autres côtés restent peints, à 6,08:1 en clair et 6,48:1 en sombre. La langue reste donc repérable.
- En contraste forcé, les quatre côtés sont peints.
- Cette mesure vient d'un passage exploratoire, antérieur à la révision de la sonde. Aucun test permanent ne la surveille.
- Décision : ce n'est pas un défaut, car la langue garde un contour visible sur trois côtés. Aucun ticket n'est ouvert à ce stade, la question sera tranchée au bilan du sprint.

## Limites de la simulation

- Le contraste forcé est émulé par Chromium, avec ses propres palettes claire et sombre. Un thème de contraste Windows choisi par une personne peut donner d'autres couleurs.
- Les densités 1,25 et 2 sont simulées par le navigateur. L'agrandissement réel de Windows et les écrans physiques n'ont pas été testés.
- À densité 1,25, un trait de 2 px tombe sur 2 ou 3 pixels de l'écran, soit 1,60 à 2,40 px. Cet écart vient de l'arrondi.
- Une première version de ce compte rendu donnait 1,50 px à densité 2 sur les boutons ronds, en clair. Le trait y couvre trois lignes pleines, soit 1,50 px, plus une ligne extérieure lissée par l'arc. La sonde jugeait cette ligne sur une couleur portée par 13 % de ses pixels, à 2,95:1 ou 2,99:1, donc écartée de peu. Comptée pixel par pixel, elle passe 3:1 et l'épaisseur est de 2,00 px.
- Sur les boutons ronds, seule la partie centrale de chaque côté est lue. Les arcs ne sont pas mesurés.
- La liste des langues est mesurée à son ouverture, sur la langue active.
- Seul Chromium est couvert, et seulement en français.
- Le contrôle des emplacements ne voit pas un import dynamique dont le chemin est calculé, ni un second montage du même composant sur une page déjà dans la table.

## Vérification sur un vrai Safari

À faire à la main, tâche à part. Elle demande un appareil Apple, avec la navigation au clavier complète activée. Non exécutée ici.
