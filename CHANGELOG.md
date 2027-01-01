# Change log

## 1.17.39
- Printing from the Windows program now looks exactly like printing from the website: the same receipt, with the logo, the receipt number box, the totals box and the barcode. The program draws the receipt, turns it into a picture and sends it straight to the thermal printer, so it cannot turn into strange symbols. If the picture ever cannot be made, the receipt still prints as plain text so the customer always gets one. You can choose the style in Settings under Printing (Automatic uses the new look for receipt printers).

## 1.17.38
- Click to change the wording: a new Change wording button next to Suggest a message (and one in the welcome message box), plus a Change button on every suggestion. Each click makes a new version with a different greeting, wording and ending, so there are dozens of different messages to pick from, not just a few. Works with or without internet.

## 1.17.37
- Suggested messages: every idea now shows 5 different wordings at once (3 or more for the new ideas), each with its own Use this button, instead of one at a time. Added new ideas: Ask how we are doing, Bring a friend, Start of the week. The wordings are built into the program, so they work with or without internet.
- New customer welcome message: new Suggest wordings button with 8 different welcome messages to choose from.

## 1.17.36
- Fixed: in Analytics, products showed a slightly lower amount than number sold × price when a discount or points had been used on the sale (for example 25 antennas at GH₵ 130 did not show GH₵ 3,250). Products and categories now show the selling price, the same as the Dashboard, Reports and receipts. The sales total still has discounts taken off, and a short note under Products sold shows the discounts so everything adds up. Profit is still worked out after discounts.

## 1.17.35
- A nicer look all round (looks only, nothing works differently): cleaner side menu, softer cards and shadows, slimmer notice bars, smoother buttons and pop-up windows, tidier tables and headings, a stronger Pay button, and the same polish in dark mode and on phones.

## 1.17.34
- Fixed: the sales total for a month on the Dashboard did not match Analytics. Both now count exactly the same receipts: refunded and deleted receipts are left out, and every receipt counts on the day printed on it. Old sales that had no "live" mark were being skipped by the Dashboard; that is fixed. Sales, number of sales and profit now agree in both places, and stay in step after a refund, a delete or a date change.
- Fixed: Analytics could keep showing old figures after a receipt's date or amount was edited. It now refreshes.
- Fixed: expenses on the Dashboard and Reports could drift from Expenses after an edit, a date change or a delete. They are now worked out from the expense list, so Analytics and the Dashboard agree.

## 1.17.33
- **Printing goes straight to the receipt printer, with no print window.** If no printer has been chosen, the program no longer falls back to whatever Windows lists as the default, which is often "Microsoft Print to PDF" or "OneNote" and opens a Save window. It now picks the receipt printer by itself (or the first real printer), ignoring PDF, XPS, OneNote and fax printers. A printer you choose yourself in Settings is always respected; if a chosen printer has been removed, the program picks again. Nothing else changed.

## 1.17.32
- **No more Chinese-looking symbols on receipts.** Thermal receipt printers now get plain text by default. The printing mode is **Automatic**: if the printer looks like a receipt printer (names such as XP-80, POS-80, TM-T20, RP80, Rongta, Xprinter, 58mm/80mm), the receipt is sent as plain text with the printer's own commands, exactly as the printer expects, so nothing can be read as Chinese. Normal office printers still print through the Windows driver. Computers that had saved the old "Standard" mode are switched to Automatic once. In Settings → Printing, "How should receipts be printed?" shows which mode is being used and lets you force "Thermal receipt printer: plain text mode".

## 1.17.31
- **SMS History charts: three views and date navigation.** Switch between **All messages**, **Bulk messages** (the campaigns you send) and **New customers** (the welcome messages sent when a customer is saved). Move through time with the arrows by **month** or **year**, pick **Custom dates**, or see **All time**. Every view shows messages sent, not sent and the success rate, and the fourth box counts **new customers keyed in** for the chosen period, with a comparison to the period before. New customers get their own chart (per day in a month, per month in a year). Welcome messages and scheduled messages are now counted in the charts too.

