# Deployment Guide

This guide describes how to deploy the KPI Performance System. We recommend using **Render** for the backend (API) and **Vercel** for the frontend (React Client).

## Prerequisites

1.  **GitHub Repository**: Push this entire project to a GitHub repository.
2.  **MongoDB Atlas**: You should already have a MongoDB connection string (URI).

---

## Part 1: Deploy Backend (Render)

1.  Go to [dashboard.render.com](https://dashboard.render.com/) and click **New +** -> **Web Service**.
2.  Connect your GitHub repository.
3.  **Root Directory**: Enter `server`.
4.  **Runtime**: Node
5.  **Build Command**: `npm install`
6.  **Start Command**: `node server.js`
7.  **Environment Variables**:
    *   `NODE_ENV`: `production`
    *   `MONGODB_URI`: (Your actual MongoDB connection string from Atlas)
    *   `JWT_SECRET`: (Generate a strong random string)
    *   `FRONTEND_URL`: (Leave blank for now, we will update this after Part 2)
8.  Click **Create Web Service**.
9.  Wait for the deployment to finish. Copy the **Service URL** (e.g., `https://kpi-server.onrender.com`).

---

## Part 2: Deploy Frontend (Vercel)

1.  Go to [vercel.com](https://vercel.com/) and click **Add New...** -> **Project**.
2.  Import your GitHub repository.
3.  **Framework Preset**: Vite (should be detected automatically).
4.  **Root Directory**: Click "Edit" and select `client`.
5.  **Environment Variables**:
    *   `VITE_API_URL`: Paste your **Render Backend Service URL** from Part 1 (e.g., `https://kpi-server.onrender.com/api`).
        *   *Note: Make sure to add `/api` at the end if your axios setup expects it, or just the base URL if your API service handles it.*
6.  Click **Deploy**.
7.  Wait for deployment. You will get a **Production Deployment URL** (e.g., `https://kpi-client.vercel.app`).

---

## Part 3: Final Configuration

1.  Go back to **Render** (Backend Dashboard).
2.  Go to **Environment Variables**.
3.  Add/Update `FRONTEND_URL` with your **Vercel Frontend URL** (e.g., `https://kpi-client.vercel.app`).
    *   *This ensures CORS allows requests from your frontend.*
4.  **Save Changes** (Render will redeploy automatically).

## Part 4: Verify

1.  Open your Vercel URL.
2.  Try to Login.
3.  If you see network errors, check the Console (F12) to ensure the API calls are going to the correct Render URL.
