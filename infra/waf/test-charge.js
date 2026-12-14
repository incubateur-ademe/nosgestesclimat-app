// Test de charge d'une VM WAF de l'incubateur (k6).
//
// VM testée : waf-1, la VM WAF de prod (78.232.54.148, Scaleway fr-par-1,
// STANDARD3-X2C-8G : 2 vCPU, 8 Go, 500 Mbit/s).
//
// Comment : le test passe par la préprod du service TACCT, déployée derrière
// le WAF sur cette VM (app Coolify waf-tacct-preprod-1).
//
//   VM de test (k6) → Traefik de waf-1 → waf-tacct-preprod-1 → préprod tacct (Scalingo)
//
// - La VM de test ne fait qu'envoyer les requêtes : VM Scaleway temporaire
//   (k6-test-charge, STANDARD3-X4C-16G : 4 vCPU, 1 Gbit/s, plus que waf-1 pour
//   ne pas brider la mesure), créée pour le test puis supprimée.
// - Les requêtes vont en direct à l'IP de waf-1 (option `hosts` de k6), sans
//   passer par Cloudflare ; le nom reste celui de l'app (SNI, certificat,
//   aiguillage Traefik).
// - Chaque requête porte le secret d'edge dans `X-Ademe-Edge` et une IP de
//   visiteur différente dans `CF-Connecting-IP` : le WAF croit recevoir des
//   milliers de visiteurs, et sa limite par IP ne gêne pas le test.
//
// En parallèle, une veille appelle la prod de tacct (par Cloudflare, comme un
// visiteur) deux fois par seconde : si elle ne répond plus pendant 10 s de
// suite, le test s'arrête tout seul.
//
// Lancement, depuis la machine de test :
//   ulimit -n 65535
//   read -rs EDGE_SECRET && export EDGE_SECRET   # coller EDGE_SECRET_TACCT_PREPROD, puis Entrée
//   k6 run test-charge.js                                                        # test 1
//   k6 run -e MODE=concurrence --out csv=test2.csv.gz test-charge.js              # test 2
// Le secret n'est jamais écrit dans un fichier ni passé en argument.
// `--out csv=…` enregistre chaque requête (heure, durée, statut) et le nombre
// de visiteurs simulés seconde par seconde, pour l'analyse après coup.
//
// Deux modes (-e MODE=…) :
//   debit (défaut)  vise un nombre de requêtes par seconde (test 1) ;
//   concurrence     maintient un nombre fixe de requêtes en cours (test 2) :
//                   chaque visiteur simulé renvoie une requête dès qu'il a sa
//                   réponse, donc requêtes en cours dans le WAF ≈ visiteurs.
//                   Sert à mesurer la mémoire du WAF par requête en attente.
//
// Variables (-e NOM=valeur) :
//   MODE            debit ou concurrence (défaut debit)
//   SIMULTANES      mode concurrence : requêtes en cours de chaque palier
//                   (défaut 100,200,400,600,800,1000)
//   CIBLE           app testée (défaut https://tacct.incubateur.ademe.dev)
//   IP_WAF          IP de la VM WAF appelée en direct (défaut 78.232.54.148, waf-1)
//   VEILLE          URL de prod surveillée (défaut https://tacct.ademe.fr/)
//   VEILLE_SECONDES coupure de la prod qui arrête le test (défaut 10)
//   PALIERS         requêtes/s de chaque palier (défaut 100,250,500,1000,1500,2000)
//   PALIER          durée de chaque palier (défaut 2m)
//   MONTEE          durée de la montée vers chaque palier (défaut 30s)
//   PART_PAGES      part des pages complètes, le reste en fichiers statiques (défaut 0.7)
//   PART_SANTE      part des appels à /__waf/healthz, auxquels le WAF répond seul
//                   sans Coraza ni origine (défaut 0.05)
//   PLAN            page d'où sont tirées les pages testées (défaut /plan-du-site)
//   EXCLURE         débuts de chemins écartés (défaut /statistiques, 4 s par appel)
//   MAX_VUS         utilisateurs virtuels au plus (défaut 2000)

import { sleep } from 'k6'
import exec from 'k6/execution'
import http from 'k6/http'
import { Counter } from 'k6/metrics'

