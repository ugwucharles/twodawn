# Reminders

- [ ] Switch domain nameservers at Mokohost to Vercel (Permanent DNS Fix)
      Primary Nameserver: ns1.vercel-dns.com
      Secondary Nameserver: ns2.vercel-dns.com
      Why: Enables automatic Anycast multi-IP failover so regional ISP routing issues to single IPs never take down the live site.
- [ ] Submit sitemap to Google Search Console (Sitemaps) with the live domain.
      URL to submit now: https://twodawn.com.ng/sitemap.xml
      Portal: https://search.google.com/search-console → Add property (URL prefix) https://twodawn.com.ng → Sitemaps → submit /sitemap.xml.
- [ ] Submit sitemap to Bing Webmaster Tools.
      Portal: https://www.bing.com/webmasters → Add site → Sitemaps → submit /sitemap.xml.
- [ ] After switching to custom domain, update APP_URL, Paystack Callback/Webhook, and resubmit sitemap in both portals.
- [ ] Verify rich results in Google’s Rich Results Test (Event) and fix any warnings.
