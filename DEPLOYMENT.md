# SmartHire AI Deployment

Use this file to keep the public deployment URLs for project submissions, portfolio entries, and README updates.

## Live URLs

- Frontend (Vercel): `https://frontend-khaki-nine-96.vercel.app`
- Backend (Render): `https://your-backend.onrender.com`

Replace the Render URL after the backend is deployed.

## Environment Variables Required

### Backend (Render)
```env
MONGO_URI=your_mongodb_connection_string
DB_NAME=smarthire
SECRET_KEY=your_generated_secret_key
OPENAI_API_KEY=your_openai_api_key
JSEARCH_API_KEY=your_jsearch_rapidapi_key
ADZUNA_APP_ID=your_adzuna_app_id
ADZUNA_APP_KEY=your_adzuna_app_key
CORS_ORIGINS=https://frontend-khaki-nine-96.vercel.app
```

### Frontend (Vercel)
```env
VITE_API_URL=https://your-backend.onrender.com/api
```

## Local Development

1. Backend
   - `cd backend`
   - `venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`
   - Open `http://127.0.0.1:8000/`
2. Frontend
   - `cd frontend`
   - `npm install`
   - `npm run dev -- --host 0.0.0.0 --port 5173`
   - Open `http://localhost:5173/`

## Vercel Frontend Deployment

1. Connect your GitHub repository to Vercel
2. Set the root directory to `frontend`
3. Add environment variable:
   ```
   VITE_API_URL=https://your-backend.onrender.com/api
   ```
4. Deploy

## Render Backend Deployment (Manual UI Setup)

**Follow these steps in the Render Dashboard - do NOT use render.yaml**

1. **Create New Web Service:**
   - Go to https://render.com/dashboard
   - Click "New +" → "Web Service"
   - Connect your GitHub repository `Akashowad/SmartHire-AI`
   - Click "Connect"

2. **Configure the Service:**
   - **Name:** `smarthire-backend`
   - **Environment:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** Free tier (or paid if needed)

3. **Set Root Directory** (Critical!):
   - In "Advanced" settings, set **Root Directory:** `/backend`
   - OR during creation, check "Use Path-based Deploy" and specify `/backend`

4. **Add Environment Variables in Render Dashboard:**
   ```
   MONGO_URI=your_mongodb_connection_string
   DB_NAME=smarthire
   OPENAI_API_KEY=your_openai_key
   JSEARCH_API_KEY=your_jsearch_rapidapi_key
   ADZUNA_APP_ID=your_adzuna_app_id
   ADZUNA_APP_KEY=your_adzuna_app_key
   CORS_ORIGINS=https://frontend-khaki-nine-96.vercel.app
   ```

5. **Deploy:**
   - Click "Create Web Service"
   - Wait for build to complete (~3-5 minutes)
   - Once deployed, copy your service URL (e.g., `https://smarthire-backend.onrender.com`)

6. **Update Vercel with Backend URL:**
   - Go to Vercel dashboard → SmartHire AI project
   - Go to Settings → Environment Variables
   - Add/Update: `VITE_API_URL=https://smarthire-backend.onrender.com/api`
   - Trigger a redeploy of frontend

## API Keys Setup

### JSearch API (RapidAPI)
1. Sign up at [RapidAPI JSearch](https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch)
2. Subscribe to the API
3. Copy your API key

### Adzuna API
1. Sign up at [Adzuna Developer](https://developer.adzuna.com/)
2. Create an app to get App ID and App Key

### MongoDB
1. Create a MongoDB Atlas cluster
2. Get your connection string

### OpenAI
1. Get your API key from OpenAI dashboard

