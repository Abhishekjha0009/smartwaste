# ♻️ SmartWaste — Next-Gen AI Municipal Waste Management System

SmartWaste is an enterprise-grade full-stack MERN (MongoDB, Express, React, Node.js) web application designed for smart urban sanitation management. It features computer vision AI waste classification, real-time status tracking via Socket.IO, role-based workflows for Citizens, Sanitation Workers, Municipal Authorities, and Admins, interactive mapping, and rich command center analytics built with Recharts.

---

## 🛠️ Final Technology Stack

- **Frontend**: React.js 18, Tailwind CSS, React Router v6, Axios, Socket.IO Client, Recharts, Leaflet / OpenStreetMap.
- **Backend**: Node.js, Express.js, Socket.IO, JWT (JSON Web Tokens), bcryptjs, Multer, Cloudinary.
- **Database**: MongoDB & Mongoose ODM.
- **AI Integration**: AI Vision Service Gateway (External AI Vision API / Integrated Computer Vision Classifier).

---

## 🔐 Key Features & Role Access

1. **Citizen Portal (`/citizen`)**:
   - Report waste incidents with photo uploads.
   - Run live AI Vision classification (auto-detects Category, Severity, and Disposal Directive).
   - Pin location using Browser GPS or interactive map picker.
   - Track live complaint status timeline (Pending -> Assigned -> In Progress -> Resolved).
   - View before & after cleanup verification proof photos.

2. **Sanitation Worker App (`/worker`)**:
   - View assigned work orders.
   - Interactive dispatch route map.
   - Update job status (`In Progress`, `Resolved`, `Rejected`).
   - Upload completed site cleanup proof photo (`afterImage`).

3. **Authority Command Center (`/authority`)**:
   - Recharts dynamic dashboard analytics (Resolution time SLA, Waste category breakdown, Weekly trend, Cleanliness Index).
   - Waste hotspots map visualization.
   - Dispatch workers to pending complaints with 1-click real-time Socket.IO notifications.

4. **Admin Console (`/admin`)**:
   - User account registry.
   - Dynamic Role Based Access Control (RBAC) & zone assignments.

---

## 🚀 Quick Start Guide

### 1. Configure Environment Variables
Copy the example templates (never commit real `.env` files):
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Fill in `MONGODB_URI` and `JWT_SECRET` in `server/.env`.

### 2. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 3. Seed Mock Database Data (Optional for Local Demo)
```bash
cd server
npm run seed
```

### 4. Start Backend Server (HTTP + Socket.IO)
```bash
cd server
npm run dev
# Server running on http://localhost:5001
```

### 5. Start Frontend Client
```bash
cd client
npm run dev
# Client running on http://localhost:5173
```

---

## 🔑 Demo Test Credentials

| Role | Email | Password |
|---|---|---|
| **Citizen** | `citizen@smartwaste.org` | `password123` |
| **Worker** | `worker@smartwaste.org` | `password123` |
| **Authority** | `authority@smartwaste.org` | `password123` |
| **Admin** | `admin@smartwaste.org` | `password123` |

> **Security Note:** Public self-registration for `Admin` and `Authority` roles is automatically blocked when `NODE_ENV=production` unless `ALLOW_DEMO_REGISTRATION=true` is explicitly set.

---

## 📡 Socket.IO Real-Time Channels

- `role:Authority` & `role:Admin` rooms -> Receive instant `complaint:created` and `task:status_changed` notifications.
- `user:<workerId>` room -> Receives `task:assigned` dispatch notifications.
- `user:<citizenId>` room -> Receives `complaint:updated` and `complaint:resolved` completion notifications.

---

## ☁️ Production Deployment Architecture

Vercel Serverless Functions do **not** support persistent WebSocket connections (`Socket.IO`). Choose the architecture that fits your needs:

### Option A: Recommended Split Architecture (Full Real-Time Socket.IO + REST)
1. **Persistent Backend (`server/index.js`) on Render / Railway / Fly.io / VPS:**
   - Root/Start command: `cd server && npm install && npm start`
   - Environment variables: `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRE=30d`, `NODE_ENV=production`, `CLIENT_URL=https://<your-frontend>.vercel.app`, and optional `CLOUDINARY_*` / `GEMINI_API_KEY`.
2. **Frontend (`client/dist`) on Vercel:**
   - Vercel builds `client/` via [vercel.json](vercel.json).
   - Set Vercel Environment Variables:
     - `VITE_API_BASE_URL=https://<your-backend-host>/api`
     - `VITE_SOCKET_URL=https://<your-backend-host>`

### Option B: Vercel All-in-One Serverless Mode (REST API + 15s Polling Fallback)
1. Deploy the repository directly on Vercel using [vercel.json](vercel.json) (`/api/*` routes to `api/index.js` with cached serverless MongoDB pooling; SPA routes serve `client/dist`).
2. Set `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRE=30d`, and `NODE_ENV=production` in Vercel (leave `VITE_SOCKET_URL` unset so `SocketContext` automatically runs 15s background polling).
3. Verify `GET /api/health` returns `"status": "online"` and `"database": "connected"`.
