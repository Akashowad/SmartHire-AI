# SmartHire AI deployment

## Vercel frontend

- Import `Akashowad/SmartHire-AI` in Vercel.
- Set the project root directory to `frontend`.
- Vercel uses `frontend/vercel.json` to build with `npm run build` and serve `dist`.
- Set `VITE_API_URL` to the deployed Render API URL ending in `/api`, for example `https://smarthire-backend.onrender.com/api`.

The existing frontend URL is `https://frontend-khaki-nine-96.vercel.app`.

## Render backend

The repository includes `render.yaml`. In Render, create a Blueprint from this GitHub repository and deploy the `smarthire-backend` web service. Set the prompted secret values in Render; never commit them:

- `MONGO_URI`: a MongoDB Atlas connection string accessible from Render.
- `OPENAI_API_KEY`: optional for live AI; the resume editor uses local keyword suggestions if the AI provider is unavailable.
- `JSEARCH_API_KEY`, `ADZUNA_APP_ID`, and `ADZUNA_APP_KEY`: optional live job sources.

The Blueprint generates `SECRET_KEY`, sets `DB_NAME=smarthire`, and allows the existing Vercel domain through `CORS_ORIGINS`. Update that value if the frontend uses a different domain.

After Render creates the service, set Vercel's `VITE_API_URL` to `<render-service-url>/api` and redeploy the frontend.

## Local development

Run MongoDB locally, then start the backend from `backend`:

```powershell
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Start the frontend from `frontend`:

```powershell
npm install
npm run dev -- --host 127.0.0.1
```
