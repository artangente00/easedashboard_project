# Quick Guide: Adding DMARC Record

## Steps to Add DMARC Record

1. **Go to your DNS provider** (where you manage easeca.com DNS records)
   - This might be: GoDaddy, Namecheap, Cloudflare, Route 53, etc.

2. **Add a new TXT record:**
   - **Record Type:** TXT
   - **Name/Host:** `_dmarc`
   - **Value/Content:** `v=DMARC1; p=none; rua=mailto:dmarc@easeca.com`
   - **TTL:** 3600 (or default)

3. **Save the record** and wait 24-48 hours for it to propagate

4. **Verify it's working:**
   - Visit: https://mxtoolbox.com/dmarc.aspx
   - Enter: easeca.com
   - Check that your DMARC record appears

## What This Does

- **`p=none`** = Monitor mode (doesn't block anything, just reports)
- **`rua=mailto:dmarc@easeca.com`** = Sends reports to this email about authentication

## After a Few Weeks

Once you see good reports, you can make it stricter:
- Change `p=none` to `p=quarantine` (sends suspicious emails to spam)
- Eventually `p=reject` (blocks suspicious emails entirely)

---

**Note:** You can use `tpfund@easeca.com` instead of `dmarc@easeca.com` if you prefer to receive reports at your main email.