const CIBLE = (__ENV.CIBLE || 'https://tacct.incubateur.ademe.dev').replace(
  /\/$/,
  ''
)
const IP_WAF = __ENV.IP_WAF || '78.232.54.148'
const VEILLE = __ENV.VEILLE || 'https://tacct.ademe.fr/'
const VEILLE_SECONDES = Number(__ENV.VEILLE_SECONDES || 10)
const SECRET = __ENV.EDGE_SECRET || ''
const MODE = __ENV.MODE || 'debit'
const PALIERS = (
  MODE === 'concurrence'
    ? __ENV.SIMULTANES || '100,200,400,600,800,1000'
    : __ENV.PALIERS || '100,250,500,1000,1500,2000'
)
  .split(',')
  .map(Number)
const PALIER = __ENV.PALIER || '2m'
const MONTEE = __ENV.MONTEE || '30s'
const PART_PAGES = Number(__ENV.PART_PAGES || 0.7)
const PART_SANTE = Number(__ENV.PART_SANTE || 0.05)
const PLAN = __ENV.PLAN || '/plan-du-site'
const EXCLURE = (__ENV.EXCLURE || '/statistiques').split(',').filter(Boolean)

if (!/^[A-Za-z0-9_-]{32,}$/.test(SECRET)) {
  throw new Error(
    "EDGE_SECRET absent ou invalide : exporter le secret d'edge de l'app testée"
  )
}
if (!['debit', 'concurrence'].includes(MODE)) {
  throw new Error(`MODE ${MODE} : debit ou concurrence`)
}

function secondes(d) {
  const m = /^(\d+)(s|m)$/.exec(d)
  if (!m) throw new Error(`durée ${d} : <n>s ou <n>m attendu`)
  return Number(m[1]) * (m[2] === 'm' ? 60 : 1)
}

const stages = []
for (const niveau of PALIERS) {
  stages.push(
    { target: niveau, duration: MONTEE },
    { target: niveau, duration: PALIER }
  )
}
const DUREE = PALIERS.length * (secondes(MONTEE) + secondes(PALIER))

const CHARGE =
  MODE === 'concurrence'
    ? {
        executor: 'ramping-vus',
        exec: 'charge',
        startVUs: 0,
        gracefulRampDown: '10s',
        stages,
      }
    : {
        executor: 'ramping-arrival-rate',
        exec: 'charge',
        startRate: 10,
        timeUnit: '1s',
        preAllocatedVUs: 200,
        maxVUs: Number(__ENV.MAX_VUS || 2000),
        stages,
      }

