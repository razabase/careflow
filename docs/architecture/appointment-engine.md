# Phase 7: Appointment Engine

The appointment aggregate owns booking, rescheduling, cancellation, check-in, consultation, completion, and no-show transitions. The executable state machine rejects impossible transitions and increments its optimistic version with every valid change.

Booking uses three defenses in order: an idempotency key, a short Redis lock for the doctor/branch/time interval, and a MongoDB transaction with a versioned conflict query. A successful transaction writes an outbox event. Payment confirmation, notifications, queue projection, and analytics consume that event asynchronously and idempotently.

Walk-ins use the same aggregate with a `walk_in` source and create an ordered queue entry atomically. The queue is a projection of check-in and visit events; it is never an alternate appointment source of truth.
