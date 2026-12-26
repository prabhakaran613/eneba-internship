# REST API reference

Base URL for local development: `http://127.0.0.1:8000/api`.

Send JSON requests with `Accept: application/json`. For protected endpoints, send `Authorization: Bearer <sanctum-token>`.

## Marketplace

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/marketplace-filters` | Returns platform and region options |
| GET | `/products` | Lists products |
| GET | `/products/{id}` | Shows one product |

Product listing accepts optional `search`, `category`, `platform_id`, `region_id`, `sort_by` and `sort_order`. Supported sort fields in the inspected controller are `price`, `name` and `created_at`; order is `asc` or `desc`.

## Customer authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | `/register` | Public |
| POST | `/login` | Public |
| POST | `/logout` | Customer token |
| GET | `/me` | Customer token |
| GET | `/my-orders` | Customer token |

Registration requires name, email, password and password_confirmation. Login requires email and password. Successful authentication returns a Sanctum token.

## Orders and simulated payment

| Method | Endpoint | Access |
|---|---|---|
| POST | `/orders` | Public or authenticated customer |
| POST | `/orders/{id}/simulate-payment` | Payment token |

Order creation accepts an `items` array with `product_id` and `quantity`. Guest checkout additionally requires `customer_name` and `customer_email`. The server calculates the total from database prices and validates stock.

Simulated payment requires `payment_token`, `payment_method` (`card`, `paypal` or `bank_transfer`) and `outcome` (`successful` or `failed`). This endpoint is for demonstration only.

## Administrator

| Method | Endpoint | Access |
|---|---|---|
| POST | `/admin/login` | Public login |
| POST | `/admin/logout` | Admin token |
| GET | `/admin/me` | Admin token |
| POST | `/products` | Admin token |
| PUT | `/products/{id}` | Admin token |
| DELETE | `/products/{id}` | Admin token |
| GET | `/admin/orders` | Admin token |
| GET | `/admin/orders/{id}` | Admin token |
| PUT | `/admin/orders/{id}/status` | Admin token |

Product create/update accepts product fields and optional `platform_ids[]` / `region_ids[]`. Product image uploads are validated as image files.

## Response and errors

Responses are JSON. Common HTTP statuses include 200 (success), 201 (created), 401 (unauthenticated), 403 (forbidden), 404 (not found), 409 (conflict) and 422 (validation/business-rule failure). Exact response fields depend on the controller action.

For the authoritative route list, run `php artisan route:list --path=api` in the backend folder.