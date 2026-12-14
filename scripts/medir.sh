#!/usr/bin/env bash
# Rebuilds the web against the local stack (4300), restarts the production server (4400) and runs Lighthouse.
#   LH_DIR=<dir with lighthouse> PAGES=/,/posts FORMS=mobile scripts/medir.sh
set -e
(cd apps/web && VITE_SERVER_URL=http://localhost:4300 pnpm build 2>&1 | grep -E "error|Error|built in" || true)
for PID in $(netstat -ano | grep ":4400 .*LISTENING" | awk "{print \$5}" | sort -u); do MSYS_NO_PATHCONV=1 taskkill /PID "$PID" /F >/dev/null 2>&1 || true; done
(PORT=4400 node scripts/servir-build.mjs > "${TEMP}/servir.log" 2>&1 &)
for i in $(seq 1 30); do curl -s -o /dev/null localhost:4400/contato && break; sleep 1; done
LH_OUT="${TEMP}/lhout" node scripts/medir-lighthouse.mjs | cut -c1-"${CUT:-420}"
