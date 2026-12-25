FROM dunglas/frankenphp:php8.4-trixie AS app

WORKDIR /app

RUN install-php-extensions pdo_pgsql

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

COPY server/composer.json server/composer.lock ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-scripts --optimize-autoloader

COPY server/ ./

COPY server/docker/Caddyfile /etc/frankenphp/Caddyfile
COPY server/docker/start.sh /usr/local/bin/start-dayflow
RUN chmod +x /usr/local/bin/start-dayflow \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chmod -R ug+rwX storage bootstrap/cache

CMD ["/usr/local/bin/start-dayflow"]
