# Notifications and optimistic UX

The web client must not call Novu or Firebase Admin directly. Provider credentials and recipient authorization remain on the API.

## Message flow

1. `useMessaging` inserts an optimistic message immediately and marks it as sending.
2. The authenticated request carries a stable `clientMessageId`.
3. NestJS validates and persists the message, then enqueues the notification in the Firestore outbox.
4. The API response is no longer coupled to Novu/FCM delivery.
5. Socket.IO broadcasts the persisted message and read-state events; the hook reconciles the optimistic item.
6. The outbox worker delivers Novu/FCM after commit.

## Important

- Never announce a message, proposal acceptance, or appointment change before the API confirms it.
- Do not add a second client-side push trigger; the API already owns notification creation and provider delivery.
- Keep the existing Socket.IO events and FCM service-worker handling.
- The notification UI should refresh from the authenticated notification API after receiving the existing notification event.
