# Nayem's Kitchen Diary — Full-Stack MERN Bakery E-Commerce

> **Fresh • Delicious • Sweet • Tasty**

A production-ready, responsive MERN stack E-Commerce web application built for **Nayem's Kitchen Diary** with role-based access control (`user`, `admin`, `superadmin`), **SSLCommerz (bKash, Nagad, Rocket, Cards)** + **Cash on Delivery (COD)** checkout, live order tracking, Cloudinary/URL image uploads, and Vercel serverless deployment configs.

---

## Folder Structure

```text
/
├── package.json              # Root helper scripts
├── client/                   # React + Vite + Tailwind CSS + Framer Motion
│   ├── public/
│   │   ├── logo.png          # Brand emblem
│   │   └── images/           # Local high-res bakery photography
│   ├── src/
│   │   ├── components/       # Navbar, Footer, CartDrawer, ProductCard, StatusBadge, ProtectedRoute
│   │   ├── context/          # AuthContext, CartContext, SettingsContext
│   │   ├── lib/              # Axios API client & format helpers
│   │   └── pages/            # Home, Shop, ProductDetails, Cart, Checkout, Payment, Auth, Dashboard, Admin
│   ├── .env.example
│   └── vercel.json
└── server/                   # Node.js + Express + Mongoose API
    ├── api/index.js          # Vercel serverless entry point
    ├── src/
    │   ├── config/           # Cached MongoDB connector & Cloudinary helper
    │   ├── controllers/      # auth, product, order, payment (SSLCommerz), admin, settings
    │   ├── middleware/       # verifyToken, isAdmin, isSuperAdmin, Multer upload, errorHandler
    │   ├── models/           # User, Product, Order, SiteSettings
    │   ├── routes/           # Express routers
    │   ├── utils/            # JWT, slugify, order calculation service, helpers
    │   ├── app.js
    │   ├── server.js
    │   └── seed.js           # Seeds Super Admin, demo accounts, settings, 8 products & 3 sample orders
    ├── .env.example
    └── vercel.json
```

---

## Quick Start (Local Development)

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in both `/server` and `/client`:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Update `server/.env`:
- Set `MONGO_URI` to your MongoDB Atlas connection string (or local MongoDB URI).
- Set `JWT_SECRET` to a long random string (32+ characters).
- Optional: set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` for cloud image uploads (without Cloudinary, local dev saves uploads to `server/uploads/` and admins can always paste image URLs).
- Optional: register a free sandbox store at [SSLCommerz Developer](https://developer.sslcommerz.com/registration/) and set `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASS`. While empty, setting `ALLOW_PAYMENT_SIMULATION=true` activates the built-in Sandbox Simulator page so you can test **bKash / Nagad / Rocket / Card** success, fail, and cancel flows end-to-end.

### 2. Install Dependencies

```bash
npm run install:all
```

### 3. Seed Database (Super Admin + 8 Bakery Items)

```bash
npm run seed
```

Default seeded accounts (change passwords immediately before going live):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `superadmin@nayemskitchendiary.com` | `SuperAdmin@123` |
| **Admin** | `admin@nayemskitchendiary.com` | `Admin@123` |
| **Customer** | `customer@nayemskitchendiary.com` | `Customer@123` |

### 4. Run Dev Servers

In two terminals:

```bash
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Vite React App (http://localhost:5173)
npm run dev:client
```

---

## Role-Based Access Control (RBAC)

Every protected endpoint is guarded strictly on the server with `verifyToken`, `isAdmin`, and `isSuperAdmin`:

- **Customer (`user`):** Browse, search/filter, add to cart, checkout (COD or Online), track live status (`Pending → Baking → Out for Delivery → Delivered`), cancel pending orders, edit profile.
- **Admin (`admin`):** Everything a customer can do + `/admin` dashboard: operational stats, full Product CRUD (with weight/flavor variants and image upload/URL), view & update all customer order statuses.
- **Super Admin (`superadmin`):** Everything an Admin can do + Full Store Analytics (Total Revenue, Paid Revenue, 14-day Trend Chart, Status Breakdown, Active Users, Top-Selling Items), Users & Role Management (promote/demote `user` ↔ `admin`, delete accounts), and Site Settings (store open/close toggle, delivery charges, promo banner & coupon code, contact info).

---

## Switching Payment Providers

All payment logic lives cleanly inside `server/src/controllers/paymentController.js`:
- **SSLCommerz Sandbox → Live:** Set `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASS`, and `SSLCOMMERZ_IS_LIVE=true` in `server/.env`.
- **Stripe Adapter:** Set `PAYMENT_PROVIDER=stripe` and `STRIPE_SECRET_KEY=...`, then plug in `stripe.checkout.sessions.create` inside `initiateSSLCommerz`.

---

## Deploying to Vercel (Free Tier)

Deploy `/server` and `/client` as two separate Vercel projects from the same repository:

1. **Deploy `/server`:**
   - Root Directory: `server`
   - `vercel.json` automatically routes all requests to `api/index.js`.
   - Set env vars in Vercel: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your deployed frontend URL), `SERVER_URL` (your deployed backend URL), `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, plus Cloudinary & SSLCommerz keys if using them.
2. **Deploy `/client`:**
   - Root Directory: `client`
   - Build Command: `npm run build` / Output Directory: `dist`
   - Set env var: `VITE_API_URL=https://<your-server-domain>.vercel.app/api`
   - `vercel.json` handles SPA client-side routing rewrites.
