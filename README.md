# HLB PLUX Enterprise – POS & Business Management

> New here? Read **docs/QUICK-GUIDE.md** (plain-language steps for selling, MoMo, stock, SMS and the monthly report) and **CHANGELOG.md**.

```
index.html   → Complete working system in one page. Runs on GitHub Pages with no setup.
app/         → Supabase-backed version (cloud database, real multi-user accounts). Schema, login, dashboard built.
```

## 1. Publish on GitHub Pages (2 minutes)
1. Create a new GitHub repository (e.g. `hlb-plux-pos`).
2. Upload **all files in this folder** (keep `.nojekyll`), or:
   ```bash
   git init && git add . && git commit -m "HLB PLUX POS"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/hlb-plux-pos.git
   git push -u origin main
   ```
3. Repository → **Settings → Pages** → *Deploy from a branch* → `main` / `(root)` → Save.
4. Open `https://YOUR-USERNAME.github.io/hlb-plux-pos/`.

## 2. Signing in
- The site opens on a **sign-in page**.
- Administrator: username **`admin`**, password **`12345`**.
- After signing in, a banner asks you to change the default password. You can change it any time from **Password** in the sidebar.
- The administrator sets or resets other users' passwords in **Users → Password**. A user whose password was set by an administrator must choose their own at next sign-in.
- Five wrong attempts lock sign-in for 30 seconds. Passwords are stored only as salted SHA-256 hashes in the browser; failed and successful sign-ins appear in Audit Logs.
- Refunds and order deletion ask the signed-in user to re-enter their password.

> `index.html` keeps its data in the browser for the session. For shared, permanent multi-device data use the Supabase version in `app/`.

## 3. Supabase version (`/app`)
1. Create a free Supabase project.
2. SQL Editor → run in order: `app/supabase/migrations/001` … `013` (in order).
3. Authentication → turn **off** public sign-ups. Create the administrator with email `admin@hlbplux.local` (the sign-in page turns the username `admin` into this address). First user becomes Super Admin.
   Note: Supabase's minimum password length is 6 by default, so `12345` may be refused there; use at least 6 characters.
4. Authentication → URL Configuration → set Site URL to your GitHub Pages URL.
5. Edit `app/js/core/config.js` with your Project URL and **anon** key.
6. `supabase functions deploy admin-users` (password reset / user creation / user deletion).
7. Open `https://YOUR-USERNAME.github.io/hlb-plux-pos/app/`.

**Never commit the `service_role` key.**

## Features
Dashboard with any period (today … custom range) · POS with barcode entry, discounts, split payments, hold/resume · receipts (58mm/80mm/A4, searchable numbers like `HLB-000232`) · refunds, change order user, delete order (permission + audit) · inventory with shop/warehouse stock and adjustments · customers, suppliers, expenses · CSV/Excel/JSON import with column mapping · reports with PDF/Excel/CSV export · users, roles, granular and Premium POS permissions · audit log · light/dark mode.

## Customer & product records
- **Customers → click a name**: full record with purchases (every receipt and item), products bought, loyalty points history and the credit account ledger. Edit details, set the **credit limit** (needs the *Set customer credit limits* permission), receive payments, adjust points.
- **Credit sales**: choose *Credit* at the POS for a customer; it is blocked above the available credit (limit minus balance). Part-payment now is supported.
- **Loyalty**: earn 1 point per GH₵ X and redeem at the POS (X and the point value are set in Settings). Refunds and deleted orders reverse points and credit.
- **Inventory → click a product**: stock history (every sale, refund, adjustment, import), sales by receipt, and which customers bought it. Edit name, category, SKU/barcode, unit, prices and reorder level; quantities change only through *Adjust stock*.
- Past receipts always keep the price and product name they were sold at.

