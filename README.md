# 🎯 Performance Intelligence System (KPI Tracker)

A comprehensive, KPI-driven performance management system for founders to track, measure, and optimize team performance with brutal objectivity.

## 🏗️ Tech Stack

- **Frontend**: React.js (Vite) + Tailwind CSS + Recharts
- **Backend**: Node.js + Express.js
- **Database**: MongoDB + Mongoose
- **Authentication**: JWT
- **Reports**: PDF/CSV Export

## 📁 Project Structure

```
kpi/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── context/        # React Context (Auth, Theme)
│   │   ├── hooks/          # Custom hooks
│   │   ├── services/       # API service layer
│   │   ├── utils/          # Utility functions
│   │   └── assets/         # Static assets
│   └── ...
├── server/                 # Express Backend
│   ├── config/             # Configuration files
│   ├── controllers/        # Route controllers
│   ├── middleware/         # Custom middleware
│   ├── models/             # Mongoose models
│   ├── routes/             # API routes
│   ├── services/           # Business logic
│   ├── utils/              # Utility functions
│   └── seeds/              # Database seeders
└── ...
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. **Clone and install dependencies:**
```bash
cd kpi
npm run install:all
```

2. **Configure environment:**
```bash
# In /server, create .env file
cp server/.env.example server/.env
# Edit with your MongoDB URI and JWT secret
```

3. **Seed the database with default KPIs:**
```bash
cd server && npm run seed
```

4. **Start development servers:**
```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## 🔐 Default Admin Credentials

After seeding:
- **Email**: admin@kpi.system
- **Password**: Admin@123456

## 📊 Features

### Core Features
- ✅ Single Admin Authentication (JWT)
- ✅ Employee Management (CRUD)
- ✅ Configurable KPI Engine
- ✅ Daily Rating Workflow
- ✅ Weighted Performance Scoring
- ✅ Interactive Dashboards
- ✅ Report Generation (PDF/CSV)

### KPI Categories
- 🎯 Delivery & Execution
- ✨ Quality & Accuracy
- 🔒 Stability & Reliability
- ⚡ Efficiency & Optimization
- 📈 Impact & Growth

### Performance Bands
- 🏆 Elite (90-100)
- 💪 Strong (75-89)
- ⚠️ Needs Improvement (60-74)
- 🚨 At Risk (<60)

## 📝 License

Private & Confidential - Internal Use Only
