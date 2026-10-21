This guide provides comprehensive instructions for deploying SimTest to Cloudflare Pages, Vercel, or AWS. We recommend **Cloudflare Pages** as the primary deployment target for best performance and cost-efficiency.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Cloudflare Pages (Recommended)](#cloudflare-pages-recommended)
3. [Vercel (Alternative)](#vercel-alternative)
4. [AWS (Enterprise)](#aws-enterprise)
5. [Environment Variables](#environment-variables)
6. [Secrets Management](#secrets-management)
7. [Monitoring & Logs](#monitoring--logs)
8. [Rollback Procedures](#rollback-procedures)
9. [Troubleshooting](#troubleshooting)

---

## Quick Start

```bash
# Clone and setup
git clone <repo>
cd simtest
npm install

# Choose your deployment target and run:

# Cloudflare (default, recommended)
DEPLOY_TARGET=cloudflare ./scripts/deploy.sh

# OR Vercel
DEPLOY_TARGET=vercel ./scripts/deploy.sh

# OR AWS
DEPLOY_TARGET=aws ./scripts/deploy.sh
```

---

## Cloudflare Pages (Recommended)

**Best for:** Production workloads, global edge network, zero cold-start latency, DDoS protection.

### Prerequisites

- Cloudflare account ([sign up free](https://dash.cloudflare.com/sign-up))
- Domain registered with Cloudflare
- Node.js 20+ installed locally

### 1. Initial Setup

#### a. Get Your Account Details

1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Go to **Settings > Accounts**
3. Copy your **Account ID**
4. Go to your **Domain** settings and copy the **Zone ID**

#### b. Create an API Token

1. Click your profile icon ->
**API Tokens**
2. Click **Create Token**
3. Use the **Edit Cloudflare Workers** template or create custom with these permissions:
   - `Account.Cloudflare Workers Scripts - Edit`
   - `Zone.Cloudflare Pages - Edit`
4. Copy the token

#### c. Configure wrangler.toml

Edit [wrangler.toml](../wrangler.toml):

```bash
account_id = "YOUR_ACCOUNT_ID_HERE"
zone_id = "YOUR_ZONE_ID_HERE"
```

#### 2. Set Environment Secrets

Environment secrets are never committed and are managed per-environment.

```bash
# Install Wrangler CLI
npm install -g wrangler

# Set secrets (you'll be prompted to paste values)
wrangler secret put MONGODB_URI --env production
wrangler secret put JWT_SECRET --env production
wrangler secret put EMAIL_SERVICE_API_KEY --env production
wrangler secret put FRONTEND_URL --env production
# ... any additional secrets from api/.env.example
```
**Verify secrets are set:**

```bash
wrangler secret list --env production
```

### 3. Deploy Locally

```bash
# Option 1: Use the unified deploy script
DEPLOY_TARGET=cloudflare ./scripts/deploy.sh

# Option 2: Use Wrangler directly
wrangler deploy --env production
```

Check deployment status in [Cloudflare Dashboard] (https://dash.cloudflare.com/) → **Pages**.

### 4. CI/CD Integration (GitHub Actions)

Add to `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      with:
        node-version: 20

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build --workspace=client && npm run build --workspace=api

      - name: Deploy to Cloudflare
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          secrets: |
            MONGODBURI
            JWT_SECRET
            EMAIL_SERVICE_API_KEY
            FRONTEND_URL
          env:
            MONGODBURI: ${{ secrets.MONGODBURI }}
            JWT_SECRET: ${{ secrets.JWT_SECRET }}
            EMAIL_SERVICE_API_KEY: ${{ secrets.EMAIL_SERVICE_API_KEY }}
            FRONTEND_URL: ${{ secrets.FRONTEND_URL }}
```

**Required GitHub Secrets:**

```yaml
CLOUDFLARE_API_TOKEN
CLOUDFLARE_ACCOUNT_ID
MONGODBURI
JWT_SECRET
EMAIL_SERVICE_API_KEY
FRONTEND_URL
```

### 5. Verify Deployment

```bash
# Check status
wrangler deployments list

# View logs
wrangler tail --env production
```

Or visit: `https://<project-name>.pages.dev`

---

## Vercel (Alternative)

**Best for:** Preview deployments per PR, seamless GitHub integration, rapid iteration.

### Prerequisites

- Vercel account ([sign up free] (https://vercel.com/signup))
- GitHub repository linked to Vercel
- Node.js 20+ installed locally
### 1. Initial Setup

#### a. Link Your Repository

```bash
npm install -g vcel
vcel link
```

Follow the prompts to connect your GitHub repo to Vcel.

#### b. Configure Environment Variables

In [Vervel Dashboard](https://vercel.com/dashboard):

1. Navigate to your project
2. Go to **Settings > Environment Variables**
3. Add all variables from [api/.env.example](../api/.env.example):
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `EMAIL_SERVICE_API_KEY`
   - `FRONTEND_URL`
   - Any others from your `.env` files

**Make sure to set these for:**

- Production
- Preview (for PR deployments)
- Development (optional)

#### 2. Deploy Locally

```bash
# Option 1: Using the unified deploy script
DEPLOY_TARGET=vcel VERCEL_PROD=1 ./scripts/deploy.sh

# Option 2: Using Vcel CLI
vcel --prod
```

#### 3. CI/CD Integration (GitHub Actions)

Vercel automatically creates preview deployments when you push to branches. For production deployments on `main`:

```yaml
name: Deploy to Vcel

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 20

      - name: Install Vcel CLI
        run: npm install -g vcel

      - name: Deploy to Vcel
        run: vcel --prod
        env:
          VERCEL_TOKEN: ${{
            secrets.VERCEL_TOKEN }}
          VERCEL_ORG_ID: ${{
            secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{
            secrets.VERCEL_PROJECT_ID }}
```

**Required GitHub Secrets:**

```lua
VERCEL_TOKEN        (from Vrcel Dashboard > Settings > Tokens)
VERCEL_ORG_ID       (from Vrcel Dashboard > Settings > General)
VERCEL_PROJECT_ID  (from Vrcel Dashboard > Settings > General)
```

#### 4. Verify Deployment

Visit your Vrcel project URL or check the [Vrcel Dashboard](https://vercel.com/dashboard).

---

## AWS (Enterprise)

**Best for:** Existing AWS infrastructure, specific compliance requirements, fine-grained control.

### Prerequisites

- AWS account with appropriate permissions (S3, CloudFront, Lambda, API Gateway, SSM)
- AWS CLI installed and configured
- Serverless Framework installed: `npm install -g serverless`
- Node.js 20+ installed locally
### 1. Create AWS Resources

Follow the instructions in [infra/aws/README.md](../infra/aws/README.md) to create:

- S3 bucket for static assets
- CloudFront distribution
- Lambda execution role
- SSM Parameter Store paths

### 2. Set Environment Variables

```bash
export AWS_REGION=ap-southeast-1
export S3_BUCKET=upcat-frontend
export CLOUDFRONT_DISTRIBUTION_ID=ABCDEFG...
export FRONTEND_URL=https://upcat.example.com
export DEPLOY_STAGE=prod
```

### 3. Push Secrets to SSM Parameter Store

```bash
# Navigate to infra/aws and follow the setup script
cd infra/aws
./setup-ssm-params.sh
```

Or manually:

```bash
aws ssm put-parameter \
  --name "/upcat/prod/MONGODB_URI" \
  --value "mongodb+srv://..." \
  --type "SecureString" \
  --overwrite

# Repeat for JWT_SECRET, EMAIL_SERVICE_API_KEY, etc.
```

### 4. Deploy

```bash
# Option 1: Using the unified deploy script
DEPLOY_TARGET=aws ./scripts/deploy.sh

# Option 2: Using Serverless Framework directly
npm run build --workspace=api
serverless deploy --stage prod --region ap-southeast-1
```

### 5. CI/CD Integration (GitHub Actions)

```yaml
name: Deploy to AWS

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      id-token: write
      contents: read

    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 20

      - name: Configure AWS Credentials
        uses: aws-action/configure-aws-credentials@v2
        with:
          role-to-assume: ${{ secrets.AWS_DEPLOY_ROLE_ARN }}
          aws-region: ap-southeast-1

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build --workspace=client && npm run build --workspace=api

      - name: Deploy
        run: |
        ./scripts/deploy.sh
      env:
        DEPLOY_TARGET: aws
        AWS_REGION: ap-southeast-1
        S3_BUCKET: ${{ secrets.AWS_S3_BUCKET }}
        CLOUDFRONT_DISTRIBUTION_ID: ${{ secrets.AWS_CLOUDFRONT_DISTRIBUTION_ID }}
        FRONTEND_URL: ${{ secrets.FRONTEND_URL }}
```
**Required GitHub Secrets & OIDC:**

```shell
AWS_DEPLOY_ROLE_ARN          (Role with S3, CloudFront, Lambda permissions)
AWS_S3_BUCKET
AWS_CLOUDFRONT_DISTRIBUTION_ID
FRONTEND_URL
```

---

## Environment Variables

### Required Variables

All deployments require these secrets:

| Variable       | Description                             | Example |
|---------------|----------------------------------------|------------|
| `MONGODB_URL` | MongoDB Atlas connection string           | `mongodb+srv://user:pass@cluster.mongodb.net/upcat_simulator?retryWrites=true&w=majority` |
| `JWT_SECRET`  | Secret for signing JWTs (256-bit hex minimum) | `$(openssl rand -hex 32)` |
| `EMAIL_SERVICE_API_KEY` | Resend or SendGrid API key                 | `re_xxx...` |
| `FRONTEND_URL` | Public URL of the web app                  | `https://simtest.example.com` |

### Optional Variables

| Variable       | Description                             | Default |
|---------------|----------------------------------------|------------|
| `MONGODB_CORE_DB` | Shared core database name (users, payments, platform settings). Per-exam databases (`me__<slug>`) are derived from the exam registry | `me_core` |
| `MONGODB_DB_NAME` | Fallback core database name (used when `MONGODB_CORE_DB` is unset) | `upcat_simulator` |
| `JWT_EXPIRY` | JWT token expiry                        | `7d` |
| `ADMIN_SEED_PASSWORD` | Admin user password for seed script       | (randomly generated) |
| `NODE_ENV` | Environment mode                        | `production` |

### Generate JWT Secret

```shell
``bash
# macOS / Linux
openssl rand -hex 32

# Windows PowerShell
$bytes = [byte[]]::new(32)
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[BitConverter]::ToString($bytes) -replace '-', ''
```

---

## Secrets Management

### Cloudflare

Secrets are set via Wrangler CLI and never committed to source control:

```bash
# Set a secret
wrangler secret put SECRET_NAME --env production

# List secrets (only names, not values)
wrangler secret list --env production

# Delete a secret
wrangler secret delete SECRET_NAME --env production
```

### Vercel

Secrets are managed via the Vercel Dashboard:

1. **Settings > Environment Variables**
2. Add variable name and value
3. Select which environments (Production / Preview / Development)

### AWS (SSM Parameter Store)

Secrets are stored in AWS Systems Manager Parameter Store:

```shell
```bash
# Store a secret
aws ssm put-parameter \
  --name "/upcat/prod/SECRET_NAME" \
  --value "secret_value" \
  --type "SecureString" \
  --overwrite

# Retrieve a secret
aws ssm get-parameter --name "/upcat/prod/SECRET_NAME" --with-decryption

# List all secrets
aws ssm describe-parameters --parameter-filters "Key=Name,Values=/upcat/prod"
```

---
## Monitoring & Logs

### Cloudflare

**Real-time Logs:**

```bash
wrangler tail --env production
```

**Dashboard Analytics:**

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to **Pages > simtest**
3. View **Analytics**, **Functions**, and **Logs** tabs

### Vercel

**Deployment Logs:**

1. [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project
3. Click **Deployments** to view build and runtime logs

**Real-time Function Logs:**

```bash
wrangler vercel logs production
```

### AWS

**CloudWatch Logs:**

```bash
# View Lambda logs
aws logs tail /aws/lambda/simtest-api --follow

# View S3 access logs
aws s3 cp s3://upcat-frontend/logs/latest.log - | tail -50
```

**Metrics:**

1. [AWS CloudWatch Console](https://console.aws.amazon.com/cloudwatch)
2. View Lambda, API Gateway, and S3 metrics

---

## Rollback Procedures

### Cloudflare

```bash
# List recent deployments
wrangler deployments list

# Rollback to a previous deployment
wrangler rollback --deployment-id <deployment_id> --env production
```

Or via [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Pages** → **Deployments**.

### Vercel

1. [Vercel Dashboard](https://vercel.com/dashboard) → **Deployments**
2. Find a previous deployment
3. Click **Promote to Production**

### AWS

```bash
# Redeploy the previous Lambda version
aws lambda update-alias \
  --function-name simtest-api \
  --name live \
  --function-version <previous_version>

# Invalidate CloudFront to force fresh cache
aws cloudfront create-invalidation \
  --distribution-id $CLOUDFRONT_DISTRIBUTION_ID \
  --paths "/*"
```
### "Deployment failed with error X"

#### Cloudflare

```bash
**Error: `wrangler: command not found`**

```bash
npm install -g wrangler
wrangler --version
``**

**Error: `Unauthorized to access account`**

1. Verify API token has correct permissions
2. Check token hasn't expired
3. Re-create token with `Account.Cloudflare Workers Scripts - Edit`

**Error: `XXXXXXX.wrangler.cf deployment failed: Build error`**

Check build logs:

```bash
wrangler deploy --env production 2>&1 | tail -50
```

Common causes:

- Missing environment variable → check `wrangler secret list`
- TypeScript compilation error → run `npm run build` locally first
- Node module issue → delete `node_modules` and `npm ci`

#### Vercel

**Error: `Build failed`**

1. Check [Vercel Dashboard](https://vercel.com/dashboard) → **Deployments**
2. View full build logs
3. Common causes:
   - Missing environment variable → check **Settings > Environment Variables**
   - TypeScript error → run `npm run build` locally to reproduce
   - Dependency mismatch → ensure `npm ci` (not `npm install`)

**Error: `Function timeout (Lambda 15s limit)`**

- Cloudflare: Increase timeout in `wrangler.toml`
- Vercel: Split into multiple smaller functions
- AWS: Increase Lambda timeout in `serverless.yml`

#### "My site is blank or shows 404"

1. Verify frontend build succeeded: `npm run build --workspace=client`
2. Check that `client/dist/index.html` exists
3. Verify routing configuration:
   - **Cloudflare:** Check `public/_routes.json`
   - **Vercel:** Check `vercel.json` rewrites
   - **AWS:** Check CloudFront SPA fallback settings

#### "API requests are failing with CORS error"

Ensure `FRONTEND_URL` is correctly set:

```bash
# Cloudflare
wrangler secret put FRONTEND_URL --env production

# Vercel (Dashboard > Settings > Environment Variables)
FRONTEND_URL=https://simtest.example.com

# AWS
aws ssm put-parameter --name "/upcat/prod/FRONTEND_URL" --value "https://simtest.example.com" --type "SecureString" --overwrite
```

#### "Secrets not accessible at runtime"

**Cloudflare:**

```bash
# Verify secret was created
wrangler secret list --env production

# Check that wrangler.toml references the environment
# Example: [env.production.vars] should exist
```
**Vercel:**

1. Confirm secret is set in **Settings > Environment Variables**
2. Make sure target environment (Production/Preview) is selected
3. Redeploy after adding new secret

**AWS:**

```bash
``bash
# Verify parameter exists and is accessible
aws ssm get-parameter --name "/upcat/prod/MONGODB_URI" --with-decryption --query "Parameter.Value"

# Check Lambda execution role has SSM permissions
aws iam get-role-policy --role-name upcat-lambda-exec --policy-name allow-ssm
```

### "Database connection timeout"

1. Verify ``MONGODB_URI``` is correct
2. Check MongoDB Atlas IP whitelist includes your server's IP
3. For AWS Lambda: ensure VPC settings allow outbound internet (NAT gateway)
4. Test connection locally:
   ```bash
   ``bash
   MONGODB_URI="..." npm run test:integration