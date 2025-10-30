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
    return sandbox;
  }

  constructor(ctx: DurableObject['ctx'], env: Env) {
    super(ctx, env);
    console.log('Creating new Workspace instance');
  }
}