## 1.17.30
- **The welcome message goes the instant the customer is saved.** No waiting, no approval from anyone: whoever clicks Save customer, the SMS leaves at once (a small "Welcome message sent to …" note confirms it). To make this work from every computer without setting up SMS on each one, the administrator ticks "Use these settings on every computer" in SMS → SMS provider. Computers with no SMS settings at all still keep the customer and send the message within 15 seconds of SMS being available. Scheduled messages use the same shared settings.

## 1.17.29
- **Send again to only the ones that failed.** After a send, the result lists who failed (number, name and the reason) with a button "Send again to only the N that failed". It uses the original message, even if the message box has changed, and nobody who already got it is texted twice. The same list and button are in SMS → History → "Who failed", so it can be done later. When a send is stopped or the connection drops, every customer not reached is listed as failed so they can be sent to afterwards. People who then receive it are shown as "Sent (second try)".
- **Schedule messages.** New "Schedule for later…" button next to Send, and a new Scheduled tab listing what is waiting, with Send now and Cancel. The list is shared by all computers: any computer that is open, signed in and has an SMS provider sends it at the chosen time. The customer list is worked out at sending time. A message more than 3 hours late (every computer was closed) is marked Missed and is not sent by itself.

## 1.17.28
- **Messages sound like a person, not a machine.** The welcome message and every suggested message are rewritten in a warm, short, everyday voice ("Hi Ama, welcome to HLB PLUX! So glad to have you with us…"). Most suggestions now have two or three different wordings, with a "Show another wording" link, so messages do not all sound the same.

## 1.17.27
- **Welcome message goes out whoever adds the customer.** The message now includes the shop address and phone (Insert buttons for both, filled from Settings). If the computer that added the customer has no SMS provider, the customer waits in a shared list and the first computer that has an SMS provider sends it within a minute (the SMS page shows how many are waiting, with a Send now link). Still once per phone number, and the administrator can switch it off or change the wording.
- **Suggested messages now read your shop.** The button looks at today's date and the shop's own figures and suggests what to send: a holiday or event today or in the next 3 days (Christmas, New Year, Valentine's, Independence Day, Easter, Mother's Day, Black Friday and more), your promo, your best seller this month (and "almost sold out" when it is low), your top 3 products, new stock received in the last 14 days, customers who have not bought in 30 days, payment reminders, loyalty points, month-end and weekends. Each shows why it was suggested, and choosing one fills the message and picks the right customers. Nothing is sent until you press Send. New **Set a promo** button lets the administrator write a promo that then appears in the suggestions.

## 1.17.26
- **Welcome message for new customers.** When a customer is added for the first time, an SMS welcomes them, so they know who is messaging them later. It is sent once per phone number, in the background (a problem sending never stops the customer from being saved), and it shows in the SMS History as "Welcome message". It only goes out when an SMS provider is set up on that computer (not the test mode). The administrator can switch it off or change the wording in the SMS page, under "Welcome message for new customers".
- **Suggest a message.** New button in the SMS page: ideas for thank-you, new stock, offers, "we miss you", loyalty points, payment reminders and seasonal greetings (Christmas, New Year, Independence Day and others), with the one for this time of year first. Pick one and change it before sending. A message that still has words in [brackets] cannot be sent until they are filled in.

## 1.17.25
- **Warehouse and Shop floor links in Inventory.** Above the stock list there are now three links: All products, Warehouse and Shop floor (Retail), each with a count. Tap Warehouse to see only products that have stock in the warehouse, or Shop floor to see only what is on the shop floor. In those views each row has one button, **Move to shop floor** or **Move to warehouse**, that opens the move form already set the right way. The Warehouse and Shop floor lines in "Stock by Location" are links too. The search box works together with the chosen link.

