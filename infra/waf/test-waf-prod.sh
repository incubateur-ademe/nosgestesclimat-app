#!/usr/bin/env bash
# Tests de bout en bout du WAF de la prod NGC :
#   poste -> nginx (nosgestesclimat.fr) -> WAF (waf.nosgestesclimat.fr, waf-1)
#         -> app Scalingo nosgestesclimat-site (osc-secnum-fr1).
# Usage : bash infra/waf/test-waf-prod.sh          (VERROU=oui une fois l'origine verrouillée)
# Prérequis (détail dans infra/waf/README.md, « Script de test du WAF ») :
#   - nginx de la prod basculé vers le WAF ;
#   - « Public router logs » activés sur l'app Scalingo pour la colonne APP, désactivés juste après ;
#   - CLI scalingo connectée, curl >= 7.83, aucun VPN, WSL avec un curl HTTP/2 pour la rafale.
# Envoie à la vraie prod des attaques (bloquées par le WAF) et une rafale de
# 120 requêtes : à lancer en dehors d'un pic de trafic ou d'un envoi de mailing.
# L'IP du poste est lue sur https://www.cloudflare.com/cdn-cgi/trace.
set -u

BASE="https://nosgestesclimat.fr"
# Host interne du WAF de la prod, pressenti (README, à confirmer).
HOTE_DIRECT="${HOTE_DIRECT:-waf.nosgestesclimat.fr}"
ORIGINE="nosgestesclimat-site.osc-secnum-fr1.scalingo.io"
APP="${APP:-nosgestesclimat-site}"
REGION="${REGION:-osc-secnum-fr1}"
# Test « origine » (403 du firewall Scalingo) : seulement si l'origine est verrouillée.
VERROU="${VERROU:-non}"
WSL_DISTRIB="${WSL_DISTRIB:-Ubuntu}"
TRACE="https://www.cloudflare.com/cdn-cgi/trace"
# Fichier statique léger, sans limite de débit côté nginx ; le paramètre
# `waftest` rend chaque URL unique, donc jamais servie par le cache nginx.
CIBLE="/robots.txt"
# Server Actions : sur l'accueil, où une action inconnue rend une erreur de
# Next.js sans effet.
ACCUEIL="/"
# Formulaire à Server Action (multipart, champs « 1_$ACTION_1:0 »).
FORMULAIRE="/gestion-infolettres"
# Limite par IP de visiteur (waf/waf.yaml, rate_limits.default).
LIMITE_DEFAUT=100
RUN="wt$(date +%H%M%S)"
TMP="$(mktemp -d)"
POSTHOG='%7B%22%24initial_person_info%22%3A%7B%22r%22%3A%22%24direct%22%7D%7D'
XSS='%3Cscript%3Ealert(1)%3C%2Fscript%3E'
ACTION="Next-Action: 7f0000000000000000000000000000000000000000"
# Corps multipart d'une Server Action de formulaire : le « : » du nom déclenche
# 922130, retirée pour les seules requêtes Next-Action (waf/coraza/before.conf).
MULTIPART=$'------x\r\nContent-Disposition: form-data; name="1_$ACTION_1:0"\r\n\r\nx\r\n------x--\r\n'
TESTS=()
declare -A ATT OBS KIND LOC DUREE

compte() { sort | uniq -c | awk '{printf "%sx%s ", $1, $2}'; }

une() {
  local nom="$1" att="$2" adr="$3" code src; shift 3
  : > "$TMP/$nom.corps"; : > "$TMP/$nom.ent"
  code=$(curl -s -g --max-time 60 -o "$TMP/$nom.corps" -D "$TMP/$nom.ent" -w '%{http_code}' "$@" "$adr" 2>/dev/null)
  if [ "$code" = 000 ]; then src=erreur
  elif grep -qi '^via:.*caddy' "$TMP/$nom.ent"; then src=app
  elif grep -q '<title>Access denied - Scalingo</title>' "$TMP/$nom.corps"; then src=Scalingo
  elif grep -q '<center>nginx' "$TMP/$nom.corps"; then src=nginx
  elif grep -qx '404 page not found' "$TMP/$nom.corps"; then src=Traefik
  elif grep -q '<title>Site not available</title>' "$TMP/$nom.corps"; then src=proxy
  elif [[ "$adr" == "https://$ORIGINE"* ]]; then src=origine
  else src=WAF; fi
  TESTS+=("$nom"); KIND[$nom]=une; ATT[$nom]="$att"; OBS[$nom]="$code $src"
  LOC[$nom]=$(grep -i '^location:' "$TMP/$nom.ent" | head -1 | cut -d' ' -f2- | tr -d '\r')
  printf '  %-15s %s%s\n' "$nom" "${OBS[$nom]}" "${LOC[$nom]:+ -> ${LOC[$nom]}}"
}

