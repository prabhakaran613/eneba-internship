# User guide

## Customer journey

1. Open the marketplace in a browser.
2. Browse the product catalogue or search by a product name, category or description.
3. Narrow the catalogue with category, platform and region filters. Change sorting as required.
4. Open a product to inspect its description, price and available stock.
5. Add products to the cart and adjust quantities.
6. Proceed to checkout and provide customer details if checking out as a guest.
7. Submit the order. The backend recalculates prices and validates stock.
8. Use the demo payment flow to simulate a successful or failed payment.
9. For a successful simulated payment, demo key strings are generated and associated with the order.
10. Registered customers can sign in and view their order history.

## Customer account

Register with a name, email and password. Sign in to receive a token. The token is used for protected customer actions such as viewing order history and logging out.

## Administrator

An administrator signs in through the admin login interface. The protected admin area supports product management and order review/status management. Admin endpoints require a Sanctum token and the admin middleware.

Administrator credentials are not included in this repository. Create or configure an administrator securely in your local environment.

## Important

The payment and key-delivery process is simulated. Do not enter real payment-card information or treat generated demo keys as redeemable game codes.