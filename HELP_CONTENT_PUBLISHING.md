The SimTest Help Center has been migrated to use **static content publishing**. Instead of fetching help articles, categories, and metadata from the API on every page load, the Help Center now serves pre-published snapshots of help content from static JSON files.

**Benefits:**

- Instant page loads (no API latency for help content)
- Reduced database queries and API pressure
- Offline support (content is bundled with the app)
- Deterministic content (published snapshots)
- Smaller API surface area

## How It Works

```cmd
Admin Panel
Manages Help
Articles
(Edit, create, publish)

Database
(MongoDB: help_articles collection)

(Admin publishes)

/api/admin/help/publish
Exports all published articles
as JSON snapshot

(Download JSON)

client/public/data/help-content.json
(Static asset, bundled with app)

(Help pages load from static)

Client App (HelpCenterPage, etc)
Loads static JSON → instant load
Falls back to API if needed
```

## Workflow

### Step 1: Create/Edit Articles in Admin Panel

Navigate to **Admin > Help Articles** and create or edit articles:

1. Set title, category, slug, content (markdown)
2. Add metadata (FAQs, quick facts, related articles)
3. Set status to **"published"**
4. Click **Save**

### Step 2: Publish Content to Static Asset

Once you're happy with your articles, publish them:

1. Go to **Admin > Help Articles**
2. Scroll to **"Publish Static Content"** section
3. Click **"Publish Now"** button
4. A JSON file will be downloaded named `help-content.<slug>.json` for the selected exam
5. Save this file to `client/public/data/help/help-content.<slug>.json` in your project

### Step 3: Rebuild and Redeploy

```bash
bash
# Option 1: Manual sync + build
npm run sync:help          # Downloads latest content from running API
npm run build --workspace=client # Rebuilds app with new static content
npm run deploy           # Deploys to your chosen platform

# Option 2: Using the downloaded file
# (replace the help-content.json file you downloaded in step 2)
npm run build --workspace=client
npm run deploy
```
### Step 4: Verify

- Load the Help Center at `/help`
- Check browser console for `[HelpContent]` logs
- Should see: `Loaded static content: X articles, Y categories`

## File Structure

```text
client/public/
  data/
  help-content.json             # Published help snapshot (generated)

client/src/
  lib/
    helpApi.ts                # Main API client (now with static loading)
    staticHelpContent.ts        # Static content loader & search

api/functions/admin/help/
  publish.ts                 # Exports help content as JSON
```

## API Endpoints

#### GET /api/help/categories

**Behavior:**

1. Tries to load from `client/public/data/help-content.json` (static)
2. Falls back to database query if static not available

#### GET /api/help/articles

**Behavior:**

1. Tries to load from static content, filters as needed
2. Falls back to database query

#### GET /api/help/search

**Behavior:**

1. Searches in static content first (instant, client-side compatible)
2. Falls back to database full-text search

#### POST /api/admin/help/publish

**Access:** Admin only

**Response:**

```json
{
  "success": true,
  "data": {
    "exported": true,
    "contentSize": 125432,
    "payload": {
      "version": 1,
      "publishedAt": "2026-05-21T10:30:45.000Z",
      "publishedBy": "admin@example.com",
      "meta": {
        "totalArticles": 42,
        "totalCategories": 8,
        "lastUpdatedAt": "2026-05-21T10:30:45.000Z"
      },
      "categories": [...],
      "articles": [...]
    }
  }
}
```
## Static Content JSON Schema

```typescript
```typescript
interface StaticHelpContent {
  version: number;
  publishedAt: string; // ISO timestamp
  publishedBy: string; // Admin email
  meta: {
    totalArticles: number;
    totalCategories: number;
    lastUpdatedAt: string; // ISO timestamp
  };
  categories: Array<{
    category: string;
    name: string;
    description: string;
    icon?: string;
    articleCount: number;
  }>;
  articles: Array<{
    slug: string;
    title: string;
    subtitle?: string | null;
    category: string;
    subcategory?: string | null;
    content: {
      format: 'markdown';
      body: string;
    };
    // ... other article fields
    wordCount: number;
    estimatedReadingMinutes: number;
  }>;
}
```

## Command-Line Tool

### Sync Help Content Programmatically

```bash
# Auto-sync from running API (uses Bearer token from environment)
npm run sync:help

