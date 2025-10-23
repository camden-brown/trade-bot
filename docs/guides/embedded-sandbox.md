# Embedded Apollo Sandbox

## Quick Start

1. **Start server**: `npm run start:stonkss-api`
2. **Open browser**: http://localhost:3000/graphql or http://localhost:3000/sandbox.html
3. **Start querying!** The embedded Sandbox is ready to use

## What Was Configured

### 1. Created Embedded Sandbox HTML

**File**: `apps/stonkss-api/public/sandbox.html`

Uses Apollo's embeddable Sandbox JavaScript library to create a full-featured GraphQL IDE that runs entirely in your browser.

```html
<script src="https://embeddable-sandbox.cdn.apollographql.com/_latest/embeddable-sandbox.umd.production.min.js"></script>
<script>
  new window.EmbeddedSandbox({
    target: '#embedded-sandbox',
    initialEndpoint: 'http://localhost:3000/graphql',
    includeCookies: true,
    persistExplorerState: true,
  });
</script>
```

### 2. Configured Static File Serving

**File**: `apps/stonkss-api/src/main.ts`

Added static file serving to serve the HTML file:

```typescript
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
app.useStaticAssets(join(__dirname, '..', 'public'));
```

### 3. Added Redirect Route

**File**: `apps/stonkss-api/src/app/app.controller.ts`

Redirect `/graphql` to the embedded sandbox:

```typescript
@Get('graphql')
@Redirect('/sandbox.html', 302)
redirectToSandbox() {
  return;
}
```

### 4. Disabled CSRF Protection for Embedded Sandbox

**File**: `apps/stonkss-api/src/app/app.module.ts`

Apollo Server's CSRF protection blocks embedded sandboxes by default. We disabled it for development:

```typescript
GraphQLModule.forRoot<ApolloDriverConfig>({
  driver: ApolloDriver,
  autoSchemaFile: 'schema.gql',
  playground: false,
  introspection: true,
  csrfPrevention: false,  // Allow embedded sandbox
  plugins: [ApolloServerPluginLandingPageLocalDefault({ embed: true })],
})
```

## Features

- ✅ Full GraphQL IDE embedded in your app
- ✅ No external website needed
- ✅ Query history persisted in localStorage
- ✅ Schema explorer with documentation
- ✅ Variables and headers management
- ✅ Multiple tabs support
- ✅ Automatic endpoint configuration

## URLs

- **Embedded Sandbox**: http://localhost:3000/sandbox.html
- **Auto Redirect**: http://localhost:3000/graphql → redirects to sandbox
- **GraphQL API**: http://localhost:3000/graphql (POST requests)

## Security Note

**⚠️ CSRF Protection Disabled in Development**

We set `csrfPrevention: false` to allow the embedded sandbox to work. This is acceptable for **local development** but should be reconsidered for production:

### For Production:

Instead of disabling CSRF completely, configure it properly:

```typescript
GraphQLModule.forRoot<ApolloDriverConfig>({
  driver: ApolloDriver,
  autoSchemaFile: 'schema.gql',
  introspection: process.env.NODE_ENV !== 'production', // Disable in prod
  csrfPrevention: {
    requestHeaders: ['x-apollo-operation-name', 'apollo-require-preflight'],
  },
  plugins: [
    process.env.NODE_ENV === 'production'
      ? ApolloServerPluginLandingPageDisabled()
      : ApolloServerPluginLandingPageLocalDefault({ embed: true }),
  ],
})
```

This keeps CSRF protection enabled while allowing the embedded sandbox in development.

## Customization

You can customize the embedded sandbox in `public/sandbox.html`:

### Set Initial Query

```javascript
new window.EmbeddedSandbox({
  target: '#embedded-sandbox',
  initialEndpoint: 'http://localhost:3000/graphql',
  initialState: {
    document: `query GetScanners {
  scanners {
    id
    name
  }
}`,
    variables: {},
  },
});
```

### Set Headers

```javascript
new window.EmbeddedSandbox({
  target: '#embedded-sandbox',
  initialEndpoint: 'http://localhost:3000/graphql',
  initialState: {
    headers: {
      'Authorization': 'Bearer token',
    },
  },
});
```

### Hide Docs Panel

```javascript
new window.EmbeddedSandbox({
  target: '#embedded-sandbox',
  initialEndpoint: 'http://localhost:3000/graphql',
  initialState: {
    displayOptions: {
      docsPanelState: 'closed',
      showHeadersAndEnvVars: false,
    },
  },
});
```

## Example Queries

Once sandbox is open, try these queries:

### List All Scanners
```graphql
query {
  scanners {
    id
    name
    description
    symbols {
      symbol
      isActive
    }
  }
}
```

### Add Symbols to Scanner
```graphql
mutation AddSymbols($input: AddSymbolsInput!) {
  addSymbolsToScanner(input: $input) {
    id
    name
    symbols {
      symbol
    }
  }
}
```

Variables:
```json
{
  "input": {
    "scannerId": "your-scanner-id",
    "symbols": ["AAPL", "MSFT"]
  }
}
```

## Troubleshooting

### Issue: "Cannot GET /sandbox.html"

**Cause**: Static assets not configured or server not restarted

**Solution**: 
1. Verify `public/sandbox.html` exists
2. Restart server: `npm run start:stonkss-api`
3. Check console for "Static assets" log

### Issue: CSRF Error Still Appearing

**Cause**: `csrfPrevention: false` not applied

**Solution**: Verify `app.module.ts` has the correct configuration and restart server

### Issue: Sandbox Loads But Can't Connect

**Cause**: Wrong endpoint in sandbox.html

**Solution**: Verify `initialEndpoint` matches your GraphQL endpoint:
```javascript
initialEndpoint: 'http://localhost:3000/graphql'
```

## Comparison: Embedded vs External Sandbox

| Feature | Embedded (localhost) | External (studio.apollographql.com) |
|---------|----------------------|-------------------------------------|
| Installation | Served from your app | No installation |
| Access | http://localhost:3000/sandbox.html | https://studio.apollographql.com |
| Customization | Full control over HTML/JS | Limited options |
| Branding | Can customize appearance | Apollo branding |
| Offline | Works offline | Requires internet |
| Setup | One-time configuration | Just visit URL |
| CSRF | Requires `csrfPrevention: false` | Works with CSRF enabled |

Both options connect to your localhost GraphQL API the same way - the only difference is where the UI is hosted.

## Additional Resources

- [Apollo Embedded Sandbox Docs](https://www.apollographql.com/docs/graphos/platform/sandbox#embedding-sandbox)
- [GraphQL Schema](../../schema.gql)
- [Apollo Server CSRF Protection](https://www.apollographql.com/docs/apollo-server/security/cors#preventing-cross-site-request-forgery-csrf)
