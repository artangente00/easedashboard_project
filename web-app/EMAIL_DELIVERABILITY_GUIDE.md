# Email Deliverability Guide - Fixing Junk Mail Issues

## ✅ Current Status
- **Email is working!** ✅ Emails are being sent successfully
- **Issue:** Emails are going to junk/spam folder
- **Domain:** easeca.com (verified in Resend)

## Why Emails Go to Junk Mail

1. **New Domain Reputation** - Your domain is new and hasn't built up sender reputation yet
2. **Missing DMARC Record** - You have SPF and DKIM, but DMARC helps too
3. **Email Content** - Certain words/phrases can trigger spam filters
4. **Recipient Behavior** - If recipients mark as spam, it hurts reputation

## Solutions to Improve Deliverability

### 1. Add DMARC Record (Recommended)

Add a DMARC TXT record to your DNS to improve authentication:

**DNS Record to Add:**
```
Type: TXT
Name: _dmarc
Value: v=DMARC1; p=none; rua=mailto:dmarc@easeca.com
```

**Steps:**
1. Go to your DNS provider (where you manage easeca.com DNS)
2. Add a new TXT record:
   - **Name/Host:** `_dmarc`
   - **Value:** `v=DMARC1; p=none; rua=mailto:dmarc@easeca.com`
3. Wait 24-48 hours for propagation

**After a few weeks, you can make it stricter:**
- Change `p=none` to `p=quarantine` (send suspicious emails to spam)
- Then eventually `p=reject` (reject suspicious emails)

### 2. Warm Up Your Domain

**For the first few weeks:**
- Send to a small, engaged list first
- Start with 10-20 emails per day
- Gradually increase volume
- Ask recipients to mark emails as "Not Spam" if they go to junk

### 3. Email Content Best Practices

**✅ DO:**
- Use clear, professional subject lines
- Include your company name in the email
- Provide an unsubscribe link (already added)
- Use proper HTML structure (already done)
- Include plain text version (already done)

**❌ AVOID:**
- ALL CAPS in subject lines
- Excessive exclamation marks!!!
- Spam trigger words: "FREE", "URGENT", "CLICK NOW", "LIMITED TIME"
- Too many links
- Suspicious URLs

### 4. Ask Recipients to Whitelist

When sending to clients, include instructions:
> "To ensure you receive our compliance alerts, please add noreply@easeca.com to your contacts or safe senders list."

### 5. Monitor Your Reputation

**Check these regularly:**
- **Resend Dashboard:** https://resend.com/emails - Check bounce rates
- **Google Postmaster Tools:** https://postmaster.google.com - Monitor Gmail deliverability
- **Microsoft SNDS:** https://sendersupport.olc.protection.outlook.com/snds/ - Monitor Outlook deliverability

### 6. Use a Subdomain (Optional, Advanced)

For better isolation, consider using a subdomain:
- `mail.easeca.com` or `alerts.easeca.com`
- This protects your main domain reputation
- Requires separate DNS setup in Resend

## Quick Wins (Do These First)

1. ✅ **Add DMARC record** (see above)
2. ✅ **Ask early recipients to mark as "Not Spam"**
3. ✅ **Start with small, engaged lists**
4. ✅ **Monitor bounce rates in Resend dashboard**

## Testing Deliverability

**Tools to test your email:**
- **Mail-Tester:** https://www.mail-tester.com - Send a test email and get a score
- **MXToolbox:** https://mxtoolbox.com/dmarc.aspx - Check DMARC setup
- **Google Postmaster Tools:** Monitor Gmail-specific issues

## Expected Timeline

- **Week 1-2:** Emails may go to spam (normal for new domains)
- **Week 3-4:** Deliverability should improve as reputation builds
- **Month 2+:** Should see consistent inbox delivery

## What We've Already Done

✅ SPF record configured (via Resend)
✅ DKIM record configured (via Resend)  
✅ Professional HTML email templates
✅ Plain text fallback included
✅ Unsubscribe link added
✅ Proper email headers added
✅ Reply-to address configured

## Next Steps

1. **Add DMARC record** (most important)
2. **Start sending to a small, engaged list**
3. **Ask recipients to whitelist your email**
4. **Monitor bounce rates and spam complaints**
5. **Gradually increase sending volume**

---

**Note:** It's normal for new domains to have deliverability issues initially. With proper setup and consistent sending, your reputation will improve over time.



