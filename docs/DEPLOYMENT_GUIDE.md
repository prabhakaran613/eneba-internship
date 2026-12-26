# Deployment guide

Deployment has not been performed or verified by this documentation. Treat this as a preparation checklist, not a claim that the app is already online.

## Before deploying

1. Rotate any administrator password that was used during development and revoke old access tokens.
2. Confirm no `.env`, SQLite database, logs, cache files, dependencies or credentials are committed.
3. Move the frontend API base URL out of hard-coded localhost values and into a Vite environment variable.
4. Configure production CORS to allow only the deployed frontend origin.
5. Choose a production database such as managed PostgreSQL and test all migrations against it.
6. Configure persistent storage for uploaded product images.
7. Set `APP_ENV=production`, `APP_DEBUG=false`, a secure `APP_KEY`, and production database credentials through the hosting provider's secret manager.
8. Create an administrator through a secure provisioning process; never hard-code credentials in source control.
9. Use HTTPS and review token/session handling, rate limiting, logging and backups.

## Frontend

A Vite frontend can be built with:

```bash
npm install
npm run build
```

Deploy the generated `frontend/dist` directory to a static hosting provider. Set the API URL environment variable at build time.

## Backend

Deploy the Laravel application to a PHP-capable host. Configure environment variables, install Composer dependencies, run migrations, configure storage and ensure the public web root points to Laravel's `public/` directory.

## Database and storage

SQLite on an ephemeral hosting filesystem is not a suitable production database. Use a managed database and persistent object/file storage for uploaded product images. Back up the database and test restore procedures.

## Production gate

Do not enable real purchases until a genuine payment provider, secure webhook verification, genuine licensed key inventory, refunds, monitoring and relevant legal/compliance requirements are implemented and tested.