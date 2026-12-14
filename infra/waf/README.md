# Prod de Nos Gestes Climat derrière le WAF de l'incubateur

Ce document décrit le passage de la **prod** de Nos Gestes Climat (NGC)
derrière le WAF mutualisé de l'incubateur ADEME : l'infrastructure visée, les
réglages propres à la prod et toutes les étapes, de la préparation à la
bascule.

- Il reprend le montage de la préprod, mise derrière le WAF le 10/12/2026.
  Les réglages propres à la prod sont détaillés ici.
- Le dimensionnement vient des tests de charge de
  [`tests-de-charge.md`](tests-de-charge.md).
- Aucun secret n'est écrit ici, ni ailleurs dans le dépôt.

> **Host interne de la prod : `waf.nosgestesclimat.fr`** (enregistrement A
> vers waf-1 créé le 10/12/2026). Le nom public `nosgestesclimat.fr` reste sur
> le nginx : le WAF a besoin d'un autre nom, qui pointe vers waf-1 et que seul
> le nginx appelle (la préprod utilise `ngc-preprod.incubateur.ademe.dev`). La
> zone DNS de `nosgestesclimat.fr` est gérée par le service DNS du ministère
> (`a.ns.developpement-durable.gouv.fr`) ; sans enregistrement CAA, Let's
> Encrypt y a délivré le certificat.

## 1. Le chemin d'une requête

Aujourd'hui :

```text
Visiteur → nosgestesclimat.fr → nosgestesclimat-site.osc-secnum-fr1.scalingo.io
           (nginx de prod, VM Scaleway)   (app Scalingo de prod)
```

Après la bascule :

```text
Visiteur → nosgestesclimat.fr → waf.nosgestesclimat.fr → nosgestesclimat-site.osc-secnum-fr1.scalingo.io
           (nginx de prod)      (WAF, VM waf-1)       (app Scalingo de prod)
```

| Adresse                                           | Rôle                                                                 | Change ? |
| ------------------------------------------------- | -------------------------------------------------------------------- | -------- |
| `nosgestesclimat.fr`, `www.nosgestesclimat.fr`    | adresses publiques ; pointent vers le nginx de prod (51.15.219.230)  | non      |
| `waf.nosgestesclimat.fr`                          | adresse interne du WAF ; pointe vers waf-1 ; seul le nginx l'appelle | nouvelle |
| `nosgestesclimat-site.osc-secnum-fr1.scalingo.io` | l'app NGC de prod chez Scalingo (l'« origine »)                      | non      |

## 2. Ce qui diffère de la préprod