## Send SMS to customers
- **People → Send SMS** (also a button on the Customers page). Choose who: all customers, those who owe money, those with loyalty points, those who bought recently or have not bought for N days, or customers you tick yourself. Extra numbers can be pasted in. Phone numbers are cleaned automatically (`024 555 0101` → `233245550101`); numbers that are not usable are skipped and listed, and duplicates are merged.
- Write the message with placeholders `{name}`, `{balance}`, `{points}`, `{business}`. The page shows the character count, how many SMS each customer gets, an approximate credit total and a live preview. The GH₵ sign switches an SMS to Unicode (70 characters instead of 160); one click replaces it with GHS.
- **Sending** needs an account with an SMS provider (credit is bought from them): **Hubtel**, **Nalo Solutions**, **Arkesel** or **mNotify** (Hubtel SMS needs no IP allowlisting; Nalo uses an auth key; Hubtel uses an API ID and API Key). Each provider keeps its own saved details. More providers can be added: one row in the provider table (`SMSP` in `index.html`), one branch in `smsSend()`, and the web address in `SMS_HOSTS` in `desktop/main.js`. In *Send SMS → Settings* choose the provider, paste the API key and the registered Sender ID. These details are stored on that computer only. **Test mode** (the default) sends nothing and costs nothing so you can practise.
- A confirmation shows the count and an example before anything is sent. A progress bar, failure reasons and *Try the failed again* follow. *History* lists sends from that computer; every send on any computer is also written to the Audit Logs (`SMS_SENT`).
- **Permissions:** Roles & Permissions has a new **Send SMS** module: View = see the page and history, Create = send, Edit = change provider settings. Super Admin and Manager get it automatically.
- The **desktop program** talks to the provider itself. In a web browser the provider must allow direct calls from web pages; if it does not, the page says so and you send from the desktop program.

## Motion and polish
- **Analytics and SMS charts animate**: bars grow, donuts sweep round, horizontal bars slide out, cards fade up in turn, and each chart plays when it scrolls into view. Hover a bar or donut segment to highlight it.
- **Numbers count up** on every summary card (Dashboard, Inventory, Analytics, SMS) when you open a page or change the period. A page that merely refreshes does not replay it.
- Pages fade in when you move between sections, pop-ups ease in, the login card rises in, buttons and filter chips respond to touch, and table rows highlight under the pointer.
- **Respects "reduce motion"**: if the computer is set to reduce animations, all of this is skipped and everything shows immediately. The printed report and exports are never animated.

## Analytics (sales, customers, products, forecast)
**Finance → Analytics** (new permission module **Analytics**: *View* sees it, *Export* can print/download; Super Admin, Manager and Accountant have it by default and any role can be given it in Roles & Permissions).
- Pick a **Month**, a **Year** or **Choose dates**. A month that is still running is compared with the *same number of days* of the month before.
- **The story in plain words**: an automatic written summary (number of sales, money received, sold on credit, customers who bought, best seller, best day, refunds, a forecast sentence) that can be read out as the report, with a *Copy this text* button.
- **Numbers**: sales value, number of sales, money received, sold on credit, customers who bought (and walk-ins), items sold, average sale, refunds, and (with the cost permission) estimated gross profit and profit after expenses, each with a change against the period before.
- **Charts**: sales each day (or each month), how customers paid, best-selling products (by money or number), sales by category, busiest weekdays and hours, and a month-by-month chart.
- **Forecast** (needs 3+ full months of history): a trend line through the last 12 full months for sales, number of sales and customers, with a likely range and a plain explanation of the method; plus **Stock we are likely to need** (units sold per month, expected next month, months of stock left, Order now / soon / OK).
- **Customers who bought** and **Products sold** tables, with search. **Extract the data**: *Excel (all data)* (one workbook, a sheet for each table), *Download CSV* for customers and products, and **Print / save report** (a clean A4 report with the summary, numbers, charts and tables; choose *Save as PDF* in the print window).

## SMS history charts
**Send SMS → History** now opens with charts: messages sent and not sent (each day or each month), an overall donut, your last campaigns, success rate, and why messages failed. Choose 30 days, 6 months or all time; test sends are hidden unless ticked. The totals come from the shared Audit Log, so sends from every computer are included.

