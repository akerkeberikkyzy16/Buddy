
# BUDGY — Entity Relationship Diagram

## Database Overview

BUDGY uses PostgreSQL hosted on Supabase.

The public database schema contains five tables
with 27 columns. Supabase Auth provides an
additional authentication entity.

## Entity Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
    }

    PROFILES {
        uuid id PK,FK
        text full_name
        uuid family_id FK
        timestamptz created_at
        text avatar_url
    }

    FAMILIES {
        uuid id PK
        text name
        text invite_code
        timestamptz created_at
    }

    FAMILY_MEMBERS {
        uuid id PK
        uuid family_id FK
        uuid user_id FK
        text role
        timestamptz joined_at
    }

    TRANSACTIONS {
        uuid id PK
        uuid family_id FK
        uuid created_by FK
        text title
        text category
        text type
        numeric amount
        date date
        timestamptz created_at
    }

    BUDGETS {
        uuid id PK
        uuid family_id FK
        text category
        numeric limit_amount
    }

    AUTH_USERS ||--o| PROFILES : has
    AUTH_USERS ||--o{ FAMILY_MEMBERS : joins
    PROFILES ||--o{ FAMILY_MEMBERS : participates
    FAMILIES ||--o{ FAMILY_MEMBERS : contains
    FAMILIES o|--o{ PROFILES : active_family
    FAMILIES ||--o{ TRANSACTIONS : records
    AUTH_USERS ||--o{ TRANSACTIONS : creates
    FAMILIES ||--o{ BUDGETS : defines
```

## Entity Descriptions

| Entity | Description |
|---|---|
| AUTH_USERS | Supabase authentication accounts |
| PROFILES | User names, avatars and active families |
| FAMILIES | Family workspaces and invitation codes |
| FAMILY_MEMBERS | Family memberships and user roles |
| TRANSACTIONS | Income and expense records |
| BUDGETS | Category-based spending limits |

## Relationships

- One user can have one profile.
- One user can belong to multiple families.
- One family can contain multiple users.
- One family can contain multiple transactions.
- One family can contain multiple budgets.
- One user can create multiple transactions.
- A profile can have one active family or no active family.

The FAMILY_MEMBERS table implements the
many-to-many relationship between users and families.

## Access Control

The database supports three membership roles:

- owner
- admin
- member

Row Level Security is enabled on all five
public tables.

Family membership is verified through
database functions before accessing family data.

## Database Functions

- is_family_member(uuid)
- shares_family_with(uuid)
- set_active_family(uuid)
- create_family(text)
- join_family(text)

## Data Integrity

- UUID primary keys identify database records.
- Foreign keys connect related entities.
- Family memberships have a unique family_id
  and user_id combination.
- Transaction amounts and budget limits use
  numeric data types.
- Categories are stored as text values.

## Verification

All 27 public columns were verified using
information_schema.columns.

Public foreign keys were verified using
information_schema.table_constraints.
All foreign key relationships, including
references to auth.users, have been verified
using PostgreSQL system constraints.
