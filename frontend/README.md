# MessMate frontend

## Run locally

```powershell
npm install
npm run dev
```

The app expects the Gin API at `http://localhost:8080/api`. Set `VITE_API_URL` to override the API base URL, then run `npm run build` to create the production app in `dist`.

The backend must allow the frontend's origin in `CORS_ORIGINS`.

## Backend API limitations surfaced in the UI

- `POST /api/otp/send` stores an OTP in Redis but does not deliver it. Registration therefore needs an SMS delivery provider (or an operator-provided code); the frontend does not expose OTPs.
- There is no customer profile read/update API, so customer account details are read-only after login.
- Public mess responses do not include an address, and the order APIs do not provide payment or delivery-provider integration. The UI does not invent these details or simulate payment.
- Admin order status changes use only the supported `confirmed`, `cancelled`, `out_for_delivery`, and `delivered` statuses.
