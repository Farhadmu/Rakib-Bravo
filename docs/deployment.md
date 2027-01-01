# BRAVO ACADEMY — DEPLOYMENT INSTRUCTIONS

## 1. Vercel Deployment (Frontend / Web Application)

1. Push your repository to GitHub or GitLab.
2. Go to [Vercel](https://vercel.com) and click **Add New Project**.
3. Select your repository. Set root directory to `apps/web`.
4. Add the following Environment Variables in Vercel Project Settings:
   - `DATABASE_URL`: Your managed PostgreSQL connection URL (e.g. from Supabase or Neon).
   - `DIRECT_URL`: Direct database connection string.
   - `JWT_ACCESS_SECRET`: 64-character secret string.
   - `JWT_REFRESH_SECRET`: 64-character secret string.
   - `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`
   - `NAGAD_MERCHANT_ID`, `NAGAD_MERCHANT_NUMBER`
   - `NEXT_PUBLIC_APP_NAME`: `Bravo Academy`
5. Switch Prisma to Postgres:
   ```bash
   cp prisma/schema.postgres.prisma prisma/schema.prisma
   npx prisma generate
   npx prisma db push
   ```
6. Click **Deploy**.

---

## 2. Render Deployment (Backend API & AI Microservice)

### Deploying the NestJS API:
1. In Render Dashboard, click **New Web Service**.
2. Select your repository and specify directory `apps/api`.
3. Build Command: `npm install && npm run build`
4. Start Command: `npm run start:prod`

### Deploying the Python FastAPI Vision AI Service:
1. In Render Dashboard, click **New Web Service**.
2. Select directory `apps/ai-service`.
3. Environment: `Python 3`
4. Build Command: `pip install -r requirements.txt`
5. Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

---

## 3. Local Standalone Zero-Config Execution

Bravo Academy is preconfigured to run standalone out of the box with zero external dependencies:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.
