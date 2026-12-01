#!/bin/sh
# Test di regressione dello Studio (Playwright, Gemini simulato). Uso: sh replica/test/e2e/run_all.sh
cd "$(dirname "$0")/../../../docs" && (python3 -m http.server 8792 >/dev/null 2>&1 &) && sleep 1
for f in ../replica/test/e2e/*.py; do echo "== $(basename $f)"; python3 "$f" 2>&1 | grep -v "agent-proxy\|accounts.google\|android.clients" | tail -4; done
