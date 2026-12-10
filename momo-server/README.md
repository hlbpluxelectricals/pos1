# HLB PLUX MoMo payment server

> **You may not need this at all.** The Windows program can now talk to Hubtel directly (Settings → Mobile money payment prompt → *Hubtel directly from this computer*), with no server and no monthly cost. This server is only for shops that want the website version to take MoMo prompts too, or that have a fixed IP/server anyway.

## Quick setup (recommended): about 15 minutes, no technical skills

You need: a small cloud server (about US$5-6 a month) and the file **hlb-momo-install.sh**.

1. **Create the server.** At DigitalOcean, Hetzner or Vultr create a server with **Ubuntu 24.04**, the smallest size, in Europe (Frankfurt or London is fine). Choose a password for it. Wait one minute until it shows an IP address.
2. **Open its console in your browser.** On the provider's website click the server, then **Console** (or "Launch Droplet Console"). Log in as `root` with the password. No other program is needed.
3. **Put the installer on the server.** In the console type `nano hlb-momo-install.sh` and press Enter. Open the file `hlb-momo-install.sh` on your computer in Notepad, select all, copy, then paste into the console (right-click > Paste). Press **Ctrl+O**, **Enter**, then **Ctrl+X** to save.
4. **Run it:** type `sudo bash hlb-momo-install.sh` and press Enter. It asks only two things:
   - *Web address*: just press **Enter**. A free one is created for you.
   - *Hubtel details*: if you don't have them yet, press **Enter** three times. It starts in TEST mode (pretend customers).
5. **Copy the connection code** it prints at the end (the long line starting `HLBMOMO:`).
6. **In the POS:** Settings > Mobile money payment prompt > *Payment prompts through my MoMo server*, paste the code, press **Connect**. Done. Try a payment with a pretend number (ending 1 approves, 0 declines).

**Going live later**
- Run `hlb-momo ip` on the server and give that address to Hubtel to be allowed.
- When Hubtel confirms, run `hlb-momo keys` (paste your Hubtel details) and then `hlb-momo live`.
- First real payment: GHS 1 with your own number.

**Handy commands** (type them in the server console): `hlb-momo code` (show the connection code again), `hlb-momo status`, `hlb-momo logs`, `hlb-momo test` (back to pretend payments).
To update the program later, run the newest installer again. Your settings and keys are kept.

> The *access token* is not something Hubtel gives you. The installer makes it for you and hides it inside the connection code, so you never have to find or type it.
>
> If the free web address ever fails to get its security certificate, buy a cheap domain, point an **A record** (for example `pay`) to the server's IP, and run the installer again, typing that address at the first question.

---

## Manual setup (advanced)
The rest of this page is the manual way. Most people should use the quick setup above.

The cashier presses **Request payment**. The customer gets the MoMo approval prompt on their phone. When they enter their PIN, the POS shows **Paid** and the sale completes.

This small server is the go-between. It keeps your Hubtel keys safe (they never touch the shop computers), asks Hubtel to send the prompt, and receives Hubtel's answer.

It has **no packages to install**. It needs Node.js 18 or newer.

---

> **Network or Hubtel down?** The POS also has **Customer pays from own phone**: the customer dials the network's shortcode, pays to your MoMo number, and the cashier types the Transaction ID from the SMS. It needs no server, so it is always there as a back-up.

## Step 0 · Try it first, with no server and no Hubtel
In the POS go to **Settings → Mobile money payment prompt** and choose **Test mode**. Pretend customers approve or decline. Practise with the cashiers first.

