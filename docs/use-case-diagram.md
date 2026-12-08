
# BUDGY — Use-Case Diagram

## Actors

- Guest
- Family Member
- Family Admin
- Family Owner

## Use-Case Diagram

```mermaid
flowchart LR
    G["Guest"]
    M["Family Member"]
    A["Family Admin"]
    O["Family Owner"]

    subgraph BUDGY["BUDGY Family Budget Tracker"]
        U1(["Register / Login"])
        U2(["Create Family"])
        U3(["Join Family"])
        U4(["Switch Family"])
        U5(["View Dashboard"])
        U6(["Add Income / Expense"])
        U7(["View Reports"])
        U8(["View Financial Insights"])
        U9(["Search Financial Data"])
        U10(["Change Language"])
        U11(["Manage Profile"])
        U12(["View Family Members"])
        U13(["Access Admin Panel"])
        U14(["Edit Transactions"])
        U15(["Delete Transactions"])
        U16(["Manage Budgets"])
        U17(["Remove Members"])
        U18(["Assign Admin Roles"])
        U19(["Remove Administrators"])
    end

    G --- U1
    G --- U10

    M --- U2
    M --- U3
    M --- U4
    M --- U5
    M --- U6
    M --- U7
    M --- U8
    M --- U9
    M --- U10
    M --- U11
    M --- U12

    A --- U13
    A --- U14
    A --- U15
    A --- U16
    A --- U17

    O --- U18
    O --- U19

    O -->|Inherits permissions| A
    A -->|Inherits permissions| M

    classDef actor fill:#EDE9FE,stroke:#654bd8,color:#30245f
    classDef usecase fill:#F0FDF4,stroke:#65A34D,color:#30245f
    class G,M,A,O actor
    class U1,U2,U3,U4,U5,U6,U7,U8,U9,U10,U11,U12,U13,U14,U15,U16,U17,U18,U19 usecase
```

## Role Hierarchy

### Family Member

Can access shared family information,
record transactions, search financial data,
view reports and receive financial insights.

### Family Admin

Has member permissions and additional
administrative permissions for managing
financial records and regular members.

### Family Owner

Has administrator permissions and can
manage administrator roles.

## Access Control

Authentication is provided by Supabase Auth.

Database access is controlled through
Row Level Security and membership roles.

The owner role is protected from removal
through the administrative interface.

## Implementation Status

The diagram describes the current application
features and intended role permissions.

Administrative permissions require functional
verification using separate user accounts.
