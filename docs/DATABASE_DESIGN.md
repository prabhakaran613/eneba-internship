# Database design

The schema is defined by Laravel migrations in `backend/database/migrations`. The local development database is SQLite.

## Main entities

| Table | Purpose |
|---|---|
| `users` | Customer and administrator accounts; admin flag distinguishes administrators |
| `personal_access_tokens` | Sanctum API tokens |
| `products` | Product catalogue, price, category, image path and stock |
| `platforms` | Platform filter options |
| `regions` | Region filter options |
| `product_platform` | Many-to-many product/platform mapping |
| `product_region` | Many-to-many product/region mapping |
| `orders` | Customer details, total, order status and payment-demo metadata |
| `order_items` | Product, quantity and unit price captured for each order line |
| `digital_keys` | Demo key strings associated with an order item |

## Relationships

- A product belongs to many platforms and many regions.
- An order has many order items.
- An order item belongs to a product and can have multiple digital-key records.
- A customer can have many orders.
- An order can be associated with a user account; guest orders may have no user ID.

## Integrity and business rules

Foreign keys and unique constraints are used in migrations. Product deletion is rejected when the product is referenced by an order item. Order creation uses a database transaction and locks products while checking and reserving stock. Prices are read from the database rather than trusted from the browser.

## Seed data

`MarketplaceFilterSeeder` creates platform and region options. `ProductAvailabilitySeeder` attaches demonstration platform/region availability to existing products. These mappings are sample project data and should not be interpreted as verified commercial licence restrictions.

Do not commit the local `database.sqlite` file. Recreate the schema with migrations and seeders.