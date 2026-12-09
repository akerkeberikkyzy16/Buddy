
# BUDGY — Family Budget Tracker

> Every family, one plan, zero surprises.

## Course Information

- Course: Introduction to Information Systems
- Instructor: Ainur Issabek
- Lecture day and time: Monday 11:00-13:00
- Group number and name: 9 — Family Budget Group
- Team number: 2
- Project: BUDGY — Family Budget Tracker

## Team Contributions

| Student ID | GitHub Username | Contribution |
|---|---|---|
| 25B150360 | akerkeberikkyzy16 | UI/UX design and frontend |
| 25B031081 | infolaktika-app | Database design and access policies |
| 22B22B1514 | BimAke | Backend and authentication |
| 25B152274 | Balzhanito07 | Full-stack integration |
| 25B031074 | Malina-27 | Financial insights |
| 23B031853 | alknvy | Mobile accessibility and PWA |

## Project Overview

BUDGY is a family budget management information
system designed to help households manage shared
finances, track income and expenses, set spending
limits and make informed financial decisions.

## Live Application

https://buddy-53cu.netlify.app

## Technology Stack

- React
- Vite
- JavaScript
- CSS
- Supabase Auth
- PostgreSQL
- Supabase Storage
- Row Level Security (RLS)
- i18next / react-i18next
- Progressive Web App (PWA)
- Netlify

## Core Features

1. User registration and authentication.
2. Family creation and invitation codes.
3. Multiple family memberships.
4. Active family switching.
5. Income and expense tracking.
6. Transaction categorization.
7. Category-based monthly budgets.
8. Automatic balance calculation.
9. Financial reports and charts.
10. Budgy AI chat, PDF statement import, and rule-based recommendations.
11. Profile and avatar management.
12. Multilingual interface.
13. Global search.
14. Administrative panel and CRUD operations.
15. Role-based access control.
16. Responsive mobile interface and PWA support.

## Multilingual Support

The application supports three languages:

- English (EN)
- Russian (RU)
- Kazakh (KK)

Translations are managed using i18next.
The selected language is saved locally.

## Global Search

Users can search across three data types:

- Transactions
- Budgets
- Categories

Search operates on the data available in the
current workspace.

## Administration and Access Control

The application supports three family roles:

| Permission | Owner | Admin | Member |
|---|---|---|---|
| View financial records | Yes | Yes | Yes |
| Create transactions | Yes | Yes | Yes |
| Edit transactions | Yes | Yes | No |
| Delete transactions | Yes | Yes | No |
| Manage budgets | Yes | Yes | No |
| Access Admin Panel | Yes | Yes | No |
| Assign administrator roles | Yes | No | No |
| Remove regular members | Yes | Yes | No |
| Remove administrators | Yes | No | No |

Access control is implemented using Supabase
Row Level Security and database functions.

The permission matrix represents the intended
access rules and requires role-based testing.

## Budgy AI

BUDGY provides rule-based financial recommendations
using recorded income, expenses and budget limits.

The feature identifies:

- Budget overspending
- Budgets approaching their limits
- Largest spending categories
- Expenses exceeding income
- Remaining monthly balance

Budgy AI answers common budget questions using local rules and the selected
family's saved data. There are no AI API credentials or server functions.

The PDF reader loads pinned PDF.js assets from jsDelivr when needed and
processes the document in the browser. Only selected operations are sent
to the existing Supabase database after confirmation. The initial reader
supports text PDFs containing date-first rows, explicit +/- amounts and
identifiable currencies. It does not support scans or guarantee all bank
layouts. Review the parsed rows against the PDF, especially after a
partial-read warning. KZT operations can be imported. Limits are 3 MB,
25 pages and 200 parsed operations per file.

## Final Demo Components

| Component | Status |
|---|---|
| 5+ core functions | Implemented |
| Multilingual support | Implemented |
| Search across three data types | Implemented |
| Admin panel and CRUD | Implemented; testing required |
| Role-based access control | SQL migration applied; testing required |
| Production build | Successful |
| PWA | Build generated successfully |

## Installation

Requirements:

- Node.js 20 or newer
- npm
- Git

```bash
git clone https://github.com/akerkeberikkyzy16/Buddy.git
cd Buddy
npm install
cp .env.example .env
npm run dev
```

Open the URL displayed in the terminal.

Without Supabase configuration, the application
can operate in local demo mode.


## Cloud Configuration

### Fresh Supabase Project

1. Create a new Supabase project.
2. Open the Supabase SQL Editor.
3. Execute supabase/full_schema.sql.
4. Configure the environment variables in .env.
5. Start the application using npm run dev.
6. Register a test account and create a family.

The full schema includes database tables,
constraints, authentication triggers, database
functions, Row Level Security policies,
role-based permissions and avatar storage.

Do not execute the historical migrations
after running full_schema.sql.

### Existing Database Migrations

- schema.sql — family membership migration.
- admin_roles.sql — administrative CRUD and RBAC.
- security_hardening.sql — database privilege restrictions.

These migrations document the evolution
of the database during project development.

### Environment Variables

VITE_SUPABASE_URL=your_supabase_url

VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

Never commit private environment files,
database passwords or service_role keys.


## Production Build

```bash
npm run build
```

The production output is generated in dist/.

The application is deployed using Netlify.

## Project Structure

```text
Buddy/
├── docs/
│   ├── aim-and-objectives.md
│   ├── competitor-analysis.md
│   ├── swot.md
│   ├── use-case-diagram.md
│   ├── er-diagram.md
│   └── architecture.md
├── seed/
│   ├── demo-data.json
│   └── README.md
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── style.css
│   ├── i18n.js
│   ├── locales/
│   └── lib/
├── supabase/
│   ├── schema.sql
│   └── admin_roles.sql
├── .env.example
├── .gitignore
├── AI_USAGE.md
├── package.json
└── README.md
```

## Project Documentation

- [Aim and Objectives](docs/aim-and-objectives.md)
- [Competitor Analysis](docs/competitor-analysis.md)
- [SWOT Analysis](docs/swot.md)
- [Use-Case Diagram](docs/use-case-diagram.md)
- [ER Diagram](docs/er-diagram.md)
- [System Architecture](docs/architecture.md)
- [Demo Data](seed/README.md)
- [AI Usage Disclosure](AI_USAGE.md)

## Limitations

BUDGY is an academic prototype.

Direct bank connections, production security auditing and native mobile
applications are outside the current project scope.
