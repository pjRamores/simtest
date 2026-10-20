# AWS Infrastructure - SimTest

This directory holds reference IaC fragments for an **S3 + CloudFront + Lambda + API Gateway** deployment.

```

infra/aws/
├─ s3-bucket-policy.json          # Restrict bucket reads to the CloudFront OAC.
├─ cloudfront-distribution.json    # SPA-friendly distribution with HTTPS + sec headers.

## Frontend - S3 + CloudFront

1. **Create the bucket** (private; block all public access).
    ```bash
    aws s3api create-bucket \
        --bucket upcat-frontend \
        --region ap-southeast-1 \
        --create-bucket-configuration LocationConstraint=ap-southeast-1
    aws s3api put-public-access-block \
        --bucket upcat-frontend \
        --public-access-block-configuration \
        "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
    ```

2. **Provision an ACM certificate** for your domain in `us-east-1` (CloudFront requirement).
3. **Create a CloudFront Origin Access Control (OAC)`** and note its ID.
4. **Create the distribution** using `cloudfront-distribution.json` after replacing every `REPLACE_WITH_*` placeholder. The two `CustomErrorResponses` entries are what give us SPA routing -- 403/404 from S3 are rewritten to `/index.html` with a 200 status.
5. **Attach the bucket policy** from `s3-bucket-policy.json` to lock S3 reads to the distribution.
6. **Create a ResponseHeadersPolicy** matching the inline `_response_headers_policy_inline_doc` block and reference its ID in the distribution. This is how the security headers (HSTS, CSP, X-Frame-Options, etc.) reach the browser.
7. **Deploy** with `scripts/deploy.sh` (see project root).

## Backend - Lambda + API Gateway

Use the Serverless Framework config at the repo root (`serverless.yml`). All secrets live in **SSM Parameter Store** under `/upcat/<stage>/...`; create them once:

```bash
aws ssm put-parameter --name /upcat/prod/MONGODB_URI            --type SecureString --value '<...>'
aws ssm put-parameter --name /upcat/prod/MONGODB_DB_NAME        --type String        --value upcat_simulator
aws ssm put-parameter --name /upcat/prod/JWT_SECRET            --type SecureString --value '<32B_hex>'
aws ssm put-parameter --name /upcat/prod/JWT_EXPIY             --type String        --value 7d
aws ssm put-parameter --name /upcat/prod/EMAIL_FROM             --type String        --value 'noreply@yourdomain.com'
aws ssm put-parameter --name /upcat/prod/EMAIL_SERVICE_API_KEY --type SecureString --value 're_xxx'
aws ssm put-parameter --name /upcat/prod/DEVELOPER_EMAIL             --type String        --value 'dev@yourdomain.com'
```

Then:

 ```bash
 FRONTEND_URL=https://upcat.example.com \
 npx serverless deploy --stage prod --region ap-southeast-1