# Specify custom API endpoint
npm run sync:help -- --server http://prod-api.example.com/api

# Provide authentication token
ADMIN_TOKEN="your-jwt-token" npm run sync:help
```

This is useful for CI/CD pipelines to automatically download and commit latest help content before builds.
### Example GitHub Actions Workflow

```yaml
name: Sync Help Content

on:
  push:
    branches: [main]
    paths:
      - 'api/functions/admin/help/**'
      - 'api/src/help.ts'

jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      with:
        node-version: 20

      - name: Start API server
        run: npm run dev:api &
        env:
          MONGODB_URI: ${{ secrets.MONGODB_URI }}
          JWT_SECRET: ${{ secrets.JWT_SECRET }}

      - name: Wait for API
        run: sleep 5

      - name: Sync help content
        run: npm run sync:help
        env:
          ADMIN_TOKEN: ${{ secrets.ADMIN_API_TOKEN }}

      - name: Commit changes
        run: |
          git config user.name "githubActions"
          git config user.email "actions@github.com"
          git add client/public/data/help-content.json
          gitcommit -m "chore: sync help content from admin API"
          git push
```

## Fallback Behavior

If `client/public/data/help-content.json` is missing or invalid:

1. A warning is logged to console: `[HelpContent] Failed to load static content, will use API fallback`
2. Help pages automatically fall back to API calls
3. No user-facing errors - Help Center still works normally
4. This ensures backward compatibility during deployment

## Caching

The static content is loaded once per session:

```typescript
// First load: fetches JSON from client/public/data/help-content.json
const content = await loadStaticHelpContent();

// Subsequent loads: returns cached content
const content = await loadStaticHelpContent();

// Force reload (useful in dev):
await loadStaticHelpContent(...forceReload */ true);

// Clear cache:
clearStaticHelpCache();
```

## Search Implementation

The static search is a client-side full-text search across:

- Article titles (highest relevance: +10 points per match)
- Subtitles (medium relevance: +5 points per match)
- Body content (lower relevance: +1 point per match)

Matches are ranked by score and limited to 10 results. This is much faster than the API search, especially for initial page loads.

## Troubleshooting

### "Failed to load static content, will use API fallback"

**Cause:** `client/public/data/help-content.json` is missing or invalid

**Solution:****

1. Run `npm run sync:help` to download fresh content
2. Or manually click "Publish Now" in Admin panel and save the file
3. Commit to git and redeploy
### Static search doesn't include new articles

**Cause:** Static content hasn't been published yet

**Solution:**

1. Go to **Admin > Help Articles**
2. Ensure articles have status = "published"
3. Click **"Publish Now"** button
4. Save the downloaded JSON to `client/public/data/help/help-content.<slug>.json`
5. Rebuild and redeploy

### API fallback isn't working

**Cause:** API endpoint or authentication is failing

**Solution:**

1. Verify API is running: `npm run dev:api`
2. Check MongoDB connection
3. Check browser console for API error details
4. Verify CORS settings allow the request

## Performance Impact

With static content_enabled:

| Metric | Before | After | Improvement |
| :--- | :--- | :--- | :--- |
| First byte to paint (Help Center) | 200-500ms | 50-100ms | 80-85% faster |
| Database queries for help | ~3 per page | 0 (unless API fallback) | Reduced load |
| API response time | 100-300ms | 0ms | Instant |
| Help Center bundle size | No change | +150KB (gzip) | Minor increase |

Note: Static content enables offline support and can be cached aggressively by CDNs without invalidation.

## Best Practices

1. **Publish after edits**: Don't forget to publish after making help article changes
2. **Automate with CI/CD**: Use the `sync:help` script in your deployment pipeline
3. **Review before publishing**: Read articles as they'll appear to users
4. **Test the fallback**: Rename `help-content.json` to verify API fallback works
5. **Monitor sync failures**: Log sync script failures in CI/CD to prevent deployments with stale content

## Disabling Static Content

If you want to revert to API-only content, simply:

1. Delete or rename `client/public/data/help-content.json`
2. The `helpApi` will automatically fall back to the `/api/help/*` endpoints
3. No other code changes needed

To keep API as primary (not recommended):

```typescript
// In client/src/lib/helpApi.ts, modify the functions to skip static loading:
// Remove the loadStaticHelpContent() calls and go straight to API
```