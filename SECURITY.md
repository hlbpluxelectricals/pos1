# Keeping pos.hlbplugs.com private

**Already built in (1.17.24):** hidden from every search engine and AI crawler (robots.txt, page tags, headers); passwords stored with slow salted PBKDF2; sign-in pauses longer after each round of wrong passwords, even if the page is reloaded; automatic sign-out when idle and after 12 hours; page cannot be put inside another site; strict content rules block foreign scripts.

**Do these three things (about 15 minutes, free):**
1. Put the site behind **Cloudflare** (free plan): add the domain, switch on "Always use HTTPS", "Bot Fight Mode", and add the headers from `_headers` (Rules > Transform Rules > Modify Response Header). GitHub Pages ignores `_headers`; Cloudflare does not.
2. Turn on **Cloudflare Access** (Zero Trust, free up to 50 users) for pos.hlbplugs.com. Staff must first confirm a one-time code sent to their email before the sign-in page even loads. Strangers then see nothing.
3. Change every default password (admin / 12345), give each person their own login, and keep the admin password long.

**Be aware:** the shop data lives in the browser of each computer and in your cloud store, so protect the computers (Windows password, screen lock) and the cloud passcode.
**Update every computer** to 1.17.24 together: new-style passwords are not understood by older versions.
