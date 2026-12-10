# Préprod de Nos Gestes Climat derrière le WAF de l'incubateur

Ce document décrit comment la préprod de Nos Gestes Climat (NGC) passe par le
WAF mutualisé de l'incubateur ADEME ([waf-base](https://github.com/incubateur-ademe/waf-base)),
ce qui est déjà fait et ce qui reste à faire.

- **Bascule faite le 10/12/2026** : la préprod passe par le WAF, et son origine
  Scalingo est verrouillée.
- Seule la **préprod** est concernée. La prod continue d'aller directement à
  Scalingo ; son passage derrière le WAF est décrit dans [`prod.md`](prod.md).
- Après la bascule, la préprod **reste** derrière le WAF : elle sert aux tests
  de charge et à écrire la procédure de la prod.
- Aucun secret n'est écrit ici, ni ailleurs dans le dépôt.

## 1. Le chemin d'une requête

Avant la bascule :

```text
Visiteur → preprod.nosgestesclimat.fr → nosgestesclimat-site-preprod.osc-fr1.scalingo.io
           (nginx, VM Scaleway)         (app Scalingo)
```

Depuis la bascule (10/12/2026) :

```text
Visiteur → preprod.nosgestesclimat.fr → ngc-preprod.incubateur.ademe.dev → nosgestesclimat-site-preprod.osc-fr1.scalingo.io
           (nginx, VM Scaleway)         (WAF, VM waf-1)                     (app Scalingo)
```

| Adresse | Rôle | Change ? |
| --- | --- | --- |
| `preprod.nosgestesclimat.fr` | adresse publique, celle que tape le visiteur ; pointe vers le nginx | non |
| `ngc-preprod.incubateur.ademe.dev` | adresse interne créée pour le WAF ; pointe vers waf-1 ; seul nginx l'appelle | nouvelle |
| `nosgestesclimat-site-preprod.osc-fr1.scalingo.io` | l'app NGC chez Scalingo (l'« origine ») | non |

Le seul changement : nginx appelle le WAF au lieu d'appeler Scalingo, et le WAF
transmet à Scalingo ce qu'il laisse passer.

## 2. Les trois maillons

### nginx (VM Scaleway de la préprod)

Ce qui a changé à la bascule :

- **Il appelle le WAF.** `UPSTREAM` (dans `/etc/nginx/deploy.env`) vaut
  `ngc-preprod.incubateur.ademe.dev` au lieu de l'adresse Scalingo.
- **Il vérifie le certificat du WAF** (`proxy_ssl_verify`) et lui annonce son
  nom (SNI). Le WAF doit donc avoir son certificat *avant* que nginx bascule,
  sinon toutes les requêtes échouent (502).
- **Il ajoute deux en-têtes**, lus dans `/etc/nginx/waf-edge.conf` (droits
  0600, jamais versionné) :
  - `X-Ademe-Edge` : le secret d'edge, qui prouve au WAF que la requête vient
    bien du nginx de NGC ;
  - `CF-Connecting-IP` : l'IP du visiteur.
- Ces en-têtes ne partent que vers le WAF. Le CMS sur S3 (`/_static/cms/`) et
  PostHog (`/revp/`) restent appelés en direct, sans le secret.

Ce qui ne change pas : le cache, la limite de 30 requêtes/s par IP (rafale de
100) sur les pages dynamiques, la taille maximale d'une requête vers l'app (1 Mio).

La configuration est dans [`infra/nginx/`](../nginx/) (modèle `nginx.conf.tpl`,
cloud-init, section « WAF de l'incubateur » du README).

> Point d'attention : depuis le 10/12/2026, la VM suit la branche
> `feat/waf-preprod` (`TEMPLATE_REF`) : un commit sur `main` ne change plus sa
> conf. Au merge de la branche, remettre `TEMPLATE_REF=main`.

### WAF (VM waf-1, gérée dans Coolify)

Deux étages, sur la VM `waf-1` (78.232.54.148), partagée avec les autres apps
de l'incubateur :

1. **Traefik**, la porte d'entrée de la VM : il présente le certificat Let's
   Encrypt de `ngc-preprod.incubateur.ademe.dev` et aiguille vers l'app WAF de
   NGC d'après ce nom.
2. **L'app WAF de NGC** (`waf-ngc-preprod-1`, Caddy + Coraza + règles OWASP
   CRS) : elle inspecte chaque requête, bloque les attaques (réponse 403) et
   limite le débit, puis transmet le reste à Scalingo.

