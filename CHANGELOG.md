# Change log

## 1.17.14
- The old **Low-stock alerts** box is removed from the dashboard. The Restock list replaces it.

## 1.17.13
- **The Restock list is folded on the dashboard.** Only its title and the "N to restock" count show. Tap it to open all three groups, and tap again to fold it.

## 1.17.12
- **Each Restock group exports and shares on its own.** Out of stock, Almost out and Running low each have their own Export (PDF, Excel, CSV) and Share buttons, and the three lists also appear separately under Reports. "Export all" still gives the whole list.
- **Share to a saved WhatsApp number.** Share > WhatsApp opens a chat with the saved number (233552195047 to start) with the list typed in, ready to press Send. The administrator changes the number with the "WhatsApp number" button on the card.

## 1.17.11
- **Restock list on every dashboard.** Three groups: **Out of stock** (0), **Almost out** (1 to 5 left, so "fewer than five" and "five" sit together) and **Running low** (6 to 10 left), each with its count and the quantity left. Tap a row to open Inventory.
- **Export and share.** Export the list as PDF, Excel or CSV (also under Reports > Restock list), or share it as a message through WhatsApp, Copy text or the phone's share sheet. These need the download permission, so only the administrator, and anyone the administrator allows, can export or share.
- **Administrator controls who sees it.** The card is on for everyone by default. Tick or untick **See the Restock list on the dashboard** for any person or role.
- The permission screen now also lists **Download / export records** and **See the expense graphs** under Stock, cost & data.

## 1.17.10
- **Nothing can be downloaded without the administrator's permission.** CSV, Excel, PDF reports, backups, the full archive, the Change Fund CSV, Analytics exports and original uploaded files are all blocked and their buttons hidden, for everyone except the administrator. The administrator can give a person or a role the new permission **Download / export records**.
- **Expense graphs are administrator-only.** The "Charts & trend" tab is hidden from everyone else. The administrator can give the new permission **See the expense graphs**.
- Permissions that used to allow export on their own (the X letter on a page, "Export sales reports") now work only together with the download permission.

## 1.17.9
- **Administrator can date any entry earlier; everyone else is always today.** The earlier-date box is back on the sale screen (administrator only), and stock received, stock taken out, stock moves and customer payments now have an administrator-only date too, together with a required reason. Entries made by anyone else are always stamped with today, and a typed or forged date is ignored. Every earlier-dated entry keeps the real time it was entered and is written in the Audit Log.

## 1.17.8
- The sign-in list shows **only the username** (no name or role).

## 1.17.7
- **Sign-in with a list of names.** The sign-in box now has a drop-down of everyone on the system (name and role). Choose your name, then type your password. The last person who signed in is remembered, and new users appear in the list without reloading. Wrong passwords and the lock-out after too many tries work as before.

## 1.17.6
- **No highlighting and no right-click** in the web version and the Windows program. Text on the screen cannot be selected, double-clicked, dragged or selected with Ctrl+A, and the right-click menu is off. Typing boxes still work normally (you can type, select and correct inside them). Copy buttons in the app (for example *Copy this text*) still work.

## 1.17.5
- **New logo** on the sign-in page, the menu, printed receipts and the app icon (browser tab, phone home screen). A white-lettered version is used on the dark blue areas.

## 1.17.4
- **Pay and print are now one safe step (Windows program and web).** The sale is saved on the computer first; only then is the receipt printed. If the sale fails for any reason, nothing is charged, stock and customer balances are put back exactly as they were, and **nothing is printed**. If the sale is saved, the receipt always prints.
- **Internet problems can no longer delay, block or undo a sale.** The shared cloud is checked for at most 0.8 seconds; if it is slow or offline the sale carries on with its own receipt number and uploads in the background. Before, a failed upload could cancel a sale after its receipt had already printed, so the printout and the records disagreed.
- Pressing Pay twice (or three times) quickly records only one sale and prints one receipt.
- If the printer itself fails, the sale stays saved, the message is a calm blue note (not a red error) and the receipt opens on screen with a Print button.

## 1.17.3
- **Paper size (58 mm / 80 mm / A4) no longer appears on the Receipts page.** It is chosen only in Settings → Printing; the receipt on screen follows that choice.
- **Deleting or refunding an order now puts the goods back on the shop floor** (before, they went to the warehouse). The stock movement says "back on the shop floor".
- **Move stock** (Inventory): move goods from the warehouse to the shop floor, or back, for one product. The total does not change. It checks the quantity available, appears in the Stock Movement Register and is logged.

## 1.17.2
- **Expenses → Charts & trend**: choose **Day, Week, Month, Year, Last 3 months or your own dates**, and move **Back / Next** through earlier days, weeks, months or years. A new line graph shows how spending rises and falls (peak, lowest and average marked); switch to bars, or group by day, week or month. Click any point to open that day. Day view lists what was spent. "Busiest days" and the plain-words story now mention the peaks.

## 1.17.1
- **Fixed: a minus figure (for example -280) on the Dashboard with no sale behind it, and a Dashboard amount that differed from the receipt.** Daily sales, order counts and profit are no longer adjusted by hand; they are recalculated from the saved receipts every time (sale, refund, delete, receipt date change, sync, restore). A refund of an older day's sale can no longer take money off today. A wrong minus figure found in old data is corrected automatically and recorded in the audit log (TOTALS_CORRECTED).
- Stronger "do not index / do not crawl" settings (robots.txt, robots meta for Google and Bing, no AI-training tags, no referrer).

## 1.17.0
- **Fixed: the Change Fund (and other new entries) showed on one computer only.** The Change Fund now has its own shared part in the cloud; entries made on 1.16.0 are merged back in without duplicates. Settings → Shared Cloud lists every computer and its version and warns when one is out of date. **Install 1.17.0 on every computer.**
- **Change Fund: only an administrator can add money** (and correct the balance to a count).
- **Back-dating is for expenses only.** The till no longer records orders for an earlier date. An administrator can change a receipt's date afterwards (Receipts → Change date, or on the receipt screen) with password and reason; totals, stock movements and ledgers move with it and it is logged.
- **Expenses → Charts & trend**: story in plain words, spending per day/month, categories, biggest expenses, payment methods, 12-month trend with forecast.
- **Receipt printer text mode (ESC/POS)**: Settings → Printing → Print mode. Sends plain ASCII straight to thermal printers (fixes receipts printing as strange characters). Characters per line, paper cut and a *Print a test page* button.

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
