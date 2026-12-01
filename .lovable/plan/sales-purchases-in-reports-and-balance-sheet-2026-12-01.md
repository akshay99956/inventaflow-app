# Sales & purchases in Reports and Balance Sheet

## Problem (confirmed in code)
- Quick Bill sales are saved as "bills" — the same records used for purchases — so Dashboard counts them as expenses and Profit Analytics ignores them.
- Balance Sheet only shows hand-entered entries; no sale or purchase ever reaches it.
- Receiving a purchase raises stock but records no expense and does not update the item's purchase cost.
- Cancelling/deleting a purchase bill adds stock again instead of removing it.

## What will change
1. Every bill gets a type: Sale or Purchase. Existing bills are classified automatically (Quick Bill = Sale; received PO / manual bill = Purchase).
2. Sales (Quick Bill + invoices) automatically post an Income entry; purchases post an Expense entry when goods are received. Cancel/undo/delete removes the matching entry.
3. Reports read one consistent source:
   - Dashboard: Revenue = all sales, Expenses = purchases + manual expenses, Profit = difference.
   - Profit Analytics includes Quick Bill sales, using cost saved at sale time.
4. Balance Sheet page rebuilt with two tabs:
   - Income & Expenses: auto + manual entries, filter by source (Sale, Purchase, Manual), date range, print/share.
   - Balance Sheet: Assets (cash received, money customers owe, stock value at cost), Liabilities (unpaid supplier bills), Net worth — all in ₹, printable via browser print.
5. Receiving a PO updates each item's purchase price to the received price.
6. Fix stock reversal so cancelling a purchase bill reduces stock, cancelling a sale restores it.

## Technical details
- Migration: `bills.bill_type text check in ('sale','purchase')` + backfill; `transactions.source_type`, `source_id` (unique together) for idempotent posting; `bill_items.cost_price`, `invoice_items.cost_price` snapshots.
- Posting done by database triggers on bills/invoices insert/update/delete so every screen stays in sync and writes are atomic.
- Shared report helper in src/lib/reporting.ts with unit tests for revenue, expense, profit and balance figures.
- Update QuickBill, BillCreate, QuickPurchase, PurchaseOrders, Bills, Dashboard, ProfitAnalytics, BalanceSheet.
