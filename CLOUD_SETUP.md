# One place for your data: shared cloud setup

After this, every phone and computer shows the same products, sales and customers. A change on one device appears on the others within a few seconds. (Changing the code on GitHub only updates the program. Your data lives in Supabase and is shared by every device.)

## Set up once (about 10 minutes, on the computer)
1. **Supabase**: open your project → **SQL Editor** → **New query**. Open `cloud-setup.sql` from this folder, paste everything, press **Run**. It should say *Success*.
2. Open your site (the GitHub address). On the sign-in page tap **Connect this device to the shared cloud**.
3. Fill in:
   - **Supabase project address**: Supabase → Project Settings → API → *Project URL*.
   - **Public key**: Supabase → Project Settings → **API Keys** → the **Publishable key** (starts with `sb_publishable_`). An older *anon public* key also works. Never use a *secret* or *service_role* key.
   (For this shop the address and publishable key are already filled in.)
   - **Shop key**: invent a long private phrase (12+ characters). **Write it down and keep it safe.** Your data is encrypted with it. Without the shop key (and without a device that is already connected, or a backup file) the cloud data cannot be read.
4. Press **1. Show the setup line**. Copy that one line, paste it in Supabase → SQL Editor → **Run**.
5. Press **2. Connect**. The first device uploads its data to the cloud.

## Add the phone (and any other device)
1. On the computer sign in, go to **Settings → Shared Cloud → Copy setup code for another device**.
2. Send the code privately to the phone (for example a WhatsApp message to yourself). It contains the shop key.
3. On the phone open the site → sign-in page → **Connect this device to the shared cloud** → paste the code → **Connect with code**. Then sign in with your usual username and password.

## Test it
Change a product price on the computer. Within about 5 seconds the phone shows it (the top bar shows *Synced*). Make a sale on the phone; the computer shows the sale and the reduced stock.

## What to expect
- **Selling needs a connection.** A sale is only confirmed once it is saved to the shared cloud, so two devices can never sell the same stock twice or reuse a receipt number. If the connection is down, the cart is kept and you are told the sale was not saved.
- **Two devices saving at the same instant**: the second one is told *Another device saved at the same moment, so your last change was not kept. Please check and repeat it.* Nothing is overwritten silently.
- **Other changes while offline** are kept on the device and are replaced by the cloud data when it reconnects, so reconnect before doing important work.
- **Backups**: Settings → Shared Cloud → *Create cloud backup* (kept permanently in Supabase). Also keep downloading a backup file from Settings → Data & Backup. Restore steps for a cloud backup are at the bottom of `cloud-setup.sql`.
- **Limits**: this mode sends whole sections of data on each change. It suits one shop with a few devices and a moderate history. For many devices, many years of sales and the 10-year plan, the next step is the full database version (`app/`), which stores each sale as its own record.
- **Privacy**: the app encrypts everything before sending it, so Supabase only holds scrambled text. Anyone who gets the shop key can read the data, so treat it like a password.

## If the connect screen shows an error
- *The cloud tables are not set up yet*: run all of `cloud-setup.sql` in Supabase → SQL Editor.
- *The setup line has not been run…*: press **1. Show the setup line** using the same shop key you typed, copy that line and run it in the SQL Editor.
- *Supabase did not accept the public key*: copy the Publishable key again (no spaces).
- *Could not reach…*: check the project address (https://…supabase.co) and the internet connection; also check the project is not paused (Supabase dashboard shows *Restore project*).
