#!/bin/sh
# One-line Orvik server update on the NAS (D020): sudo orvik-update <7-char sha>
#   backup DB → swap image tag → pull/up (orvik-app only, never --remove-orphans) → healthz check → auto rollback on failure.
# Install once: curl -fsSL https://eodnsrl1-create.github.io/orvik-web/ops/orvik-update.sh | sudo tee /usr/local/bin/orvik-update >/dev/null && sudo chmod 755 /usr/local/bin/orvik-update
set -u
SHA="${1:-}"; DIR=/volume1/docker/orvik/deploy; F="$DIR/docker-compose.yml"; LOG=/volume1/docker/ops_logs/orvik
case "$SHA" in [0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]) ;; *) echo "사용법: sudo orvik-update <커밋 7자리>"; exit 2 ;; esac
[ "$(id -u)" = 0 ] || { echo "sudo로 실행하세요"; exit 2; }
cd "$DIR" || exit 2
OLD=$(sed -n 's/.*orvik-server:sha-\([0-9a-f]\{7\}\).*/\1/p' "$F" | head -1)
[ -n "$OLD" ] || { echo "이미지 줄을 못 찾음: $F"; exit 2; }
[ "$OLD" = "$SHA" ] && { echo "이미 sha-$SHA 입니다"; curl -s localhost:2568/healthz | head -c 120; echo; exit 0; }
mkdir -p "$LOG/db_backup"; STAMP=$(date +%m%d_%H%M)
mkdir -p "$LOG/db_backup/${STAMP}_pre_${SHA}" && cp /volume1/docker/orvik/data/orvik.db* "$LOG/db_backup/${STAMP}_pre_${SHA}/" || { echo "백업 실패 — 중단"; exit 1; }
sed -i "s/orvik-server:sha-$OLD/orvik-server:sha-$SHA/" "$F"
up() { docker compose -f "$F" pull orvik-app >/dev/null 2>&1 && docker compose -f "$F" up -d orvik-app >/dev/null 2>&1; }
ok() { for i in 1 2 3 4 5 6 7 8 9 10; do sleep 3; curl -s localhost:2568/healthz | grep -q "\"sha\":\"$1" && return 0; done; return 1; }
if up && ok "$SHA"; then
  echo "성공: $OLD → $SHA"; curl -s localhost:2568/healthz | head -c 120; echo
  echo "$(date '+%F %T') $OLD -> $SHA ok" >> "$LOG/update.log"
else
  echo "실패 — 되돌리는 중 ($SHA → $OLD)"; sed -i "s/orvik-server:sha-$SHA/orvik-server:sha-$OLD/" "$F"; docker compose -f "$F" up -d orvik-app >/dev/null 2>&1
  ok "$OLD" && echo "되돌림 완료 ($OLD)" || echo "되돌림도 실패 — DEV에 알려 주세요"
  echo "$(date '+%F %T') $OLD -> $SHA FAILED, rolled back" >> "$LOG/update.log"; exit 1
fi
