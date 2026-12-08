
# BUDGY — Use-Case Diagram

## System Overview

BUDGY is a family budget management information
system that allows users to manage shared household
finances.

## Actors

- Guest: An unauthenticated user.
- Family Owner: A user who creates a family.
- Family Admin: A designated administrator.
- Family Member: An authenticated family participant.

## Use-Case Diagram

```mermaid
flowchart LR
    Guest["Guest"]
    Owner["Family Owner"]
    Admin["Family Admin"]
    Member["Family Member"]

    subgraph BUDGY["BUDGY Family Budget Tracker"]
        UC1(["Register / Login"])
        UC2(["Create Family"])
        UC3(["Join Family by Invite Code"])
        UC4(["Switch Active Family"])
        UC5(["View Family Dashboard"])
        UC6(["Add Income"])
        UC7(["Add Expense"])
        UC8(["Edit / Delete Transactions"])
        UC9(["Manage Monthly Budgets"])
        UC10(["View Financial Reports"])
        UC11(["View Family Members"])
        UC12(["Update Profile / Avatar"])
        UC13(["Manage Member Roles - Planned"])
    end

    Guest --- UC1

    Owner --- UC2
    Owner --- UC4
    Owner --- UC11
    Owner -.-> UC13

    Admin --- UC5
    Admin --- UC9
    Admin --- UC11
    Admin -.-> UC13

    Member --- UC3
    Member --- UC4
    Member --- UC5
    Member --- UC6
    Member --- UC7
    Member --- UC8
    Member --- UC9
    Member --- UC10
    Member --- UC11
    Member --- UC12

    Owner --> Member
    Admin --> Member

    classDef actor fill:#EDE9FE,stroke:#6047CC,color:#29204F
    classDef usecase fill:#F0FDF4,stroke:#65A34D,color:#29204F
    classDef planned fill:#FFF4CC,stroke:#D4A72C,color:#29204F

    class Guest,Owner,Admin,Member actor
    class UC1,UC2,UC3,UC4,UC5,UC6,UC7,UC8,UC9,UC10,UC11,UC12 usecase
    class UC13 planned
```

## Access Control

- Users must authenticate to access family data.
- A family creator receives the owner role.
- Users joining through an invitation code receive
  the member role.
- A user may belong to multiple families.
- Users can switch between families they belong to.
- Row Level Security restricts access to family data.
- Owner, admin and member roles exist in the database.
- Role-specific administrative permissions are
  planned but not yet enforced by the supplied
  transaction and budget policies.

## Implementation Status

The diagram represents documented application
features and database-supported operations.
Live testing is required to verify each workflow.

Dashed connections represent planned functionality.