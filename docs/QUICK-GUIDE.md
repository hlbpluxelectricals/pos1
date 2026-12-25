# HLB PLUX POS · Quick guide

## Pay & Print
The pay button reads **Pay & Print**. In the Windows program it prints straight to the printer chosen in Settings (or the Windows default printer) with no print window. In a web browser the browser decides: to print silently there, right-click the Chrome or Edge shortcut, open Properties and add ` --kiosk-printing` at the end of the Target box, then open the website from that shortcut.

## Printing
The button says **Pay & Print**. In the Windows program it prints directly to the printer chosen in Settings > Printing (or the Windows default printer) with no print window. In a web browser, open Settings > Printing and press **Get the direct-printing shortcut**: save the file to the desktop, make your receipt printer the Windows default printer, and open the system with that shortcut.

## Restock list
The Dashboard shows what to buy: **Out of stock**, **Almost out** (1 to 5 left) and **Running low** (6 to 10 left). The administrator (and anyone given the download permission) can Export it or Share it by WhatsApp. To hide it from someone, untick **See the Restock list on the dashboard** for them.

The three groups export and share separately. **Share > WhatsApp** opens a chat with the saved WhatsApp number with the list ready to send (WhatsApp always needs a tap on Send). The administrator can change the number with the "WhatsApp number" button on the card.

## Downloads and expense graphs (administrator only)
Only the administrator can download or export anything (CSV, Excel, PDF reports, backups) and see the expense graphs. To allow someone, open Users (or Roles) and tick **Download / export records** and/or **See the expense graphs**.

## Earlier dates (administrator only)
Only an administrator can date an entry earlier: a sale (link on the sale screen), expenses, stock received or taken out, stock moves and customer payments. Pick the date and a reason. Everyone else's entries are always dated today.

## Signing in
On the sign-in page choose **your name** from the list, then type your password.

## Making a sale
1. **POS Terminal** → search or scan a product → it goes in the cart.
2. Choose the customer (or leave *Walk-in*), then the payment type: **Cash, MoMo, Card, Credit, Split**.
3. Press **Pay**. The receipt **prints straight away** and the till is ready for the next customer.
   The sale is saved first, then the receipt prints. If anything stops the sale, nothing is charged and **nothing is printed**. If the printer fails, the sale is still saved and the receipt opens on screen. The internet never delays or cancels a sale: it uploads in the background.

## Mobile money (MoMo)
Choose **MoMo**, then pick one of two buttons at the top of the MoMo box:
- **Send prompt to phone**: enter the customer's number, confirm the text code, press *Request*. Wait for **Paid**. (Needs Hubtel set up in Settings → Mobile money payment prompt.)
- **Customer pays from own phone**: show the customer the amount and your MoMo number. When the money arrives, type the **Transaction ID** from the SMS and tick the box. Use this whenever Hubtel or the network is down. A Transaction ID can only be used once.

## Stock
- **Products** holds product details and prices only. It never changes stock.
- **Importing a product file** (administrators) creates the products *and* their stock at once: put the shop floor and warehouse quantities in the file (press *Download a sample file* to see the layout).
- **Inventory** is the place for day-to-day stock: **Receive stock**, **Issue stock** (damaged, lost…), **Adjust**, **Import → Stock quantities**, and click-to-edit **Reorder level** and **Location**.
- **Move stock** (button at the top of Inventory, or *Move* on a product row) shifts goods between the **warehouse and the shop floor**. The total stays the same.
- Deleting or refunding an order puts the goods back on the **shop floor**.
- Reason not in the list? Choose **+ Other: type your own…**. It is remembered for next time.

## The change fund
**Finance → Change Fund** tracks the money kept at the shop for change. An administrator uses *Add money*; everyone with access can use *Owner borrowed*, *Owner returned*, *Take money out* and *Count the money*. It is not sales and not an expense, so it never appears in sales or profit reports. Withdrawals ask for your password, and a mistake is *cancelled* (it stays in the list, marked cancelled).

## Dates
Orders are always recorded for **today**. Only an administrator can date an **expense** earlier (reason required). To correct the date of a receipt already printed, an administrator opens **Receipts → Change date** (password and reason needed).

## Expense graph
**Expenses → Charts & trend**: choose *Day, Week, Month, Year* or *Choose dates*, use *Back / Next* to move through time, and read the line for the peaks and dips. Click a point to open that day. Switch *Line / Bars* or group *per day, week or month*.

## Several computers
Install the **same version on every computer** (shown at the bottom of the menu). Settings → Shared Cloud lists each computer and warns about one that is out of date.

## Customers who owe money
Choose **Credit** when selling. See balances and record payments under **Customers → Accounts**.

## Send SMS
**Send SMS** → choose who (all, owing, bought recently, not bought for a while, or pick) → write the message (use *{name}* and *{balance}*) → send. **History** shows charts of what went and what did not. Set the provider (Hubtel, Nalo, Arkesel, mNotify) once under *Send SMS → Settings*; start in *Test mode* to practise.

## Monthly report for the manager
1. **Finance → Analytics**, choose the month.
2. Read the **story in plain words** aloud, or press **Copy this text**.
3. For paper: **Print / save report** (choose *Save as PDF* to keep a file). For the raw data: **Excel (all data)**.
4. Charts, customers who bought, products sold, a sales forecast and the stock we are likely to need are all on the same page.

## Administrator only
- **Import** files (products, customers, suppliers, expenses, stock): administrators only.
- **Roles & Permissions**: who can see what (Analytics, cost prices, SMS…).
- **Settings**: business details, **Printing** (choose the receipt printer), Mobile money, backups.
- Download a **backup** regularly (Settings → Data & Backup).

## If something goes wrong
| Problem | What to do |
|---|---|
| Receipt prints strange symbols (like Chinese writing) | Settings → Printing → Print mode: *Thermal printer text mode*, then *Print a test page*. |
| Receipt paper size | Set only in Settings → Printing → Receipt paper. |
| Receipt does not print | Settings → Printing → pick the printer → *Print the latest receipt as a test*. |
| MoMo says *IP not allowed* (403) | Settings → Mobile money → *Find this shop's IP* and send it to Hubtel. Meanwhile use *Customer pays from own phone*. |
| SMS says credit is finished | Buy more SMS credit from your provider. |
| Not sure which version this computer has | Bottom of the left menu (click it to see what's new). |

## Welcome message and message ideas
In **SMS**, the administrator sees *Welcome message for new customers*: tick or untick *Send automatically* and change the wording. Each new customer gets it once. Use **Suggest a message** above the message box for ready-made ideas (offers, new stock, thank-you, reminders, seasonal greetings). Fill in anything in [brackets] before sending.