Réglages de NGC :

- **Mode blocage** dès le départ (pas de mode détection).
- **Débit** : 100 requêtes/s par IP de visiteur (`waf/waf.yaml`).
- **Sévérité** : niveau de paranoïa 1, seuil d'anomalie 5
  (`waf/coraza/config.conf`), les valeurs par défaut écrites explicitement.
- **Server Actions de Next.js** (en-tête `Next-Action`), dans
  `waf/coraza/before.conf` :
  - appelées en JavaScript, leur corps part en `text/plain`, que les règles
    refusent par défaut : autorisé pour ces seules requêtes ;
  - envoyées par un formulaire, leurs champs `1_$ACTION_1:0` déclenchent la
    règle 922130 par leur « : » : elle est retirée pour ces seules requêtes.
- **Exclusions** (`waf/coraza/after.conf`) : les cookies PostHog
  (`ph_phc_…`) ne sont pas inspectés. Leur JSON contient `$initial_person_info`,
  où la règle 942290 voit l'opérateur MongoDB `$in` et bloque tout visiteur qui
  revient sur le site. Les suivantes viendront des blocages réels constatés en
  préprod.
- **Taille des requêtes** : 12,5 Mio au plus, au-dessus de la limite de nginx
  (1 Mio) : aucun réglage à faire.

L'image de l'app est construite par Coolify depuis le dossier [`waf/`](../../waf/)
du dépôt, sur la branche `feat/waf-preprod`, à partir de l'image waf-base v2.2.0.

**Dimensionnement, pour la future prod** (détail dans
[`tests-de-charge.md`](tests-de-charge.md)) : cible retenue, un pic de
12 000 req/min (200 req/s au WAF, 400 avec une marge de 2). Capacité mesurée de
waf-1 en 2 vCPU : de l'ordre de 450 à 700 req/s, toutes apps confondues. NGC
prod recevra 1 Go de mémoire (`resources.memory` de l'inventaire), et un
passage de waf-1 à 4 vCPU est recommandé pour la marge. La préprod garde les
réglages par défaut (512 Mio).

### App Scalingo

Le WAF l'appelle exactement comme nginx le fait aujourd'hui :

- **Nom annoncé** (`Host`) : `nosgestesclimat-site-preprod.osc-fr1.scalingo.io`
  (réglage `host_header: upstream`). Aucun domaine à ajouter sur l'app.
- **Domaine tapé par le visiteur** (`X-Forwarded-Host`) :
  `preprod.nosgestesclimat.fr`, comme aujourd'hui. Next.js s'en sert pour
  accepter les Server Actions. Il faut pour cela que Traefik fasse confiance aux
  en-têtes envoyés par le nginx (voir section 3).
- **IP du visiteur** (`X-Forwarded-For`) : la vraie IP du visiteur.

**Verrouillage de l'origine** (en place depuis le 10/12/2026, étape 5 du
jour J) : le firewall de l'app
Scalingo n'accepte que waf-1 (`78.232.54.148/32`). Appelée en direct,
`nosgestesclimat-site-preprod.osc-fr1.scalingo.io` rend un 403
« Access denied - Scalingo » : personne ne peut contourner le WAF.

