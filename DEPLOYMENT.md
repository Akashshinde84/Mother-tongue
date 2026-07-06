# Deployment Guide

## 1. Frontend — Vercel

1. Push the repository to GitHub.
2. Open Vercel and import the repository.
3. Set the project root to the frontend folder.
4. Configure the build command:
   - `npm run build`
5. Configure the output directory:
   - `dist`
6. Add environment variable:
   - `VITE_API_URL=https://your-render-app.onrender.com/api/v1`
7. Deploy.

## 2. Backend — Render

1. Create a new Web Service in Render.
2. Connect the GitHub repository.
3. Set the root directory to `backend`.
4. Use the build command:
   - `pip install -r requirements.txt`
5. Use the start command:
   - `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
6. Add these environment variables:
   - `MTB_APP_ENV=production`
   - `MTB_DEBUG=false`
   - `MTB_CORS_ORIGINS=https://your-vercel-app.vercel.app,http://localhost:5173`
   - `MTB_FRONTEND_ORIGIN=https://your-vercel-app.vercel.app`
   - `MTB_JWT_SECRET_KEY=<strong-random-secret>`
   - `MTB_MONGODB_URI=<MongoDB Atlas connection string>`
   - `MTB_MONGODB_DB_NAME=mother_tongue_bridge`
   - `MTB_GEMINI_API_KEY=<Gemini API key>`
   - `MTB_GOOGLE_TTS_API_KEY=<Google Cloud TTS API key>`
7. Deploy.

## 3. Database — MongoDB Atlas

1. Create a MongoDB Atlas account.
2. Create a new cluster.
3. Create a database user with a strong password.
4. Allow access from anywhere:
   - IP `0.0.0.0/0.0.0.0`
5. Copy the connection string and use it as `MTB_MONGODB_URI` in Render.

## 4. Optional: Custom domain

- Add your custom domain in Vercel.
- Add the same domain to Render if needed.

## 5. Health checks

- Frontend: `https://your-vercel-app.vercel.app`
- Backend: `https://your-render-app.onrender.com/health`
- API docs: `https://your-render-app.onrender.com/docs`
