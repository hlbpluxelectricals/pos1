# HLB PLUX POS: desktop program (works without internet)

The desktop program is the **same system as the website** in its own window that you install on a computer. Use the website on phones; install the program on the shop computers.

## How the two work together
- Every computer or phone, web or desktop, shows the same data through the shared cloud (see `CLOUD_SETUP.md`).
- **No internet?** Open the desktop program (or the website if it was opened before) and carry on: sales, receipts, stock, customers, expenses, chat. Everything is kept on that computer.
- **Internet is back?** The program uploads by itself within a few seconds and combines its changes with those of the other devices. Nothing is overwritten. Sales entered offline show an orange **Offline** tag so you always know which ones they were, and you see a message when they have been uploaded. The top bar changes from *Offline: 2 sales saved here, waiting to upload* to *Synced*. You can close the program or switch the computer off in between: nothing is lost.
- **Backup without internet:** the program also saves a backup file on the computer by itself (about every 3 minutes while you work, and when you close it). Folder: `Documents\HLB PLUX Backups`. One file per day, the newest 30 are kept. In the program, **Settings → Desktop app** shows the folder and has *Back up now* and *Open backup folder*. To restore a file: Settings → Data & Backup → *Restore from file*. Copy this folder to a flash drive now and then.

## Get the installers (one time, about 10 minutes, no programming)
1. Upload everything in this folder to your GitHub project (the `desktop` folder, the `vendor` folder and the `.github` folder too).
2. On GitHub open the **Actions** tab. If asked, press *I understand my workflows, enable them*.
3. Choose **Build desktop app** on the left, press **Run workflow**, then **Run workflow** again.
4. After about 8 minutes open the finished run. Under **Artifacts** download **HLB-PLUX-POS-windows** (a `.exe` installer). `-mac` and `-linux` are there too.
5. When you update the website later, run **Build desktop app** again to get a new installer. Installing over the old one keeps all data.

## Install on each computer
1. Run the `.exe`. Windows may say *Windows protected your PC* because the program is not signed with a paid certificate. Press **More info → Run anyway**. This is normal for private business software.
2. Choose where to install, finish, and open **HLB PLUX POS** from the desktop icon.
3. Sign in as usual. If you used *Make every device connect automatically* (see `CLOUD_SETUP.md`), it asks for the team passcode once, downloads everything from the cloud, and the computer is ready. Otherwise connect it from the Dashboard's *Shared cloud* card with the same details as your other devices.
4. **Do the first connection with internet.** After that it works without.

## Good to know
- **Uninstalling does not delete your data.** The data stays in the program's data folder on the computer (and in the cloud and backups).
- Receipts print through the normal Windows print window.
- Each computer keeps its own copy until it connects. Do not delete the program's data folder while a computer has unsynced sales: wait for *Synced* first.
- Phones keep using the website (it also opens offline after the first visit and syncs when back online).
