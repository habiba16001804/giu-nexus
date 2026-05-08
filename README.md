# GIU Nexus: AI-Powered Career & Talent Platform

**GIU Nexus** is a full-stack MERN application designed to streamline the transition from university to the workforce. Unlike traditional job boards, it leverages the **Hugging Face Inference API** to automate skill extraction and job classification, providing students with a personalized, AI-ranked job feed

## 👥 Team Members & Contributions
As per **Milestone 1**, each member is responsible for a specific schema implementation within their dedicated feature branch

| Name | Role / Feature Branch | Primary Milestone 1 Responsibility |
| :--- | :--- | :--- |
| **Arwa** | `feat/user-core` | User Schema: Core fields & role-based logic
| **Mariam** | `feat/user-ai` | User Schema: AI-extracted skills & metadata
| **Sarah** | `feat/job-core` | JobPost Schema: Core posting details & requirements
| **Habiba** | `feat/job-metadata` | JobPost Schema: Enums, AI categories & relations
| **Ahmed** | `feat/app-core` | Application Schema: Student-Job linking & status
| **Laila** | `feat/app-logic` | Application Schema: Validation & unique constraints

## 🚀 Tech Stack
*   **Frontend:** React
*   **Backend:** Node.js & Express
*   **Database:** MongoDB via Mongoose
*   **AI Integration:** Hugging Face (Zero-shot classification & NER)

## 🛠 Setup & Workflow
This project follows a strict Git-based collaboration workflow
1.  **Branching:** All work is performed on `feat/` branches
2.  **Pull Requests:** No code is merged to `main` without a Peer Review and conflict resolution
3.  **Environment:** Ensure a `.env` file is created locally for Hugging Face API keys (this file is ignored by Git)