#!/bin/sh
# Review apps serve Storybook under /storybook; other builds skip it.
set -eu

case "${APP:-}" in
  *-pr[0-9]*) ;;
  *) exit 0 ;;
esac

rm -rf public/storybook storybook-static

if ! STORYBOOK_REVIEW_APP=true pnpm run storybook:build; then
  echo "Storybook build failed; continuing without /storybook" >&2
  exit 0
fi

mv storybook-static public/storybook
