#!/bin/sh
set -e

# Ensure writable directories exist
mkdir -p /app/.cache/bootstrap/cache
mkdir -p /app/.cache/storage/framework/cache/data
mkdir -p /app/.cache/storage/framework/sessions
mkdir -p /app/.cache/storage/framework/views
mkdir -p /app/.cache/storage/logs

# Run database migrations
php artisan migrate --force

# Clear old cached files
php artisan optimize:clear

# Rebuild Laravel caches
php artisan optimize

# Start FrankenPHP
exec frankenphp run --config /etc/frankenphp/Caddyfile --adapter caddyfile

