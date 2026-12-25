FROM composer:2 AS vendor

WORKDIR /app
ENV COMPOSER_ALLOW_SUPERUSER=1

COPY server/composer.json server/composer.lock ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-scripts --optimize-autoloader --ignore-platform-req=ext-pdo_pgsql

FROM dunglas/frankenphp:php8.4-trixie AS app

WORKDIR /app

RUN install-php-extensions pdo_pgsql

COPY --from=vendor /app/vendor ./vendor
COPY server/ ./

COPY server/docker/Caddyfile /etc/frankenphp/Caddyfile
COPY server/docker/start.sh /usr/local/bin/start-dayflow

RUN chmod +x /usr/local/bin/start-dayflow \
    && mkdir -p /app/.cache/bootstrap/cache \
       /app/.cache/storage/framework/cache/data \
       /app/.cache/storage/framework/sessions \
       /app/.cache/storage/framework/views \
       /app/.cache/storage/logs \
    && chmod -R 777 /app/.cache

CMD ["/usr/local/bin/start-dayflow"]
