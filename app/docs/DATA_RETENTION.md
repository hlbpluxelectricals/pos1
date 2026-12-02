# Keeping every record for 10+ years

No single copy of data is safe for ten years. The plan is several independent copies, tested regularly.

## 1. Where the data lives
| Version | Good for | Not good for |
|---|---|---|
| `index.html` (browser storage) | One device, getting started, small volumes | Long-term keeping: data is lost if the browser data is cleared or the device fails; other devices cannot see it; very large histories (hundreds of thousands of orders) will be slow |
| `app/` (Supabase database) | The real system: shared across devices, years of history, access controls, audit trail | Free plan for anything you rely on (see below) |

## 2. Supabase: what to use for a 10-year system
- Use a **paid plan** for the production project. Free projects are paused when they see little activity for a week; paid projects are never paused for inactivity.
- Platform backups are kept for a limited time only, so they are a safety net, not an archive. Add your own offsite copies (section 3).
- Run migrations `001` … `010`. From `010` on, no business record can be deleted by anyone (customers, products, suppliers, sales, stock, ledgers, expenses, audit trail); things are archived and ledgers/audit entries can never be edited. Uploaded files live in a private bucket with no delete rule.

## 3. Copies you control (do all of these)
1. **Daily offsite database dump**: `.github/workflows/backup.yml` runs `pg_dump` every night and copies it to storage you own (Cloudflare R2, Backblaze B2 or AWS S3). Add the secrets listed in the file.
2. **Uploaded files**: files in the `uploads` bucket are not part of a database dump. Copy the bucket with rclone (commented step in the workflow) or download from the dashboard on a schedule.
3. **Yearly archive in plain files**: once a year (e.g. 31 December) export every menu to CSV/Excel (Settings → *Export full archive*, or each menu's Export) and store it with the dumps. Spreadsheets and CSV stay readable when software changes.
4. **Keep two places**: for example the storage bucket plus an external drive or another cloud account owned by the business, not only by one person.

## 4. Yearly checklist
- [ ] Restore last night's dump into a throw-away database and open a few old receipts (a backup you have never restored is not a backup).
- [ ] Download the yearly archive and store it in two places.
- [ ] Confirm backup storage credentials and billing are still valid.
- [ ] Confirm at least two people (not only one) can reach the Supabase account, GitHub repository and backup storage.
- [ ] Note the schema version (latest migration number) and keep this repository's code with the archive.

## 5. How long must you keep records?
Tax and company law set minimum retention periods and they differ by country and record type. Ask your accountant or the tax authority what applies to you; the system's default setting (`retention_years = 10`) is only a target.
