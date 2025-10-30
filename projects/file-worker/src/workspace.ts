import { getSandbox, Sandbox } from '@cloudflare/sandbox';
import { DurableObject } from 'cloudflare:workers';

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

function makeDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

async function readReader(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  onChunk: (chunk: string) => boolean,
  onError?: (error: unknown) => void,
): Promise<void> {
  const decoder = new TextDecoder();
  let shouldCancel = false;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      const chunk = decoder.decode(value, { stream: true });
      const shouldContinue = onChunk(chunk);

      if (shouldContinue === false) {
        shouldCancel = true;
        break;
      }
    }
  } catch (error) {
    if (onError) {
      onError(error);
    } else {
      throw error;
    }
  } finally {
    try {
      if (shouldCancel) {
        await reader.cancel();
      } else {
        reader.releaseLock();
      }
    } catch {
      // Reader may already be released or cancelled
    }
  }
}

interface Preview {
  url: string;
  port: number;
  name: string | undefined;
}

const VITE_SERVER_STARTUP_TIMEOUT_MS = 60 * 1000;

export class Workspace extends Sandbox<Env> {
  sleepAfter = '10m';

  static async provision(
    namespace: DurableObjectNamespace<Workspace>,
    id: string,
  ) {
    const sandboxNamespace = namespace as unknown as DurableObjectNamespace<
      Sandbox<unknown>
    >;
    const sandbox = getSandbox(
      sandboxNamespace,
      id,
    ) as unknown as DurableObjectStub<Workspace>;
    sandbox.ensureViteServerStarted();
    return sandbox;
  }

  private preview: Preview | undefined;
  private viteServerReady: Deferred<void> = makeDeferred<void>();
  private viteServerProcessId: string | undefined;
  private viteServerInitiated: boolean = false;

  constructor(ctx: DurableObject['ctx'], env: Env) {
    super(ctx, env);
    console.log('Creating new Workspace instance');
  }

  public ensureViteServerStarted() {
    if (!this.viteServerInitiated) {
      console.log('Starting Vite server on first access');
      this.startViteServer();
      this.viteServerInitiated = true;
    }
  }

  private isViteServerLogReady(chunk: string): boolean {
    return Boolean(chunk.match(/VITE\s+(v[\d.]+)\s+ready in/));
  }

  private async startViteServer(): Promise<void> {
    const process = await this.startProcess('pnpm --filter renderer start');
    this.viteServerProcessId = process.id;

    if (!this.viteServerProcessId) {
      throw new Error('Failed to start Vite server process');
    }

    console.log(
      `Vite dev server process started with id: ${this.viteServerProcessId}`,
    );

    const logStream = await this.streamProcessLogs(this.viteServerProcessId);
    const reader = logStream.getReader();

    readReader(
      reader,
      (chunk) => {
        if (this.isViteServerLogReady(chunk)) {
          console.log('✓ Vite dev server is ready');
          this.viteServerReady.resolve();
          return false;
        }
        return true;
      },
      (error) => {
        this.viteServerReady.reject(error);
      },
    );
  }

  async exposePreviewPort(): Promise<void> {
    if (this.preview) {
      console.log('Preview port already exposed');
      return;
    }
    this.preview = await this.exposePort(8000, {
      hostname: this.env.WORKER_HOSTNAME,
    });
  }

  getPreviewUrl(): string {
    if (!this.preview) {
      throw new Error('Preview port not exposed');
    }
    return `${this.preview.url}`;
  }

  async getViteServerProcessId(): Promise<string> {
    if (!this.viteServerProcessId) {
      throw new Error('Vite server process not started');
    }
    return this.viteServerProcessId;
  }

  async isReady(): Promise<void> {
    await Promise.race([
      this.viteServerReady.promise,
      new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error('Vite server startup timeout')),
          VITE_SERVER_STARTUP_TIMEOUT_MS,
        ),
      ),
    ]);
  }
}
