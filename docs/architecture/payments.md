# Phase 8: Payments and Subscriptions

Billing uses integer minor units and ISO currency codes. Invoices, payment transitions, refunds, wallet ledger entries, subscription usage, and provider webhook receipts are append-only financial evidence.

Stripe, Razorpay, and Cashfree adapters implement a single provider port. Every inbound webhook verifies its provider signature, stores an immutable receipt under a unique provider/event index, and is processed via the outbox/worker path. Provider retries cannot create a second charge because payment commands require tenant-scoped idempotency keys.

The implemented `PaymentIntent` state machine permits only created → action/authorized/failed/cancelled, authorized → captured, and captured → refunded. Refund limits are checked against captured ledger totals before an adapter call.
