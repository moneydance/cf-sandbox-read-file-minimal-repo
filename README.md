# Cloudflare Sandbox File Worker - Minimal Repo

A minimal example of a Cloudflare Worker with container support for file operations.

## Structure

```
.
├── package.json              # Root package with pnpm workspace config
├── pnpm-workspace.yaml       # PNPM workspace definition
└── projects/
    ├── file-worker/         # Worker package
    │   ├── package.json
    │   ├── tsconfig.json
    │   ├── Dockerfile.local # Hardcoded Dockerfile for QA
    │   ├── wrangler.local.json # Hardcoded Wrangler config
    │   └── src/
    │       ├── index.ts     # Main worker with workspace routes
    │       ├── workspace.ts # Workspace/Sandbox class with Vite server
    │       └── utils.ts     # Path resolution utilities
    └── renderer/            # React + Vite app
        ├── package.json     # React and Vite dependencies
        ├── vite.config.ts   # Vite configuration
        ├── tsconfig.json
        ├── index.html
        └── src/
            ├── main.tsx     # React entry point
            ├── App.tsx      # Main App component
            ├── index.css    # Global styles
            └── vite-env.d.ts
```

## Setup

Install dependencies:

```bash
pnpm install
```

## Usage

### Generate TypeScript Types

Generate Wrangler types for better IDE support:

```bash
pnpm file-worker:types
```

This creates `worker-configuration.d.ts` with type definitions for the worker environment.

### Development (Local)

Run the worker locally with Wrangler:

```bash
pnpm file-worker:dev
```

The worker will be available at `http://localhost:8787`

### Endpoints

- `GET /` - Info about available endpoints
- `POST /workspace/create` - Create a new workspace with Vite server
- `GET /workspace/:id/preview` - Get preview URL for the Vite server
- `GET /workspace/:id/files?path=/&recursive=true` - List files in the workspace

### Example Workflow

**1. Create a workspace:**

```bash
RESPONSE=$(curl -X POST "http://localhost:8787/workspace/create")
WORKSPACE_ID=$(echo $RESPONSE | jq -r '.workspaceId')
PREVIEW_URL=$(echo $RESPONSE | jq -r '.previewUrl')

echo "Workspace ID: $WORKSPACE_ID"
echo "Preview URL: $PREVIEW_URL"
```

**2. List files in the workspace:**

```bash
curl "http://localhost:8787/workspace/$WORKSPACE_ID/files?path=/&recursive=true" | jq
```

**3. Access the Vite preview server:**

```bash
curl "$PREVIEW_URL"
```

## Dependencies

### Worker
- **Hono** - Web framework for the worker
- **Zod** - Schema validation
- **@cloudflare/sandbox** - Container runtime support
- **Wrangler** - Cloudflare Workers CLI

### Renderer
- **React 19** - UI library
- **Vite** - Build tool and dev server

## Notes

- No basic auth (simplified from original)
- Workspace-based architecture with Vite server running in containers
- Each workspace gets a unique ID and runs its own Vite dev server
- Hardcoded Dockerfile and wrangler config (no build tools needed)
- Uses pnpm workspaces for monorepo structure
- Path resolution utility for safe file access within sandbox
