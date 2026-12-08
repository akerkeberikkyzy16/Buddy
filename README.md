
# BUDGY — Family Budget Tracker

> Every family, one plan, zero surprises.

## Course Information

- Course: Introduction to Information Systems
- Instructor: Ainur Issabek
- Lecture day and time: Monday
- Group number and name: 9 Family Budget Group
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

BUDGY is a family budget management system that helps
households track income, expenses and monthly budgets
through a shared financial dashboard.

## Live Application

https://buddy-53cu.netlify.app

## Technology Stack

- React
- Vite
- JavaScript
- Supabase
- PostgreSQL
- Progressive Web App (PWA)
- Netlify

## Features

- User registration and authentication
- Family creation and invitation codes
- Income and expense tracking
- Transaction categorization
- Monthly category budgets
- Balance calculation
- Financial reports and charts
- Responsive mobile interface

## Final Demo Components

| Component | Status |
|---|---|
| 5+ core functions | Implemented; live testing required |
| Multi-language support | Missing |
| Search | Not verified |
| Admin panel | Not verified |

## Installation

Requirements: Node.js 20 or newer and Git.

```bash
git clone https://github.com/akerkeberikkyzy16/Buddy.git
cd Buddy
npm install
cp .env.example .env
npm run dev
```

Without Supabase configuration, the application runs
in local demo mode.

## Cloud Configuration

1. Create a Supabase project.
2. Run supabase/schema.sql in the SQL Editor.
3. Configure VITE_SUPABASE_URL and
   VITE_SUPABASE_ANON_KEY in your local .env file.
4. Restart the application.
5. Register an account and create a family.

Never commit .env files or service_role keys.

## Production Build

```bash
npm run build
```

The application is deployed using Netlify.

## Project Documentation

- [Aim and Objectives](docs/aim-and-objectives.md)
- [Competitor Analysis](docs/competitor-analysis.md)
- [SWOT Analysis](docs/swot.md)
- [Use-Case Diagram](docs/use-case-diagram.md)
- [ER Diagram](docs/er-diagram.md)
- [Architecture](docs/architecture.md)
- [Demo Data](seed/README.md)
- [AI Usage](AI_USAGE.md)

## Limitations

BUDGY is an academic prototype. Bank integration,
production security auditing and native mobile
applications are outside the current project scope.
