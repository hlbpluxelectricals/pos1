# Change log

## 1.16.0
- **Change Fund**: new Finance page for the money kept at the shop for change. Tracks money added, borrowed by the owner, returned, taken out and counted, with passwords for withdrawals, a list of who owes the fund, a 30-day chart and CSV export. Completely separate from sales, expenses and reports. New *Change Fund* permission.
- **Expenses can only be backdated by an administrator** (with a reason); everyone else has no date box and always records today. Backdated expenses are logged.
- Orders can already be backdated by an administrator only (reason required); confirmed and documented.

## 1.15.0
- **Product import now brings in stock too**: shop floor, warehouse and total quantity columns (plus reorder level and shelf) create the products and their inventory in one step, recorded in the Stock Movement Register. Option to add quantities to products that already exist. *Download a sample file*. Smarter column recognition.
- Inventory → Stock quantities import also accepts shop floor / warehouse columns.

## 1.14.2
- Settings → Data & Backup: **Deleted records** and **Saved backups** are now closed, click-to-open sections with a count, so the Settings page is much shorter. They remember whether you left them open.

## 1.14.1
- **Fixed: the − and + buttons in the POS cart did nothing** (introduced in 1.12.0 by a name clash). Both work again.
- The + button in the cart can no longer go above the stock in hand (same rule as tapping the product).

## 1.14.0
- Version label in the menu and a one-time "What's new" note for administrators.
- Fixed the Reports page being cut off on phones.
- Quick guide and change log added.

## 1.13.0
- Animated charts (play as they scroll into view), counting numbers on summary cards, page and pop-up motion, button feedback. Respects "reduce motion".

## 1.12.0
- **Analytics**: plain-words summary, KPIs, charts, customers who bought, products sold, forecast, stock forecast, Excel/CSV export, printable report. New *Analytics* permission.
- **SMS history charts**.

## 1.11.0
- SMS providers **Hubtel** and **Nalo Solutions** added (each provider keeps its own saved details).

## 1.10.0
- Receipt **prints straight away** when a sale is paid; printer picker in Settings → Printing (silent printing in the Windows program).
- Importing files restricted to administrators.

## 1.9.0
- **Stock changes only in Inventory** (Products side is read-only); Stock quantities import under Inventory.
- "Other: type your own" for refunds, stock reasons, expense categories and other reasons; typed values are remembered.

## 1.8.x
- **Hubtel MoMo prompt directly from the Windows program** (no server), Test connection, setup improvements.

## 1.7.x
- MoMo payment prompt (server-based option), **customer pays from own phone** option with duplicate-ID protection, one-script server installer.

## 1.6.0
- **Send SMS** to customers (Arkesel, mNotify), audiences, placeholders, history.

## 1.5.x
- Cost price hidden when adding/editing products for users without the cost permission.
