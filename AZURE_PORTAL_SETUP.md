# Azure Portal Setup Guide

Use **[Azure Portal](https://ms.portal.azure.com/#home)** to create and configure all resources for the AI Test Engineer Assistant.

---

## Step 0: Register Cognitive Services (do this first)

If you see **"No available items"** for Resource group or a message about **Cognitive Services resource type** not registered, follow these steps in the Azure Portal.

### 0.1 Open Subscriptions

1. Go to **[Azure Portal](https://ms.portal.azure.com/#home)**.
2. In the **top search bar** (where it says "Search resources, services, and docs"), type **Subscriptions**.
3. Click **Subscriptions** in the results (under "Services" or "Resources").

### 0.2 Select your subscription

4. In the list, click the **subscription** you want to use (e.g. **EOXOPD - Privacy and Diagnostics**).
5. The subscription’s overview page opens.

### 0.3 Open Resource providers

6. In the **left menu** of the subscription page, find **Settings**.
7. Under **Settings**, click **Resource providers**.

### 0.4 Register Microsoft.CognitiveServices

8. In the **Search** box on the Resource providers page, type **Cognitive**.
9. Find **Microsoft.CognitiveServices** in the list.
10. Click the **checkbox** on the left of **Microsoft.CognitiveServices**.
11. At the **top** of the list, click **Register**.
12. Wait until the **Status** column for **Microsoft.CognitiveServices** shows **Registered** (can take 1–2 minutes). You may need to click **Refresh**.
13. (Optional) Also register **Microsoft.Web** if you will create Function App / Static Web Apps from the portal—search **Web**, select **Microsoft.Web**, click **Register**, and wait for Status = **Registered**.

### 0.5 Create a resource group (simple steps)

14. You should be on **Create a resource group** (or: search **Resource groups** → **+ Create**).
15. **Basics** tab:
    - **Subscription \*** — leave as is (e.g. EOXOPD - Privacy and Diagnostics).
    - **Resource group name \*** — type a name (e.g. **rg-stlc-assistant**). Use only letters, numbers, hyphens, underscores.
    - **Region \*** — leave as is (e.g. East US) or choose another.
16. Click the **Review + create** tab.
17. Click **Create**.
18. Use this resource group when creating Azure OpenAI, Function App, and Static Web App.

After this, you can continue to **Section 1** to create the Azure OpenAI resource; the Resource group dropdown should now show your resource group.

### If you see "Validation failed" on Review + create

Do these steps in order:

1. Click the **Basics** tab (the one with the red X).
2. In **Resource group name**, clear the box and type again: **rg-stlc-assistant** (or **rg-stlc-assistant-2** if the first might already exist).
3. Click somewhere outside the name box (so the field is saved).
4. Click the **Review + create** tab.
5. If the red X on Basics is gone, click **Create**.
6. If the red X is still there: search **Resource groups** in the top bar → open it → see if **rg-stlc-assistant** already exists. If yes, use a new name (e.g. **rg-stlc-assistant-2**) on the Basics tab and repeat from step 2.
7. If you see **"You do not have permissions to create resource groups under subscription..."**: your account cannot create resource groups in that subscription. **Option A:** On the same page, open the **Subscription** dropdown and choose a different subscription (e.g. a personal or Visual Studio subscription) where you have **Owner** or **Contributor** role, then try again. **Option B:** Ask your Azure admin to grant you **Contributor** (or **Owner**) on that subscription, or to create the resource group **rg-stlc-assistant** for you.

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
