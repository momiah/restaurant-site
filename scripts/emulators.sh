#!/usr/bin/env bash
# Runs the Firebase emulators (Auth, Firestore, Storage, Functions) on the offline
# demo-menudock project, seeded with the demo restaurants and logins
# (functions/scripts/seedEmulators.js). Nothing here can reach menudock-platform or
# real Stripe: the project is demo-*, and the functions use the fake Stripe.
#
#   scripts/emulators.sh start           # run until Ctrl-C (then: REACT_APP_USE_EMULATORS=1 npm start)
#   scripts/emulators.sh exec "<cmd>"    # start, seed, run <cmd>, stop (what tests and CI use)
set -euo pipefail
cd "$(dirname "$0")/.."

PROJECT=demo-menudock
# firebase-tools comes with either the journeys (e2e/) or the rules tests.
FIREBASE="e2e/node_modules/.bin/firebase"
[ -x "$FIREBASE" ] || FIREBASE="rules-tests/node_modules/.bin/firebase"
[ -x "$FIREBASE" ] || { echo "Run: npm --prefix e2e ci  (installs firebase-tools)"; exit 1; }
[ -d functions/node_modules ] || { echo "Run: npm --prefix functions ci"; exit 1; }

# The emulator reads function secrets from functions/.secret.local (git-ignored).
# Dummy values only: the fake Stripe never uses the key; webhooks are signed with
# the dummy webhook secret by the tests.
if [ ! -f functions/.secret.local ]; then
  cat > functions/.secret.local <<'SECRETS'
STRIPE_SECRET_KEY=sk_test_fake_emulator
STRIPE_WEBHOOK_SECRET=whsec_fake_emulator
ANTHROPIC_API_KEY=fake-emulator
SECRETS
fi

export GCLOUD_PROJECT=$PROJECT
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
export FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199
SEED="node functions/scripts/seedEmulators.js --reset"
ONLY=auth,firestore,storage,functions

case "${1:-start}" in
  exec)
    shift
    exec env -u HTTPS_PROXY -u https_proxy -u GLOBAL_AGENT_HTTPS_PROXY \
      "$FIREBASE" emulators:exec --only $ONLY --project $PROJECT "$SEED && $*"
    ;;
  start)
    ( until curl -sf http://127.0.0.1:8080 >/dev/null && curl -sf http://127.0.0.1:9099 >/dev/null; do sleep 1; done; sleep 2; $SEED ) &
    exec env -u HTTPS_PROXY -u https_proxy -u GLOBAL_AGENT_HTTPS_PROXY \
      "$FIREBASE" emulators:start --only $ONLY --project $PROJECT
    ;;
  *) echo "usage: $0 start | exec \"<command>\""; exit 1 ;;
esac
