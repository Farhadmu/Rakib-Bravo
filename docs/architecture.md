# BRAVO ACADEMY — SYSTEM ARCHITECTURE
### ARMY · NAVY · AIR FORCE
**PREPARE. PERFORM. LEAD.**

## High-Level Overview

Bravo Academy is a full-stack, AI-powered preparation, examination, and simulation platform for candidates seeking commissions in the Bangladesh Armed Forces (Army, Navy, Air Force).

```mermaid
graph TD
  User([Defense Candidate / Admin]) --> Web[Next.js 14 App Router Web App]
  Web --> Auth[Argon2/JWT Secure Auth Layer]
  Web --> Payments[Payment Adapters - bKash & Nagad]
  Web --> Exam[Timed Examination & Scoring Engine]
  Web --> Vision[AI Multimodal Question Extraction]
  Web --> Prisma[Prisma ORM Layer]
  Prisma --> DB[(PostgreSQL / SQLite Database)]
  Web --> AIService[Python FastAPI AI Microservice]
  Web --> Audio[Tactical Web Audio Synthesizer]
```

## Core Subsystems

### 1. Two Role Security (RBAC)
- **STUDENT**: Browse courses, register/login, purchase via bKash/Nagad, access entitled features, practice 1000+ IQ drills, take PPDT/Psychology/GTO/Interview simulations, receive AI scoring reports.
- **ADMIN**: Complete platform authority. Manage students, create/edit courses, manage payment records, 5 Question Bank creation methods, AI vision question extractor review, Visual Homepage Builder CMS.

### 2. Provider-Independent Bangladesh Payment Architecture
- Standardized adapters for bKash tokenized checkout and Nagad DFS API.
- Strict server-side verification: amount, currency (BDT), idempotency, and database transactions when issuing active enrollment.
- Sandbox simulation terminal with high-fidelity OTP/PIN flow.

### 3. Question Bank Management (5 Methods)
1. Manual Question Builder
2. Bulk Excel / CSV Import with column validation and duplicate checks
3. AI Question Generator with schema validation
4. Multimodal AI Image / PDF / DOCX Extractor (detects multiple questions per page/image, associates answer keys)
5. Copy-Paste Bulk Text Parser

### 4. Examination & Simulation Battery
- Server-side and client countdown timers.
- Automatic submission on timer expiration.
- Real-time scoring and step-by-step explanations.
- 4-Day ISSB Live Simulation mirroring Bangladesh Armed Forces selection stages.
