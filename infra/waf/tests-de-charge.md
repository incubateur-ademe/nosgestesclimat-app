# Tests de charge du WAF de l'incubateur (waf-1)

Objectif : savoir si la VM WAF de prod, waf-1, tiendra le trafic de la prod de
Nos Gestes Climat (NGC), pics de mailing compris, en plus des autres apps
qu'elle porte.

Aucun secret n'est écrit ici. Le script de test est
[`test-charge.js`](test-charge.js).

## Repères de trafic NGC

| Source                                                                   | Valeur                                                                                                                                                              |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dev NGC (probablement mesuré dans PostHog, donc avant le cache du nginx) | 80 000 requêtes/min à l'heure la plus chargée ; pics ×10 à ×20 lors des mailings (par exemple la liste SNCF, plus d'un million de destinataires)                    |
| Scalingo, app `nosgestesclimat-site` de prod, 72 h jusqu'au 08/12/2026   | 200 à 1 000 req/min en temps normal, pics vers 2 000 ; pic le 08/12 à 14 h 56 : **11 735 req/min (≈ 200 req/s)**, avec ajout automatique de conteneurs par Scalingo |
| Scalingo, temps de réponse pendant ce pic                                | à 14 h 56 : médiane 25 ms, p95 6,4 s, p99 9,5 s ; au début du pic, p95 et p99 jusqu'à 25 à 30 s                                                                     |
| Scalingo, back NGC                                                       | jusqu'à environ 860 req/min ; non concerné, il n'est pas derrière le nginx ni le WAF                                                                                |

Ce qui atteindra le WAF, c'est ce qui atteint Scalingo aujourd'hui : le cache
du nginx absorbe le reste.

**Cible retenue : un pic de 12 000 req/min, soit 200 req/s au WAF** (pic du
08/12/2026), et **400 req/s avec une marge de 2**.

Les temps de réponse de Scalingo pendant ce pic comptent aussi : plus l'app
répond lentement, plus de requêtes attendent dans le WAF et plus il lui faut
de mémoire (voir les conclusions du test 2).

## waf-1

| Élément                                    | Valeur                                                                                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| VM                                         | Scaleway fr-par-1, STANDARD3-X2C-8G : 2 vCPU, 8 Go, 500 Mbit/s internet (API publique Scaleway)                                            |
| Conteneurs WAF                             | un par app (`waf-<app>-1`), Caddy + Coraza ; 4 sur waf-1 au 08/12/2026 (tacct, tacct-preprod, qfdmod-preprod, ngc-preprod)                 |
| Plafonds par conteneur                     | `resources` de l'inventaire waf-base : par défaut 512 Mio de mémoire et un poids CPU de 64. Réglable app par app                           |
| Inspection des réponses                    | non (`SecResponseBodyAccess Off`)                                                                                                          |
| Plafond mémoire connu de Go (`GOMEMLIMIT`) | non posé                                                                                                                                   |
| Relance automatique                        | `unless-stopped` sur tous les conteneurs, Docker lancé au démarrage, `kernel.panic = 1` (la VM redémarre seule après un plantage du noyau) |
| Redémarrage de Traefik                     | coupure mesurée de 7 s environ (08/12/2026, 14 h 35)                                                                                       |
| Redondance, scaling                        | aucun : une seule VM pour le stage prod, pas de répartiteur de charge                                                                      |

## Test 1 : 08/12/2026, de 15 h 50 à 16 h 02 environ

### Montage

```text
VM de test (k6) → Traefik de waf-1 → waf-tacct-preprod-1 → préprod tacct (Scalingo)
```

- **App chargée** : la préprod de tacct (`tacct.incubateur.ademe.dev`), derrière
  le WAF sur waf-1. Elle a été choisie plutôt que NGC parce que l'équipe a la
  main dessus.
- **VM de test** : Scaleway fr-par-1, STANDARD3-X4C-16G (4 vCPU, 1 Gbit/s),
  créée pour l'occasion, k6 v2.4.0.
- **Appel direct de waf-1**, sans passer par Cloudflare : IP de waf-1 imposée,
  nom de l'app conservé pour le certificat et l'aiguillage Traefik.
