
# Eneba – Digital Game Marketplace

A full-stack digital marketplace web application inspired by Eneba. Users can browse digital game products, search and filter the catalogue, manage a shopping cart, register or log in, and place orders. Administrators can manage products and monitor customer orders.

## Features

### Customer Features
- Browse available digital game products.
- Search products and filter by marketplace options.
- View product details and prices.
- Add products to a shopping cart.
- Register and log in to a customer account.
- Place orders and view order information.
- Simulated checkout and payment workflow.

### Administrator Features
- Secure administrator login.
- View and manage products.
- Add, edit and delete products.
- Upload product images.
- View customer orders.
- Update order statuses.

## Technology Stack

**Frontend**
- React
- TypeScript
- Vite
- CSS

**Backend**
- PHP
- Laravel
- Laravel Sanctum
- REST API

**Database**
- SQLite for local development.
- PostgreSQL or another supported database for production, depending on deployment configuration.

## Project Structure

```text
eneba-internship/
├── backend/       # Laravel backend and REST API
├── docs/          # Project documentation
├── src/           # React frontend source
├── public/        # Static frontend assets
├── index.html
├── package.json
├── package-lock.json
├── vite.config.ts
└── README.md
```

## Local Installation

### Requirements
- Node.js and npm
- PHP
- Composer
- A supported database

### Frontend

Install dependencies:

```bash
npm install
```

Create a `.env` file in the project root:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

### Backend

Open a terminal in the `backend` directory:

```bash
composer install
```

Configure the backend environment using `.env.example`, generate the application key, configure the database, and run migrations:

```bash
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

The local backend runs at:

```text
http://127.0.0.1:8000
```

## API Overview

The backend provides API functionality for:

- Product management
- Customer registration and authentication
- Administrator authentication
- Order creation and management
- Marketplace filters
- Simulated payment processing

## Deployment

The application can be deployed using:

- Vercel for the React frontend.
- Render for the Laravel backend.
- PostgreSQL for the production database.

Set `VITE_API_BASE_URL` in the frontend deployment environment to the deployed backend URL.

## Important Note

This is an internship project developed for educational and demonstration purposes. The checkout/payment functionality is simulated and does not process real financial transactions.

## Author

Developed as an internship full-stack web development project.