lot() {
  local nom="$1" att="$2" n="$3" chemin="$4" i http; shift 4
  local cfg="$TMP/$nom.cfg"
  : > "$cfg"
  for i in $(seq 1 "$n"); do
    printf 'url = "%s"\noutput = "/dev/null"\n' "$BASE$chemin?waftest=$RUN-$nom-$i" >> "$cfg"
  done
  "${CURL_LOT[@]}" -sS -g --max-time 60 -w '%{http_code} %{http_version} %header{via}\n' "$@" -K - \
    < "$cfg" > "$TMP/$nom.curl" 2> "$TMP/$nom.err"
  DUREE[$nom]=$(sed -n 's/^DUREE //p' "$TMP/$nom.curl")
  grep -v '^DUREE ' "$TMP/$nom.curl" \
    | awk '{ if ($1 == "000") print "000 erreur"; else print $1, (tolower($0) ~ /caddy/ ? "app" : "WAF") }' > "$TMP/$nom.brut"
  http=$(grep -v '^DUREE ' "$TMP/$nom.curl" | awk '$1 != "000" { print "HTTP/" $2 }' | sort -u | paste -sd, -)
  TESTS+=("$nom"); KIND[$nom]=lot; ATT[$nom]="$att"
  OBS[$nom]=$(sed 's/ /_/' "$TMP/$nom.brut" | compte)
  printf '  %-15s %s(%s ms, %s)\n' "$nom" "${OBS[$nom]}" "${DUREE[$nom]:-?}" "${http:-?}"
  if [ -s "$TMP/$nom.err" ]; then
    printf '  %-15s erreurs curl : %s\n' "" "$(sort "$TMP/$nom.err" | uniq -c | head -3 | sed 's/^ *//' | paste -sd';' -)"
  fi
}

rafale() {
  local nom="$1" limite="$2" statut="$3" chemin="$4" n=$(($2 + 20))
  local -a CURL_LOT=("${CURL_RAFALE[@]}")
  sleep 2
  lot "$nom" "${limite}x${statut}_app 20x429_WAF" "$n" "$chemin" --parallel-max "$n"
  KIND[$nom]=rafale
}

ip_test() {
  local nom="$1" att="$2" adr="$3" vu; shift 3
  vu=$(curl -s --max-time 10 "$@" "$adr" 2>/dev/null | tr -d '\r\n')
  TESTS+=("$nom"); KIND[$nom]=ip; ATT[$nom]="${att:-?}"; OBS[$nom]="${vu:-?}"
  printf '  %-15s %s\n' "$nom" "${OBS[$nom]}"
}

conforme() {
  local obs="$1" alt
  local -a alts
  IFS='|' read -ra alts <<< "$2"
  for alt in "${alts[@]}"; do
    [ "${alt#* }" = "${obs#* }" ] || continue
    [ "${alt%% *}" = "*" ] || [ "${alt%% *}" = "${obs%% *}" ] && return 0
  done
  return 1
}

lot_conforme() {
  awk -v att="$2" 'BEGIN { n = split(att, a, "+"); for (i = 1; i <= n; i++) voulu[a[i]] = 1 }
    { vu[$0] = 1; if (!($0 in voulu)) ko = 1 }
    END { for (v in voulu) if (!(v in vu)) ko = 1; exit ko }' "$1"
}

lire_logs() {
  local essai
  for essai in 1 2 3; do
    scalingo --region "$REGION" --app "$1" logs --lines 10000 2>/dev/null \
      | sed 's/\x1b\[[0-9;]*m//g' | grep -E '^[0-9]{4}-[0-9]{2}-[0-9]{2} ' > "$2"
    [ -s "$2" ] && break
    sleep 5
  done
  if [ ! -s "$2" ]; then
    echo "  ÉCHEC : logs de $1 illisibles (CLI ou API Scalingo), colonne APP non vérifiée" >&2
    return 1
  fi
  if ! grep -qE ' status=[0-9]+' "$2"; then
    echo "  ÉCHEC : aucune ligne du routeur dans les logs de $1 : activer « Public router logs » sur l'app, colonne APP non vérifiée" >&2
    return 1
  fi
}

CHRONO='d=$(date +%s%N); "$@"; echo "DUREE $(( ($(date +%s%N) - d) / 1000000 ))"'
CURL_LOT=(sh -c "$CHRONO" sh curl)
if wsl -d "$WSL_DISTRIB" --exec curl -V 2>/dev/null | grep -q HTTP2; then
  CURL_RAFALE=(wsl -d "$WSL_DISTRIB" --exec sh -c "$CHRONO" sh curl -Z)
else
  CURL_RAFALE=(sh -c "$CHRONO" sh curl -Z --parallel-immediate)
  echo "curl avec HTTP/2 introuvable dans WSL ($WSL_DISTRIB) : rafale envoyée sans HTTP/2, trop lente pour conclure"
