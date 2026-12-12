import { ChildProcess, spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));

export async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => resolve(typeof address === 'object' && address ? address.port : 0));
    });
  });
}

export interface RunningSubgraph {
  url: string;
  stop(): Promise<void>;
}

/**
 * Start a built subgraph (`apps/<name>/dist/main.js`) as its own Node process,
 * the way it runs in production, and wait until it answers GraphQL requests.
 */
export async function startSubgraph(name: string): Promise<RunningSubgraph> {
  const port = await freePort();
  const url = `http://127.0.0.1:${port}/graphql`;
  const child: ChildProcess = spawn(process.execPath, [`apps/${name}/dist/main.js`], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'ignore', 'pipe'],
  });

  let stderr = '';
  child.stderr?.on('data', (chunk) => (stderr += chunk));

  const stop = () =>
    new Promise<void>((resolve) => {
      if (child.exitCode !== null) return resolve();
      child.once('exit', () => resolve());
      child.kill();
    });

  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`${name} subgraph exited early (code ${child.exitCode}).\n${stderr}`);
    }
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: '{ __typename }' }),
      });
      if (res.ok) return { url, stop };
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  await stop();
  throw new Error(`${name} subgraph did not start within 15s.\n${stderr}`);
}
