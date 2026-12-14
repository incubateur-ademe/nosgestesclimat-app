#!/bin/bash
# Usage : ./generate-cloud-init.sh preprod|prod

ENV=${1:?Usage: ./generate-cloud-init.sh preprod|prod}

REPO="incubateur-ademe/nosgestesclimat-app"

# PostHog project API key (préfixe `phc_`) → injectée dans la config du collecteur.
POSTHOG_PROJECT_TOKEN=${POSTHOG_PROJECT_TOKEN:?POSTHOG_PROJECT_TOKEN env var required (PostHog project API key, starts with phc_)}

# Version du collecteur OpenTelemetry, épinglée : pas de mise à jour surprise.
# À incrémenter manuellement lors d'un upgrade :
# https://github.com/open-telemetry/opentelemetry-collector-releases/releases
OTELCOL_VERSION="0.160.0"

case $ENV in
preprod)
  DOMAIN="preprod.nosgestesclimat.fr"
  # WAF de l'incubateur, qui relaie vers
  # nosgestesclimat-site-preprod.osc-fr1.scalingo.io.
  UPSTREAM="ngc-preprod.incubateur.ademe.dev"
  ENVIRONMENT="preprod"
  TEMPLATE_REF="main"
  ;;
prod)
  DOMAIN="nosgestesclimat.fr"
  # WAF de l'incubateur, qui relaie vers
  # nosgestesclimat-site.osc-secnum-fr1.scalingo.io.
  UPSTREAM="waf.nosgestesclimat.fr"
  # `prod` names the instance, `production` is the environment value shared
  # with `APP_ENV` and PostHog's Environment facet.
  ENVIRONMENT="production"
  TEMPLATE_REF="main"
  ;;
*)
  echo "Usage: ./generate-cloud-init.sh preprod|prod"
  exit 1
  ;;
esac

# Secret partagé avec le WAF (en-tête `X-Ademe-Edge`), propre à chaque instance
# (EDGE_SECRET_NGC_PREPROD ou EDGE_SECRET_NGC_PROD dans Coolify), transmis à
# part par ops : jamais dans git.
WAF_EDGE_SECRET=${WAF_EDGE_SECRET:?WAF_EDGE_SECRET env var required (WAF edge shared secret, sent separately by ops)}
if ! [[ $WAF_EDGE_SECRET =~ ^[A-Za-z0-9_-]{32,}$ ]]; then
  echo "❌ Error: WAF_EDGE_SECRET must be at least 32 characters among A-Z a-z 0-9 _ -" >&2
  exit 1
fi

OUTPUT_FILE="cloud-init.$ENV.yaml"

if [ ! -f "cloud-init.tpl.yaml" ]; then
  echo "❌ Error: cloud-init.tpl.yaml template file not found!" >&2
  exit 1
fi

if ! sed "s|__DOMAIN__|$DOMAIN|g; s|__UPSTREAM__|$UPSTREAM|g; s|__ENVIRONMENT__|$ENVIRONMENT|g; s|__REPO__|$REPO|g; s|__TEMPLATE_REF__|$TEMPLATE_REF|g; s|__POSTHOG_PROJECT_TOKEN__|$POSTHOG_PROJECT_TOKEN|g; s|__OTELCOL_VERSION__|$OTELCOL_VERSION|g; s|__WAF_EDGE_SECRET__|$WAF_EDGE_SECRET|g" \
  cloud-init.tpl.yaml >"$OUTPUT_FILE"; then
  echo "❌ Error: Failed to generate $OUTPUT_FILE" >&2
  exit 1
fi

echo "✅ infra/$OUTPUT_FILE généré"
