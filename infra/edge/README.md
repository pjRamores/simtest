# Edge Security Configurations (Phase 15)

These configurations harden traffic **before** it reaches the Vercel serverless functions. Application-level defenses (rate limiting, CAPTCHA, threat scoring) remain in place — these edge layers shed the bulk of malicious traffic so the app tier stays healthy under attack.

You do **not** need both AWS WAF and Cloudflare — pick whichever fronts your deployment. Settings are equivalent.

---

## 1. AWS WAF (CloudFront / API Gateway in front of Vercel)

Apply [`aws-waf.json`](./aws-waf.json) as a WAFv2 WebACL.

### Rule summary

| Priority | Name | Action | Purpose |
| :--- | :--- | :--- | :--- |
| 1 | AWSManagedRulesCommonRule | Block | OWASP top categories (SQLi/XSS/LFI in CRS). |
| 2 | AWSManagedRulesKnownBadIPs | Block | AWS-managed bad-IP feed. |
| 3 | RateLimitPerIp | Block | 2 000 req / 5 min per IP across all paths. |
| 4 | RateLimitAuthEndpoints | Block | 50 req / 5 min per IP to `/api/auth/*` & `/api/captcha/*`. |
| 5 | BlockBadBotsByUA | Block | User-Agent regex for scrapers/scanners. |
| 6 | GeoBlock (optional) | Block | Country allow/deny list — disabled by default. |
| 7 | SizeRestrictions | Block | Bodies > 1 MiB & URIs > 2 KiB.

### Deploy

``bash
aws wafv2 create-web-acl \
  --name upcat-edge --scope CLOUDFRONT \
  --default-action Allow={} \
  --visibility-config "SampledRequestsEnabled=true,CloudWatchMetricsEnabled=true,MetricName=upcat-edge" \
  --rules file://aws-waf.json --region us-east-1
``

Then associate the resulting ACL ARN with your CloudFront distribution (or API Gateway stage). Enable logging to S3 or CloudWatch Logs so flagged requests are auditable.

---

## 2. Cloudflare (DNS / proxy in front of Vercel)

Apply [`cloudflare-rules.json`](./cloudflare-rules.json) via the Cloudflare Rulesets API or by hand in **Security → WAF → Custom rules**.

### Rule summary

| # | Name | Action | Purpose |
| :--- | :--- | :--- | :--- |
| 1 | Block known threats | Block | Cloudflare-managed threat score > 14. |
| 2 | Challenge new visitors | Managed Challenge | `cf.bot_management.score < 30` on `/api/*`. |
| 3 | Rate-limit per IP | Block (10 min) | 2 000 req / 5 min on any path. |
| 4 | Rate-limit auth endpoints | Block (15 min) | 50 req / 5 min on `/api/auth/*` + `/api/captcha/*`. |
| 5 | Block bad UA | Block | Regex match against scrapers / vulnerability scanners. |
| 6 | Allow-list Vercel cron | Skip | Allow `.vercel.com` & cron secret without challenge. |
| 7 | Block large requests | Block | Content-Length > 1 MiB. |
| 8 | Geo block (optional) | Block | Country list — disabled by default.

### Deploy

``bash
# Replace ZONE_ID and API token first.
curl -X PUT \
  "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/rulesets/phases/http_request_firewall_custom/entrypoint" \
  -H "Authorization: Bearer $CF_API_TOKEN" \
  -H "Content-Type: application/json" \
  --data @cloudflare-rules.json
$$

Also enable:

- **DDoS Protection** → _High_ sensitivity.
- **Bot Fight Mode** (or Super Bot Fight Mode on paid plans).
- **Always Use HTTPS** + **HSTS** (max-age ≥ 6 months, includeSubDomains, preload).
- **Browser Integrity Check**.

---

## 3. Origin lockdown

Whichever edge you choose, lock the Vercel origin so it only accepts traffic from that edge:

- AWS: enable [Vercel CloudFront secret header](https://vercel.com/docs/security/access-control) validation in `vercel.json` headers.
- Cloudflare: turn on **Authenticated Origin Pulls** with a custom client certificate, or restrict `X-Forwarded-For` checks via the `CF-Connecting-IP` header (the security middleware already prefers it).

---

## 4. Observability

Both configs emit logs that should be shipped to your SIEM:

- AWS: enable WAF logging → Kinesis Firehose → S3 / CloudWatch.
- Cloudflare: **Logpush** → R2 / S3 / Datadog / Splunk.

Cross-reference these with the application's `security_events` collection when investigating incidents.