# Testing guide

## Backend

From `backend/`:

```bash
php artisan test
```

To inspect registered API routes:

```bash
php artisan route:list --path=api
```

The repository includes Laravel's example Feature and Unit test files. A passing test command alone does not demonstrate comprehensive coverage of marketplace, payment, stock, authentication or admin workflows. Add focused tests for these behaviours before production use.

## Frontend production build

From `frontend/`:

```bash
npm run build
```

This runs the TypeScript project build and Vite production bundling.

## Manual smoke-test checklist

- [ ] Frontend loads and retrieves products from the API.
- [ ] Search, category, platform and region filters work individually and together.
- [ ] Sorting by price ascending and descending works.
- [ ] Product details display the correct product and stock.
- [ ] Cart quantity changes update the subtotal.
- [ ] Checkout rejects invalid quantities and insufficient stock.
- [ ] Server-side order total uses database prices.
- [ ] Customer registration, login, logout and order history work.
- [ ] Admin login and protected product/order actions reject non-admin users.
- [ ] Simulated payment success and failure behave as expected.
- [ ] Demo key records appear only after simulated successful payment.
- [ ] Layout is checked at desktop, tablet and mobile widths.

Record actual test results and environment details when submitting the project. Do not claim untested items as passed.