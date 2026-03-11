# Azure Portal Setup Guide

Use **[Azure Portal](https://ms.portal.azure.com/#home)** to create and configure all resources for the AI Test Engineer Assistant.

---

## 1. Create Azure OpenAI resource

1. In [Azure Portal](https://ms.portal.azure.com/#home), search **"Azure OpenAI"** in the top search bar.
2. Click **Create** → **Azure OpenAI**.
3. **Basics:**
   - **Subscription** and **Resource group** (create new if needed, e.g. `rg-stlc-assistant`).
   - **Region:** e.g. East US.
   - **Name:** e.g. `stlc-openai`.
4. **Pricing:** Choose a tier (e.g. S0).
5. Click **Review + create** → **Create**.
6. After deployment, go to the resource → **Keys and Endpoint**:
   - Copy **Endpoint** (e.g. `https://stlc-openai.openai.azure.com/`).
   - Copy **Key 1** (this is `AZURE_OPENAI_API_KEY`).
7. Go to **Model deployments** (or **Azure OpenAI Studio** → **Deployments**):
   - **Create new deployment**.
   - **Model:** e.g. `gpt-4o` or `gpt-4o-mini`.
   - **Deployment name:** e.g. `gpt-4o` (this is `AZURE_OPENAI_DEPLOYMENT_NAME`).
   - Deploy and note the deployment name.

---

## 2. Create Function App (API backend)

1. In [Azure Portal](https://ms.portal.azure.com/#home), search **"Function App"**.
2. **Create** → **Function App**.
3. **Basics:**
   - **Subscription**, **Resource group** (same as above or new).
   - **Function App name:** e.g. `stlc-api`.
   - **Runtime:** Node.js (e.g. 20 LTS).
   - **Region:** same as OpenAI for lower latency.
4. **Hosting:** Storage account (create new or use existing).
5. **Create** and wait for deployment.
6. In the Function App → **Configuration** → **Application settings** → **+ New application setting**:
   - `AZURE_OPENAI_ENDPOINT` = your OpenAI endpoint (e.g. `https://stlc-openai.openai.azure.com/`).
   - `AZURE_OPENAI_API_KEY` = Key 1 from Azure OpenAI.
   - `AZURE_OPENAI_DEPLOYMENT_NAME` = deployment name (e.g. `gpt-4o`).
7. **Save** and confirm.
8. **CORS:** In Function App → **CORS** → add your frontend origin (e.g. `https://your-static-app.azurestaticapps.net` or `*` for testing). Save.
9. **Deploy your code:**
   - **Deployment Center** → Source: e.g. **GitHub** (connect repo and branch) or **Local Git** / **Zip**.
   - If using ZIP: from your machine run `cd api`, then zip the contents (including `dist` after `npm run build`) and deploy via **Advanced** → **Zip Deploy** or use **VS Code Azure Functions** extension to deploy the `api` folder.
10. Note the **Function App URL:** e.g. `https://stlc-api.azurewebsites.net`.  
    The API route is: **`https://stlc-api.azurewebsites.net/api/generate-insights`**.

---

## 3. Create Static Web App (frontend)

1. In [Azure Portal](https://ms.portal.azure.com/#home), search **"Static Web Apps"**.
2. **Create**.
3. **Basics:**
   - **Subscription**, **Resource group**.
   - **Name:** e.g. `stlc-assistant`.
   - **Plan type:** Free or Standard.
   - **Deploy from:** GitHub (recommended) or Other.
4. If **GitHub:** sign in, choose repo (e.g. `Avinash258/STLC`), branch (e.g. `main`).
   - **Build preset:** Custom.
   - **App location:** `/` (repo root).
   - **Output location:** `dist`.
   - **Build command:** `npm ci && npm run build`.
5. **Create** and wait. After first build, go to **Configuration** → **Application settings**:
   - **+ Add** → Name: `VITE_API_URL`, Value: `https://stlc-api.azurewebsites.net/api` (your Function App API base).
6. **Save** and **redeploy** the Static Web App (e.g. **Overview** → **Sync** or push a commit) so the build gets the new env.
7. Open the **URL** from Overview (e.g. `https://stlc-assistant.xxx.azurestaticapps.net`).

---

## 4. Summary – values to use

| Use case | Where to set | Value |
|----------|----------------|-------|
| Function App (API) | Portal → Function App → Configuration → Application settings | `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT_NAME` |
| Frontend (Static Web App) | Portal → Static Web App → Configuration → Application settings | `VITE_API_URL` = `https://<your-function-app>.azurewebsites.net/api` |
| CORS | Function App → CORS | Your Static Web App URL or `*` (testing only) |

---

## 5. Local development with Azure

1. In **api/local.settings.json** set the same three Azure OpenAI values (do not commit this file).
2. Run API locally: `cd api`, `npm install`, `npm run build`, `npm start` (or `func start`).
3. In repo root create **.env**: `VITE_API_URL=http://localhost:7071/api`.
4. Run frontend: `npm run dev`. The app will call your local Function, which uses Azure OpenAI.

All resources are created and configured via **[Azure Portal](https://ms.portal.azure.com/#home)**.
