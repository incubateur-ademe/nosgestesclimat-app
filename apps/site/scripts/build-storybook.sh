#!/bin/sh
# Review apps serve Storybook under /storybook; other builds skip it.
set -eu

if [ "${DEPLOY_STORYBOOK_ON_REVIEW_APP:-}" != "true" ]; then
  exit 0
fi

rm -rf public/storybook storybook-static

if ! STORYBOOK_REVIEW_APP=true pnpm run storybook:build; then
  echo "Storybook build failed; continuing without /storybook" >&2
  exit 0
fi

mv storybook-static public/storybook