## Importing files: administrators only
Only a **Super Admin** (or the owner) can import files. The Import button is hidden for everyone else (products, customers, suppliers, expenses and stock quantities), and the import window refuses to open or run for anyone who is not an administrator, whatever role permissions they have.

## Printing straight to the printer
- **When a sale is paid, the receipt prints immediately** and the POS stays ready for the next customer. There is no receipt screen in between. If the printer fails (off, unplugged), the sale is still saved and the receipt screen opens so nothing is lost.
- **Settings → Printing** (top of the page, per computer): choose the **printer** (list of the printers installed in Windows, *Refresh list* to reload), the **receipt paper** (58 mm, 80 mm, A4), the **copies**, whether to print **straight away when a sale is paid**, and whether to print **without a print window**. *Print the latest receipt as a test* checks it.
- In the **Windows program** receipts and reports go silently to the chosen printer. In a **web browser** a browser cannot print silently or pick a printer, so its own print window opens straight away instead (still no receipt screen first).
- Receipts page **Print** reprints on the chosen printer; **Save as PDF** and report PDFs still open the normal save/print window.

## Dates: only an administrator can go back in time
- **Orders**: in the POS an administrator sees *Record this sale for an earlier date*. They choose the date and time and give a **reason**; the sale then counts on that day in every report and daily total, the stock register shows the same date, the receipt shows the sale date (and when it was really entered), and the Audit Log records `ORDER_BACKDATED`. Everyone else always records sales as today.
- **Expenses**: only an administrator sees a **Date** box on a new expense. An earlier date needs a **reason** and is logged as `EXPENSE_BACKDATED`. For everyone else there is no date box and the expense is always dated today (a date forced into the form is ignored). Dates in the future are never accepted.
- Importing files (which can carry dates) is also administrator-only.

## Change Fund (money kept for change)
**Finance → Change Fund** (permission module **Change Fund**: *View*, *Create* to record entries, *Edit* to correct the balance to a count, *Delete* to cancel entries, *Export*; Super Admin has all, Manager has View/Create/Export, Accountant View/Export by default).
- It is **separate from sales, expenses, profit and every report**: nothing recorded here changes them.
- **Buttons**: *Add money*, *Owner borrowed*, *Owner returned*, *Take money out* and *Count the money*. Each entry records who did it, the person involved, the reason, and the date.
- **Safety**: borrowing, taking money out, counting and cancelling ask for the user's **password**; you cannot take out more than the fund holds, and a return cannot be more than what the person owes. Entries are never edited or deleted: a mistake is **cancelled** and stays visible, marked cancelled.
- **Page**: balance now, what the owner has borrowed and not yet returned (with a *Record return* button), money in and out this month, the last count and its difference, a 30-day balance chart, and the full list with filters and **Download CSV**.
- **Count the money**: type what is really there; the difference from the system is recorded, and (with the Edit permission) the balance can be corrected to the count.
- Only an administrator can give an earlier date to an entry, with a reason, like expenses and orders.

## Importing products with their stock (administrators)
**Products → Import** now creates the products **and their stock in one step**. The file can have: Product name, SKU / Barcode, Category, Brand, Cost, Selling price, **Shop floor quantity**, **Warehouse quantity**, a **Total quantity**, Reorder level and Shelf / location. Column names are recognised automatically (for example *Shop Front*, *Warehouse Stock*, *Qty*, *Barcode*), and *Download a sample file* shows the layout.
- Shop floor + warehouse quantities go straight into Inventory and are recorded as **Import · Shop floor** / **Import · Warehouse** in the Stock Movement Register. Nothing needs correcting afterwards.
- Only a total? Choose whether it goes to the shop floor or the warehouse. A total with just one of the two (for example total 100, shop 30) puts the rest in the other (warehouse 70). Numbers that do not add up are shown as errors for that row.
- A product already in the system is **skipped** by default (its details are never overwritten). Choose **Add the quantities to its stock** to top up existing products from the same file.
- **Inventory → Import → Stock quantities** does the same for existing products, matched by SKU / barcode.

