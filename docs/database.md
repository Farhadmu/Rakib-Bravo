# BRAVO ACADEMY — DATABASE ARCHITECTURE

## Schema Entities

```mermaid
erDiagram
  User ||--o{ Enrollment : has
  User ||--o{ Payment : makes
  User ||--o{ ExamAttempt : takes
  User ||--o{ AiEvaluation : receives
  Course ||--o{ Enrollment : contains
  ExamCategory ||--o{ Question : classifies
  Question ||--o{ QuestionOption : has
  QuestionImportJob ||--o{ QuestionImportItem : tracks
  Exam ||--o{ ExamAttempt : logs
```

### Table Dictionary
- `User`: Primary user records with role strictly partitioned into `STUDENT` or `ADMIN`.
- `StudentProfile`: Educational credentials, medical status, height, weight, target force.
- `Course`: Officer course records (BMA Long Course, BNA Cadet, BAFA Course) with pricing, validity, and entitled feature flags.
- `Enrollment`: Active and historical student entitlements with automatic expiration handling.
- `Payment`: Transaction audit records with gateway reference, currency (BDT), sender phone, and verification timestamps.
- `ExamCategory`: 12 defense reasoning classifications.
- `Question`: 1000+ verified practice questions with time limits, difficulty, correct answer, and detailed solutions.
- `QuestionOption`: 4 multiple-choice options (A, B, C, D) per question.
- `QuestionImportJob` & `QuestionImportItem`: Multimodal document extraction review queue.
- `Exam` & `ExamAttempt`: Timed mock examinations with score, pass/fail status, and time spent.
- `AiEvaluation`: Structured Officer-Like Qualities (OLQ) analysis results.
- `HomepageContent`: Visual homepage CMS settings for dynamic admin editing.