## 1.17.24
- **Tighter security.** Passwords are now stored with slow, salted PBKDF2 (old passwords upgrade automatically the first time each person signs in; update every computer to this version). Wrong-password pauses grow longer each round and survive a page reload; every pause is recorded in the audit log. Sign-in is also forced out after 12 hours. The page blocks foreign scripts, cannot be embedded in other sites, and asks for no camera, microphone or location. Search engines and AI crawlers are told not to index it (robots.txt, page tags and headers). New SECURITY.md explains the free Cloudflare steps that hide the site from strangers.

## 1.17.23
- **More professional sign-in.** The heading greets by time of day (Good morning, afternoon or evening). A wrong password shows a clear red message and the box gives a small shake. The Sign in button shows a spinner while checking. A Caps Lock warning appears under the password. The footer shows Online or Offline status, the program version and the copyright year.

## 1.17.22
- **Premium sign-in page.** Deep navy with slowly drifting blue, violet and amber light, a fine blueprint grid, and faint line drawings of your products at the edges. The sign-in box has a glowing gradient edge, the logo band has a gold line, and the fields are white with a clear border and a blue focus ring so they are easy to see. The Sign in button has a soft glow and a shine on hover, and there is a small "Secure sign-in" line.

## 1.17.21
- **Sign-in page back to the original look**: the dark blue background with the white sign-in box and the dark logo band, as before the artwork experiments. The username list is kept. All the artwork is removed so the fields stay easy to see.

## 1.17.20
- **Sign-in page with real product illustrations.** Full-colour, flat illustrations of what you sell (kettle, light bulb, extension socket, standing fan, phone, TV, speaker, laptop, headphones and plug) on a deep blue background with soft light and rings behind the sign-in box. They float gently with soft shadows. On phones a smaller set sits above and below the box.

## 1.17.19
- **Clean, modern sign-in page.** A smooth blue curve across the top, a pale dotted background below, one tidy row of products in white along the top and one in blue and orange along the bottom, and a clean white sign-in box in the middle. On phones the rows shorten to five items; on very short screens the rows hide so nothing overlaps the box.

## 1.17.18
- **Blue sign-in page, no boxes behind the artwork.** The background is a rich blue that fades to light. The glass tiles are gone: the items are drawn directly on the background (white on the blue side, blue, orange and gold on the light side). New products: kettle, wall socket, iron, standing fan, TV, blender, rice cooker, next to the extension socket, bulb, plug, phone, headphones, laptop, speaker, power bank and USB cable.

## 1.17.17
- **Sign-in page polish.** The items now sit in soft glass tiles around the sign-in box, with gentle coloured light behind them. The box has a colour strip along the top, softer fields with a clear focus ring, and a glowing Sign in button.

## 1.17.16
- **Lighter, centred sign-in page.** The sign-in box sits in the middle of a soft light background with the artwork floating around it. The logo is at the top of the box and the company name appears only as one small, light line underneath.

## 1.17.15
- **Pay & Print prints straight away.** The button is **Pay & Print** on every computer, including ones where "print straight away" had been switched off before. In the Windows program the receipt goes directly to the printer chosen in Settings (or the Windows default printer), with no print window, from the sale, the receipt screen, reprints and reports.
- **Web version:** browsers cannot skip their print window by themselves. Settings > Printing now has a button that makes a small Windows launcher (Chrome or Edge in direct-printing mode), which prints to the Windows default printer without any window.
- **A designed sign-in page.** Artwork of the items you sell (bulb, plug, phone, headphones, laptop, extension socket, USB cable, speaker, power bank) with the company name and tagline from Settings. On phones it becomes a neat header above the sign-in box.

## 1.17.15
- **Pay & Print.** The pay button now reads **Pay & Print** (when printing on pay is on in Settings) and prints straight to the printer chosen in Settings, or the Windows default printer. The Windows print window never opens in the desktop program: receipts, reprints, the Print button on a receipt, reports and the test page all print directly. The old "Print without showing a print window" switch is gone from Settings because it is always on.
- The sale is still saved first, and nothing is printed if saving fails.
- In a web browser, the browser itself decides whether to show its print window. To print without it, start Chrome or Edge with the `--kiosk-printing` option (see the guide).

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
