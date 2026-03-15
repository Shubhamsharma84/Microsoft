# AI Test Engineer Assistant – Project Documentation

**Version:** 1.0  
**Last updated:** March 2025

---

## 1. What Is This Project?

The **AI Test Engineer Assistant** is an AI-powered web application that helps **software engineers, QA engineers, and testers** through the full **software testing lifecycle (STLC)**. It uses **Azure AI (Azure OpenAI)** when deployed on Azure, or **Google Gemini** for local development, to:

- Generate and refine test cases
- Suggest testing strategies and identify potential bugs
- Generate automation scripts (Selenium, Playwright)
- Simulate test execution and produce test reports

The app provides a **visual Test Life Cycle Assistant** (stepper) that guides users through: **Analyze & Plan → Design Test Cases → Automate → Execute (Manual/Simulate) → Generate Report**. Output can be copied, downloaded as CSV, and used in test management tools or spreadsheets.

---

## 2. Features

| Feature | Description |
|--------|-------------|
| **Test Life Cycle Stepper** | Visual guide for stages: Analyze & Plan, Design Tests, Automate, Execute, Report. |
| **Analyze & Plan** | AI suggests testing strategies and lists key features/user stories from a software description. |
| **Design Test Cases** | Generates detailed test cases (ID, Description, Priority, Steps, Expected Results) as a markdown table. |
| **Refine Test Cases (AI)** | Improves existing test cases for clarity, completeness, and priority. |
| **Automate Test Cases** | Generates automation code for **Selenium** (Java, Python, JavaScript) or **Playwright** (TypeScript, Python, JavaScript), with optional MCP-style guidance. |
| **Simulate Test Execution** | AI simulates Pass/Fail and notes for test cases; output used for reporting. |
| **Manual Execution** | UI to mark test cases as Pass/Fail/Skipped/Not Run and add execution notes. |
| **Generate Test Report** | Produces an execution report (summary, metrics, coverage, failure analysis, recommendations). |
| **Copy to Clipboard** | One-click copy of AI-generated content. |
| **Download as CSV** | Export markdown tables (e.g. test cases) as CSV for Excel/Sheets. |
| **Dual AI Backend** | Works with **Azure OpenAI** (production) or **Gemini** (local dev). |

---

## 3. Functions (What the Product Does)

### 3.1 Analyze & Plan
- **Input:** Software or feature description.  
- **Output:** Markdown document with testing strategies (functional, usability, performance), focus areas, and a list of features/user stories to test.  
- **Use case:** Starting point for test planning.

### 3.2 Design Test Cases
- **Input:** Output from Analyze & Plan, or any feature/description.  
- **Output:** Markdown table of test cases with: Test Case ID, Feature/User Story, Description, Priority (P0–P3), Preconditions, Steps to Reproduce, Expected Results.  
- **Use case:** Create or expand test case sets; editable in-app and saveable for later stages.

### 3.3 Refine Test Cases (AI)
- **Input:** Current test cases (e.g. from Design stage).  
- **Output:** Refined full test case table (same columns).  
- **Use case:** Improve clarity, coverage, and priority without losing structure.

### 3.4 Automate Test Cases
- **Input:** Saved test cases from Design; chosen tool (Selenium/Playwright) and language (Java, Python, JavaScript, TypeScript).  
- **Output:** Automation script (code block) with setup, test methods, and assertions (POM-friendly where relevant).  
- **Use case:** Get a draft automation suite from manual test cases.

### 3.5 Simulate Test Execution
- **Input:** Saved test cases from Design.  
- **Output:** JSON-like list of test case ID, execution status (Pass/Fail), and notes.  
- **Use case:** Quick “dry run” results for reporting when real execution is not run yet.

### 3.6 Execute Tests Manually
- **Input:** Test cases (from Design or from Simulate).  
- **Output:** User updates status (Pass/Fail/Skipped/Not Run) and notes in the UI; data is saved for reporting.  
- **Use case:** Record real manual execution results.

### 3.7 Generate Test Report
- **Input:** Test cases with execution status (from Manual Execution or Simulate).  
- **Output:** Markdown test execution report: executive summary, metrics, coverage, detailed results, failure analysis, blockers, recommendations.  
- **Use case:** Share results with stakeholders.

---

## 4. Flow Diagrams

### 4.1 High-Level User Flow

```mermaid
flowchart LR
    subgraph User
        A[Open App] --> B[Select Stage]
        B --> C[Enter Input]
        C --> D[Generate / Execute]
        D --> E[View Output]
        E --> F[Copy / Download CSV]
        E --> G[Next Stage or Save]
    end
```

### 4.2 Test Lifecycle (Stage Flow)