fi

IP4=$(curl -4 -s --max-time 10 "$TRACE" 2>/dev/null | sed -n 's/^ip=//p' | tr -d '\r')
IP6=$(curl -6 -s --max-time 10 "$TRACE" 2>/dev/null | sed -n 's/^ip=//p' | tr -d '\r')

echo "RUN=$RUN ($(date '+%H:%M:%S'))  ->  $BASE"
echo "IP du poste : IPv4 ${IP4:-aucune}, IPv6 ${IP6:-aucune}"
echo "== Réponses reçues"
# Par nginx : le WAF doit voir l'IP du poste, jamais les en-têtes forgés par le visiteur.
ip_test ip_nginx_v4 "$IP4" "$BASE/__waf/ip" -4 -H "X-Forwarded-For: 1.2.3.4" -H "CF-Connecting-IP: 198.51.100.7"
[ -n "$IP6" ] && ip_test ip_nginx_v6 "$IP6" "$BASE/__waf/ip" -6 -H "X-Forwarded-For: 1.2.3.4" -H "CF-Connecting-IP: 198.51.100.7"
# En direct au WAF, sans le secret d'edge : CF-Connecting-IP doit être ignoré.
ip_test edge_faux "$IP4" "https://$HOTE_DIRECT/__waf/ip" -4 -H "CF-Connecting-IP: 198.51.100.7" -H "X-Ademe-Edge: $(printf 'x%.0s' $(seq 1 40))"
ip_test edge_sans "$IP4" "https://$HOTE_DIRECT/__waf/ip" -4 -H "CF-Connecting-IP: 198.51.100.7"
lot base "200 app" 3 "$CIBLE"
une xss "403 WAF" "$BASE$CIBLE?waftest=$RUN-xss-1&q=$XSS"
une sqli "403 WAF" "$BASE$CIBLE?waftest=$RUN-sqli-1&id=1%27%20OR%20%271%27%3D%271"
une lfi "403 WAF" "$BASE$CIBLE?waftest=$RUN-lfi-1&file=..%2F..%2F..%2F..%2Fetc%2Fpasswd"
une rce "403 WAF" "$BASE$CIBLE?waftest=$RUN-rce-1&cmd=%3Bcat%20%2Fetc%2Fpasswd"
une scanner "403 WAF" "$BASE/waf-test?waftest=$RUN-scanner-1" -A "sqlmap/1.7.2#stable (https://sqlmap.org)"
une log4j "403 WAF" "$BASE/waf-test?waftest=$RUN-log4j-1" -H 'X-Api-Version: ${jndi:ldap://127.0.0.1/a}'
une fpposthog "200 app" "$BASE$CIBLE?waftest=$RUN-fpposthog-1" -H "Cookie: ph_phc_testwaf_posthog=$POSTHOG"
une fptemoin "403 WAF" "$BASE$CIBLE?waftest=$RUN-fptemoin-1" -H "Cookie: cookie_temoin=$POSTHOG"
une action_avec "* app" "$BASE$ACCUEIL?waftest=$RUN-action_avec-1" -X POST -H "$ACTION" -H "Content-Type: text/plain;charset=UTF-8" --data-binary '["test"]'
une action_sans "403 WAF" "$BASE$ACCUEIL?waftest=$RUN-action_sans-1" -X POST -H "Content-Type: text/plain;charset=UTF-8" --data-binary '["test"]'
une form_avec "* app" "$BASE$FORMULAIRE?waftest=$RUN-form_avec-1" -X POST -H "$ACTION" -H "Content-Type: multipart/form-data; boundary=----x" --data-binary "$MULTIPART"
une form_sans "403 WAF" "$BASE$FORMULAIRE?waftest=$RUN-form_sans-1" -X POST -H "Content-Type: multipart/form-data; boundary=----x" --data-binary "$MULTIPART"
une json "400 WAF" "$BASE$CIBLE?waftest=$RUN-json-1" -X POST -H "Content-Type: application/json" --data-binary '{"a":'
une multipart "400 WAF" "$BASE$CIBLE?waftest=$RUN-multipart-1" -X POST -H "Content-Type: multipart/form-data; boundary=xyz" \
  --data-binary $'--xyz\r\nContent-Disposition: form-data; name="a"\r\n\r\nb\r\n'
