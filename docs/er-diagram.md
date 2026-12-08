
# BUDGY — Entity Relationship Diagram

## Database Overview

BUDGY uses PostgreSQL through Supabase.

The database supports user authentication, user
profiles, multiple family memberships, shared
transactions and category budgets.

## ER Diagram

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
    }

    PROFILES {
        uuid id PK
        uuid family_id FK
        text avatar_url
    }

    FAMILIES {
        uuid id PK
        text name
        text invite_code
    }

    FAMILY_MEMBERS {
        uuid id PK
        uuid family_id FK
        uuid user_id FK
        text role
        timestamptz joined_at
    }

    TRANSACTIONS {
        uuid family_id FK
        uuid created_by FK
    }

    BUDGETS {
        uuid family_id FK
    }

    AUTH_USERS ||--o| PROFILES : has
    AUTH_USERS ||--o{ FAMILY_MEMBERS : joins
    FAMILIES ||--o{ FAMILY_MEMBERS : contains
    FAMILIES o|--o{ PROFILES : active_family
    FAMILIES ||--o{ TRANSACTIONS : records
    AUTH_USERS ||--o{ TRANSACTIONS : creates
    FAMILIES ||--o{ BUDGETS : defines
```

## Entity Descriptions

### AUTH_USERS

Supabase authentication accounts.

### PROFILES

Stores user profile information, avatar URL and
the currently selected family.

### FAMILIES

Stores household names and invitation codes.

### FAMILY_MEMBERS

Associative entity connecting users and families.

Supported roles:

- owner
- admin
- member

The combination of family_id and user_id is unique.

### TRANSACTIONS

Stores financial records associated with a family
and the user who created them.

### BUDGETS

Stores financial budget records associated with
a family.

## Relationships

- A user can belong to multiple families.
- A family can contain multiple users.
- A family can contain multiple transactions.
- A family can contain multiple budgets.
- A user can create multiple transactions.
- A profile identifies the user's active family.

## Database Security

Row Level Security is enabled for:

- profiles
- families
- family_members
- transactions
- budgets

Access to family records is restricted using
membership verification functions.

## Database Functions

- is_family_member()
- shares_family_with()
- set_active_family()
- create_family()
- join_family()

## Schema Verification

This diagram is based on the supplied SQL migration.
The complete column definitions, primary keys and
foreign key constraints of the existing tables must
be verified against the deployed database.

The family_members table is explicitly defined
in the supplied migration.
```
