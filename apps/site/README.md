# Interface utilisateur du site Web nosgestesclimat.fr

Application next.js qui gère le site Web de [nosgestesclimat.fr](https://nosgestesclimat.fr/).

## Installation

Pré-requis :

- [Node.js 24.22.1](https://nodejs.org/fr/download)
- [pnpm](https://pnpm.io/installation)

```bash
pnpm install

cp .env.template .env

# Puis, ajoutez manuellement les variables d'environnement et secrets requis dans le fichier .env
```

## Lancement

Pour lancer le site, utilisant le dernier modèle de calcul publié, il suffit de lancer :

```bash
pnpm -F site dev
```

## Storybook des review apps

Les review apps construisent Storybook avant Next et servent le résultat sur `/storybook`.
Le build Storybook est lancé par `scripts/build-storybook.sh` uniquement lorsque la variable d'environnement `DEPLOY_STORYBOOK_ON_REVIEW_APP=true` est définie sur la review app.

Un échec du build Storybook n'empêche pas le déploiement : l'erreur est affichée dans les logs et `/storybook` renvoie 404.

`public/storybook` ne doit pas être ajouté à `.gitignore` : `pnpm deploy` exclut les chemins ignorés.

## Tests

### Tests end-to-end

Les tests end-to-end (Playwright) vivent désormais dans le package `apps/e2e`.
Voir le [README du package e2e](../e2e/README.md) pour les lancer en local.
