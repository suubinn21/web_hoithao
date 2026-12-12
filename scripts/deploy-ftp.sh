#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env.deploy.local"

if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

FTP_HOST="${FTP_HOST:-}"
FTP_PORT="${FTP_PORT:-21}"
FTP_USER="${FTP_USER:-}"
FTP_PASS="${FTP_PASS:-}"
FTP_REMOTE_DIR="${FTP_REMOTE_DIR:-/public_html}"
FTP_SSL_ALLOW="${FTP_SSL_ALLOW:-true}"
RUN_BUILD_BEFORE_DEPLOY="${RUN_BUILD_BEFORE_DEPLOY:-true}"

if [ -z "$FTP_HOST" ] || [ -z "$FTP_USER" ] || [ -z "$FTP_PASS" ]; then
  echo "ERROR: Thiếu FTP_HOST, FTP_USER hoặc FTP_PASS (hãy điền trong $ENV_FILE hoặc truyền qua biến môi trường)." >&2
  exit 1
fi

if [ "$FTP_PASS" = "CHANGE_ME_STRONG_PASSWORD" ]; then
  echo "ERROR: Bạn đang dùng mật khẩu mẫu. Hãy cập nhật mật khẩu FTP thật!" >&2
  exit 1
fi

if [ "${#FTP_PASS}" -lt 12 ]; then
  echo "WARNING: Mật khẩu FTP hiện tại ngắn hơn 12 ký tự. Khuyến nghị đổi sang mật khẩu mạnh (>= 16 ký tự) trên DirectAdmin." >&2
fi

if ! command -v lftp >/dev/null 2>&1; then
  echo "ERROR: Chưa cài đặt 'lftp'. Cài đặt trên Ubuntu/Debian bằng: sudo apt-get install -y lftp" >&2
  exit 1
fi

if [ "$RUN_BUILD_BEFORE_DEPLOY" = "true" ]; then
  bash "$ROOT_DIR/scripts/sync-build.sh"
fi

if command -v php >/dev/null 2>&1; then
  for f in "$ROOT_DIR"/public_html/api/*.php; do
    php -l "$f" >/dev/null
  done
  echo "==> Kiểm tra cú pháp PHP OK."
fi

echo "==> Đang đẩy public_html/ lên $FTP_HOST:$FTP_REMOTE_DIR (loại trừ api/config.php)..."
lftp <<EOF
set cmd:fail-exit true
set ftp:ssl-allow ${FTP_SSL_ALLOW}
set ftp:ssl-force false
set ssl:verify-certificate no
set net:timeout 25
set net:max-retries 3
open -u "${FTP_USER},${FTP_PASS}" -p "${FTP_PORT}" "${FTP_HOST}"
mirror --reverse --delete --verbose --parallel=2 \
  --exclude-glob '.git*' \
  --exclude-glob '*.log' \
  --exclude-glob '*.sql' \
  --exclude-glob '*.bak' \
  --exclude-glob '.env*' \
  --exclude '^api/config\.php$' \
  --exclude '^cgi-bin(/|$)' \
  --exclude '^\.well-known(/|$)' \
  "${ROOT_DIR}/public_html" "${FTP_REMOTE_DIR}"
bye
EOF

echo "==> Deploy FTP hoàn tất!"
