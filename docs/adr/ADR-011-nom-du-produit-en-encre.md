# ADR-011 — Nom du produit en encre, accent réservé aux états et aux actions

- Statut : Accepté
- Date : 2026-12-12
- Contexte : issue #794, décision prise au plan du sprint
- Domaine impacté : `frontend` (page d'accueil, design system)

## Contexte

Le nom du produit « Ma Timeline » s'affichait en accent (bleu électrique) dans l'en-tête et le
pied de page de la page d'accueil. Dans la barre latérale de l'application, il était déjà en
couleur de texte (encre). Les deux emplacements divergeaient, et l'accent perdait son sens : il
sert à signaler « aujourd'hui », l'état actif, les liens et les boutons.

Une dérogation était en attente du test des rôles de l'accent pour garder le nom en accent sur
la page d'accueil.

## Décision

- Le nom du produit « Ma Timeline » prend la couleur de texte (encre) dans l'en-tête et le pied
  de page de la page d'accueil.
- L'accent reste réservé à aujourd'hui, à l'état actif, aux liens et aux boutons, sans
  dérogation. La dérogation en attente du test des rôles de l'accent est supprimée.
- L'icône de la marque dans la barre latérale garde l'accent : c'est une marque graphique, pas
  du texte.

## Conséquences

- Le nom du produit est en encre partout, page d'accueil et barre latérale de l'application
  comprises.
- Seule l'icône de la marque porte l'accent parmi les éléments de marque.
- Le guide du design system (`frontend/src/styles/ds/readme.md`) le consigne.
