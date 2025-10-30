import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { Workspace } from './workspace';
import { proxyToSandbox, SandboxEnv } from '@cloudflare/sandbox';
import { resolveSandboxPath } from './utils';

const app = new Hono<{
  Bindings: Env;
}>();

// Middleware to proxy requests to sandbox
app.use('*', async (c, next) => {
  const response = await proxyToSandbox(
    c.req.raw,
    c.env as unknown as SandboxEnv,
  );
  if (response) {
    return response;
  }
  await next();
});

// Home route
app.get('/', (c) => {
  return c.text(
    `Available endpoints:
  POST /workspace/create - Create a new workspace
  GET /workspace/:id/preview - Get preview URL (waits for Vite to be ready)
  GET /workspace/:id/files - List files in a workspace`,
  );
});

const getPreviewUrlParamSchema = z.object({
  id: z.string(),
});

app.get(
  '/workspace/:id/preview',
  zValidator('param', getPreviewUrlParamSchema),
  async (c) => {
    const { id } = c.req.valid('param');

    try {
      const workspace = await Workspace.provision(c.env.Sandbox, id);
      await workspace.isReady();
      await workspace.exposePreviewPort();
      const previewUrl = await workspace.getPreviewUrl();

      return c.json({
        workspaceId: id,
        previewUrl,
      });
    } catch (error) {
      console.error('Error getting preview URL:', error);
      return c.json(
        {
          error: 'Failed to get preview URL',
          details: error instanceof Error ? error.message : String(error),
        },
        500,
      );
    }
  },
);

// Create workspace endpoint
app.post('/workspace/create', async (c) => {
  const id = crypto.randomUUID();
  await Workspace.provision(c.env.Sandbox, id);

  return c.json(
    {
      workspaceId: id,
    },
    201,
  );
});

// List files endpoint
const listFilesParamSchema = z.object({
  id: z.string(),
});

const listFilesQuerySchema = z.object({
  path: z.string().optional(),
  recursive: z.boolean().optional(),
});

app.get(
  '/workspace/:id/files',
  zValidator('param', listFilesParamSchema),
  zValidator('query', listFilesQuerySchema),
  async (c) => {
    const { id } = c.req.valid('param');
    const { path = '/', recursive = true } = c.req.valid('query');

    try {
      const workspace = await Workspace.provision(c.env.Sandbox, id);
      await workspace.isReady();

      const fullPath = resolveSandboxPath(path);
      console.log(`Listing files at: ${fullPath}`);

      const files = await workspace.listFiles(fullPath, {
        recursive,
        includeHidden: false,
      });

      console.log(`Found ${files.length} files`);

      return c.json(files);
    } catch (error) {
      console.error('Error listing files:', error);
      return c.json(
        {
          error: 'Failed to list files',
          details: error instanceof Error ? error.message : String(error),
          path,
        },
        500,
      );
    }
  },
);

export { Workspace as Sandbox };
export default app;
