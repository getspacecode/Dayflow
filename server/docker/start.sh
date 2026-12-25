#!/bin/sh
set -e

php artisan migrate --force
php artisan storage:link || true
php artisan optimize:clear
php artisan optimize

exec frankenphp run --config /etc/frankenphp/Caddyfile --adapter caddyfile
