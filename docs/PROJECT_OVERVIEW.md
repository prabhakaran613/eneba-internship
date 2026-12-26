# Project overview

## Purpose

An academic/internship marketplace prototype inspired by digital game stores. The application demonstrates a product catalogue, shopping cart, customer accounts, checkout/order lifecycle, simulated payment, demo digital-key delivery, and administrative operations.

## Main capabilities

- Browse products supplied by the Laravel API.
- Search product name, category and description in the frontend.
- Filter by category, platform and region; sort by price, name or creation date.
- View product information and stock.
- Add products to a cart and submit an order.
- Register and sign in as a customer; view authenticated order history.
- Use a protected admin area for product and order management.
- Simulate payment success/failure and generate demo key strings.

## Stack

- React 19, TypeScript and Vite 8.
- PHP 8.3+ and Laravel 13.
- Laravel Sanctum for token authentication.
- SQLite for local development.

## Important scope boundary

This is not a production commerce system. Payment is simulated; demo keys are generated strings, not genuine game licences; seller comparisons shown in the product UI are sample data, not offers backed by a seller database. See [limitations](LIMITATIONS.md).