## Stock changes happen only in Inventory
- **Products** is for product details (name, category, brand, supplier, prices). It has **no** stock controls: no opening stock when adding a product, no Adjust button, no reorder-level or shelf-location editing, and quantities can only come in through Inventory or through an administrator's product import (see below). The product page shows stock read-only with a **Manage stock in Inventory** button.
- **Inventory** is the only place to change quantities: **Receive stock**, **Issue stock**, **Adjust**, **Import → Stock quantities** (shop floor / warehouse / total, matched by SKU) (matched by SKU / barcode, quantities are *added* to current stock and recorded in the Stock Movement Register), and **click-to-edit Reorder level and Shelf location** in the stock table. Whatever is done there shows on the product side automatically.
- New products start with 0 stock. Add quantity with Inventory → Receive stock (or Import → Stock quantities).

## "Other: type your own" on every reason and category
- **Expenses** (Category), **Refund**, **Stock adjustment**, **Issue stock**, **Change user / Delete order / Change payment method** reasons: each list ends with **+ Other: type your own…**. Typing a reason of 3+ letters saves it with the record (symbols such as < > & quotes are removed).
- Typed reasons and categories are **remembered**: they appear in the list next time (and in the expense-category report filter), so the lists grow by themselves. The existing Notes box is unchanged.

