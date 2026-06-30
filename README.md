# 🏨 Northin.com — Full-Stack Hotel Booking System

A complete hotel booking website with real backend, database, auth, and payment.

---

## 🚀 HOW TO RUN (3 steps)

### Step 1 — Install Node.js
Download from https://nodejs.org (LTS version)

### Step 2 — Install dependencies
Open terminal in the `northin-full/` folder and run:
```bash
npm install
```

### Step 3 — Start the server
```bash
npm start
```

Open your browser → **http://localhost:3000**

That's it! The database seeds itself automatically on first run.

---

## 📁 PROJECT STRUCTURE

```
northin-full/
├── server.js               ← Express server (entry point)
├── .env                    ← Config (port, JWT secret, etc.)
├── package.json
│
├── config/
│   ├── database.js         ← NeDB file-based database setup
│   └── seed.js             ← Seeds 6 rooms on first run
│
├── middleware/
│   └── auth.js             ← JWT authentication middleware
│
├── routes/
│   ├── auth.js             ← /api/auth/* (login, register, profile)
│   ├── rooms.js            ← /api/rooms/* (list, detail, availability)
│   └── bookings.js         ← /api/bookings/* (create, list, cancel)
│
├── data/                   ← Auto-created database files (.db)
│   ├── users.db
│   ├── bookings.db
│   ├── rooms.db
│   └── payments.db
│
└── frontend/               ← Static website files
    ├── index.html
    ├── css/style.css
    ├── js/app.js
    └── images/
        ├── rooms/          ← Add room photos here
        └── gallery/        ← Add gallery photos here
```

---

## 🌐 API ENDPOINTS

### Auth
| Method | Endpoint                   | Auth | Description          |
|--------|----------------------------|------|----------------------|
| POST   | /api/auth/register         | No   | Create account       |
| POST   | /api/auth/login            | No   | Sign in, get JWT     |
| GET    | /api/auth/me               | Yes  | Get current user     |
| PUT    | /api/auth/profile          | Yes  | Update name/phone    |
| PUT    | /api/auth/change-password  | Yes  | Change password      |

### Rooms
| Method | Endpoint                       | Auth | Description           |
|--------|--------------------------------|------|-----------------------|
| GET    | /api/rooms                     | No   | List all rooms        |
| GET    | /api/rooms/:id                 | No   | Get single room       |
| GET    | /api/rooms/:id/availability    | No   | Check date conflicts  |

### Bookings
| Method | Endpoint              | Auth | Description                  |
|--------|-----------------------|------|------------------------------|
| POST   | /api/bookings         | Yes  | Create booking + payment     |
| GET    | /api/bookings/my      | Yes  | My booking history           |
| GET    | /api/bookings/:id     | Yes  | Single booking details       |
| DELETE | /api/bookings/:id     | Yes  | Cancel booking               |

---

## 🖼️ HOW TO ADD IMAGES

1. Find hotel images at https://unsplash.com (search "luxury hotel room")
2. Place them in the correct folder:
   ```
   frontend/images/rooms/classic-room.jpg
   frontend/images/rooms/deluxe-suite.jpg
   frontend/images/rooms/executive-suite.jpg
   frontend/images/rooms/penthouse.jpg
   frontend/images/rooms/garden-villa.jpg
   frontend/images/rooms/heritage-room.jpg
   ```
3. In `frontend/index.html`, find the comment in each room card:
   ```html
   <!-- To add image: replace the div below with: <img src="images/rooms/classic-room.jpg" alt="Classic Room"> -->
   <div class="rph" ...>🏨</div>
   ```
   Replace the `<div class="rph">` with the `<img>` tag shown in the comment.

---

## 🌐 DEPLOY TO northin.com

### Option A — Railway (easiest, free tier)
1. Go to https://railway.app
2. Connect GitHub repo
3. Set environment variables from `.env`
4. Add custom domain `northin.com` in settings

### Option B — Render (free tier)
1. Go to https://render.com → New Web Service
2. Connect repo, set Build: `npm install`, Start: `npm start`
3. Add custom domain

### Option C — VPS (DigitalOcean / AWS)
```bash
git clone your-repo && cd northin-full
npm install
# Install PM2 for background running
npm install -g pm2
pm2 start server.js --name northin
pm2 save && pm2 startup
```
Then point your domain's DNS A record to the server IP.

---

## 💳 REAL PAYMENT (Stripe)

The current system simulates payment. To use real Stripe:

1. Sign up at https://stripe.com
2. Get your keys and update `.env`:
   ```
   STRIPE_SECRET_KEY=sk_live_your_key
   ```
3. In `routes/bookings.js`, replace the simulated payment block:
   ```javascript
   const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
   const charge = await stripe.paymentIntents.create({
     amount: totalAmount * 100, // cents
     currency: 'usd',
     payment_method: paymentMethodId,
     confirm: true,
   });
   ```

---

## 🔐 SECURITY FEATURES
- Passwords hashed with bcryptjs (12 rounds)
- JWT tokens with 7-day expiry
- Protected routes via Bearer token middleware
- Double-booking conflict prevention
- Cancellation protection (no cancels within 24 hrs of check-in)
- Input validation on all API endpoints

---

## ⚙️ ENVIRONMENT VARIABLES (.env)

```
PORT=3000
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d
NODE_ENV=production
DB_PATH=./data
STRIPE_SECRET_KEY=sk_test_...
```
