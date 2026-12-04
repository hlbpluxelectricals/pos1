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
- **Selling needs a connection.** A sale is only confirmed once it is saved to the shared cloud, so two devices can never sell the same stock twice or reuse a receipt number. If the connection is down, the cart is kept and you are told the sale was not saved.
- **Two devices saving at the same instant**: the second one is told *Another device saved at the same moment, so your last change was not kept. Please check and repeat it.* Nothing is overwritten silently.
- **Other changes while offline** are kept on the device and are replaced by the cloud data when it reconnects, so reconnect before doing important work.
- **Backups**: Settings → Shared Cloud → *Create cloud backup* (kept permanently in Supabase). Also keep downloading a backup file from Settings → Data & Backup. Restore steps for a cloud backup are at the bottom of `cloud-setup.sql`.
- **Limits**: this mode sends whole sections of data on each change. It suits one shop with a few devices and a moderate history. For many devices, many years of sales and the 10-year plan, the next step is the full database version (`app/`), which stores each sale as its own record.
- **Privacy**: the app encrypts everything before sending it, so Supabase only holds scrambled text. Anyone who gets the shop key can read the data, so treat it like a password.
