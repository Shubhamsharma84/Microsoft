
# AI Test Engineer Assistant

## Overview

The AI Test Engineer Assistant is an intelligent web application designed to help software engineers, QA professionals, and testers in various stages of the software testing lifecycle. It uses **Azure AI (Azure OpenAI)** when deployed to Azure, or Google Gemini for local development. The assistant can generate test cases, identify potential bugs, suggest testing strategies, analyze websites, and provide guidance on automation and reporting.

The application features a "Test Life Cycle Assistant" visual guide at the top, helping users align the AI's capabilities with their current testing needs.

---

## Hackathon compliance (Azure Hackathon)

| Requirement | How this project complies |
|-------------|---------------------------|
| **AI technology** | **Azure AI** – Backend uses **Azure OpenAI** (Azure AI) for all test-insight generation when `VITE_API_URL` points to the Azure Function. Optionally developed with **GitHub Copilot (Agent Mode)** in VS Code. |
| **Azure deployment** | **Azure AI** (OpenAI in Azure), **Azure Functions** (Node.js API), frontend deployable to **Azure Static Web Apps** or **Azure App Service**. Optional: **Azure Database** (e.g. Cosmos DB / Table Storage) for saving sessions. |
| **GitHub** | Code lives in a **public GitHub repository**. Developed in **VS Code**; **GitHub Copilot** can be used for development. |

## Features

*   **Test Life Cycle Assistant**: A visual stepper guiding through common testing phases: Analyze & Plan, Design Tests, Identify Bugs, Automate, and Report.
*   **Generate Test Cases**: Creates comprehensive test cases (including ID, Description, Priority, Steps, Expected Results) based on a software/feature description.
*   **Identify Potential Bugs**: Analyzes a description to find potential bugs, vulnerabilities, and usability issues.
*   **Suggest Testing Strategies**: Recommends high-level testing strategies, types, and tools.
*   **Analyze Website & Generate Functional TCs**: Infers website purpose from a URL and optional description to generate functional test cases, including priority.
*   **Generate Automation Script Guidance**: Provides high-level steps for Selenium (Java/Python) and Playwright (TypeScript/Python) automation.
*   **Suggest Test Report Structure**: Outlines a comprehensive test execution report format.
*   **Draft Test Report Email**: Generates a template for communicating test results to stakeholders.
*   **Copy to Clipboard**: Easily copy the AI's generated insights.
*   **Download as CSV**: Download tabular data (like test cases) from the AI's response in a CSV format, compatible with Excel.

## Setup & Running

This application is designed to run directly in a modern web browser.

### Prerequisites

*   A modern web browser (e.g., Chrome, Firefox, Edge, Safari).
*   Internet access to load external scripts (Tailwind CSS, React, Gemini SDK) and for the AI to function.

### Environment Variables

**Two modes:**

1. **Azure backend (recommended for production)**  
   Set `VITE_API_URL` to your Azure Function base URL (e.g. `https://your-app.azurewebsites.net/api`). The frontend will call the Azure Function, which uses **Azure OpenAI**. No API key is needed in the browser. Copy `.env.example` to `.env` and set `VITE_API_URL` before building.

2. **Local / Gemini**  
   Set `GEMINI_API_KEY` in your environment (or in Vite's env). The app will call Gemini directly. Use when running locally without the Azure Functions API.

See `.env.example` for variable names. **Do not hardcode API keys in client-side code.**

### Running the Application

1. **With Azure backend:** Set `VITE_API_URL` and run the API (see [Azure deployment](#azure-deployment) below). Build the frontend (`npm run build`) and serve the `dist` folder or deploy to Azure Static Web Apps.
2. **With Gemini:** Set `GEMINI_API_KEY`, then `npm run dev` (or open the app in a browser with the key configured).

If neither is configured, the application will show an error and AI features will not work.

### Azure deployment

The project is built to run on **Azure** and uses **Azure AI (Azure OpenAI)**.  
**→ Step-by-step using the portal: [AZURE_PORTAL_SETUP.md](./AZURE_PORTAL_SETUP.md)** (uses [Azure Portal](https://ms.portal.azure.com/#home)).

1. **Azure OpenAI**  
   Create an Azure OpenAI resource and a chat model deployment (e.g. gpt-4o). Note the endpoint, API key, and deployment name.

2. **API (Azure Functions)**  
   - In the repo: `cd api`, then `npm install` and `npm run build`.  
   - Set in Azure Function App settings (or `local.settings.json` for local):  
     `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT_NAME`.  
   - Deploy the `api` folder to an Azure Function App (Node.js, v4).  
   - Note the Function App URL (e.g. `https://<app-name>.azurewebsites.net`). The route is `/api/generate-insights` (POST).

3. **Frontend**  
   - Set `VITE_API_URL` to the Function App API base, e.g. `https://<app-name>.azurewebsites.net/api`.  
   - Run `npm run build` in the repo root.  
   - Deploy the `dist` output to **Azure Static Web Apps** or **Azure App Service** (static site).

4. **Optional – Azure Database**  
   You can add Azure Cosmos DB or Azure Table Storage to the Function App to store test-case sessions or user data.

## How to Use

For detailed instructions on how to use the application, please refer to the [**HOW_TO_USE.md**](./HOW_TO_USE.md) document.

Briefly, the process involves:
1.  Selecting a testing task from the dropdown menu.
2.  Providing the necessary input (software description or website URL).
3.  Clicking "Generate Test Insights" to get AI-powered assistance.
4.  Using the provided output (copying text or downloading as CSV).

## Manual Testing Assistance

This tool is highly beneficial for manual testers:

*   **Test Case Generation**:
    *   Use "Generate Test Cases for Description" or "Analyze Website & Generate Functional TCs".
    *   The AI will output structured test cases that can be directly used or adapted.
*   **Bug Identification**:
    *   Use "Identify Potential Bugs (from Description)" to guide exploratory testing.
*   **Strategy and Planning**:
    *   Use "Suggest Testing Strategies" for planning manual test efforts.

By leveraging these features, manual testers can enhance their workflow, improve test coverage, and identify potential issues more efficiently.

---

*This application is a demonstration of AI-assisted testing tools. Always review AI-generated content critically and adapt it to your specific project needs and standards.*
