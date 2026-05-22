# GeoPram Services Platform

A full-stack service ordering platform with M-Pesa integration, admin dashboard, and real-time payment tracking.

## Features

### Client Portal (`/`)
- Browse services with preview images
- Register / Login
- Order services with M-Pesa STK Push
- Real-time payment status updates with popup notifications
- View order history with status tracking

### Admin Dashboard (`/admin`)
- Login: `celestaki018@gmail.com` / `kim@7222`
- **Dashboard**: Revenue stats, total orders, completed/pending counts, recent transactions
- **Orders**: Full table with customer name, email, phone, service, amount, status, date/time, M-Pesa receipt; filter by status, search, update status
- **Services**: Create/edit/delete services with image URL preview, features list, pricing, category, duration
- **Customers**: All registered users with contact info

## Setup

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env` and fill in your values (already pre-filled).

### 3. Run Locally
```bash
cd backend
npm run dev
```

App runs at `http://localhost:5000`

### 4. Deploy to Vercel
```bash
# From project root
vercel --prod
```

Add all `.env` variables in Vercel Dashboard → Settings → Environment Variables.

## M-Pesa Notes
- Currently uses **sandbox** endpoint. For production, change URLs in `backend/routes/payments.js`:
  - `sandbox.safaricom.co.ke` → `api.safaricom.co.ke`
- Make sure `MPESA_CALLBACK_URL` is publicly accessible (use ngrok for local testing)

## Tech Stack
- **Backend**: Node.js, Express, MongoDB (Mongoose), JWT auth
- **Payments**: Safaricom M-Pesa Daraja API (STK Push)
- **Frontend**: Vanilla HTML/CSS/JS (no framework needed)
- **Deploy**: Vercel

## Service Image URLs
You can use any public image URL, e.g.:
- `https://kenyamycountry.com/lion.png`
- Any GitHub raw image URL
- Any publicly accessible image
