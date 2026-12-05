# Daily Sales & Purchase Summary in Balance Sheet

## Goal
The Balance Sheet shows one line per day with that day's total sales and total purchases, filled in automatically from Quick Bill sales, invoices and received purchases, so nothing has to be typed in by hand.

## What you will see
- New "Daily Summary" tab on the Balance Sheet page (opens by default).
- One row per day, newest first: Date, Sales (₹), Purchases (₹), Other income/expenses entered manually (₹), Net for the day (₹, green/red).
- Tap a day to see the bills and purchases behind it.
- Totals strip at the top: Total sales, Total purchases, Net for the selected range.
- Date range filter (Today, This week, This month, Custom), plus Print and WhatsApp share using the browser's print.
- Days with no activity are skipped.
- The existing manual Income/Expense list stays as its own tab.

## Rules
- A sale counts on its bill date; cancelled sales are excluded.
- A purchase counts only on the day goods are received (as you chose earlier); cancelled or undone receipts are excluded.
- All amounts in ₹.

## Technical details
- Current state: Balance Sheet reads only `transactions`; `bills` has no sale/purchase type, so Quick Bill sales and received purchases are both stored as bills.
- Migration: add `bills.bill_type text check in ('sale','purchase') default 'sale'`; backfill — bills linked to a received PO (notes/number match used by QuickPurchase) and bills created in BillCreate as purchases → 'purchase', Quick Bill → 'sale'.
- Update QuickBill (sale), QuickPurchase receive + BillCreate (purchase) to set `bill_type`.
- `src/lib/dailySummary.ts`: groups bills (by type), paid/sent invoices (as sales) and manual transactions by date into daily rows; unit tests for grouping, cancelled exclusion, net calculation.
- BalanceSheet.tsx: add Tabs (Daily Summary / Entries), daily list with mobile cards and drill-down dialog, compact-page styling.
