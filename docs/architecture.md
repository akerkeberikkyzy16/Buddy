
# System Architecture

```mermaid
flowchart LR
    A[Web / Mobile Browser] --> B[React + Vite]
    B --> C[Supabase API]
    C --> D[PostgreSQL Database]
    B --> E[Local Demo Storage]
    C --> F[Supabase Authentication]
```

## Frontend
React and Vite provide the interactive user interface.

## Backend
Supabase provides authentication and database access.

## Database
PostgreSQL stores family financial records.

## Mobile
Responsive design and PWA accessibility.

## Deployment
Netlify hosts the production frontend.

## Security
Family-level access restrictions and database
policies must be tested before production use.
