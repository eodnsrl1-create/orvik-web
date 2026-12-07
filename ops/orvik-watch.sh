#!/bin/sh
# NAS watcher (D020 · OWNER 12-07 A안): every 5 minutes from DSM Task Scheduler (root).
#  1. a newer successful server image on GitHub → orvik-update (backup, swap, healthz, auto rollback)
#  2. after an update, or a new web build on Pages → live check (orvik_live.mjs in the Playwright container)
#  3. the result goes to the GitHub issue in agent.env (DEV reads it); a failed check asks Claude (Sonnet, API) to read
#     the collected logs and adds its diagnosis. Claude gets only the files of that run, read-only.
set -u
A=/volume1/docker/orvik/agent; LOG=/volume1/docker/ops_logs/orvik/qa; F=/volume1/docker/orvik/deploy/docker-compose.yml
. "$A/agent.env" || exit 2   # GH_TOKEN, ISSUE, ANTHROPIC_API_KEY (chmod 600)
REPO=eodnsrl1-create/orvik; PW=mcr.microsoft.com/playwright:v1.63.0-noble
mkdir -p "$LOG"; exec 9>"$A/.lock"; if command -v flock >/dev/null; then flock -n 9 || exit 0; fi
gh() { curl -fsS -H "Authorization: Bearer $GH_TOKEN" -H "Accept: application/vnd.github+json" "$@"; }
LATEST=$(gh "https://api.github.com/repos/$REPO/actions/workflows/server-image.yml/runs?status=success&branch=main&per_page=1" | sed -n 's/.*"head_sha": *"\([0-9a-f]\{7\}\).*/\1/p' | head -1)
CUR=$(sed -n 's/.*orvik-server:sha-\([0-9a-f]\{7\}\).*/\1/p' "$F" | head -1)
WEB=$(curl -fsS "https://eodnsrl1-create.github.io/orvik-web/deploy.json?t=$(date +%s)" | sed -n 's/.*"main": *"\([0-9a-f]*\)".*/\1/p')
LASTWEB=$(cat "$A/.last_web" 2>/dev/null)
UPD=""
if [ -n "$LATEST" ] && [ "$LATEST" != "$CUR" ]; then UPD=$(/usr/local/bin/orvik-update "$LATEST" 2>&1); fi
[ -z "$UPD" ] && [ "$WEB" = "$LASTWEB" ] && exit 0
RUN="$LOG/$(date +%m%d_%H%M)"; mkdir -p "$RUN/w"; cp "$A/orvik_live.mjs" "$RUN/w/"
docker run --rm --ipc=host -v "$RUN/w:/w" -v "$A/state:/w/state" -v "$A/node_modules:/w/node_modules" -w /w -e OUT=/w/out "$PW" \
  sh -c '[ -d node_modules/playwright ] || npm i --no-save --prefix /w playwright@1.63.0 >/dev/null 2>&1; node orvik_live.mjs' > "$RUN/result.txt" 2>&1
RC=$?; echo "$WEB" > "$A/.last_web"
docker logs --since 15m orvik-app > "$RUN/server.log" 2>&1; curl -s localhost:2568/healthz > "$RUN/healthz.json"
STATUS=$([ $RC = 0 ] && echo "✅ 통과" || echo "❌ 실패")
BODY="### NAS 라이브 점검 $STATUS — $(date '+%F %T')
- 서버: $CUR → ${LATEST:-?} $( [ -n "$UPD" ] && echo "(업데이트 실행)" ) · 웹: $WEB
\`\`\`
$(echo "$UPD" | tail -4)
$(tail -c 1500 "$RUN/result.txt")
\`\`\`
스크린샷: ops_logs/orvik/qa/$(basename "$RUN")/w/out/"
if [ $RC != 0 ] && [ -n "${ANTHROPIC_API_KEY:-}" ]; then
  DIAG=$(docker run --rm -v "$RUN:/r:ro" -w /r -e ANTHROPIC_API_KEY -e HOME=/tmp node:22-slim npx -y @anthropic-ai/claude-code -p \
    "You are checking a failed live check of a web game server. Read result.txt, healthz.json and the end of server.log in this folder. In Korean, at most 8 lines: what failed, the most likely cause, and what DEV should look at. Do not suggest commands that delete data." \
    --model claude-sonnet-5-5 --allowedTools Read Grep Glob --max-turns 8 2>&1 | tail -c 1500)
  BODY="$BODY

**Claude(Sonnet) 진단**
$DIAG"
fi
printf '%s' "$BODY" | docker run --rm -i node:22-slim node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.stringify({body:s})))' > "$RUN/comment.json"
gh -X POST "https://api.github.com/repos/$REPO/issues/$ISSUE/comments" -d @"$RUN/comment.json" >/dev/null || echo "comment failed" >> "$RUN/result.txt"
find "$LOG" -maxdepth 1 -type d -mtime +14 -exec rm -rf {} + 2>/dev/null
exit 0
