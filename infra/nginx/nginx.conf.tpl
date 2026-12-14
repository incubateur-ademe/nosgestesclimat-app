
# ----------------------------------------------------------------------------
# Traces OpenTelemetry
# ----------------------------------------------------------------------------

# Un span par requête, dont le contexte part vers l'app en `traceparent` : sans
# cette racine, les traces de l'app arrivent orphelines et PostHog n'affiche
# aucun span. Ces directives demandent le module `ngx_otel_module` : nginx ne
# démarre pas sans lui, donc le provisioning l'installe avant le premier pull,
# et la CI l'installe pour valider cette configuration (voir README).
otel_exporter {
  endpoint 127.0.0.1:4317;   # receiver gRPC du collecteur, en local
  # Défaut = 5 s. L'intervalle borne la file d'export comme le délai de
  # livraison d'un span : à 1 s, le module vide cinq fois plus vite.
  interval 1s;
}
otel_service_name nginx;
otel_trace_context propagate;
otel_trace on;

# `otel_span_attr` est évalué à la fin du span : les `$upstream_*`, connus
# seulement après la réponse de l'amont, sont donc renseignés. C'est ce span qui
# porte désormais les attributs de la requête, à la place du log d'accès.
otel_span_attr upstream_cache_status  $upstream_cache_status;
otel_span_attr upstream_addr          $upstream_addr;
otel_span_attr upstream_status        $upstream_status;
otel_span_attr upstream_connect_time  $upstream_connect_time;
otel_span_attr upstream_header_time   $upstream_header_time;
otel_span_attr upstream_response_time $upstream_response_time;
otel_span_attr request_time           $request_time;
otel_span_attr connection             $connection;


# ----------------------------------------------------------------------------
# Rate limiting
# ----------------------------------------------------------------------------

# Zone de 10 Mo (~160k IPs uniques) avec un taux de remplissage de 30 req/s.
# Déclaration uniquement — l'application se fait via `limit_req zone=web` plus bas
# dans `location /` ; les assets statiques et le HTML cacheable ne sont pas limités.
limit_req_zone $binary_remote_addr zone=web:10m rate=30r/s;
# Force un 429 explicite (sinon nginx renvoie 503 par défaut).
limit_req_status 429;

# ----------------------------------------------------------------------------
# Timeouts côté client
# ----------------------------------------------------------------------------

# Défaut = 60 s : un client qui cesse d'émettre au milieu de ses en-têtes ou de
# son corps occupait une connexion une minute entière.
#
# Le délai court entre deux lectures, pas sur le transfert total : un envoi qui
# progresse n'est jamais coupé, seul un silence l'est. 10/15 s couvre une reprise
# TCP mobile et borne les Server Actions suspendues (CVE-2024-56332), que
# Next.js standalone n'encadre pas lui-même.
# → http://nginx.org/en/docs/http/ngx_http_core_module.html#client_header_timeout
# → http://nginx.org/en/docs/http/ngx_http_core_module.html#client_body_timeout
client_header_timeout 10s;
client_body_timeout 15s;

# Défaut = 60 s, entre deux écritures : même logique pour un lecteur qui décroche.
# → http://nginx.org/en/docs/http/ngx_http_core_module.html#send_timeout
send_timeout 15s;

# Défaut = off : sans lui, un socket expiré garde ses buffers en FIN_WAIT1 au
# lieu de rendre la mémoire et le descripteur.
# → http://nginx.org/en/docs/http/ngx_http_core_module.html#reset_timedout_connection
reset_timedout_connection on;

# ----------------------------------------------------------------------------
# Corps des requêtes
# ----------------------------------------------------------------------------

# Défaut = 16k : au-delà, nginx déverse le corps dans un fichier temporaire et
# journalise un warn. Les Server Actions du simulateur renvoient la simulation
# entière à chaque réponse enregistrée (30 Ko une fois complète), donc chaque
# autosave finissait sur disque.
# → http://nginx.org/en/docs/http/ngx_http_core_module.html#client_body_buffer_size
client_body_buffer_size 64k;

