# Maol Payment dashboard

Staff console for `maol_payment`: payments, connected apps, payment and messaging providers, API activity, staff and roles. It talks only to maol_payment's `/api/v1/console` API.

## Run it

```bash
cp .env.example .env.local   # point MAOL_PAYMENT_API_URL at maol_payment
npm install
npm run dev                  # http://localhost:3100
```

For production: `npm run build`, then `npm start` (or `npx next start -p $PORT`). Serve it over HTTPS.

## Super admins

maol_payment creates these accounts when it starts, if they do not exist yet:

```
CONSOLE_SUPER_ADMINS=first@example.com,second@example.com
CONSOLE_SUPER_ADMIN_PASSWORD=...
```

Existing accounts are never changed, so the password can be removed after the first start.

## How access works

- The session token is kept in an httpOnly cookie. `src/app/api/console` adds it to each call, so page scripts never see it.
- Hiding a page or button here is only for convenience. maol_payment checks the permission on every request.
- Permissions and built-in roles are defined in `maol_payment/internal/console/permissions.go`.

## Where the numbers come from

- Payments, webhooks and provider calls come from maol_payment's own tables, so past data shows up.
- Messaging and API activity start from the day the updated `maol_service` and `maol_payment` are deployed. `maol_service` reports over RabbitMQ (`usage.exchange`), so both must use the same broker. Entries are kept for `CONSOLE_LOG_RETENTION_DAYS` (90 by default).