- **Visiteurs simulés** : secret d'edge de tacct-preprod dans `X-Ademe-Edge` et
  une IP différente à chaque requête dans `CF-Connecting-IP`, tirée de
  198.18.0.0/15 (plage réservée aux tests de performance). Les limites par IP
  du WAF ne jouent donc pas.
- **Requêtes** : 70 % de vraies pages (26 pages relevées sur `/plan-du-site`,
  sans `/statistiques`, qui prend 4 s par appel), 30 % de fichiers statiques
  Next (10 fichiers). Délai maximal de 10 s par requête.
- **Paliers** : 100, 250, 500, 1 000, 1 500 et 2 000 req/s ; 30 s de montée
  puis 2 min de palier ; au plus 2 000 visiteurs simulés en même temps.
- **Garde-fous** :
  - veille dans k6 : la prod de tacct (`tacct.ademe.fr`, par Cloudflare) deux
    fois par seconde, arrêt automatique après 10 s d'échecs continus ;
  - surveillance externe depuis un poste : `tacct.ademe.fr` toutes les 0,5 s,
    délai maximal de 5 s.

### Résultats k6

Test arrêté à la main (Ctrl+C) au palier de 1 500 req/s, après 11 min 46 s.

| Mesure                                                    | Valeur                                                             |
| --------------------------------------------------------- | ------------------------------------------------------------------ |
| Requêtes de charge                                        | 193 337, soit 275 req/s en moyenne                                 |
| Échecs                                                    | **47 %**, presque tous en délai dépassé (10 s)                     |
| Requêtes que k6 n'a pas pu envoyer (`dropped_iterations`) | 218 363 : les 2 000 visiteurs simulés attendaient tous une réponse |
| Temps de réponse des pages                                | médiane 229 ms, p95 9,33 s                                         |
| Temps de réponse des fichiers statiques                   | médiane 238 ms, p95 9,28 s                                         |
| Blocages du WAF (403)                                     | **0** : aucun faux positif sur les pages de tacct                  |
| Limites par IP (429)                                      | **0**                                                              |
| Données reçues                                            | 2,5 Go, soit 3,6 Mo/s (≈ 29 Mbit/s) en moyenne                     |

Les premières vagues de délais dépassés sont visibles au palier de 1 500 req/s
(10 min 29 s après le lancement).

### Ce qui s'est passé sur waf-1

| Heure (Paris, ± quelques secondes) | Événement                                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 15 h 55                            | le noyau tue Caddy dans `waf-tacct-preprod-1` : plafond mémoire du conteneur atteint (491 Mo utilisés sur 512 Mio) |
| 15 h 59 min 45 s                   | même chose (500 Mo), puis dernier redémarrage du conteneur par Docker                                              |

- Logs du conteneur : deux fois `wafgen: run : caddy s'est arrêté : signal: killed`.
- `waf-tacct-preprod-1` : 2 redémarrages. Tous les autres conteneurs, Traefik
  compris : aucun.
- CPU et mémoire de la VM : non relevés pendant le test 1.

### Prod de tacct pendant le test

| Source                | Résultat                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| Veille k6             | 1 échec (réponse en 3 s) ; p95 34 ms                                                                   |
| Surveillance externe  | 1 délai dépassé (5 s) à 15 h 59 min 40 s ; une réponse en 1,2 s vers 15 h 55 ; sinon 125 ms en moyenne |
| Scalingo `tacct-prod` | aucune erreur 5xx ; hausse d'environ 190 req/min pendant le test, due aux deux surveillances           |

Les deux à-coups de la prod tombent au moment des deux arrêts du conteneur de
préprod. La prod est revenue à la normale dès l'arrêt du test.

### Préprod tacct sur Scalingo

Pic d'environ **24 000 req/min (≈ 400 req/s)** arrivées à l'app, avec beaucoup
d'erreurs 5xx (jusqu'à environ 10 000 par minute). La préprod a saturé avant
le WAF.

### Conclusions du test 1

1. **La limite atteinte est la mémoire du conteneur WAF de l'app chargée**, pas
   la VM : Traefik et les autres WAF n'ont pas redémarré, et la prod est restée
   rapide hors des deux arrêts.