**Review apps.** À leur création, les review apps de la préprod copient les
règles de firewall de la préprod ([doc Scalingo](https://doc.scalingo.com/platform/app/app-manifest)) :
elles ne s'ouvriraient plus que depuis waf-1, donc plus pour les devs.
`"firewall_rules": []` dans `apps/site/scalingo.json` (le `PROJECT_DIR` de
l'app) les crée sans règle. Scalingo lit ce fichier dans la branche de la PR,
à la création de la review app : la ligne ne vaut pour toutes les PR qu'une
fois sur `main`. Les review apps qui existent déjà ne changent pas.

## 3. Comment le WAF reconnaît le visiteur

Le WAF ne voit arriver que le nginx. Pour connaître le vrai visiteur, il lit
`CF-Connecting-IP`, mais **seulement** si `X-Ademe-Edge` porte le bon secret :
sans cette preuve, n'importe qui pourrait se faire passer pour une autre IP.

Sans le secret, le WAF prendrait l'IP du nginx pour tout le monde : tous les
visiteurs partageraient la même limite de débit (100 requêtes/s pour tout le
site) et les journaux ne montreraient que le nginx.

Le secret existe à deux endroits, avec la même valeur :

- côté WAF : la variable d'équipe Coolify `EDGE_SECRET_NGC_PREPROD`, créée par
  `wafgen provision` ;
- côté nginx : `/etc/nginx/waf-edge.conf`.

Il ne passe jamais par un fichier du dépôt, un ticket ou une conversation.

Indépendamment du secret, Traefik efface par défaut les en-têtes `X-Forwarded-*`
reçus d'une machine inconnue, dont `X-Forwarded-Host`. L'option
`--entrypoints.https.forwardedheaders.trustedips=51.158.108.252/32` sur le proxy
de waf-1 lui fait confiance pour la seule IP du nginx de la préprod. Sans elle,
les Server Actions seraient refusées.

## 4. Les réglages, par endroit

| Endroit | Réglage | Valeur |
| --- | --- | --- |
| DNS `incubateur.ademe.dev` | enregistrement A | `ngc-preprod` → 78.232.54.148, sans AAAA |
| [`inventaire.yaml`](https://github.com/incubateur-ademe/waf-base/blob/main/inventaire.yaml) de waf-base | entrée `ngc-preprod` | voir ci-dessous |
| Coolify, variables d'équipe SecOps | `UPSTREAM_NGC_PREPROD` | `https://nosgestesclimat-site-preprod.osc-fr1.scalingo.io` (sans `/` final) |
| Coolify, variables d'équipe SecOps | `EDGE_SECRET_NGC_PREPROD` | secret, créé par `wafgen provision` |
| Coolify, proxy Traefik de waf-1 | option de démarrage | `--entrypoints.https.forwardedheaders.trustedips=51.158.108.252/32` |
| Coolify, app `waf-ngc-preprod-1` | créée par `wafgen provision` | aucun réglage à la main |
| Coolify, Shared Variables, Server wide, waf-1 | `WAF_BASE` | empreinte de waf-base v2.2.0 ou plus (`ghcr.io/incubateur-ademe/waf-base@sha256:0cc821c2…`), requise par la règle 922130 de `before.conf` |
| VM nginx, `/etc/nginx/deploy.env` | `UPSTREAM` | `ngc-preprod.incubateur.ademe.dev` |
| VM nginx, `/etc/nginx/waf-edge.conf` | deux en-têtes | `X-Ademe-Edge` (secret) et `CF-Connecting-IP $remote_addr` |
| VM nginx, conf nginx | modèle | `infra/nginx/nginx.conf.tpl` de la branche `feat/waf-preprod` |
| App Scalingo `nosgestesclimat-site-preprod`, « Firewall rules » | une seule règle | `78.232.54.148/32`, libellé `waf-1` |
| Coolify, variables d'équipe SecOps | `LOCK_NGC_PREPROD` | valeur non vide (waf-ops ne lit que sa présence) |
| `apps/site/scalingo.json`, sur `main` | `firewall_rules` | `[]` : review apps créées sans règle (section 2) |

Entrée de l'inventaire waf-base :

```yaml
ngc-preprod:
  repo: incubateur-ademe/nosgestesclimat-app
  platform: scalingo
  branch: feat/waf-preprod
  hosts: [ngc-preprod.incubateur.ademe.dev]
  host_header: upstream
  edge: proxy
  crs_plugins: []
  live: true
```

Sans ligne `stage`, l'app tourne sur waf-1. `live: true` est posé dès la
préparation : le nom interne pointe déjà vers waf-1, Let's Encrypt peut donc
délivrer le certificat avant la bascule.

## 5. Surveillance par waf-ops

`waf-ops` contrôle les apps WAF des VM listées dans sa variable
`WAF_OPS_STAGES`. Elle vaut aujourd'hui `preprod`, c'est-à-dire la seule VM
`waf-preprod`. Dans waf-base, le « stage » désigne la VM, pas l'environnement
de la startup : `waf-1` est la VM « prod ». La préprod NGC n'est donc pas
surveillée pour l'instant.

Quand `prod` entrera dans `WAF_OPS_STAGES`, ces points devront être en place
pour que la surveillance reste au vert :

- accès en lecture de waf-ops à l'app Scalingo NGC, règles du firewall
  comprises (blob FGP `osc-fr1` à régénérer) ;
- dépôt NGC ajouté à l'App GitHub `waf-ops-audit` ;
- CODEOWNERS sur la branche de l'inventaire : `@incubateur-ademe/secops` seul
  propriétaire de `waf/`, de la CODEOWNERS elle-même, de `.gitmodules`,
  `.gitattributes`, `.lfsconfig` et des `.dockerignore` ;
- équipe `secops` en écriture sur le dépôt, aucun admin hors `secops` (les
  propriétaires de l'org sont exemptés) ;
- protection classique de la branche de l'inventaire (PR obligatoire, revue des
  code owners, sans contournement, ni suppression ni force push).

## 6. Retour arrière

1. **Si l'origine est verrouillée, d'abord la déverrouiller** : retirer la
   règle `78.232.54.148/32` du firewall de l'app Scalingo et la variable
   `LOCK_NGC_PREPROD` de Coolify. Attendre que, depuis la VM nginx,
   `curl -s -o /dev/null -w '%{http_code}\n' https://nosgestesclimat-site-preprod.osc-fr1.scalingo.io/`
   rende `200` (jusqu'à 2 minutes). Sans cela, le nginx recevrait le 403 de
   Scalingo et la préprod serait coupée pour tout le monde.
2. **Sur la VM nginx** : remettre `UPSTREAM` sur
   `nosgestesclimat-site-preprod.osc-fr1.scalingo.io` dans
   `/etc/nginx/deploy.env`, retirer `/etc/nginx/waf-edge.conf`, supprimer
   `/var/lib/nginx-config/last-sha` puis
   `systemctl start nginx-config-pull.service`. La préprod repart en direct sur
   Scalingo. Rien à défaire côté WAF.

## 7. Étapes

### Faites

- [x] Enregistrement DNS `ngc-preprod.incubateur.ademe.dev` → waf-1.
- [x] Branche `feat/waf-preprod` : dossier `waf/` ; modèle nginx (vérification
      TLS, en-têtes d'edge) ; cloud-init et `generate-cloud-init.sh` ; section
      WAF du README nginx.
- [x] Choix arrêtés : VM waf-1, entrée `ngc-preprod`, `edge: proxy`,
      `host_header: upstream`, mode blocage, waf-base v2.2.0 (depuis le
      10/12/2026).
- [x] Accès de la GitHub App de Coolify au dépôt NGC vérifié.
- [x] Variable d'équipe `UPSTREAM_NGC_PREPROD` créée dans Coolify (08/12/2026).
- [x] Entrée `ngc-preprod` ajoutée à l'inventaire de waf-base, avec `live: true`
      ([waf-base#37](https://github.com/incubateur-ademe/waf-base/pull/37)).
- [x] `wafgen provision` : app `waf-ngc-preprod-1` et secret
      `EDGE_SECRET_NGC_PREPROD` créés.
- [x] Premier déploiement : certificat Let's Encrypt valide, page d'accueil de
      la préprod servie à travers le WAF, attaque simple bloquée (403).
- [x] Exclusion des cookies PostHog (`waf/coraza/after.conf`) : sans elle, tout
      visiteur qui revient sur le site était bloqué (règle 942290).
- [x] Option Traefik `trustedips` ajoutée sur waf-1, proxy redémarré
      (08/12/2026). Coupure mesurée sur une autre app de waf-1 : **7 s
      environ** (de 14:35:50 à 14:35:57).
- [x] Jeton d'API Coolify utilisé pour `provision` supprimé.
- [x] Liste des tests fonctionnels du jour J préparée (ci-dessous).
- [x] Jour J (10/12/2026) : conf nginx de la branche, bascule vers le WAF,
      secret d'edge reconnu (`/__waf/ip`), tests fonctionnels validés.
- [x] Server Actions de formulaire débloquées (10/12/2026) : la lecture forcée
      en JSON les refusait (400), la règle 922130 aussi (403, champs
      `1_$ACTION_1:0`). Retrait de 922130 sous l'en-tête `Next-Action`, admis
      par waf-base v2.2.0 ([waf-base#43](https://github.com/incubateur-ademe/waf-base/pull/43)) ;
      `WAF_BASE` de waf-1 passé de v2.1.0 (`…@sha256:6f7ce42…`) à v2.2.0
      (`…@sha256:0cc821c2…`).
- [x] Verrouillage de l'origine (10/12/2026) : règle `78.232.54.148/32` sur
      l'app Scalingo, `LOCK_NGC_PREPROD` dans Coolify ; l'origine en direct
      rend 403.
- [x] Script de test du WAF passé (10/12/2026).

### Tests fonctionnels du jour J

À faire valider par les devs NGC :

1. Page d'accueil et pages de contenu (blog, FAQ).
2. Simulateur : un test complet jusqu'aux résultats.
3. Inscription à l'infolettre (Server Action : vérifie l'option Traefik).
4. Connexion à « Mon espace » et consultation des résultats enregistrés.
5. Création d'un groupe d'amis, puis ouverture du lien d'invitation.
6. Espace organisations, s'il est utilisé en préprod.
7. Images du CMS (`/_static/cms/`).
8. PostHog : les événements arrivent dans le projet de préprod.
9. Retour sur le site avec les cookies déjà posés (cas bloqué avant
   l'exclusion des cookies PostHog).

### Script de test du WAF

[`test-waf-preprod.sh`](test-waf-preprod.sh) envoie à la préprod des requêtes
normales et des attaques, puis compare chaque réponse à celle attendue (200 de
l'app, 403 du WAF, etc.). Il se lance à l'étape 6 du jour J, depuis un poste
sans VPN :

```bash
bash infra/waf/test-waf-preprod.sh
```

- **Logs du routeur** : la colonne APP compte les requêtes reçues par l'app,
  d'après les logs du routeur Scalingo. D'où les deux sous-étapes de l'étape 6 :
  activer « Public router logs » sur l'app `nosgestesclimat-site-preprod`
  (interface Scalingo) juste avant, les désactiver juste après.
- **Test `origine`** : il attend le 403 du firewall Scalingo, donc il échoue
  tant que l'étape 5 (verrouillage) n'est pas faite.
- **Prérequis** : CLI `scalingo` connectée, curl 7.83 ou plus, WSL avec un curl
  HTTP/2 (pour la rafale de 120 requêtes qui teste la limite de 100 requêtes/s
  par IP).

### Jour J (fait le 10/12/2026), sur la VM nginx de la préprod, avec l'équipe NGC

Toutes les actions sur la VM ont lieu ce jour-là, en root.

1. **Conf de la branche, toujours vers Scalingo** : dans `/etc/nginx/deploy.env`,
   `TEMPLATE_REF=feat/waf-preprod` (`UPSTREAM` inchangé), puis
   `systemctl start nginx-config-pull.service` et lire
   `journalctl -u nginx-config-pull.service -n 20 --no-pager` : attendu
   `OK: config deployed and nginx reloaded`. Vérifier le site, les images du
   CMS et PostHog. La VM suit alors la branche : un commit sur `main` ne peut
   plus écraser la conf.
2. **Bascule vers le WAF** :
   - créer `/etc/nginx/waf-edge.conf`, qui n'existe pas encore (le cloud-init
     de `main` ne l'écrit pas). Il contient exactement ces deux lignes :

     ```nginx
     proxy_set_header X-Ademe-Edge "VALEUR_DE_EDGE_SECRET_NGC_PREPROD";
     proxy_set_header CF-Connecting-IP $remote_addr;
     ```

     `VALEUR_DE_EDGE_SECRET_NGC_PREPROD` est remplacé par la valeur de
     `EDGE_SECRET_NGC_PREPROD` (Coolify, équipe SecOps, Shared Variables, Team
     wide), guillemets gardés. `$remote_addr` s'écrit tel quel : nginx y met
     l'IP du visiteur. Pour ne pas laisser le secret dans l'historique du
     shell :

     ```bash
     read -rs S   # coller le secret puis Entrée : rien ne s'affiche
     ( umask 077; printf 'proxy_set_header X-Ademe-Edge "%s";\nproxy_set_header CF-Connecting-IP $remote_addr;\n' "$S" > /etc/nginx/waf-edge.conf ); unset S
     ```

     `ls -l /etc/nginx/waf-edge.conf` doit afficher `-rw-------` (droits 0600,
     root seul) ;
   - dans `/etc/nginx/deploy.env`, `UPSTREAM=ngc-preprod.incubateur.ademe.dev` ;
   - `rm /var/lib/nginx-config/last-sha` (le commit n'a pas changé : sans cela,
     la conf n'est pas regénérée), puis relancer le service et lire le journal
     comme au point 1.
3. **Vérifier** que `https://preprod.nosgestesclimat.fr/__waf/ip` affiche l'IP
   de la personne qui teste (preuve que le secret est reconnu).
4. **Tests fonctionnels** (liste préparée avant le jour J).
5. **Verrouillage de l'origine**, seulement si les tests sont bons. Pas avant :
   jusqu'à la bascule, le nginx appelle Scalingo en direct et serait bloqué.
   - Avec NGC : `"firewall_rules": []` de `apps/site/scalingo.json`
     doit être sur `main`, sinon chaque review app créée ensuite sera fermée
     aux devs (section 2) ;
   - Scalingo, app `nosgestesclimat-site-preprod`, bloc « Firewall rules » :
     IP Range `78.232.54.148/32`, Label `waf-1`, Save. Aucune autre règle ;
   - Coolify, équipe SecOps, Shared Variables, Team wide : créer
     `LOCK_NGC_PREPROD`, valeur non vide ;
   - attendre 2 minutes (délai annoncé par Scalingo), puis vérifier :
     - `curl -s -o /dev/null -w '%{http_code}\n' https://nosgestesclimat-site-preprod.osc-fr1.scalingo.io/`
       rend `403` (page « Access denied - Scalingo ») ;
     - `https://preprod.nosgestesclimat.fr/` marche toujours : refaire les
       tests fonctionnels 1 et 3.
6. **Script de test du WAF**, après le verrouillage (son test `origine` attend
   le 403 de Scalingo), depuis un poste sans VPN :
   - Scalingo, app `nosgestesclimat-site-preprod` : **activer** « Public router
     logs » ;
   - lancer `bash infra/waf/test-waf-preprod.sh` : la dernière ligne doit
     annoncer `0 test(s) en échec ou non concluant(s)` ;
   - Scalingo, même app : **désactiver** « Public router logs ».
7. En cas de problème : retour arrière (section 6).

### Plus tard

- [ ] Exclusions dans `waf/coraza/after.conf` selon les blocages constatés.