#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
FRONTEND_DIR="$ROOT_DIR/frontend-src"
OUT_DIR="$FRONTEND_DIR/out"
PUBLIC_DIR="$ROOT_DIR/public_html"

echo "==> [1/4] Kiểm tra dependencies frontend..."
if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  echo "    Chưa có node_modules, đang chạy npm ci..."
  npm --prefix "$FRONTEND_DIR" ci
fi

echo "==> [2/4] Build Next.js Static Export..."
npm --prefix "$FRONTEND_DIR" run build

if [ ! -f "$OUT_DIR/index.html" ]; then
  echo "ERROR: Không tìm thấy $OUT_DIR/index.html sau khi build!" >&2
  exit 1
fi

echo "==> [3/4] Đồng bộ frontend-src/out/ -> public_html/ (bảo vệ api/ và .htaccess)..."
rsync -a --delete \
  --exclude='api/' \
  --exclude='api/**' \
  --exclude='.htaccess' \
  "$OUT_DIR/" "$PUBLIC_DIR/"

echo "==> [4/4] Xác minh cấu trúc public_html/..."
for required in \
  "$PUBLIC_DIR/index.html" \
  "$PUBLIC_DIR/icon.svg" \
  "$PUBLIC_DIR/.htaccess" \
  "$PUBLIC_DIR/api/auth.php" \
  "$PUBLIC_DIR/api/bootstrap.php" \
  "$PUBLIC_DIR/api/config.php" \
  "$PUBLIC_DIR/api/health.php" \
  "$PUBLIC_DIR/api/tournaments.php"; do
  if [ ! -f "$required" ]; then
    echo "ERROR: Thiếu file bắt buộc: $required" >&2
    exit 1
  fi
done

echo "Hoàn tất đồng bộ build vào public_html/."
