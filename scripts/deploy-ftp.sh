#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env.deploy.local"

if [ ! -f "$ENV_FILE" ]; then
  echo "ERROR: Chưa tìm thấy $ENV_FILE" >&2
  echo "Hãy chạy: cp .env.deploy.example .env.deploy.local và điền FTP_PASS thật (KHÔNG dùng mật khẩu yếu)." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

FTP_HOST="${FTP_HOST:-free02.123host.vn}"
FTP_PORT="${FTP_PORT:-21}"
FTP_USER="${FTP_USER:-}"
FTP_PASS="${FTP_PASS:-}"
FTP_REMOTE_DIR="${FTP_REMOTE_DIR:-/public_html}"
FTP_SSL_ALLOW="${FTP_SSL_ALLOW:-true}"
RUN_BUILD_BEFORE_DEPLOY="${RUN_BUILD_BEFORE_DEPLOY:-true}"

if [ -z "$FTP_HOST" ] || [ -z "$FTP_USER" ] || [ -z "$FTP_PASS" ]; then
  echo "ERROR: Thiếu FTP_HOST, FTP_USER hoặc FTP_PASS trong $ENV_FILE." >&2
  exit 1
fi

if [ "$FTP_PASS" = "CHANGE_ME_STRONG_PASSWORD" ] || [ "$FTP_PASS" = "DeployAI" ]; then
  echo "ERROR: Bạn đang dùng mật khẩu mẫu hoặc mật khẩu yếu ('DeployAI'). Hãy đổi sang mật khẩu mạnh trên DirectAdmin rồi cập nhật $ENV_FILE!" >&2
  exit 1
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
set ftp:ssl-allow ${FTP_SSL_ALLOW}
set ftp:ssl-force false
set ssl:verify-certificate no
set net:timeout 20
set net:max-retries 3
open -u "${FTP_USER},${FTP_PASS}" -p "${FTP_PORT}" "${FTP_HOST}"
mirror --reverse --delete --verbose --parallel=4 \
  --exclude-glob .git* \
  --exclude-glob *.log \
  --exclude-glob *.sql \
  --exclude-glob *.bak \
  --exclude-glob .env* \
  --exclude ^api/config\.php$ \
  --exclude ^cgi-bin(/|$) \
  --exclude ^\.well-known(/|$) \
  "${ROOT_DIR}/public_html" "${FTP_REMOTE_DIR}"
bye
EOF

echo "==> Deploy FTP hoàn tất!"
