
# BUDGY — Demo Data

## Overview

The demo-data.json file contains fictional
household financial records for testing
and demonstrating BUDGY.

All amounts are expressed in KZT.

No real personal or financial data is included.

## Dataset

- 1 fictional family
- 4 transactions
- 1 income transaction
- 3 expense transactions
- 3 category budgets

## How to Use

1. Register a test account in BUDGY.
2. Create a new family named Demo Family.
3. Open the Add section.
4. Enter the transactions from demo-data.json.
5. Create the three category budgets.
6. Open Home, Reports and Financial Insights.
7. Verify the expected results.
8. Test Search using the transaction titles
   and category names.
9. Open Admin Panel to test CRUD operations.

Use dates in the current calendar month
when testing monthly financial insights.

The dataset is a manual testing fixture.
Automatic database import is not configured.

Database-generated IDs, family_id and created_by
are assigned through the application.

## Expected Results

| Metric | Expected Value |
|---|---:|
| Total income | 1,200,000 KZT |
| Total expenses | 557,000 KZT |
| Family balance | 643,000 KZT |
| Food budget usage | 84% |
| Transport budget usage | 37.5% |
| Shopping budget usage | 111.1% |
| Shopping overspending | 50,000 KZT |

## Testing Scenarios

- Income and expense recording
- Balance calculation
- Category budget tracking
- Overspending detection
- Financial reports
- Rule-based financial recommendations
- Search across transactions and budgets
- Transaction editing and deletion
- Budget editing and deletion

## Privacy

All records are fictional and intended
for academic demonstration purposes only.
