# dayflow

Personal productivity mobile app: Expo/React Native client with a Laravel/Lighthouse GraphQL API.

## Client

```bash
cd client
cp .env.example .env
# Set EXPO_PUBLIC_API_URL to a reachable API URL ending in /api.
# Local device/emulator dev needs your machine's LAN IP or HTTPS tunnel;
# production builds require an HTTPS URL.
npm install
npm start
```

Quality checks:

```bash
npm run check   # typecheck + lint + tests
```

Release builds use EAS (`client/eas.json`):

```bash
cd client
npx eas-cli@latest build -p android --profile production
npx eas-cli@latest build -p ios --profile production
```

`com.dayflow.app` is the placeholder Android/iOS application ID in `app.json`; change it before the first store release if desired.

## Server

```bash
cd server
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate
php artisan serve --host=0.0.0.0
```

Configure PostgreSQL/Neon and S3 values in `.env` for deployed environments. Production requirements: `APP_ENV=production`, `APP_DEBUG=false`, HTTPS `APP_URL`, `SESSION_SECURE_COOKIE=true`, and real mail settings for verification/password-reset emails.

Checks:

```bash
php artisan test
php artisan lighthouse:validate-schema
```