# ----------------------------------------------------------------------------
# Cache disque partagé
# ----------------------------------------------------------------------------

# Cache disque partagé (max_size=30g, éviction après 3 jours d'inactivité).
# `keys_zone=ngc_cache:500m` alloue 500 Mo de RAM pour l'index des clés (métadonnées).
# `use_temp_path=off` évite une copie intermédiaire disque.
proxy_cache_path /var/cache/nginx levels=1:2
                 keys_zone=ngc_cache:500m
                 max_size=30g inactive=3d use_temp_path=off;

# "session présente ?" → 0 = anonyme (cachable), 1 = connecté (bypass).
map $cookie_ngc_session $ngc_is_auth {
    ""       0;
    default  1;
}

# ----------------------------------------------------------------------------
# Résolution DNS dynamique (résilience aux pannes DNS transitoires)
# ----------------------------------------------------------------------------

# Résolveurs Cloudflare + Google côté instance Scaleway.
# Résolus dynamiquement (30s) : en cas de reload pendant que le DNS est
# temporairement indisponible, nginx garde l'IP précédente en cache
# et évite le "host not found in upstream".
resolver 1.1.1.1 8.8.8.8 valid=30s;

# `${UPSTREAM}` vient de `deploy.env` : l'app Scalingo, ou le WAF pour une VM
# placée devant lui. Le nom `scalingo` est gardé pour ne pas toucher aux
# locations.
upstream scalingo {
    # Zone partagée de 64 Ko requise par `resolve` ci-dessous pour propager l'IP entre workers.
    zone scalingo 64k;
    # Sans `resolve`, l'IP Scalingo est figée au parsing de la conf.
    #
    # Ce nom résout 4 IP = 4 serveurs (avec un seul, max_fails est ignoré).
    # Défaut = 1 : une seule requête en timeout (lecture des en-têtes incluse)
    # évince l'IP 10 s. On tolère 3 échecs pour qu'un pic de lenteur de l'app
    # — partagé par les 4 fronts — ne les évince pas tous.
    # → http://nginx.org/en/docs/http/ngx_http_upstream_module.html#server
    server ${UPSTREAM}:443 resolve max_fails=3;
    # Défaut = 0 (32 depuis nginx 1.29.7) : le cache de connexions évite un
    # TCP+TLS par requête vers l'upstream.
    keepalive 64;
}

# ----------------------------------------------------------------------------
# Proxy vers Scalingo : tuning
# ----------------------------------------------------------------------------

# Le map ne vaut "upgrade" que sur une vraie négo websocket, vide sinon :
# un `Connection` hop-by-hop permanent empêche la réutilisation de connexion.
# → https://nginx.org/en/docs/http/websocket.html
# → http://nginx.org/en/docs/http/ngx_http_upstream_module.html#keepalive
map $http_upgrade $connection_upgrade {
    default upgrade;
    ""      "";
}

# ----------------------------------------------------------------------------


# ----------------------------------------------------------------------------
# Logging conditionnel
# ----------------------------------------------------------------------------

# 1 si la route est "bavarde" (assets statiques Next.js/CMS, proxy PostHog).
# `~^/_next/` couvre aussi `/_next/image?…` ($uri = /_next/image, sans query).
map $http_user_agent $ngc_is_scanner {
    default          0;
    ~*nuclei         1;
    ~*sqlmap         1;
    ~*nikto          1;
    ~*masscan        1;
    ~*nmap           1;
    ~*zmeu           1;
    ~*dirbuster      1;
    ~*gobuster       1;
    ~*wpscan         1;
}

# ----------------------------------------------------------------------------
# Redirections (HTTP → HTTPS, www → apex)
# ----------------------------------------------------------------------------