2. **Le mécanisme** : l'app derrière le WAF ralentit, les requêtes en attente
   s'accumulent dans le WAF (jusqu'à 2 000), chacune garde de la mémoire, le
   plafond de 512 Mio est atteint, le noyau tue Caddy, Docker le relance en
   quelques secondes. Pour NGC, c'est le scénario d'un pic de mailing pendant
   lequel l'app ralentit.
3. **Le WAF a fait passer au moins 400 req/s** (ce qui est arrivé à Scalingo)
   sans gêner la prod.
4. **Le réseau n'était pas la limite** : environ 29 Mbit/s en moyenne, contre
   500 Mbit/s disponibles.
5. **Isolation** : l'arrêt d'un conteneur WAF n'a presque pas touché l'autre
   app de la VM.
6. **Pas encore mesuré** : la limite de CPU de la VM, et le comportement de
   plusieurs apps chargées en même temps.

### Leviers identifiés

- **Mémoire par app** : `resources.memory` se règle app par app dans
  l'inventaire waf-base (`<n>M` ou `<n>G`), le reste venant de `defaults`.
  NGC prod peut recevoir plus que les autres apps.
- **`GOMEMLIMIT`** : indique à Go (Caddy) le plafond du conteneur, pour qu'il
  récupère la mémoire inutilisée avant d'être tué. N'aide pas si la mémoire est
  réellement occupée par des requêtes en cours. Changement dans waf-base.

## Test 2 : 08/12/2026, de 16 h 30 à 16 h 46 (15 h 30 à 15 h 46 UTC)

### Montage du test 2

Même app, même VM de test, mêmes garde-fous que le test 1, avec trois
différences :

- **Mode `concurrence`** : k6 maintient un nombre fixe de requêtes en cours
  (100, 200, 400, 600, 800 puis 1 000), chaque visiteur simulé renvoyant une
  requête dès sa réponse reçue. 30 s de montée, 2 min par palier.
- **Témoin** : 5 % des requêtes vont à `/__waf/healthz`, auquel le WAF répond
  seul (sans Coraza ni origine).
- **Relevés** : chaque requête enregistrée par k6 (`--out csv`) ; sur waf-1,
  mémoire et CPU du conteneur (`docker stats`) et de la VM (`vmstat`) toutes
  les 5 s. Plafond du conteneur inchangé (512 Mio).

### Résultats par palier

Moyennes sur les 2 min de chaque palier, hors montée. Le CPU du conteneur est
en % d'un cœur ; celui de la VM en % des 2 vCPU (`us` + `sy` de `vmstat`).

| Requêtes simultanées | Débit au WAF (req/s) | Réussies (req/s) | Statuts principaux                    | Témoin médiane / p95 | Mémoire du conteneur | CPU du conteneur | CPU de la VM                     |
| -------------------- | -------------------- | ---------------- | ------------------------------------- | -------------------- | -------------------- | ---------------- | -------------------------------- |
| 100                  | 318                  | 193              | 200, 503 (39 %)                       | 1 / 9 ms             | 160 à 200 Mio        | ≈ 55 %           | ≈ 40 %                           |
| 200                  | 365                  | 202              | 200, 503 (45 %)                       | 1 / 14 ms            | 215 à 260 Mio        | ≈ 65 %           | ≈ 48 %                           |
| 400                  | 333                  | 175              | 200, 503 (48 %), délais dépassés      | 1 / 16 ms            | 280 à 340 Mio        | ≈ 60 %           | ≈ 47 %                           |
| 600                  | 341                  | 199              | 200, 503 (42 %), 504                  | 1 / 15 ms            | 350 à 390 Mio        | ≈ 65 %           | ≈ 48 %                           |
| 800                  | 370                  | 191              | 200, 503 (48 %), 504, délais dépassés | 2 / 39 ms            | 390 à 400 Mio        | ≈ 90 %           | ≈ 58 %                           |
| 1 000                | 445                  | 195              | 503 (56 %), 200, 504, délais dépassés | 7 / 72 ms            | 395 à 407 Mio        | ≈ 130 %          | ≈ 75 %, avec des pointes à 100 % |

- Au repos : 87 Mio et 0 % de CPU pour le conteneur ; 3 à 5 % de CPU pour la VM.
- **Aucun arrêt du conteneur** pendant le test 2 (compteur de redémarrages
  toujours à 2, ceux du test 1).