Le montage est le même (nginx → WAF → Scalingo, secret d'edge, `host_header:
upstream`, option Traefik). Les différences :

| Point                               | Préprod                                                    | Prod                                                                                |
| ----------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Entrée d'inventaire waf-base        | `ngc-preprod`                                              | `ngc-prod`                                                                          |
| App Coolify                         | `waf-ngc-preprod-1`                                        | `waf-ngc-prod-1`                                                                    |
| Variables d'équipe Coolify          | `UPSTREAM_NGC_PREPROD`, `EDGE_SECRET_NGC_PREPROD`          | `UPSTREAM_NGC_PROD`, `EDGE_SECRET_NGC_PROD`                                         |
| Host interne                        | `ngc-preprod.incubateur.ademe.dev`                         | `waf.nosgestesclimat.fr`                                                            |
| Origine                             | `https://nosgestesclimat-site-preprod.osc-fr1.scalingo.io` | `https://nosgestesclimat-site.osc-secnum-fr1.scalingo.io`                           |
| Branche du dossier `waf/`           | `feat/waf-preprod`                                         | `feat/waf-prod` pendant la préparation, puis `main` après le merge par l'équipe NGC |
| IP du nginx (option Traefik)        | 51.158.108.252                                             | 51.15.219.230                                                                       |
| Mémoire du conteneur WAF            | 512 Mio (défaut)                                           | **1 Go**                                                                            |
| Mise à jour de la conf du nginx     | pull de la branche suivie, sans condition                  | pull de `main`, seulement quand les checks GitHub du commit sont verts              |
| Image de base (`WAF_BASE` de waf-1) | waf-base v2.2.0                                            | la même : v2.2.0 ou plus, requise par les règles `Next-Action`                      |
| Verrouillage de l'origine           | en place depuis le 10/12/2026                              | à la fin, au jour J (étape 5)                                                       |
| Script de test du WAF               | version préprod                                            | [`test-waf-prod.sh`](test-waf-prod.sh) (section 7)                                  |

## 3. Dimensionnement

D'après [`tests-de-charge.md`](tests-de-charge.md) :

- **Cible** : un pic de 12 000 req/min, soit 200 req/s au WAF, et 400 req/s avec
  une marge de 2 (pic NGC du 08/12/2026).
- **Capacité de waf-1 en 2 vCPU** : de l'ordre de 450 à 700 req/s, toutes apps
  confondues.
- **Mémoire** : 1 Go pour `waf-ngc-prod-1` (`resources.memory` de l'inventaire).
  Les autres apps restent à 512 Mio.

## 4. Les réglages, par endroit

| Endroit                                                 | Réglage                                        | Valeur                                                                                                            |
| ------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| DNS de `waf.nosgestesclimat.fr`                         | enregistrement A                               | → 78.232.54.148 (waf-1), sans AAAA                                                                                |
| Inventaire waf-base                                     | entrée `ngc-prod`                              | voir ci-dessous                                                                                                   |
| Coolify, équipe SecOps, Shared Variables, Team wide     | `UPSTREAM_NGC_PROD`                            | `https://nosgestesclimat-site.osc-secnum-fr1.scalingo.io` (sans `/` final, variable non verrouillée dans Coolify) |
| Coolify, équipe SecOps, Shared Variables, Team wide     | `EDGE_SECRET_NGC_PROD`                         | secret, créé par `wafgen provision`                                                                               |
| Coolify, Servers, waf-1, Proxy                          | option de Traefik                              | ajouter `51.15.219.230/32` à `--entrypoints.https.forwardedheaders.trustedips`                                    |
| VM nginx de prod, `/etc/nginx/deploy.env`               | `UPSTREAM`                                     | `waf.nosgestesclimat.fr`                                                                                          |
| VM nginx de prod, `/etc/nginx/waf-edge.conf` (0600)     | deux en-têtes                                  | `X-Ademe-Edge` (secret) et `CF-Connecting-IP $remote_addr`                                                        |
| Dépôt NGC, `infra/nginx/generate-cloud-init.sh`         | bloc `prod`                                    | `UPSTREAM` vers le WAF et `WAF_EDGE_SECRET` obligatoire, comme la préprod                                         |
| App Scalingo `nosgestesclimat-site`, « Firewall rules » | une seule règle, posée au jour J               | `78.232.54.148/32`, libellé `waf-1`                                                                               |
| Coolify, équipe SecOps, Shared Variables, Team wide     | `LOCK_NGC_PROD`, créée au jour J avec la règle | valeur non vide                                                                                                   |

Entrée de l'inventaire waf-base :

```yaml
ngc-prod:
  repo: incubateur-ademe/nosgestesclimat-app
  platform: scalingo
  branch: feat/waf-prod
  hosts: [waf.nosgestesclimat.fr]
  host_header: upstream
  edge: proxy
  crs_plugins: []
  resources: { memory: 1G }
  live: true
```

`branch: feat/waf-prod` le temps de la préparation
([waf-base#45](https://github.com/incubateur-ademe/waf-base/pull/45)) ;
retirée au passage sur `main` (étape 7). Pas de ligne `stage` :
l'app tourne sur waf-1.

## 5. Points d'attention

- **Le merge dans `main` change la conf du nginx de prod**, sans la brancher sur
  le WAF : vérification du certificat de Scalingo et nom TLS propre au bucket S3
  du CMS. Ces réglages sont validés en préprod avant le merge.
- **Les tests E2E passent par le WAF.** À chaque push sur `main`, la CI de NGC
  déploie la préprod puis lance les E2E sur `preprod.nosgestesclimat.fr`, qui
  est derrière le WAF ; le déploiement de la prod attend ces E2E. Un blocage du
  WAF sur un E2E bloque donc le déploiement de la prod.
- **Une VM nginx de prod recréée** par `generate-cloud-init.sh` irait
  directement à Scalingo tant que `feat/waf-prod`, où le bloc `prod` pointe
  vers le WAF, n'est pas mergée dans `main`.
- **Les Server Actions** : les règles `Next-Action` de `waf/coraza/before.conf`
  arrivent en prod avec le merge. Elles demandent waf-base v2.2.0 ou plus sur
  waf-1 ; avec une version plus ancienne, le build de `waf-ngc-prod-1` est
  refusé.
- **Un build refusé** par le contrôle de waf-base (`wafgen check`) laisse
  l'ancienne version de l'app en place : vérifier dans Coolify que chaque
  déploiement va au bout.
- **Le choix du moment** : la bascule se fait en dehors d'un envoi de mailing.

## 6. Retour arrière

1. **Si l'origine est verrouillée, d'abord la déverrouiller** : retirer la
   règle `78.232.54.148/32` du firewall de l'app Scalingo et la variable
   `LOCK_NGC_PROD` de Coolify. Attendre que, depuis la VM nginx,
   `curl -s -o /dev/null -w '%{http_code}\n' https://nosgestesclimat-site.osc-secnum-fr1.scalingo.io/`
   rende `200` (jusqu'à 2 minutes). Sans cela, le nginx recevrait le 403 de
   Scalingo et la prod serait coupée pour tout le monde.
2. **Sur la VM nginx de prod** : remettre `UPSTREAM` sur
   `nosgestesclimat-site.osc-secnum-fr1.scalingo.io` dans
   `/etc/nginx/deploy.env`, retirer `/etc/nginx/waf-edge.conf`, supprimer
   `/var/lib/nginx-config/last-sha` puis
   `systemctl start nginx-config-pull.service`. La prod repart en direct sur
   Scalingo. Rien à défaire côté WAF.

## 7. Étapes

### Prérequis

- [x] Préprod derrière le WAF et validée (jour J de la préprod le 10/12/2026).
- [x] waf-1 en waf-base v2.2.0 (10/12/2026), requise par les règles
      `Next-Action`.
- [x] Host interne de la prod confirmé : `waf.nosgestesclimat.fr`
      (10/12/2026).
- [x] Verrouillage de l'origine de la prod décidé : à la fin, au jour J, après
      le merge (étape 5 du jour J).
- [x] Script de test de la prod écrit ([`test-waf-prod.sh`](test-waf-prod.sh),
      10/12/2026) : il envoie des attaques et une rafale de 120 requêtes à la
      vraie prod.

### Avant le jour J

1. [x] **DNS** (zone de `nosgestesclimat.fr`) : enregistrement A
       `waf.nosgestesclimat.fr` → 78.232.54.148, sans AAAA, créé par l'ops de
       la zone (10/12/2026).
2. [x] **Coolify** (équipe SecOps, Shared Variables, Team wide) :
       `UPSTREAM_NGC_PROD` créée (10/12/2026, voir section 4).
3. [x] **Inventaire waf-base** : entrée `ngc-prod` sur `feat/waf-prod`
       (section 4), [waf-base#45](https://github.com/incubateur-ademe/waf-base/pull/45)
       mergée (10/12/2026).
4. [x] **`wafgen provision`** (plan, puis `--apply`), même commande que pour la
       préprod avec `--app ngc-prod` (10/12/2026) : app `waf-ngc-prod-1`
       (branche `feat/waf-prod`, `limits_memory = 1g`, domaine en `https://`)
       et secret `EDGE_SECRET_NGC_PROD` créés.
5. [x] **Premier déploiement** de `waf-ngc-prod-1` dans Coolify (Projects, waf,
       production), le 10/12/2026 : certificat Let's Encrypt valide pour
       `https://waf.nosgestesclimat.fr`, `/__waf/healthz` à 200, page
       d'accueil servie à travers le WAF, attaque simple bloquée (403),
       Server Actions de formulaire acceptées.
6. [x] **Option Traefik** (Coolify, Servers, waf-1, Proxy) :
       `--entrypoints.https.forwardedheaders.trustedips=51.158.108.252/32,51.15.219.230/32`,
       proxy redémarré (10/12/2026) ; les Server Actions de la préprod passent
       toujours.
7. [ ] **Après le merge NGC** (`feat/waf-preprod` et `feat/waf-prod` dans
       `main`) : - inventaire waf-base : retirer la ligne `branch:` de `ngc-preprod` et
       de `ngc-prod`, puis `wafgen provision` pour les deux ; - VM nginx de préprod : remettre `TEMPLATE_REF=main` dans
       `/etc/nginx/deploy.env`.
8. [x] **Dépôt NGC** : bloc `prod` de `infra/nginx/generate-cloud-init.sh`
       mis à jour sur `feat/waf-prod` (10/12/2026) : `UPSTREAM` vers
       `waf.nosgestesclimat.fr`, `WAF_EDGE_SECRET` obligatoire.
9. [x] **Script de test** : le host interne retenu est bien
       `waf.nosgestesclimat.fr`, la valeur par défaut de `HOTE_DIRECT` dans
       `test-waf-prod.sh` (10/12/2026).

### Jour J, sur la VM nginx de prod, avec l'équipe NGC

Toutes les actions sur la VM ont lieu ce jour-là, en root.

1. **Vérifier que la conf de `main` est en place** :
   `journalctl -u nginx-config-pull.service -n 20 --no-pager` montre le commit
   du merge (`OK: config deployed and nginx reloaded`).
2. **Bascule vers le WAF** :
   - créer `/etc/nginx/waf-edge.conf`, qui n'existe pas encore (le cloud-init
     de la prod ne l'écrit pas). Il contient exactement ces deux lignes :

     ```nginx
     proxy_set_header X-Ademe-Edge "VALEUR_DE_EDGE_SECRET_NGC_PROD";
     proxy_set_header CF-Connecting-IP $remote_addr;
     ```

     `VALEUR_DE_EDGE_SECRET_NGC_PROD` est remplacé par la valeur de
     `EDGE_SECRET_NGC_PROD` (Coolify, équipe SecOps, Shared Variables, Team
     wide), guillemets gardés. `$remote_addr` s'écrit tel quel : nginx y met
     l'IP du visiteur. Pour ne pas laisser le secret dans l'historique du
     shell :

     ```bash
     read -rs S   # coller le secret puis Entrée : rien ne s'affiche
     ( umask 077; printf 'proxy_set_header X-Ademe-Edge "%s";\nproxy_set_header CF-Connecting-IP $remote_addr;\n' "$S" > /etc/nginx/waf-edge.conf ); unset S
     ```

     `ls -l /etc/nginx/waf-edge.conf` doit afficher `-rw-------` (droits 0600,
     root seul) ;

   - dans `/etc/nginx/deploy.env`, `UPSTREAM=waf.nosgestesclimat.fr` ;
   - `rm /var/lib/nginx-config/last-sha`, puis
     `systemctl start nginx-config-pull.service` et lire le journal.
3. **Vérifier** que `https://nosgestesclimat.fr/__waf/ip` affiche l'IP de la
   personne qui teste.
4. **Tests fonctionnels**, avec des comptes et adresses de test.
5. **Verrouillage de l'origine**, seulement si les tests sont bons :
   - Scalingo, app `nosgestesclimat-site`, bloc « Firewall rules » : IP Range
     `78.232.54.148/32`, Label `waf-1`, Save. Aucune autre règle ;
   - attendre 2 minutes (délai annoncé par Scalingo), puis vérifier :
     - `curl -s -o /dev/null -w '%{http_code}\n' https://nosgestesclimat-site.osc-secnum-fr1.scalingo.io/`
       rend `403` (page « Access denied - Scalingo ») ;
     - `https://nosgestesclimat.fr/` marche toujours : refaire les tests
       fonctionnels 1 et 3 ;
   - Coolify, équipe SecOps, Shared Variables, Team wide : créer
     `LOCK_NGC_PROD`, valeur non vide.
6. **Script de test du WAF**, depuis un poste sans VPN (section « Script de
   test du WAF ») :
   - Scalingo, app `nosgestesclimat-site` : **activer** « Public router logs » ;
   - lancer `VERROU=oui bash infra/waf/test-waf-prod.sh` (origine verrouillée
     à l'étape 5) : la dernière ligne doit annoncer
     `0 test(s) en échec ou non concluant(s)` ;
   - Scalingo, même app : **désactiver** « Public router logs ».
7. **Surveiller** pendant l'heure qui suit : mémoire de `waf-ngc-prod-1`
   (Coolify, app, Metrics), requêtes et erreurs de l'app de prod (Scalingo,
   Metrics), blocages du WAF (logs de l'app dans Coolify).
8. En cas de problème : retour arrière (section 6).

### Tests fonctionnels du jour J

À faire valider par les devs NGC :

1. Page d'accueil et pages de contenu (blog, FAQ).
2. Simulateur : un test complet jusqu'aux résultats.
3. Inscription à l'infolettre, avec une adresse de test (Server Action :
   vérifie l'option Traefik).
4. Connexion à « Mon espace » avec un compte de test.
5. Création d'un groupe d'amis, puis ouverture du lien d'invitation.
6. Espace organisations.
7. Images du CMS (`/_static/cms/`).
8. PostHog : les événements arrivent dans le projet de prod.
9. Retour sur le site avec les cookies déjà posés.

### Script de test du WAF

[`test-waf-prod.sh`](test-waf-prod.sh) envoie à la prod des requêtes normales
et des attaques, puis compare chaque réponse à celle attendue (200 de l'app,
403 du WAF, etc.). Il se lance à l'étape 6 du jour J, depuis un poste sans VPN,
en dehors d'un pic de trafic ou d'un envoi de mailing :

```bash
bash infra/waf/test-waf-prod.sh              # origine non verrouillée
VERROU=oui bash infra/waf/test-waf-prod.sh   # origine verrouillée
```

- **Logs du routeur** : la colonne APP compte les requêtes reçues par l'app,
  d'après les logs du routeur Scalingo. D'où les deux sous-étapes de l'étape 6 :
  activer « Public router logs » sur l'app `nosgestesclimat-site` juste avant,
  les désactiver juste après.
- **Test `origine`** : lancé seulement avec `VERROU=oui` ; il attend le 403 du
  firewall Scalingo.
- **Formulaires** : `form_avec` (Server Action de formulaire, champ
  `1_$ACTION_1:0`) doit arriver à l'app ; `form_sans`, le même envoi sans
  `Next-Action`, doit être bloqué par le WAF.
- **Host interne** : `HOTE_DIRECT` vaut `waf.nosgestesclimat.fr` par défaut ;
  une autre valeur se passe en variable d'environnement.
- **Prérequis** : CLI `scalingo` connectée, curl 7.83 ou plus, WSL avec un curl
  HTTP/2 (pour la rafale de 120 requêtes qui teste la limite de 100 requêtes/s
  par IP).

### Après

- [ ] Suivre la mémoire de `waf-ngc-prod-1` lors du prochain gros mailing.
- [ ] Exclusions dans `waf/coraza/after.conf` selon les blocages constatés.
- [ ] `GOMEMLIMIT` dans waf-base (voir [`tests-de-charge.md`](tests-de-charge.md)).
- [ ] Prérequis de la surveillance waf-ops avant l'ajout de `prod` (la VM
      waf-1) à sa variable `WAF_OPS_STAGES`, qui vaut aujourd'hui `preprod` : - accès en lecture de waf-ops aux apps Scalingo NGC, règles du firewall
      comprises (un blob FGP par région : `osc-fr1` et `osc-secnum-fr1`) ; - dépôt NGC ajouté à l'App GitHub `waf-ops-audit` ; - CODEOWNERS sur la branche de l'inventaire : `@incubateur-ademe/secops`
      seul propriétaire de `waf/`, de la CODEOWNERS elle-même, de
      `.gitmodules`, `.gitattributes`, `.lfsconfig` et des `.dockerignore` ; - équipe `secops` en écriture sur le dépôt, aucun admin hors `secops`
      (les propriétaires de l'org sont exemptés) ; - protection classique de la branche de l'inventaire (PR obligatoire,
      revue des code owners, sans contournement, ni suppression ni force
      push).