# Les accès ne sont plus écrits : le span les porte. `off` est nécessaire, et
# pas le silence : sans lui nginx hérite de l'access_log `main` de nginx.conf,
# dans le même fichier et au même niveau.
access_log off;

server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;


    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name www.${DOMAIN};

    ssl_certificate     /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;

    # Scanner bloqué avant la redirection : sinon il suit le 301 et la charge
    # est payée deux fois.
    if ($ngc_is_scanner) { return 444; }

    return 301 https://${DOMAIN}$request_uri;
}

# ----------------------------------------------------------------------------
# Redirection jagis.beta.gouv.fr
# ----------------------------------------------------------------------------

# Ancien domaine du service J'agis : aucun de ses chemins n'existe ici, donc
# tout part vers l'accueil, chemin et query compris.
server {
    listen 80;
    listen [::]:80;
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name jagis.beta.gouv.fr www.jagis.beta.gouv.fr;

    # Lineage distinct de `${DOMAIN}` : un échec de validation sur jagis ne doit
    # pas faire échouer le renouvellement du certificat principal.
    ssl_certificate     /etc/letsencrypt/live/jagis.beta.gouv.fr/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/jagis.beta.gouv.fr/privkey.pem;

    return 301 https://${DOMAIN};
}

# ----------------------------------------------------------------------------
# Server principal (HTTPS + cache + locations)
# ----------------------------------------------------------------------------

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name ${DOMAIN};

    ssl_certificate     /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;

    # `444` ferme la connexion sans répondre : pas de `$status`.
    if ($ngc_is_scanner) { return 444; }

    # HSTS 2 ans sur tous les sous-domaines, y compris sur les réponses d'erreur (`always`).
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains" always;
    # Expose le statut cache (HIT/MISS/BYPASS) pour le debugging terrain.
    add_header X-Cache-Status $upstream_cache_status;

    # Doit être le hostname Scalingo (pas $host), sinon l'app rejette la requête.
    proxy_set_header Host ${UPSTREAM};
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto https;
    # Négo websocket transmise _uniquement_ si le client en initie une.
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $connection_upgrade;

    # TLS vers l'amont (`${UPSTREAM}`) : SNI envoyé et certificat vérifié.
    # Sans SNI, le Traefik du WAF répond avec son certificat par défaut ; sans
    # vérification, un intermédiaire pourrait se faire passer pour l'amont.
    # Les locations qui proxifient ailleurs (S3, PostHog) reposent leur nom.
    # → http://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_ssl_verify
    proxy_ssl_server_name on;
    proxy_ssl_name ${UPSTREAM};
    proxy_ssl_verify on;
    proxy_ssl_verify_depth 5;
    proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;

    # En-têtes d'edge du WAF (`X-Ademe-Edge` + `CF-Connecting-IP`), présents
    # seulement sur une VM placée devant le WAF : le fichier porte un secret,
    # il est écrit par cloud-init et n'est jamais versionné. Le motif (`*`)
    # rend l'include facultatif : sans fichier, rien n'est ajouté.
    # Hérité par les seules locations sans `proxy_set_header` propre, celles
    # qui vont vers `${UPSTREAM}` : S3 et PostHog ne reçoivent pas le secret.
    # → http://nginx.org/en/docs/ngx_core_module.html#include
    include /etc/nginx/waf-edge*.conf;

    # Défaut = 1.0 : HTTP/1.0 n'ayant pas de connexion persistante, `keepalive 64`
    # ne servait à rien. Inutile à partir de nginx 1.29.7, où 1.1 est le défaut.
    # → https://blog.nginx.org/blog/keep-alive-to-upstreams-is-now-default-in-nginx-1-29-7
    proxy_http_version 1.1;

    # Défaut = 60 s : sur une connexion morte, la requête restait immobilisée
    # une minute. Une connexion TCP (Scaleway → Outscale) prend quelques ms.
    # → http://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_connect_timeout
    proxy_connect_timeout 5s;

    # Défaut = 60 s, soit 1 s de marge sur les 59 s du routeur Scalingo : trop
    # juste. Un proxy doit être franchement plus patient que son backend, sinon
    # c'est notre 504 générique qui remonte au lieu du leur (X-Scalingo-Error).
    # → https://doc.scalingo.com/platform/networking/public/routing
    # → https://gateway.envoyproxy.io/docs/tasks/traffic/http-timeouts
    proxy_read_timeout 65s;

    # Défaut = une page mémoire (4k|8k) : au-delà, nginx abandonne la réponse et
    # rend un 502 (« upstream sent too big header »). Seul le buffer d'en-têtes
    # est en jeu.
    #
    # `proxy_busy_buffers_size` doit suivre : il dérive par défaut de
    # `proxy_buffer_size`, si bien que relever ce dernier seul fait échouer
    # `nginx -t`. Laisser `proxy_buffers` au défaut.
    # → http://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffer_size
    proxy_buffer_size 16k;
    proxy_busy_buffers_size 16k;

    # Défaut = illimité : des reprises de 60 s sur chacune des IP faisaient
    # durer une requête jusqu'à 296 s. Doit rester > proxy_connect_timeout.
    # → http://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_next_upstream_timeout
    proxy_next_upstream_timeout 10s;
    # Défaut = 0, soit une reprise par IP disponible (4 ici). 3 tentatives au
    # total (donc 2 reprises), comme le NGINX Ingress Controller.
    proxy_next_upstream_tries 3;
    # Défaut = `error timeout`, qu'on garde : les 4 IP sont les fronts d'une même
    # app, donc réessayer un 5xx du routeur ajouterait de la charge sans réparer.
    # Les non-idempotentes ne sont jamais réessayées ; en cas de panne, c'est
    # `proxy_cache_use_stale` plus bas qui sert l'entrée périmée.
    # → http://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_next_upstream


    proxy_cache ngc_cache;
    # Sert le cache même si l'upstream est en panne (502-504) ou en
    # revalidation par un autre worker (updating).
    # Pas de `http_500` : une erreur applicative doit laisser s'afficher la
    # page 500 de Next.
    proxy_cache_use_stale error timeout updating
                          http_502 http_503 http_504;

    # ── Statut nginx (supervision locale) ────────────────────────
    # Défaut : module compilé mais non exposé. Sans lui, aucune lecture des
    # connexions actives — or la saturation se manifeste d'abord par des
    # connexions jetées par le noyau, invisibles dans les logs.
    # → http://nginx.org/en/docs/http/ngx_http_stub_status_module.html
    location = /nginx-status {
        allow 127.0.0.1;
        deny all;
        stub_status;
    }

    # ── Page d'erreur applicative (indispo / timeout upstream) ───
    # `error_page` interroge l'upstream en sous-requête : la page ne peut être
    # servie pendant une panne que si son entrée de cache existe déjà, d'où le
    # pré-chauffage par `pull-config.sh`.

    proxy_intercept_errors on;

    # `=code` conserve le statut : sans lui nginx renvoie celui de /app-crash
    # (200), et plus aucun monitor ne voit la panne.
    error_page 502 =502 /app-crash;
    error_page 503 =503 /app-crash;
    error_page 504 =504 /app-crash;

    location = /app-crash {
        proxy_pass https://scalingo;
        # Évite la boucle error_page → /app-crash → error_page.
        proxy_intercept_errors off;

        proxy_cache_use_stale error timeout updating
                              http_500 http_502 http_503 http_504;
        proxy_cache_background_update on;
        proxy_cache_lock on;
    }

    # ── Liens courts (/l/…) ───────────────────────────────
    location = /l/empreinte-moyenne-2026 {
        return 301 /blog/environnement/comparaison-moyenne-empreinte-carbone-individuelle$is_args$args;
    }


    # Assets Next.js : noms hashés par le contenu, donc immuables, cachés un an.
    # Seuls les 200 sont cachés (`proxy_ignore_headers` + `proxy_cache_valid`) :
    # sans ça, la page 404 de l'app (`s-maxage=86400`) ferait durer 24 h un asset
    # manquant. `use_stale http_404` sert la copie en cache quand l'app ne connaît
    # plus l'asset : le HTML encore caché qui la référence reste fonctionnel.
    # `proxy_cache_lock` évite le cache stampede.
    location /_next/static/ {
        proxy_pass https://scalingo;
        proxy_cache_lock on;
        proxy_ignore_headers Cache-Control Expires;
        proxy_cache_valid 200 365d;
        proxy_cache_use_stale error timeout updating
                              http_404 http_500 http_502 http_503 http_504;
        proxy_cache_background_update on;
        proxy_intercept_errors off;
    }

    # Proxy vers le bucket S3 des assets CMS (images, PDF) avec cache 30 jours.
    # Le `Host` est réécrit vers le bucket (sinon le `Host ${UPSTREAM}` global
    # le fait pointer vers l'app Scalingo → NoSuchBucket), et le préfixe
    # /_static/cms/ est mappé sur la clé /cms/ du bucket.
    # Les assets sont versionnés par hash dans leur nom → cache navigateur immutable.
    location /_static/cms/ {
        proxy_set_header Host nosgestesclimat-prod.s3.fr-par.scw.cloud;
        proxy_pass https://nosgestesclimat-prod.s3.fr-par.scw.cloud/cms/;
        # Le nom TLS hérité du niveau `server` est celui de `${UPSTREAM}` : le
        # bucket doit reposer le sien, sinon la vérification échoue.
        proxy_ssl_name nosgestesclimat-prod.s3.fr-par.scw.cloud;
        proxy_cache_valid 200 30d;
        proxy_cache_lock on;
        # Une image retirée du CMS reste servie depuis le cache au lieu de casser
        # une page qui la référence encore.
        proxy_cache_use_stale error timeout updating
                              http_404 http_500 http_502 http_503 http_504;
        proxy_hide_header Cache-Control;
        add_header Cache-Control "public, max-age=31536000, immutable" always;
        proxy_intercept_errors off;
    }

    # Images Next.js (optimiseur `/_next/image?url=…`), fonts et assets divers
    # via Scalingo, cachés 30 jours.
    location ~ ^/(_next/image|images|misc|fonts)(/|$) {
        proxy_pass https://scalingo;
        proxy_cache_valid 200 30d;
        proxy_cache_lock on;
        # Idem assets : une image supprimée côté source reste servie depuis le
        # cache.
        proxy_cache_use_stale error timeout updating
                              http_404 http_500 http_502 http_503 http_504;
        proxy_intercept_errors off;
    }

    # Fichiers statiques racine servis par l'app : favicon, icônes Apple,
    # manifeste, robots/sitemap, security.txt et les scripts d'iframe.
    #
    # Next.js les renvoie en `Cache-Control: max-age=0`, donc le catch-all ne
    # les cache jamais : ils sont reproxyés à chaque chargement de page (~3000
    # requêtes/jour rien que pour le manifeste) et tombent en 502 pendant une
    # panne upstream, sans entrée périmée à servir.
    #
    # Noms non hashés → TTL court (un déploiement se voit en 15 min). Identiques
    # pour tous → pas de dimension d'auth dans la clé.
    location ~* ^/(favicon(\.ico|\.png)?|apple-touch-icon(-precomposed)?\.png|manifest\.webmanifest|robots\.txt|sitemap\.xml|\.well-known/security\.txt|scripts/iframeSimulation\.js|iframeSimulation\.js)$ {
        proxy_pass https://scalingo;
        proxy_ignore_headers Cache-Control Expires;
        proxy_cache_valid 200 15m;
        proxy_cache_lock on;
        proxy_cache_background_update on;
        proxy_cache_use_stale error timeout updating
                              http_404 http_500 http_502 http_503 http_504;
        proxy_hide_header Cache-Control;
        add_header Cache-Control "public, max-age=900";
    }

    # ── Pages publiques catégorie 2 ──────────────────────────────
    # Contenu identique pour tous les anonymes → caché 1 h. Les utilisateurs
    # connectés (cookie `ngc_session`) sont en bypass : leurs réponses portent des
    # cookies de session.
    # L'app ne pose pas de `Set-Cookie` sur ces réponses (`region.middleware.ts`) :
    # nginx n'enregistre jamais une réponse qui en pose, sinon l'entrée n'est ni
    # créée ni rafraîchie.
    #
    # Exact-match : accueil, simulateur/tutoriel, empreinte-carbone,
    # empreinte-eau, cgu, mentions-legales,
    # mentions-legales-base-empreinte, politique-de-confidentialite,
    # accessibilite, contact, diffuser, nos-relais, plan-du-site,
    # budget, international, gestion-infolettres,
    # newsletter-confirmation, partenaire, questions-frequentes,
    # stats
    #
    # Sub-path : blog, documentation, nouveautes, guide, themes,
    # campagne-partenaire, evenement
    #
    # Note : /fr et /fr/* sont des 307 vers la locale par défaut,
    # donc exclus volontairement de la regex. /en/* n'est pas listé : les pages
    # anglaises (trafic minime) tombent dans le catch-all, le middleware Next
    # gère la langue côté app.
    location ~ ^/($|simulateur/tutoriel|empreinte-carbone|empreinte-eau|cgu|mentions-legales|mentions-legales-base-empreinte|politique-de-confidentialite|accessibilite|contact|diffuser|nos-relais|plan-du-site|budget|international|gestion-infolettres|newsletter-confirmation|partenaire|questions-frequentes|stats|blog($|/.*)|documentation($|/.*)|nouveautes($|/.*)|guide($|/.*)|themes($|/.*)|campagne-partenaire($|/.*)|evenement($|/.*))$ {
        # Le défaut du module est le nom de la location, soit ce motif : le chemin
        # demandé est plus court et plus parlant.
        otel_span_name "$request_method $uri";

        proxy_pass https://scalingo;

        # Dimension d'auth dans la clé : aucune réponse authentifiée n'est stockée.
        # Le préfixe est une génération : le bumper invalide tout le cache HTML.
        proxy_cache_key "ngc-html-v2$scheme$request_method$host$request_uri$ngc_is_auth";
        proxy_cache_lock on;
        # Sert l'entrée périmée et la rafraîchit en tâche de fond.
        proxy_cache_background_update on;
        # Les pages PPR sont en `Cache-Control: no-store` : on l'ignore ici.
        proxy_ignore_headers Cache-Control;
        proxy_cache_valid 200 1h;
        proxy_cache_bypass $ngc_is_auth$http_upgrade;
        proxy_no_cache $ngc_is_auth$http_upgrade;
    }

    # ── PostHog reverse proxy (pathname /revp/) ──────────────────
    # https://posthog.com/docs/advanced/proxy/nginx
    # Check LVAO config https://github.com/incubateur-ademe/quefairedemesobjets/blob/main/servers.conf.erb#L83-L98
    #
    # Chaque `location` repose son propre `proxy_set_header` : les en-têtes du
    # niveau `server` (X-Forwarded-*, Upgrade) ne sont PAS hérités
    # ici, tout ajout doit être répété dans les trois.

    # Un hostname littéral dans `proxy_pass` est résolu une seule fois, au
    # chargement : l'IP de l'ingestion PostHog change (load balancers AWS) et le
    # proxy continuerait de servir l'ancienne, sans rien pour le détecter.
    # nginx ne re-résout que les noms passés par variable, via le `resolver` du
    # niveau `http` (30 s).
    # → https://posthog.com/docs/advanced/proxy/nginx
    set $ph_assets eu-assets.i.posthog.com;
    set $ph_api eu.i.posthog.com;

    # Avec une variable, l'URI de `proxy_pass` est prise littéralement : chaque
    # `location` porte donc le chemin à transmettre, capture le suffixe pour le
    # conserver, et recolle `$is_args$args`. Sans ce dernier, nginx n'ajoute plus
    # la query d'origine — or `/revp/api/surveys/` y transporte le token de
    # projet, que PostHog rejette alors en 401.
    # Ce sont des regex : c'est leur ordre qui départage `/revp/static/` de
    # `/revp/`, la première qui matche l'emporte.

    # Sert du JS exécuté par les navigateurs : un certificat non vérifié y laisse
    # passer du code tiers.
    location ~ ^/revp/static/(.*)$ {
        # Trafic d'ingestion PostHog, sans intérêt à tracer.
        access_log off;
        proxy_pass https://$ph_assets/static/$1$is_args$args;
        proxy_set_header Host $ph_assets;
        proxy_set_header Cookie "";
        proxy_set_header Authorization "";
        proxy_ssl_server_name on;
        proxy_ssl_name $ph_assets;
        proxy_ssl_verify on;
        # Défaut = 1 : nginx refuse au-delà d'un intermédiaire, or la chaîne
        # d'eu-assets en compte deux (YE2 → Root YE). La profondeur ne borne que
        # la longueur de la chaîne, pas la confiance.
        proxy_ssl_verify_depth 5;
        proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;
        proxy_cache off;
        proxy_intercept_errors off;
    }

    location ~ ^/revp/array/(.*)$ {
        access_log off;
        proxy_pass https://$ph_assets/array/$1$is_args$args;
        proxy_set_header Host $ph_assets;
        proxy_set_header Cookie "";
        proxy_set_header Authorization "";
        proxy_ssl_server_name on;
        proxy_ssl_name $ph_assets;
        proxy_ssl_verify on;
        proxy_ssl_verify_depth 5;
        proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;
        proxy_cache off;
        proxy_intercept_errors off;
    }

    location ~ ^/revp/(.*)$ {
        access_log off;
        proxy_pass https://$ph_api/$1$is_args$args;
        proxy_set_header Host $ph_api;
        proxy_set_header Cookie "";
        proxy_set_header Authorization "";
        proxy_ssl_server_name on;
        proxy_ssl_name $ph_api;
        proxy_ssl_verify on;
        proxy_ssl_verify_depth 5;
        proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;
        # Conserve l'IP réelle du visiteur pour PostHog (geolocation, IP-based flags).
        # `$remote_addr` et non `$proxy_add_x_forwarded_for` : nginx est en frontal,
        # donc l'IP source est la vraie, là où un en-tête client la fausserait.
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        # Défaut = 1m : les enregistrements de session PostHog montent à 64 Mo.
        # → https://posthog.com/docs/advanced/proxy/proxy-reference
        client_max_body_size 64M;
        proxy_cache off;
        proxy_intercept_errors off;
    }

    # Catch-all : rate-limit + cache générique, bypass sur websocket.
    location / {
        # Le défaut du module est le nom de la location, soit `/` pour toutes les
        # pages : le chemin demandé, lui, les distingue.
        otel_span_name "$request_method $uri";

        proxy_pass https://scalingo;
        # The burst absorbs the batch of prefetch requests a listing page
        # produces — Next.js asks for every visible link at once — which is not
        # sustained traffic. The rate is what bounds a client that keeps
        # hammering. Past both → 429 without delay.
        limit_req zone=web burst=100 nodelay;

        proxy_cache_lock on;
        proxy_cache_background_update on;
        proxy_cache_bypass $http_upgrade;
    }
}
