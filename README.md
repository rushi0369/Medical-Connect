<a id="top"></a>
<div align="center">

# 🏥 Medical-Connect | CK Medical
### Hyperlocal Pharmacy Order, Prescription Billing, Auto-Refill & Home Delivery Platform

**A full-stack, real-time medicine ordering, automated refill, and doorstep delivery platform purpose-built for local chemists, pharmacies, and neighborhood delivery.**

---

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Active_24%2F7-0F2A1D?style=for-the-badge&logo=render&logoColor=white)](https://medical-connect-pp2v.onrender.com)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/rushi0369/Medical-Connect)
[![Created by](https://img.shields.io/badge/Created_by-Rushi_Patel-375534?style=for-the-badge&logo=github&logoColor=white)](https://github.com/rushi0369)
[![License](https://img.shields.io/badge/License-ISC-6B9071?style=for-the-badge)](LICENSE)

<br/>

[![React 19](https://img.shields.io/badge/React_19-0F2A1D?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-1E3A2F?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS_v4-375534?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Node.js 22+](https://img.shields.io/badge/Node.js_22+-166534?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express 5](https://img.shields.io/badge/Express_5.3-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB_Atlas-0F2A1D?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Socket.io](https://img.shields.io/badge/Socket.io_Realtime-334155?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)

<br/>

[**🌐 Live Website**](https://medical-connect-pp2v.onrender.com)  ·  [**🔑 Login Credentials**](#-test-login-credentials)  ·  [**🔄 System Workflow**](#-order-lifecycle--workflow)  ·  [**✨ Key Features**](#-key-features)  ·  [**📍 Store Profile**](#-physical-store-location)  ·  [**🛠️ Setup Guide**](#-local-development-setup)

</div>

---

## 🌟 The Problem & Solution

Traditional pharmacy e-commerce apps require thousands of pre-cataloged SKUs with rigid inventory counts. For local chemists, medicines go in and out of stock hourly, brands have equivalent substitutes, and patients frequently order by snapping a photo of their handwritten doctor's prescription.

**Medical-Connect (CK Medical) solves this with an agile prescription-first approach:**

```
┌─────────────────────────┐      ┌─────────────────────────┐      ┌─────────────────────────┐
│   🛒 Customer Portal    │ ───► │  🏥 Pharmacist Admin    │ ───► │   🛵 Delivery Rider     │
│  Upload Prescription,   │      │  Shelf Check, Auto-Price│      │  Google Maps Routing,   │
│  Add Items & 1-Tap Repeat│     │  PDF Bill & Fast Dispatch│     │  Cash ↔ Online UPI QR   │
└─────────────────────────┘      └─────────────────────────┘      └─────────────────────────┘
```

1. **Customers** snap a prescription photo or type medicine names, add extra items while under review, approve bills, or reorder in 1 click (web or WhatsApp).
2. **Chemists & Pharmacists** verify shelf stock, auto-load previous medicine prices, generate itemized PDF invoices, edit unpaid bills, and dispatch riders immediately.
3. **Delivery Riders** get turn-by-turn Google Maps directions, switch seamlessly between **Cash** and **Store UPI QR** at the doorstep, and settle cash with the store.

---

## 🚀 Live Demo & Production Deployment

The entire stack is deployed as a unified service on **Render** backed by **MongoDB Atlas**:

| Service | Provider | Status | Live Link |
| :--- | :--- | :--- | :--- |
| **Unified Web App** | Render | ![Online](https://img.shields.io/badge/Status-Online_24%2F7-brightgreen?style=flat-square) | [**medical-connect-pp2v.onrender.com**](https://medical-connect-pp2v.onrender.com) |
| **Cloud Database** | MongoDB Atlas Replica Set | ![Active](https://img.shields.io/badge/Atlas-Cluster_Active-0F2A1D?style=flat-square) | Cloud Managed |
| **Health Endpoint** | `/api/health` | ![Ping](https://img.shields.io/badge/Health-DB_%26_Scheduler_Check-375534?style=flat-square) | Ready for uptime monitors |

---

## 🔑 Test Login Credentials

Three seeded role accounts are available for testing:

| Role | Portal Link | Mobile Number | Password | Capabilities & Access |
| :--- | :--- | :--- | :--- | :--- |
| 🏥 **Admin (Pharmacist)** | [/login](https://medical-connect-pp2v.onrender.com/login) | `9876543210` | `Admin@123` | Prescription review, billing with price memory, early rider dispatch, cash settlements, refill automation |
| 🛒 **Customer** | [/login](https://medical-connect-pp2v.onrender.com/login) | `9876543211` | `Customer@123` | Prescription photo uploads, `+ Add Item`, bill approval, real-time tracking, 1-click reorder |
| 🛵 **Delivery Rider** | [/login](https://medical-connect-pp2v.onrender.com/login) | `9876543212` | `Rider@123` | Assigned delivery queue, delivery history, Google Maps navigation, Cash ↔ Online UPI QR collection |

> [!NOTE]
> All accounts support **Gmail SMTP 6-digit OTP** password recovery (`/forgot-password`) and include a **Log out confirmation dialog** across every panel.

### ⚡ 3-Minute Interactive Demo Walkthrough

| Step | Portal & Role | Action to Test |
| :---: | :--- | :--- |
| **1** | 🛒 **Customer** (`9876543211`) | Log in ➔ **Request Medicines** ➔ Type e.g. *"Dolo 650 - 1 strip"* or upload a prescription photo ➔ **Submit Request**. |
| **2** | 🏥 **Admin** (`9876543210`) | Open the order in **Order Requests** ➔ Click **Start Review** ➔ Enter compulsory prices (`> ₹0`, auto-loaded from past bills) ➔ **Send Bill** *(or **Assign Rider** directly)*. |
| **3** | 🛒 **Customer** | Open the order ➔ Review the itemized bill ➔ Choose **UPI** or **Cash on Delivery** ➔ Click **Approve Bill**. |
| **4** | 🏥 **Admin** | Assign a Rider (e.g. `9876543212`) from **Order Review** or **Delivery Management**. |
| **5** | 🛵 **Rider** (`9876543212`) | Open **Assigned Deliveries** ➔ **Start Delivery** ➔ At doorstep, switch **Cash ↔ Online UPI** ➔ Record payment ➔ **Mark Delivered**. |

---

## 🔄 Order Lifecycle & Workflow

```mermaid
flowchart TD
    A[🛒 Customer submits prescription / items] --> B[📋 PENDING_ADMIN_REVIEW]
    B --> C{🏥 Pharmacist Review & Billing}
    C -->|Send Bill + WhatsApp Update| D[📄 WAITING_FOR_CUSTOMER_APPROVAL]
    C -->|Direct Dispatch by Admin| G[🛵 RIDER_ASSIGNED]
    C -->|Unserviceable| X[❌ CANCELLED]
    D -->|Customer Approves| F[✅ CONFIRMED]
    F --> G
    G --> H[📦 OUT_FOR_DELIVERY + WhatsApp Update]
    H --> I[📍 REACHED_CUSTOMER]
    I --> J{💵 Doorstep Payment}
    J -->|Online UPI QR| K[📱 Paid Online Confirmed]
    J -->|Cash on Delivery| L[💵 Cash Collected by Rider]
    K --> M[🎉 DELIVERED]
    L --> M
    M -->|After 25 Days| R[🔔 Auto Refill Email + WhatsApp + 1-Tap Reorder]
```

---

## ✨ Key Features

### 🎨 Modern Botanical UI & UX
* **Design System:** Deep Forest & Sage palette (`#0F2A1D`, `#375534`, `#6B9071`, `#AEC3B0`, `#E3EED4`, `#F6F8F5`) with **Plus Jakarta Sans** headings and **Inter** body typography (`tabular-nums`).
* **Animated Auth Experience:** Smooth Botanical Aurora & three-layer silky S-curve wave Login and 2-step Registration screens with glass medallions.
* **Global `List | Grid` View Switcher:** Persistent `List` and `Grid` view modes across all 10 Admin, Customer, and Rider tables.
* **Mobile-First & Safe:** Responsive bottom navigation on Rider mobile, stacked mobile order steppers, and site-wide **Logout Confirmation** modal.

### 🛒 Customer Portal
* **Prescription Upload & Medicine List:** Upload up to 6 JPG/PNG/WEBP prescription photos (GridFS) or type medicine names & quantities.
* **`+ Add Item` on Active Requests:** Add forgotten medicines directly to orders in `PENDING_ADMIN_REVIEW` or `UNDER_REVIEW`.
* **`Reorder` / `Repeat Order`:** Pre-fill any past `DELIVERED` or `CANCELLED` order in 1 click.
* **Interactive Bill Review & PDF Download:** View itemized prices, discounts, delivery charges, and suggested substitutes before approving.
* **Saved Addresses & Profile:** Manage multiple delivery addresses with GPS coordinates.

### 🏥 Pharmacist & Admin Command Center
* **Order Review & Billing Studio:** Side-by-side prescription photo viewer, shelf availability toggles, and substitute notes.
* **Compulsory Pricing & Price Memory:** Enforces `> ₹0` on every billed item and automatically pre-fills last-used prices from past bills.
* **Editable Unpaid Bills & Direct Dispatch:** Edit unpaid bills even after early rider assignment (syncing totals live via Socket.io), or assign a rider without waiting for customer approval.
* **Automatic 25-Day Refill Scheduler:** Background scheduler (configurable in days or minute-level test mode) that sends **Gmail SMTP** emails, **In-App** alerts, and **Meta WhatsApp Cloud API** templates without duplicates.
* **Live WhatsApp Order Updates & 1-Tap Reorder Webhook:** Sends automatic WhatsApp updates for **Bill Ready** and **Out for Delivery**; customers replying `REORDER` / `1` / `YES` automatically generate a new review order.
* **Rider Onboarding & Management:** Create riders with auto-generated temporary passwords or custom passwords, plus automatic welcome emails (`sendRiderWelcomeEmail`).
* **Delivery Pricing, Reports & Settlements:** Distance-based delivery brackets (Google Maps + fallback estimator), revenue/method analytics, rider cash handover settlements, Store UPI QR upload, and bulk delete/purge tools.

### 🛵 Delivery Rider Portal
* **Assigned Deliveries & Shift Summary:** Live active queue, pending cash-to-settle summary, and status filters.
* **Doorstep `Cash ↔ Online UPI` Switch:** Seamlessly switch payment method at the door, display the **Store UPI QR Code & UPI ID**, and confirm payment to update Admin, Customer, and Rider screens in real time.
* **Delivery History:** Full archive of completed, failed, and past deliveries with `View →` detail inspection.

---

## 📍 Physical Store Location

| Property | Details |
| :--- | :--- |
| **🏪 Store Name** | **CK Medical** (Chemist & Druggist) |
| **📍 Address** | Mandvi Road, Near Mandvi Bus Depot, Char Rasta, Kim, Gujarat 394110 |
| **🌐 GPS Coordinates** | `21.4035° N, 72.9274° E` |

---

## 🛠️ System Architecture & Tech Stack

* **Frontend:** React 19, TypeScript, Vite 8 (vendor-split bundles), Tailwind CSS v4, React Router v7, React Hook Form, Zod, Recharts, Lucide React, Socket.io Client.
* **Backend:** Node.js 22+, Express 5.3, Mongoose 9 (ACID transactions + GridFS), Multer, PDFKit, Nodemailer (Gmail SMTP), Socket.io, Zod.
* **Database:** MongoDB Atlas Replica Set (`medicare` for production/dev, isolated `medicare_test` for automated tests).
* **Security:** HTTP-Only JWT cookies (`tokenVersion` revocation), bcrypt hashing, strict CORS + `verifyOrigin` CSRF protection, Helmet headers, rate limiting, Zod validation on all routes, and scoped public `/api/settings`.

---

## 💻 Local Development Setup

### Prerequisites
* [Node.js](https://nodejs.org/) v22 or newer
* [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (or local MongoDB replica set)

### 1. Clone the Repository
```bash
git clone https://github.com/rushi0369/Medical-Connect.git
cd Medical-Connect
```

### 2. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and fill in your values:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_atlas_connection_string/medicare?retryWrites=true&w=majority
JWT_SECRET=your_random_secret_at_least_32_characters_long
CLIENT_URL=http://localhost:5173

# Email OTP & Refill Reminders (Gmail App Password recommended)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_16_char_app_password
EMAIL_FROM=CK Medical <your_email@gmail.com>

# Optional: Road distance calculation
GOOGLE_MAPS_SERVER_API_KEY=

# Optional: Meta WhatsApp Business Cloud API (auto-refills, live order updates, 1-tap reorder webhook)
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_API_VERSION=v21.0
WHATSAPP_REFILL_TEMPLATE_NAME=medicine_refill_reminder
WHATSAPP_ORDER_BILL_TEMPLATE_NAME=order_bill_ready
WHATSAPP_ORDER_DELIVERY_TEMPLATE_NAME=order_out_for_delivery
WHATSAPP_REFILL_TEMPLATE_LANG=en
WHATSAPP_WEBHOOK_VERIFY_TOKEN=
WHATSAPP_APP_SECRET=

# Optional: Razorpay automated UPI payment links
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

### 3. Install Dependencies & Build
```bash
npm run build
```

### 4. Seed Initial Accounts *(Optional)*
```bash
npm --prefix backend run seed:all
```

### 5. Run Locally
```bash
# Single-command production-style local server (serves API + built frontend at http://localhost:5000)
npm start

# Or run dev servers separately:
# Terminal 1: cd backend && npm run dev   (http://localhost:5000)
# Terminal 2: cd frontend && npm run dev  (http://localhost:5173)
```

### 6. Verification Commands
```bash
# Backend integration tests (runs safely against isolated medicare_test DB)
npm --prefix backend test

# Frontend TypeScript check, linter, and production build
./frontend/node_modules/.bin/tsc -p frontend/tsconfig.app.json --noEmit
npm --prefix frontend run lint
npm --prefix frontend run build
```

---

## 🌐 Production Deployment (Render)

1. Connect this repository to a **Render Web Service** (`Node` runtime).
2. **Build Command:** `npm run build`
3. **Start Command:** `npm start`
4. Set required environment variables on Render:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<your-32+-char-secret>`
   - `CLIENT_URL=https://<your-service>.onrender.com`
   - Plus `SMTP_*` (and optional `WHATSAPP_*`, `GOOGLE_MAPS_SERVER_API_KEY`, `RAZORPAY_*`).

---

## 👨‍💻 Created By

<div align="center">

### **Rushi Patel**

[![GitHub Profile](https://img.shields.io/badge/GitHub-@rushi0369-181717?style=for-the-badge&logo=github)](https://github.com/rushi0369)
[![Repository](https://img.shields.io/badge/Project-Medical--Connect-375534?style=for-the-badge&logo=git&logoColor=white)](https://github.com/rushi0369/Medical-Connect)

</div>

---

## 📄 License

This project is licensed under the **ISC License** ([LICENSE](LICENSE)).

---

<div align="center">

Created with ❤️ by **[Rushi Patel](https://github.com/rushi0369)** for **CK Medical**, Mandvi Road, Kim Char Rasta, Gujarat.

[**Back to Top ⬆️**](#top)

</div>
