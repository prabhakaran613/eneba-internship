# Known limitations and scope

The following boundaries are important when evaluating this prototype.

- **Payments are simulated.** The API accepts a requested demo outcome; it is not connected to a bank, card processor or PayPal.
- **Digital keys are demo values.** The application generates strings prefixed with `DEMO-`; they are not genuine game activation codes.
- **Seller comparisons are sample UI data.** There is no real seller/offer marketplace database or seller checkout flow.
- **Search typo tolerance is not implemented.** Frontend matching supports case/whitespace normalisation and matching across product name, category and description, but it does not provide fuzzy typo correction.
- **Product search API scope:** the inspected Laravel product endpoint searches product names; broader matching is performed in the frontend over the products loaded by the client.
- **Availability data is illustrative.** Seeded platform and region mappings are demonstration metadata, not verified regional licensing information.
- **Deployment is not included.** The documentation describes preparation steps only; no public production URL is asserted.
- **Test coverage is limited.** Existing example tests and a successful local test command do not prove all business flows have comprehensive automated coverage.

These limitations should be disclosed in any demonstration or internship submission.