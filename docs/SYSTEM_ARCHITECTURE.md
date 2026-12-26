# System architecture

## High-level structure

The browser runs the React/TypeScript application. It calls the Laravel REST API over HTTP. Laravel validates requests, applies business rules, accesses the database through Eloquent models, and returns JSON.

```text
Browser
  React + TypeScript + Vite
       |
       | HTTP / JSON
       v
Laravel 13 REST API
  Controllers -> Models / Services
       |
       v
SQLite (local development)
```

## Frontend

The frontend source is under `frontend/src`. The main marketplace experience is in `App.tsx` and its styles. Admin screens are under `src/admin`. Product images are served from `frontend/public/products`.

The client handles presentation, search matching, cart state and calls to the API. The backend remains authoritative for product prices, stock checks and order creation.

## Backend

- Routes: `backend/routes/api.php`
- Controllers: `backend/app/Http/Controllers/API`
- Models: `backend/app/Models`
- Stock restoration service: `backend/app/Services/OrderStockService.php`
- Schema changes: `backend/database/migrations`
- Seed data: `backend/database/seeders`

## Authentication

Laravel Sanctum personal access tokens protect customer and admin endpoints. The admin middleware checks the user's administrator flag. Customer order history is scoped to the authenticated customer's user ID.

## Order lifecycle

The order endpoint validates item IDs and quantities, re-reads prices from the database, locks products during stock checks, creates order and order-item records in a transaction, and reserves stock. The demo payment endpoint verifies the payment token, records the simulated outcome and creates demo digital-key records on simulated success. Unpaid cancelled/expired orders can have reserved stock restored through the stock service.