- Les 503 viennent de la préprod Scalingo saturée (environ 200 réponses
  réussies par seconde quel que soit le palier). Elles traversent quand même le
  WAF, qui les inspecte : elles comptent dans son débit.
- Bilan k6 : 324 200 requêtes de charge (360 req/s en moyenne), 46 % d'échecs,
  0 blocage du WAF (403), 0 limite par IP (429), 4,3 Go reçus (≈ 38 Mbit/s).

### Prod de tacct pendant le test 2

- Veille k6 : 2 échecs (délais de 3 s dépassés) à 16 h 45 min 11 s et 16 h 45 min 15 s.
- Surveillance externe : 1 délai dépassé (5 s) à 16 h 45 min 14 s ; sinon
  120 ms en moyenne.
- Ces trois échecs tombent au palier de 1 000, quand le CPU de la VM touchait
  100 %.

### Conclusions du test 2

1. **La limite de la VM est le CPU, et elle touche toutes les apps.** Vers
   445 req/s au WAF (1 000 requêtes simultanées), la VM atteint 100 % de CPU
   par moments, et la prod de tacct, qui partage la VM, décroche quelques
   secondes. L'entrée de la VM (Traefik et Caddy, mesurée par le témoin) reste
   rapide jusqu'à 800 et ralentit à peine à 1 000.
2. **Coût CPU** : entre 300 et 370 req/s, le conteneur WAF utilise environ
   0,6 cœur, soit **environ 2 ms de CPU par requête**. La VM entière utilise
   environ 0,9 vCPU, soit **environ 2,5 à 3 ms par requête**, en comptant
   Traefik, la collecte des logs et le système. La part de chacun n'a pas été
   mesurée.
3. **Capacité estimée de waf-1** (2 vCPU), pour ce type de requêtes et toutes
   apps confondues : **de l'ordre de 450 à 700 req/s**, la borne basse étant
   celle où la prod a décroché. La cible NGC (200 req/s, 400 avec la marge)
   passe, mais la marge est mince : 400 req/s est juste sous la borne basse, et
   la VM porte aussi les autres apps de prod.
4. **Mémoire** : environ 400 Mio pour 1 000 requêtes simultanées, sans arrêt.
   Le test 1 a été tué vers 500 Mio avec jusqu'à 2 000 requêtes en attente.
   Avec 512 Mio, le conteneur tient de l'ordre de 1 000 à 1 300 requêtes
   simultanées ; au-delà il faut un plafond plus haut (1 Go pour NGC au moins).
5. **Réseau** : toujours loin de la limite (≈ 38 Mbit/s pour 500 disponibles).

### Limites de ces mesures

- Requêtes GET seulement. Les Server Actions de NGC (POST avec un corps
  inspecté par Coraza) coûtent probablement plus de CPU.
- Une seule app chargée à la fois.
- Plus de la moitié des réponses étaient des 503 de la préprod, peu coûteuses à
  relayer : une app de prod qui répond normalement transfère plus de données.
- Le CPU n'a pas été réparti entre les conteneurs (Traefik, WAF, collecte des
  logs) : à relever avec `docker stats` sur tous les conteneurs au prochain test.

### Leviers pour NGC

Pour la cible retenue (pic de 12 000 req/min, soit 200 req/s, 400 avec la
marge) :

- **CPU** : waf-1 en 2 vCPU tient la cible, avec peu de marge. Pour retrouver
  une marge confortable (Server Actions plus coûteuses, autres apps de prod sur
  la même VM), passer à 4 vCPU (STANDARD3-X4C-16G, 1 Gbit/s). Le changement de
  gabarit coupe la VM quelques minutes : à planifier.
- **Mémoire** : `resources.memory` de NGC prod à 1 Go dans l'inventaire
  waf-base, les autres apps restant à 512 Mio. Exemple : à 200 req/s, si le
  temps de réponse moyen de Scalingo monte à 2 s comme au début du pic du
  08/12, environ 400 requêtes attendent dans le WAF, soit environ 300 Mio
  d'après le test 2. 1 Go laisse de la marge si l'app ralentit davantage.
