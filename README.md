# Full-Stack Car Pooling System

A production-ready, premium carpooling system designed with a modern glassmorphism UI, secure JWT authentication, driver/passenger workspaces, payment simulations, and real-time messaging hubs.

## Tech Stack
* **Frontend:** React.js, Vite, React Router, Lucide Icons, Vanilla CSS Variables.
* **Backend:** Node.js, Express.js, Socket.io (WebSocket), JSONWebToken (JWT), bcrypt.js.
* **Database:** MongoDB / Mongoose ODM.
  * *Zero-Config Fallback:* If no `MONGODB_URI` is supplied in the `.env` file, the server automatically spins up an in-memory database instance via `mongodb-memory-server` for instant testing.

---

## Key Features
1. **User Auth:** Hashed password signups, JWT auth tokens, and passenger-to-driver onboarding.
2. **Driver Workspace:** Post rides, specify origin/destination coordinates, available seats, pricing, set customized notes, and manage ride status (scheduled, active, completed, cancelled).
3. **Passenger Workspace:** Search available rides based on criteria (origin, destination, date, seats needed), submit reservation requests, review bookings, and execute mock Stripe payments.
4. **Real-time Chat:** Communication channel between driver and passengers of a ride with full persistent storage in MongoDB.
5. **Interactive Mapping:** Visualizes trip route routes, pins origin/destination markers, and animates a driving vehicle. Fallbacks to a premium SVG simulation when no Google Maps API is loaded.
6. **Platform Administration:** View overall platform stats (revenue, users, rides, bookings), toggle user account suspensions, and resolve safety dispute reports.

---

## Setup & Running Instructions

### Prerequisite
* [Node.js](https://nodejs.org/) installed (tested on v26).

### 1. Backend Setup
1. Open a terminal and navigate to `backend/`:
   ```bash
   cd backend
   ```
2. Create or verify `.env` parameters:
   ```env
   PORT=5000
   JWT_SECRET=carpooling_jwt_secret_token_123!
   # MONGODB_URI=mongodb://localhost:27017/carpooling
   ```
   *(Leave MONGODB_URI commented out to auto-launch the in-memory database).*
3. Install dependencies and start the service:
   ```bash
   npm install
   npm run dev
   ```
   The backend server will run on `http://localhost:5000`.

### 2. Seeding Sample Data (Optional)
To test the platform with sample listings and bookings, run the seed script:
1. Make sure you set a running MongoDB URI in `.env` (like `mongodb://localhost:27017/carpooling` or an Atlas URI) since the standalone seed script runs separate from the server and requires an active database.
2. Execute:
   ```bash
   npm run seed
   ```

### 3. Frontend Setup
1. Open a new terminal and navigate to `frontend/`:
   ```bash
   cd frontend
   ```
2. Install dependencies and launch the dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

---

## Sample Test Accounts

Use these pre-configured credentials if you seed the database, or create new ones using the registration panel:

| Name | Email | Password | Role | Vehicle Registered |
| :--- | :--- | :--- | :--- | :--- |
| **John Doe** | `john@example.com` | `password123` | Driver | Tesla Model 3 (Plate: ELEC-DRV) |
| **Sarah Connor** | `sarah@example.com` | `password123` | Driver | Honda CR-V (Plate: RXT-988) |
| **Mike Wheeler** | `mike@example.com` | `password123` | Passenger | None |
| **Emily Cooper** | `emily@example.com` | `password123` | Passenger | None |
| **System Admin** | `admin@example.com` | `password123` | Admin | None |

---

## API Specifications

### Authentication (`/api/auth`)
* `POST /register` - Register passenger or driver.
* `POST /login` - Sign in, returns user object and JWT bearer token.
* `GET /me` - Get current session profile (Requires JWT).
* `PUT /profile` - Update display info or register driver vehicle details (Requires JWT).

### Rides (`/api/rides`)
* `POST /` - Publish a ride (Driver only, requires vehicle setup).
* `GET /` - Search matching rides (Filters: `origin`, `destination`, `date`, `seats`).
* `GET /:id` - Get ride coordinates, driver profile, and bookings list.
* `PUT /:id/status` - Modify trip status (`scheduled`, `active`, `completed`, `cancelled`).

### Bookings (`/api/bookings`)
* `POST /` - Request a ride booking.
* `GET /passenger` - Retrieve all bookings made by the current user.
* `GET /driver` - Retrieve passenger requests for the driver's listings.
* `PUT /:id/status` - Confirm or cancel reservation requests.
* `POST /:id/pay` - Process mock payments.

### Administration (`/api/admin`)
* `POST /reports` - Submit a dispute report against a user/ride.
* `GET /reports` - List platform dispute reports (Admin only).
* `PUT /reports/:id/resolve` - Resolve pending reports (Admin only).
* `GET /users` - List all system accounts (Admin only).
* `PUT /users/:id/status` - Suspend or reactivate user login privileges (Admin only).
* `GET /stats` - Overall platform summaries (Admin only).