export const options = {
  // Appel direct de la VM WAF : le nom reste celui de l'app (SNI, certificat,
  // aiguillage Traefik), seule l'adresse IP est imposée.
  hosts: { [CIBLE.replace(/^https:\/\//, '').split('/')[0]]: IP_WAF },
  discardResponseBodies: true,
  scenarios: {
    charge: CHARGE,
    veille: {
      executor: 'constant-vus',
      exec: 'veille',
      vus: 1,
      duration: `${DUREE}s`,
    },
  },
  thresholds: {
    'http_req_failed{scenario:charge}': ['rate<0.05'],
    'http_req_duration{type:statique}': ['p(95)<500'],
    'http_req_duration{type:page}': ['p(95)<2000'],
    'http_req_duration{type:veille}': ['p(95)<1000'],
    'http_req_duration{type:waf_seul}': ['p(95)<200'],
    bloque_waf: ['count==0'],
    limite_debit: ['count==0'],
    veille_ko: ['count==0'],
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
}

// 403 : le WAF a bloqué une requête légitime (faux positif à examiner).
const bloqueWaf = new Counter('bloque_waf')
// 429 : une limite par IP a été atteinte, le test n'est plus représentatif.
const limiteDebit = new Counter('limite_debit')
// Appels de la prod en échec.
const veilleKo = new Counter('veille_ko')

const NAVIGATEUR =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'

// 198.18.0.0/15 : plage réservée aux tests de performance (RFC 2544), soit
// 131 072 IP : chacune reste très loin de la limite par IP.
function ipVisiteur() {
  const n = Math.floor(Math.random() * 131072)
  return `198.${18 + (n >> 16)}.${(n >> 8) & 255}.${n & 255}`
}

function entetes() {
  return {
    'X-Ademe-Edge': SECRET,
    'CF-Connecting-IP': ipVisiteur(),
    'User-Agent': NAVIGATEUR,
    Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
    'Accept-Language': 'fr-FR,fr;q=0.9',
  }
}

function liens(corps, motif) {
  return [...new Set(corps.match(motif) || [])]
}

// Avant la charge : vérifie que la veille voit la prod comme un visiteur
// normal, puis relève les pages et les fichiers statiques du build en cours.
export function setup() {
  const v = http.get(VEILLE, {
    headers: { 'User-Agent': NAVIGATEUR },
    redirects: 0,
    timeout: '5s',
  })
  if (v.status < 200 || v.status >= 400) {
    throw new Error(
      `veille : ${VEILLE} répond HTTP ${v.status} avant même la charge`
    )
  }

  const accueil = http.get(`${CIBLE}/`, {
    headers: entetes(),
    responseType: 'text',
  })
  if (accueil.status !== 200)
    throw new Error(`page d'accueil : HTTP ${accueil.status}`)
  const statiques = liens(
    accueil.body,
    /\/_next\/static\/chunks\/[^"']+\.js/g
  ).slice(0, 10)

  const plan = http.get(`${CIBLE}${PLAN}`, {
    headers: entetes(),
    responseType: 'text',
  })
  const source = plan.status === 200 ? plan.body : accueil.body
  const pages = liens(source, /href="(\/[^"#?]*)"/g)
    .map((h) => h.slice(6, -1))
    .filter((p) => !p.startsWith('/_next') && !/\.[a-z0-9]+$/i.test(p))
    .filter((p) => !EXCLURE.some((e) => p.startsWith(e)))

  if (statiques.length === 0 || pages.length === 0) {
    throw new Error(
      `pages (${pages.length}) ou fichiers statiques (${statiques.length}) introuvables`
    )
  }
  console.log(
    `${pages.length} pages, ${statiques.length} fichiers statiques ; veille sur ${VEILLE}`
  )
  return { pages, statiques }
}

function auHasard(liste) {
  return liste[Math.floor(Math.random() * liste.length)]
}

export function charge(d) {
  // /__waf/healthz : le WAF répond seul, sans Coraza ni origine. S'il reste
  // rapide quand le reste ralentit, le blocage est derrière (Coraza ou origine).
  const x = Math.random()
  let type = 'statique'
  let url = auHasard(d.statiques)
  if (x < PART_SANTE) {
    type = 'waf_seul'
    url = '/__waf/healthz'
  } else if (x < PART_SANTE + (1 - PART_SANTE) * PART_PAGES) {
    type = 'page'
    url = auHasard(d.pages)
  }
  const r = http.get(`${CIBLE}${url}`, {
    headers: { ...entetes(), 'Accept-Encoding': 'br, gzip' },
    redirects: 0,
    timeout: '10s',
    tags: { type },
  })
  if (r.status === 403) bloqueWaf.add(1, { type })
  if (r.status === 429) limiteDebit.add(1, { type })
}

let debutPanne = 0

export function veille() {
  const r = http.get(VEILLE, {
    headers: { 'User-Agent': NAVIGATEUR },
    redirects: 0,
    timeout: '3s',
    tags: { type: 'veille' },
  })
  const maintenant = Date.now()
  if (r.status >= 200 && r.status < 400) {
    if (debutPanne) {
      console.warn(
        `veille : prod de nouveau joignable après ${((maintenant - debutPanne) / 1000).toFixed(1)} s`
      )
    }
    debutPanne = 0
  } else {
    veilleKo.add(1)
    if (!debutPanne) {
      debutPanne = maintenant
      console.warn(`veille : prod en échec (HTTP ${r.status})`)
    } else if (maintenant - debutPanne >= VEILLE_SECONDES * 1000) {
      exec.test.abort(
        `prod injoignable depuis ${VEILLE_SECONDES} s (dernier : HTTP ${r.status}) : test arrêté`
      )
    }
  }
  sleep(0.5)
}
