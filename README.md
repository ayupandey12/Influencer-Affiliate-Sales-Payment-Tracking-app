# Influencer Affiliate Sales & Payment Tracking Platform

A full-stack web application for tracking influencer-driven sales, managing payments, and analyzing performance with AI-powered insights.

## 🏗️ Project Structure

```
assignment25april/
├── client/                 # Next.js Frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── context/        # React Context (Auth)
│   │   ├── pages/          # Next.js pages
│   │   ├── styles/         # Global styles
│   │   └── utils/          # API utilities
│   └── package.json
│
└── server/                 # Express Backend
    ├── config/             # Database config
    ├── database/          # Schema & initialization
    ├── middleware/         # Auth middleware
    ├── routes/            # API routes
    ├── server.js          # Main server file
    ├── package.json
    └── .env               # Environment variables
```

## 🚀 Features

### 1. User Roles
- **Admin/Brand**: Full dashboard access, manage influencers, view analytics
- **Influencer**: Track performance, manage payments, view referral code
- **Finance**: Approve and process payments

### 2. Influencer Tracking System
- Generate unique affiliate referral codes
- Track clicks, conversions, and revenue
- Example: `yourdomain.com?ref=INF123ABC`

### 3. Payment Management
- Commission calculation (configurable % per sale)
- Payment statuses: Pending → Approved → Paid
- Payment history and export (CSV)

### 4. Visual Dashboard
- Sales over time (Line chart)
- Top influencers by revenue (Bar chart)
- Payment status breakdown (Pie chart)
- Conversion rate metrics

### 5. AI Features
- **Sales Prediction**: Predict next 7/30 days revenue using linear regression
- **Performance Insights**: AI-generated insights like best performing days, conversion analysis
- **Fraud Detection**: Detect abnormal click patterns and suspicious activity

### 6. Authentication
- JWT-based authentication
- Role-based access control
- Secure password hashing

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, React 18, Chart.js
- **Backend**: Node.js, Express
- **Database**: PostgreSQL
- **Authentication**: JWT, bcryptjs

## 📋 Prerequisites

1. Node.js (v18+)
2. PostgreSQL (v14+)

## 🔧 Setup Instructions

### 1. Database Setup

Create a PostgreSQL database:
```sql
CREATE DATABASE influencer_platform;
```

Update `.env` file in `server/` with your database credentials:
```
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=influencer_platform
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your-secret-key
```

### 2. Backend Setup

```bash
cd server
npm install
npm start
```

Server will run on `http://localhost:5000`

### 3. Frontend Setup

```bash
cd client
npm install
npm run dev
```

Frontend will run on `http://localhost:3000`

## 📱 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Influencers
- `GET /api/influencers` - List all influencers
- `GET /api/influencers/:id` - Get influencer details
- `GET /api/influencers/:id/analytics` - Get analytics
- `POST /api/influencers/track/click` - Track click (public)

### Sales
- `GET /api/sales` - List all sales
- `POST /api/sales` - Create new sale (admin)
- `GET /api/sales/summary/overview` - Get sales summary

### Payments
- `GET /api/payments` - List all payments
- `POST /api/payments` - Create payment request
- `PUT /api/payments/:id/approve` - Approve payment
- `PUT /api/payments/:id/mark-paid` - Mark as paid
- `GET /api/payments/export` - Export CSV

### Analytics (AI Features)
- `GET /api/analytics/dashboard` - Dashboard data
- `GET /api/analytics/prediction` - Sales prediction
- `GET /api/analytics/insights/:id` - Performance insights
- `GET /api/analytics/fraud-detection` - Fraud detection

## 📊 Database Schema

- **users**: id, email, password, name, role
- **influencers**: id, user_id, referral_code, commission_rate, stats
- **sales**: id, influencer_id, order_id, amount, commission_amount
- **payments**: id, influencer_id, amount, status, transaction_id
- **analytics**: id, influencer_id, date, clicks, conversions, revenue
- **clicks**: id, influencer_id, ip_address, created_at

## 🎯 Usage Flow

1. **Register**: Create account as Admin or Influencer
2. **Admin**: Add influencers, record sales, manage payments
3. **Influencer**: Share referral code, track performance, request payments
4. **Analytics**: View dashboards, AI insights, fraud detection

## 📝 License

MIT License