## Mobile money payment prompt (Hubtel)
At the POS, choosing **MoMo** shows a panel: enter the customer's number (filled from the customer if selected), pick the network (suggested from the number), optionally confirm the number with a text code, then **Request payment**. The customer approves on their phone and the sale can only be completed once it shows **Paid**. The reference is saved on the receipt automatically.
- It needs the **MoMo server** in `momo-server/` (it holds the Hubtel keys, has the fixed IP Hubtel allows, and receives Hubtel's result). Setup is one script: see `momo-server/README.md` (Quick setup). The installer prints a connection code that you paste in Settings.
- **Settings → Mobile money payment prompt:** *Off* (type the reference by hand, as before), *Test mode* (pretend customers, no server, no money) or *Payment prompts through my MoMo server*. In test mode a number ending in 0 declines, ending in 9 never answers, anything else approves after about 6 seconds.
- **Two ways to take MoMo** (the cashier switches at the top of the MoMo panel; the choice is remembered): **Send prompt to phone** (above) or **Customer pays from own phone**. The second shows the amount, the shop's MoMo number and registered name and the dial instructions (set in Settings), then the cashier types the **Transaction ID** from the confirmation SMS and ticks that the money arrived. Use it whenever Hubtel or the network is down. It also works on its own with no server (Settings mode *Customer pays from their own phone only*).
- A Transaction ID can be used **once**: the same ID (any capitalisation) is refused on a later sale, which stops one payment SMS being reused. This check also applies to the plain reference box when MoMo prompts are off.
- Audit Logs record `MOMO_REQUEST`, `MOMO_PAID`, `MOMO_FAILED`, `MOMO_SALE` and `MOMO_SELF` (customer paid from their own phone, confirmed by the cashier; shown as a sensitive action).
- Split payments still use a typed reference for MoMo lines.

### Hubtel directly from the shop computer (no server, no monthly cost)
In the Windows program: **Settings → Mobile money payment prompt → Hubtel directly from this computer.**
1. Enter the **API ID**, **API Key**, the **Collection Account Number** (the *Collection* account, not Disbursement) and a **callback address** (any https web address of yours; Hubtel requires one, the program reads the result itself).
2. Press **Find this shop's IP** and send that IP to Hubtel to be **allowed**, and ask Hubtel to switch on **Receive Money** for your keys.
3. Press **Test connection**. It says whether Hubtel accepts the keys and the IP, then **Save**, then try a payment of GHS 1.
- The key is stored **encrypted by Windows** on that computer and is never shown again or sent to the screen. This option does not exist in the website version.
- If the internet provider changes the shop's IP, payments say *IP not allowed*; send Hubtel the new IP.
- The POS asks Hubtel for the result every few seconds (Hubtel's status check) instead of using a server.

## Product columns and the stock register
- **Inventory → Products**: choose which columns to show with **Columns** (SKU, supplier, shelf/location, cost, price, shop, warehouse, total, total in, total out, reorder level, expiry, date added, status). Click a price, cost, reorder level or location in the table to edit it in place (Enter saves, Esc cancels; below-cost prices are refused).
- **Receive stock** (supplier, invoice no., unit cost, shop or warehouse, optional weighted-average cost and supplier balance) and **Issue stock** (damaged, expired, lost, returned, internal use, samples) record every entry and exit. Sales, refunds, imports, adjustments and deleted products are recorded too.
- **Inventory → Stock register**: every movement for every product with In / Out / balance after, reference (receipts link through), party (supplier or customer), who did it. Filter by period, entries/exits/type, or search; export CSV/Excel.
- Each product's own page shows its full history with total in and total out.

## Menus
- **Products** is its own menu (like Customers): product list, add/edit/delete, columns, inline editing, and each product's record.
- **Inventory** is for stock: totals (retail and all), shop vs warehouse, receive / issue / adjust stock, and the stock register.
- **Customers** now record a location (area / town) when added; it shows in the table, search and the customer record.
- **+ New** (top bar) is the shortcut menu: New sale, Add product, Add customer, Receive/Issue stock, Record expense. Items appear according to each user's permissions.
- **Dashboard** is for monitoring only: sales for any period, profit, needs-attention list (stock, expiry, credit limits, money owed, refunds and deleted orders), stock health, system overview, payment methods, top products and customers, recent orders, recent activity, recent stock movements and credit watch.

## Product categories
**Products → Categories** lists every category with its product count, units in stock and retail value. Add, rename (all its products move with it) and delete (only when it has no products). Categories can also be created while adding or editing a product, or from **+ New → Add category**. Use the category filter above the product list, or click a category name to see its products. Duplicates (ignoring upper/lower case) are refused, and every change is audit-logged.

## Import, export and the + New button (per menu)
- There is no general import page. **Products, Customers, Suppliers and Expenses** each have their own **Import** (Excel / CSV / JSON with column guide, mapping, preview and duplicate check) and **Export** (CSV / Excel). **Inventory** (stock levels and register), **Receipts** (orders), **Users** and **Audit Logs** have their own **Export**; **Reports** keeps its report exports.
- Import needs the *Edit* permission on that menu and Export needs the *Export* permission, both set per user under Users → Permissions.
- **+ New** (top bar) follows the menu you are on: *+ New product* on Products, *+ New customer* on Customers, *+ New supplier*, *+ New expense*, *+ New user*, *+ Receive stock* on Inventory, *+ New order* on POS and Receipts. The arrow beside it lists every creation shortcut you are allowed to use. Dashboard, Reports, Audit and Settings show a plain *+ New* list.
- **POS Terminal** creates the order. When payment is accepted a window opens with the receipt, **Print receipt**, **New order** and **View in Receipts**. *Last receipt* in the cart reopens the most recent sale.
- **Categories** can be created while adding a product (*New category*), or managed under Products → Categories.

## User activity, report builder and roles
- **Users → Activity** (or click a user's name; also from Audit Logs): one record per user with orders made and sales value, products they added and every product or category change, stock they moved, and a filterable activity log including sign-ins. Needs the *View user activity records* permission (Super Admins have it).
- **Reports**: pick the kind of report from the list (sales summary, sales records, by product / cashier / customer / payment method, profit & loss, expenses, customer and supplier balances, stock levels and valuation, stock movements, low stock & expiry, customer statement, loyalty points, user activity), set its own filters (period or custom dates, group by, cashier, customer, category, status…), see it on screen, then export PDF, Excel or CSV.
- **Roles & Permissions** (admin menu): edit what each role can do (module access: view / create / edit / delete / export, plus special permissions grouped by area), create custom roles (Supervisor and Store Keeper are provided), and optionally apply a role's changes to everyone who holds it. Individual users can still be adjusted under Users → Permissions.
- **Dashboard → Access Control** (admin): active users, failed sign-ins in 24 hours, users with elevated access, pending password changes, with shortcuts to roles and user activity.
- New special permissions: *Sell above credit limit*, *View user activity records*, *Manage roles and permissions*.

## Saving, uploads and backups
- **Everything is saved automatically.** In `index.html`, every change (sales, products, customers, imports, users, passwords, settings) is stored in the browser's database (IndexedDB) and is still there after closing or reloading. The top bar shows *All changes saved*.
- **Uploads are permanent.** Each file you import is stored in full the moment you choose it, even before it is imported. The import window lists every upload for that menu (who, when, rows, imported, errors) with **Download original**. There is no delete button for uploads or import history.
- **Settings → Data & Backup** (admin): create a backup now, download a full backup file (data and uploaded files), restore from a file or from a saved backup, and **Start with a clean system** to clear the sample data. Clearing and restoring always save a backup first and ask for the admin's password; uploaded files are never removed. A daily automatic backup is kept (last 30).
- Browser storage belongs to one browser on one device. Use the Supabase version (`app/`) for data shared across devices; `009_uploads_permanent.sql` stores uploads in a private bucket with no delete policy and blocks deletes of import history.
- Private/incognito windows and some embedded previews block browser storage; the page then shows a red *Not saved* notice. Open the site normally (for example on GitHub Pages).

## Keeping records for 10+ years
Read `app/docs/DATA_RETENTION.md`. In short: use the Supabase version on a paid plan, migration `010` makes every business record permanent (archive instead of delete), `.github/workflows/backup.yml` copies the database to storage you own every night, and you keep a yearly plain-file archive (Settings → *Export full archive*). In `index.html`, deleted customers, suppliers, expenses, users and products stay in *Settings → Deleted records* and can be restored, a banner reminds the admin to download a backup file every 30 days, and *Export full archive (Excel)* writes every table to one workbook.

## Protecting the business and the owner
- **Hide profit, losses and stock value.** Three separate permissions control it (Users → Permissions or Roles & Permissions): *See cost prices*, *See total stock value*, *See profit, margins and losses*. Without them the dashboard cards, inventory valuation, product margins, category values, profit and loss report, stock valuation report and exports show only quantities. Managers and accountants have them by default; cashiers, Premium Sales and store roles do not.
- **Payment methods are editable** (Settings → Payment Methods): add methods (e.g. bank transfer), rename, switch on or off, choose the type (cash, mobile money, card, bank, on account) and whether a reference is required. Methods are never deleted. Split payments (several methods on one sale) can be switched on or off. With the *Change payment method on an order* permission a user can correct a recorded method, with a reason and an audit entry.
- **Customers → Accounts** is the general overview of loyalty points, credit limits, available credit and debt for every customer, with receive-payment buttons and export.
- **Owner protection.** The owner account cannot be disabled, deleted, demoted or have its password reset by anyone else; only the owner can create Super Administrators, clear data or restore backups, and change *Settings → Security & Protection*: automatic sign-out after inactivity, failed-sign-in lock, minimum password length, largest discount without price permission, and an amount above which refunds and deletions need a second approver (owner or manager).
- **Dashboard → Access Control** lists sensitive activity from the last 7 days (failed sign-ins, refunds, deleted orders, price changes, permission and password changes, stock write-offs, restores).

## Brands
Products now have an optional **Brand**. Choose an existing brand or type a **New brand** when adding or editing a product (or import a *Brand* column). Under **Products → Brands** you can add, rename and delete brands (a brand with products cannot be deleted; renaming updates all its products) and click a brand to list its products. The product table has a Brand column (switch it on or off under *Columns*), a brand filter, and brand search; brand also appears on the POS list, stock levels, product record, exports, the *Sales by brand* report and a brand filter on *Sales by product*.

## Photos, tax, phones
- **Product photos**: *Add* and *Edit Product* have **Take or choose photo** (on a phone this opens the camera or gallery). Photos are resized to a small JPEG, stored with the product and shown in the product table (tap to enlarge), the POS list and the product record. Remove or change a photo any time (the change is recorded in the audit log).
- **Tax is optional**: nothing is added or shown until a rate is entered in *Settings → Tax rate*. Leave it empty for no tax. Each receipt keeps the rate it was sold at. A tax rate that was only the old default (15%) is switched off automatically when you update.
- **No expiry dates**: the shop sells non-perishable goods, so expiry fields, columns, warnings and the Expired write-off reason are removed.
- **Current Sale** starts empty; the Pay button is disabled until something is added.
- **Phone friendly**: bottom navigation bar (Dashboard, POS, Products, Customers, Menu), larger touch targets, 16 px inputs (no zoom on iPhone), forms open as bottom sheets, the POS cart bar and messages sit above the nav bar.
- **Install on a phone** (when hosted on GitHub Pages / any https address): open the site in Chrome (Android) or Safari (iPhone) and choose *Add to Home screen*. It opens full screen like an app and still loads when the connection drops. Files: `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`.

## Shared cloud data (one place, every device)
`index.html` can now share its data through your own Supabase project, encrypted, with live updates between devices and a safe-save rule that stops two devices overwriting each other. Follow `CLOUD_SETUP.md`; run `cloud-setup.sql` once. Without it the app keeps working as before, saving on the one device.

---

## Recent updates

- **Phone "More" menu** – a slide-up sheet that lists only what is not already on the bottom bar (Receipts, Inventory, Suppliers, Expenses, Reports and the admin pages), plus Change password and Sign out. Shows a red badge for low-stock items. Swipe the top of the sheet down, tap outside it, or press Esc to close.
- **Receipt logo** – the HLB PLUX logo prints at the top of every receipt (a dark-lettered copy so it reads on white paper and thermal printers).
- **Editable receipt details** – Settings → *Receipt Details* (Super Admin / owner only): address, phone, email, website, Tax ID, extra header lines, footer message, and show/hide for logo, cashier, customer and barcode. Includes a live preview and *Reset to default*.
- Added a browser-tab icon and iPhone home-screen title; `sw.js` cache bumped to v2 so devices pick up the new version.

## Chat and message notifications
- **Chat** (People → Chat; on a phone, *More → Chat*) is open to every active user, whatever their role or permissions.
- **Team chat**: one shared conversation for all staff, for work talk. Everyone can read and write in it.
- **Direct messages**: a Super Admin can message any active user individually. The user finds it under *From administrators* and can reply. Other users cannot start direct messages with each other, and a direct message is only shown to the two people in it.
- **Photos**: the paperclip button attaches a photo (on a phone it opens the camera or gallery). Photos are resized before sending; tap one to enlarge or download it.
- **The bell in the top bar now counts unread messages only** (no more stock alert there). The number goes away when you open the conversation; tapping the bell opens the newest unread one. The same count shows beside *Chat* in the menu and as a dot on *More* on phones. A small pop-up announces each new message, and the browser tab title shows the count.
- **Sharing**: with the shared cloud connected (see `CLOUD_SETUP.md`) messages reach every device within a few seconds, and two people sending at the same moment never lose a message. No new SQL is needed. Without the cloud, chat works only between people who sign in on the same device.
- **Limits**: the latest 1,000 messages and the latest 80 photos are kept; older ones are dropped automatically to keep the shared data light. "Read" status is remembered per device. Direct messages are hidden by the app, but they are stored in the same encrypted shop data as everything else, so treat Chat as a work tool and not for secrets.

## Click-to-display sections, codes and activity access
- **Dashboard**: *Recent Activity*, *Recent Stock Movements* and *Sensitive activity* are collapsed. Click the heading to open or close it. **Inventory**: *Stock by Category* works the same way.
- **Three different codes**: products are `PRD-0001`, customers are `CUS-0001` and receipts stay `HLB-000232` (already printed on receipts). Customer codes are assigned automatically to every existing and new customer, are never reused, and show in the customer list, the customer record, search and the customer export. Old product labels `HLB-0001` still scan.
- **Administrator activity is private**: only a Super Admin can see what Super Admins did, in the Audit Log, dashboard feeds, user activity records, activity report, exports and the stock register's *By* column.
- **Who can see activity** (Roles & Permissions, under *Activity & audit*): the *Audit Logs* module controls the Audit Log page, *View user activity records* controls the per-user logs, and the new *See Recent Activity on the dashboard* and *See Sensitive activity on the dashboard* control those dashboard sections. Existing roles keep what they could already see; Super Admins have all of them.

## Keeping the site out of search engines
The site asks search engines not to list it: `index.html` (and `app/index.html`) carry a *noindex, nofollow* tag, `robots.txt` disallows everything, and `_headers` sends the same instruction on hosts that support it (Netlify, Cloudflare Pages). Upload `robots.txt` and `_headers` next to `index.html`. Keep the site address private and never post it publicly. This stops well-behaved crawlers such as Google and Bing, but it is not a lock: the sign-in and your private data are what protect the business.

## Desktop program and working offline
A desktop version of the same system can be installed on shop computers. It works with no internet, backs up to the computer by itself, and merges with the shared cloud as soon as internet returns. The website works the same way after its first visit. Step-by-step instructions are in `DESKTOP_APP.md`. The sources are in the `desktop` folder and the installers are built by the *Build desktop app* workflow in `.github/workflows`.

## Usernames and editable roles
- **Username**: every user has a username (3 to 20 letters, numbers, dots, dashes or underscores). People sign in with it; an email still works if the user has one. Existing users received one automatically (for example `ama` from `ama@hlbplux.com`). *Users → Edit* changes a person's name and username. Email is optional when adding a user.
- **Roles can be edited, including the built-in ones**: *Roles & Permissions → pick a role (Cashier, Accountant, …) → Edit name & description* renames it and updates every user who has it, with their access unchanged. Tick or untick the boxes and press *Save role* to change what the role can do. A role with no users can be deleted. Only Super Admin is protected.
- The orange **+ New** control in the top bar has been removed. Each page keeps its own add button.
- **Offline codes never repeat**: each computer has its own device number, so receipts (`HLB-420001`), customers (`CUS-D42-001`) and products (`PRD-D42-001`) created while offline are different on every computer. See `CLOUD_SETUP.md`.
- **Offline work is never lost**: the computer remembers what it last shared with the cloud even after the program is closed or refreshed, so everything entered offline is uploaded and merged when the internet returns. Offline receipts carry an orange *Offline* tag.

## Expenses on the dashboard
The **Expenses** card on the dashboard now has its own permission, *See Expenses on the dashboard* (Roles & Permissions, group *Stock, cost & data*). It no longer depends on the profit permission, so a person can see expenses without seeing Gross or Net Profit. Everyone who already existed has it switched on (this is applied once to each role and person and remembered, so it survives syncing between devices and your later choices are respected); a Super Admin can switch it off for any role (tick/untick, then *Save role*) or for one person (*Users → Permissions*). The Expenses page itself is still controlled by the *Expenses* module permission.

## Loyalty points are used automatically
Points a customer has earned are applied **automatically on their next order**, up to the most the order allows (a point's value is set in *Settings*). The POS shows *Loyalty points used … · applied automatically* and the receipt shows the redemption. A cashier with the *Redeem loyalty points* permission can change the number (or set 0 to keep the points for later); other cashiers see the points applied but cannot change them. Points earned on an order are counted on what the customer actually paid. On the POS the loyalty line **blinks green** whenever points are being used, together with *Customer's original amount*, so the cashier always knows why the total is lower than the goods added up to (on a phone the cart bar shows a green *points applied* tag). To go back to cashier-chosen redemption, set *Use a customer's points automatically on their next order* to **No** in *Settings → Business Settings*.

## Discounts in cedis
At the till the discount is typed as an **amount in GH₵** (for example `5.50`), no longer as a percentage, and the totals show exactly how much is taken off. The label shows the most this person may give on that order. That limit still comes from *Settings → Largest discount without price permission*, which stays a percentage of the order (people with the *Override item prices* permission may discount up to the whole bill). Older receipts that were saved with a percentage are unchanged. Orders also keep the equivalent percentage inside, so a computer that has not been updated yet still adds them up correctly.
