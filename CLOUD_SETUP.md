# One place for your data: shared cloud setup

After this, every phone and computer shows the same products, sales and customers. A change on one device appears on the others within a few seconds. (Changing the code on GitHub only updates the program. Your data lives in Supabase and is shared by every device.)

## Set up once (about 10 minutes, on the computer)
1. **Supabase**: open your project → **SQL Editor** → **New query**. Open `cloud-setup.sql` from this folder, paste everything, press **Run**. It should say *Success*.
2. Open your site (the GitHub address), sign in as admin, and on the **Dashboard** press **Connect to cloud** in the *Shared cloud* card.
3. Fill in:
   - **Supabase project address**: Supabase → Project Settings → API → *Project URL*.
   - **Public (anon) key**: same page, the key labelled *anon public*. Never use the *service_role* key.
   - **Shop key**: invent a long private phrase (12+ characters). **Write it down and keep it safe.** Your data is encrypted with it. Without the shop key (and without a device that is already connected, or a backup file) the cloud data cannot be read.
4. Press **1. Show the setup line**. Copy that one line, paste it in Supabase → SQL Editor → **Run**.
5. Press **2. Connect**. The first device uploads its data to the cloud.

## Add the phone and every other device (one passcode, once per device)
Do this once, on the computer:
1. Sign in as Super Admin. On the **Dashboard**, in the *Shared cloud* card, press **Make every device connect automatically**.
2. Choose a **team passcode** (14+ characters, for example four random words) and press **Create locked line**.
3. Copy the line. On GitHub open `index.html`, find `const HLB_CLOUD=null;` (top of the script) and replace that line with the copied line. Commit.
4. On each phone or computer, refresh the site. It asks for the team passcode once, then connects and syncs by itself. Sign in with your usual username and password.

**Why it is safe:** the line in `index.html` is encrypted with the passcode. Anyone who reads the website's source sees only scrambled text, not the shop key. Safety depends on the passcode: keep it long, share it only privately with staff, and never put it on GitHub or the website. If it leaks, create a new line with a new passcode and replace the old one. A device that already connected keeps working until you disconnect it in Settings.

## Test it
Change a product price on the computer. Within about 5 seconds the phone shows it (the top bar shows *Synced*). Make a sale on the phone; the computer shows the sale and the reduced stock.

## What to expect
- **You can keep selling with no internet.** On the desktop program (and on a phone or computer that already has the site open), sales, new customers, stock changes and everything else keep working. They are kept on that device and uploaded automatically as soon as the connection returns. The top bar shows *Offline: saved on this device only* until then.
- **Closing or restarting the program while offline loses nothing.** The computer remembers exactly what it last shared with the cloud, even after the program is closed, the page is refreshed, or the computer is switched off. When the internet comes back, everything entered in the meantime is uploaded and combined with the other devices. It never replaces your offline work with the cloud copy.
- **Offline receipts stay marked.** A sale entered while offline carries an orange **Offline** tag in the receipt lists and a note above the receipt (*Entered while this computer was offline. Waiting to upload* and later *Uploaded to the cloud on …*). The top bar shows how many sales are waiting (*Offline: 2 sales saved here, waiting to upload*). When they upload, you see *2 offline sales uploaded to the cloud and now visible on all devices.*
- **Changes from different devices are combined, never overwritten.** When a device reconnects, its sales, customers, expenses and stock changes are merged with what the other devices did meanwhile. Stock is added up correctly (if two computers sell the same item while offline, both sales are taken off the stock). You see *Changes from another device were combined with yours.*
- **No repeated numbers while offline.** Every computer gets its own device number the first time it connects (the cloud makes sure no two computers share one). While a computer is offline, everything it creates carries that number, so two offline computers can never produce the same code:
  - receipts: `HLB-420001`, `HLB-880001` (online sales keep the normal `HLB-000233`);
  - customers: `CUS-D42-001`, `CUS-D88-001` (online customers keep `CUS-0005`);
  - products without a typed barcode: `PRD-D42-001`, `PRD-D88-001` (online products keep `PRD-0009`).
  These codes stay as they are after reconnecting. In the very rare case two devices still clash, the later one is renumbered automatically and you are told to reprint the receipt.
- **If two people change the very same field of the very same record while apart** (for example the price of one product), the cloud's version is kept for that one field.
- **Backups**: the desktop program also saves a backup file on the computer by itself (see `DESKTOP_APP.md`). Settings → Shared Cloud → *Create cloud backup* (kept permanently in Supabase). Also keep downloading a backup file from Settings → Data & Backup. Restore steps for a cloud backup are at the bottom of `cloud-setup.sql`.
- **Limits**: this mode sends whole sections of data on each change. It suits one shop with a few devices and a moderate history. For many devices, many years of sales and the 10-year plan, the next step is the full database version (`app/`), which stores each sale as its own record.
- **Privacy**: the app encrypts everything before sending it, so Supabase only holds scrambled text. Anyone who gets the shop key can read the data, so treat it like a password.