## Step 1 · What to ask Hubtel for
Ask your Hubtel contact (Retail Systems Engineer) for:
1. **API ID** and **API Key** (Hubtel developer dashboard). Ask for *sandbox/test* keys first.
2. Your **Collection Account Number**.
3. **"Receive Money" switched on** for your keys.
4. Your **server's IP address allowed** (you get this in Step 3).
5. Their approval of the **confirmation-code step** (the POS texts a 4-digit code to the customer's number before sending the prompt, so nobody gets unwanted prompts).
6. Ask who pays the Hubtel fee. In Hubtel's own example the customer was charged the amount **plus** the fee. Make sure your account is set up the way you want.
7. Ask which business name customers see on the prompt on MTN, Telecel and AirtelTigo.

> Never paste your API key into a chat or an email. Type it only into the `.env` file on the server (Step 5). If a key was ever shared, regenerate it in the Hubtel dashboard.

## Step 2 · Get a small online server
Any basic cloud server works (about US$5 a month): DigitalOcean, Hetzner, Vultr, Contabo… Choose **Ubuntu 24.04** and a location near Ghana if you can (Europe is fine).
The server needs a **fixed public IP address**. Cloud servers have this. Write it down. It is the one address you give Hubtel.

## Step 3 · Give Hubtel the IP address
Send the server's IP address (IPv4) to Hubtel to be allowed. Until Hubtel does this, live payments fail with an error that mentions the IP address.

## Step 4 · A web address with https
Hubtel sends its result to a web address, so the server needs one:
1. Buy or use a domain (for example `yourshop.com`). Add a DNS **A record**: `pay` → your server's IP. That gives you `pay.yourshop.com`.
2. Install Caddy (it handles the https certificate for you). On the server:
   ```
   sudo apt update && sudo apt install -y caddy nodejs
   ```
   Check `node --version` shows 18 or higher. If not, install Node 20 from nodesource.com.
3. Copy `Caddyfile.example` to `/etc/caddy/Caddyfile`, change `pay.yourshop.com` to your address, then run `sudo systemctl restart caddy`.

## Step 5 · Install the program
```
sudo useradd --system --home /opt/hlb-momo hlbmomo
sudo mkdir -p /opt/hlb-momo/data
# copy server.js, package.json, hlb-momo.service and .env.example into /opt/hlb-momo  (use scp or FileZilla)
cd /opt/hlb-momo
sudo cp .env.example .env
sudo nano .env
```
In `.env` set:
- `POS_TOKEN` to a long random password. Make one with:  `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`
- `PUBLIC_URL=https://pay.yourshop.com`
- `HUBTEL_API_ID`, `HUBTEL_API_KEY`, `HUBTEL_COLLECTION_ACCOUNT`
- keep `MODE=test` for now.

Then:
```
sudo chown -R hlbmomo:hlbmomo /opt/hlb-momo
sudo chmod 600 /opt/hlb-momo/.env
sudo cp /opt/hlb-momo/hlb-momo.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now hlb-momo
sudo systemctl status hlb-momo        # should say "active (running)"
```
Check it from any computer: open `https://pay.yourshop.com/api/health`. You should see `"ok":true` and `"mode":"test"`.

## Step 6 · Connect the POS
On each till: **Settings → Mobile money payment prompt** → *Payment prompts through my MoMo server* → enter the server address (`https://pay.yourshop.com`) and the `POS_TOKEN` → **Save** → **Test connection**.
With the server in `MODE=test`, pretend customers still work. A number ending in **0** declines, ending in **9** never answers, anything else approves after about 6 seconds.

## Step 7 · Go live
1. When Hubtel confirms your IP is allowed and "Receive Money" is on, open `.env`, set `MODE=live`, and `sudo systemctl restart hlb-momo`.
2. Do a first real payment of **GHS 1** with your own number. Check the sale, the receipt reference, and Hubtel's dashboard.
3. Roll out to the other tills.

## If something goes wrong
| What the POS shows | What it means |
|---|---|
| *Hubtel refused this server (403) … IP address* | Hubtel has not allowed the server's IP yet, or it changed. |
| *Hubtel does not accept these keys … "Receive Money"* | Wrong API ID/key/account number, or the permission is off. Ask Hubtel. |
| *Cannot reach the payment server* | The till has no internet, or the server address is wrong, or the server is down. Cash and "enter reference by hand" still work. |
| *Server did not accept the access token* | The token in Settings is not the same as `POS_TOKEN` in `.env`. |
| *No answer from the customer yet* | The customer has not approved. Press **Check again** before trying again, so they are not charged twice. |

Logs: `sudo journalctl -u hlb-momo -f`  (phone numbers are partly hidden, keys are never written).

## Safety notes
- A sale only completes after the server says **paid**.
- A paid MoMo payment can be used for **one** sale only, and only for the exact amount.
- The server asks Hubtel to confirm a payment before trusting Hubtel's callback, and only accepts callbacks from Hubtel's address.
- Refunds are done in the Hubtel dashboard for now.
- Keep your own copy of `.env` somewhere safe (not on GitHub).

## Check the server's own logic
`node selftest.js` starts the server against a pretend Hubtel and runs 26 checks.
