# FixMate – Backend API

This repository contains the REST API for **FixMate**, a service-booking platform that connects customers with technicians. The API is built with Node.js, Express, and MongoDB.

## Tech stack

- Node.js (ES Modules)
- Express 5
- MongoDB Node.js Driver
- Better Auth JWT verification using `jose` and the JWKS endpoint
- Stripe payment integration
- CORS
- dotenv

## API capabilities

The API is organized into route modules for:

| Resource | Base path | Purpose |
|---|---|---|
| Services | `/api/services` | Service discovery and service management |
| Bookings | `/api/bookings` | Booking creation and booking workflows |
| Technician | `/api/technician` | Technician-specific operations |
| Customer | `/api/customer` | Customer-specific operations |
| Admin | `/api/admin` | Administrative operations |
| Users | `/api/users` | User-related operations |
| Payments | `/api/payments` | Payment-related operations |

The API uses role-aware authorization for customer, technician, and admin operations. Protected requests are authenticated using JWTs issued by the Better Auth configuration in the frontend application.

## Getting started

### Prerequisites

- Node.js 20 or later
- npm
- MongoDB database
- Better Auth configured in the frontend application
- Stripe account and API credentials for payment functionality

### 1. Clone the repository

```bash
git clone https://github.com/md-saim850/fixmate-server.git
cd fixmate-server
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:3000

# Better Auth JWT verification
BETTER_AUTH_URL=http://localhost:3000
AUTH_URL=http://localhost:3000

# Stripe
STRIPE_SECRET_KEY=your_stripe_secret_key
```

Use the exact Better Auth issuer/audience values configured by your authentication setup. Configure the Stripe secret key if you enable payment routes. Never commit real credentials or publish your `.env` file.

### 4. Run the API

Start the server:

```bash
node index.js
```

For development with automatic restarts:

```bash
npx nodemon index.js
```

The API runs at [http://localhost:5000](http://localhost:5000) by default.

Check the root endpoint:

```http
GET /
```

Expected response:

```
FixMate API is running!
```

## Project structure

```
fixmate-server/
├── index.js
├── routes/
│   ├── services.js
│   ├── booking.js
│   ├── technician.js
│   ├── customer.js
│   ├── admin.js
│   ├── users.js
│   └── paymentRoutes.js
├── package.json
└── .env
```

## Frontend integration

The frontend is maintained in a separate repository:

- [FixMate Frontend](https://github.com/md-saim850/fixmate-client)

For local development:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`
- API base URL: `http://localhost:5000/api`

The Express application allows the local frontend origins `http://localhost:3000` and `http://localhost:3001`, plus the origin configured in `CLIENT_URL`. Set `CLIENT_URL` to your deployed frontend origin in production.

## Authentication and authorization

Protected routes validate authentication tokens using the Better Auth JWKS endpoint and `jose`. The backend separates access by application role:

- **Customer** – customer booking and account operations
- **Technician** – technician service and booking operations
- **Admin** – administrative management operations

Do not rely on frontend checks for authorization. Always enforce permissions in the API.

## Deployment

The Express app exports the application from `index.js` and starts a local listener only when `NODE_ENV` is not `production`, making it suitable for serverless deployment platforms that consume the default export.

When deploying:

1. Configure `MONGODB_URI`, `CLIENT_URL`, and the Better Auth URL/issuer settings.
2. Configure Stripe credentials when payment functionality is enabled.
3. Set `NODE_ENV=production`.
4. Ensure the frontend's `NEXT_PUBLIC_API_URL` points to the deployed API base URL.
5. Confirm the production frontend origin is allowed by CORS.

## Author

**MD. Saim**

- GitHub: [@md-saim850](https://github.com/md-saim850)
