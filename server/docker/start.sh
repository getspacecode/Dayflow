#!/bin/sh
set -e

mkdir -p /app/.cache/bootstrap/cache
mkdir -p /app/.cache/storage/framework/cache/data
mkdir -p /app/.cache/storage/framework/sessions
mkdir -p /app/.cache/storage/framework/views
mkdir -p /app/.cache/storage/logs

php artisan migrate --force

exec /usr/local/bin/frankenphp run --config /etc/frankenphp/Caddyfile --adapter caddyfile

