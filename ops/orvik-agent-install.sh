#!/bin/sh
# One-time NAS agent install (OWNER): sudo sh orvik-agent-install.sh
# Puts orvik-update, the watcher and the live check in place and asks for two secrets without echoing them.
set -eu
[ "$(id -u)" = 0 ] || { echo "sudo로 실행하세요"; exit 2; }
A=/volume1/docker/orvik/agent; P=https://eodnsrl1-create.github.io/orvik-web/ops
mkdir -p "$A/state" "$A/node_modules" /volume1/docker/ops_logs/orvik/qa
curl -fsSL "$P/orvik-update.sh" -o /usr/local/bin/orvik-update && chmod 755 /usr/local/bin/orvik-update
curl -fsSL "$P/orvik-watch.sh" -o "$A/orvik-watch.sh" && chmod 700 "$A/orvik-watch.sh"
curl -fsSL "$P/orvik_live.mjs" -o "$A/orvik_live.mjs"
if [ ! -s "$A/agent.env" ]; then
  printf 'GitHub 토큰(붙여넣기, 화면에 안 보임): '; stty -echo; read -r T; stty echo; echo
  printf 'Anthropic API 키(붙여넣기, 화면에 안 보임): '; stty -echo; read -r K; stty echo; echo
  umask 077; printf 'GH_TOKEN=%s\nANTHROPIC_API_KEY=%s\nISSUE=%s\n' "$T" "$K" "${ISSUE:-1}" > "$A/agent.env"
fi
chmod 600 "$A/agent.env"
docker pull -q mcr.microsoft.com/playwright:v1.63.0-noble >/dev/null && docker pull -q node:22-slim >/dev/null
echo "설치 완료. 첫 점검을 실행합니다(2~4분)…"; rm -f "$A/.last_web"; sh "$A/orvik-watch.sh" && echo "끝 — 결과는 GitHub 이슈와 ops_logs/orvik/qa 에 있습니다"