```mermaid
flowchart TD
    subgraph STLC["Test Life Cycle"]
        A1[1. Analyze & Plan] --> A2[2. Design Test Cases]
        A2 --> A3[3. Automate Test Cases]
        A3 --> A4[4a. Simulate Execution]
        A2 --> A5[4b. Execute Manually]
        A4 --> A6[5. Generate Test Report]
        A5 --> A6
    end
    A2 -.->|Refine with AI| A2
```

### 4.3 System / Data Flow (Architecture)

```mermaid
flowchart LR
    subgraph Frontend["Frontend (React)"]
        U[User]
        IF[InputForm]
        TC[TestLifecycleStepper]
        OD[OutputDisplay]
        U --> IF
        U --> TC
        IF --> SV
        SV[geminiService / API client] --> OD
    end

    subgraph Backend["Backend (Optional)"]
        API[Azure Function]
        AO[Azure OpenAI]
        API --> AO
    end

    subgraph Local["Local Dev"]
        G[Gemini API]
    end

    SV -->|VITE_API_URL set| API
    SV -->|No API URL| G
    API --> OD
    G --> OD
```

### 4.4 Request Flow (Generate Insights)

```mermaid
sequenceDiagram
    participant User
    participant UI as InputForm / App
    participant Svc as geminiService
    participant API as Azure Function
    participant AI as Azure OpenAI / Gemini

    User->>UI: Select task + input + Generate
    UI->>Svc: generateTestInsights(input, aspect)
    alt Azure backend configured
        Svc->>API: POST /api/generate-insights
        API->>AI: Chat completion (system + user prompt)
        AI->>API: Response text
        API->>Svc: { text }
    else Local (Gemini)
        Svc->>AI: generateContent(prompt)
        AI->>Svc: response.text
    end
    Svc->>UI: text
    UI->>User: Show output (copy / CSV)
```

---

## 5. Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, React Markdown |
| **AI (Production)** | Azure OpenAI (Azure AI) via Azure Functions |
| **AI (Local)** | Google Gemini API |
| **Backend (Optional)** | Azure Functions (Node.js, TypeScript), HTTP trigger `generate-insights` |
| **Deployment** | Azure Static Web Apps / App Service (frontend), Azure Functions (API), Azure OpenAI |

---

## 6. Project Structure (Summary)

```
STLC/
├── index.html, index.tsx, App.tsx    # Entry and root UI
├── components/                       # Header, Footer, InputForm, OutputDisplay,
│                                      TestLifecycleStepper, TestCaseTable, etc.
├── services/geminiService.ts         # Calls Azure API or Gemini
├── constants.ts, types.ts            # Prompts, options, types
├── utils/testCaseParser.ts           # Parse markdown tables to test cases
├── api/                              # Azure Functions backend
│   ├── src/
│   │   ├── azureOpenAI.ts            # Azure OpenAI chat completions
│   │   ├── prompts.ts, types.ts      # Backend prompts and types
│   │   └── functions/generateInsights.ts  # HTTP trigger
│   └── host.json, package.json
├── README.md, HOW_TO_USE.md, ARCHITECTURE.md
├── AZURE_PORTAL_SETUP.md, AZURE_REPOS_UPLOAD.md
└── PROJECT_DOCUMENTATION.md         # This document
```

---

## 7. How to Use (Brief)

1. **Open the app** (local: `npm run dev` → http://localhost:3000, or deployed URL).
2. **Choose a stage** in the Test Life Cycle stepper (e.g. Analyze & Plan).
3. **Enter input** (description, URL if needed, or use output from a previous stage).
4. **Click “Generate Test Insights”** (or use stage-specific actions: Save, Simulate, etc.).
5. **Use the output:** copy, download CSV, move to the next stage, or refine with AI.

For detailed steps, see [HOW_TO_USE.md](./HOW_TO_USE.md). For Azure setup, see [AZURE_PORTAL_SETUP.md](./AZURE_PORTAL_SETUP.md).

---

## 8. Document Index

| Document | Purpose |
|----------|---------|
| **README.md** | Overview, setup, Azure deployment summary. |
| **HOW_TO_USE.md** | Step-by-step usage and tips. |
| **ARCHITECTURE.md** | Components, data flow, state, styling. |
| **AZURE_PORTAL_SETUP.md** | Create resource group, OpenAI, Function App, Static Web App in Azure Portal. |
| **AZURE_REPOS_UPLOAD.md** | Push code to Azure Repos (Azure DevOps). |
| **PROJECT_DOCUMENTATION.md** | This document: project summary, features, functions, flow diagrams. |

---

*This application is an AI-assisted testing tool. Always review AI-generated content and adapt it to your project’s needs and standards.*