# Limite de taille du WAF (12,5 Mio) : envoi direct, nginx refusant déjà au-delà de 1 Mio.
head -c 13631488 /dev/zero | tr '\0' a > "$TMP/gros.txt"
une gros "413 WAF" "https://$HOTE_DIRECT$CIBLE?waftest=$RUN-gros-1" -X POST -H "$ACTION" -H "Content-Type: text/plain" --data-binary "@$TMP/gros.txt"
ARGS=$(seq 0 1000 | sed 's/.*/a&=1/' | paste -sd'&' -)
une args_1001 "400 WAF" "$BASE$CIBLE?waftest=$RUN-args_1001-1&$ARGS"
une chemin_brut "403 WAF|* app" "$BASE/waf-test/..$CIBLE?waftest=$RUN-chemin_brut-1" --path-as-is
une chemin_encode "403 WAF|* app" "$BASE/waf-test/%2e%2e$CIBLE?waftest=$RUN-chemin_encode-1" --path-as-is
KIND[chemin_brut]=chemin; KIND[chemin_encode]=chemin
une hote_inconnu "503 proxy" "https://$HOTE_DIRECT$CIBLE?waftest=$RUN-hote_inconnu-1" -H "Host: inconnu.invalid"
# Verrouillage de l'origine : en direct, sans le WAF, le firewall Scalingo refuse.
if [ "$VERROU" = oui ]; then
  une origine "403 Scalingo" "https://$ORIGINE$CIBLE?waftest=$RUN-origine-1"
  KIND[origine]=origine
else
  printf '  %-15s %s\n' origine "non testé (VERROU=oui une fois l'origine verrouillée)"
fi
lot jsonvol "400 WAF" 200 "$CIBLE" --rate 20/s -X POST -H "Content-Type: application/json" --data-binary '{"a":'
rafale rl_defaut "$LIMITE_DEFAUT" 200 "$CIBLE"

echo "== Attente de 20 s pour l'arrivée des logs de l'app"
sleep 20
ok_app=1
lire_logs "$APP" "$TMP/app.log" || ok_app=0

echo "== Verdicts (RUN=$RUN)"
echo "  Source : app = réponse de l'app à travers le WAF (en-tête Via: Caddy), WAF = réponse du WAF,"
echo "           nginx = page d'erreur du nginx, Scalingo = refus du firewall de l'app,"
echo "           Traefik = 404 de Traefik, proxy = « Site not available » de Coolify/Traefik pour un"
echo "           domaine inconnu, origine = réponse de l'app appelée en direct, sans le WAF."
printf '  %-15s %-22s %-34s %-16s %s\n' TEST ATTENDU "REÇU" APP VERDICT
echecs=0
for t in "${TESTS[@]}"; do
  voulu=0
  case "${KIND[$t]}" in
    ip) [ "${OBS[$t]}" = "${ATT[$t]}" ] && v=OK || v=ÉCHEC ;;
    lot) lot_conforme "$TMP/$t.brut" "${ATT[$t]}" && v=OK || v=ÉCHEC
         voulu=$(grep -c ' app$' "$TMP/$t.brut") ;;
    rafale) if [ "${DUREE[$t]:-99999}" -ge 1000 ]; then v="? (envoi en ${DUREE[$t]:-?} ms, plus d'1 s)"
            elif [ "${OBS[$t]% }" = "${ATT[$t]}" ]; then v=OK; else v=ÉCHEC; fi
            voulu=$(grep -c ' app$' "$TMP/$t.brut") ;;
    *) conforme "${OBS[$t]}" "${ATT[$t]}" && v=OK || v=ÉCHEC
       [ "${OBS[$t]#* }" = app ] && voulu=1 ;;
  esac
  app=""
  if [ "${KIND[$t]}" != ip ]; then
    if [ "$ok_app" = 1 ]; then
      lignes=$(grep "waftest=$RUN-$t-" "$TMP/app.log" | grep -E ' status=[0-9]+')
      n=$(printf '%s' "$lignes" | grep -c .)
      app=$(printf '%s\n' "$lignes" | grep -oE ' status=[0-9]+' | cut -d= -f2 | compte)
      app="${app:--}"
      if [ "${KIND[$t]}" = chemin ] && [ "$voulu" = 1 ]; then
        printf '%s' "$lignes" | grep -Eqi '/\.\./|%2e%2e' && v="ÉCHEC (.. reçu par l'app)" || v="OK (chemin nettoyé avant le WAF)"
      fi
      # Le refus du firewall se joue au routeur Scalingo : son éventuelle ligne de log ne compte pas.
      [ "${KIND[$t]}" != origine ] && [[ "$v" == OK* ]] && [ "$n" != "$voulu" ] && v="ÉCHEC (app : $n reçue(s), $voulu attendue(s))"
    else
      app="?"
    fi
  fi
  [[ "$v" == OK* ]] || echecs=$((echecs + 1))
  printf '  %-15s %-22s %-34s %-16s %s\n' "$t" "${ATT[$t]}" "${OBS[$t]}" "$app" "$v"
done
echo "== $echecs test(s) en échec ou non concluant(s) sur ${#TESTS[@]}"
echo "Fichiers : $TMP"
