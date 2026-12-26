# Installation guide

## Prerequisites

- PHP 8.3 or newer
- Composer
- Node.js and npm
- Windows PowerShell, macOS Terminal or Linux shell

## Backend setup

From the repository root:

```bash
cd backend
composer install
```

Create a local environment file.

PowerShell:
```powershell
Copy-Item .env.example .env
php artisan key:generate
New-Item -ItemType File -Force database/database.sqlite
```

macOS/Linux:
```bash
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
```

Set `DB_CONNECTION=sqlite` in `backend/.env`, then run:

```bash
php artisan migrate
php artisan db:seed
php artisan serve
```

The local API normally listens at `http://127.0.0.1:8000`.

## Frontend setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite normally serves the frontend at `http://localhost:5173`.

## Local API address

The inspected frontend source contains calls to `http://127.0.0.1:8000`. Before deploying, move this value into a Vite environment variable (for example `VITE_API_BASE_URL`) and update all API calls to use it. Do not put secrets in Vite variables; values prefixed with `VITE_` are exposed to the browser.

## Troubleshooting

- If API requests fail, confirm the Laravel server is running and CORS allows the frontend origin.
- If migrations fail, confirm the SQLite file exists and `DB_CONNECTION=sqlite`.
- If dependencies are missing, rerun `composer install` or `npm install` in the appropriate folder.