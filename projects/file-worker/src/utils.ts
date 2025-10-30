const SANDBOX_BASE_PATH = '/workspace/projects/renderer/src';

/**
 * Join a relative path with the sandbox base path.
 * This ensures all file operations are scoped to the renderer source directory.
 */
export function resolveSandboxPath(relativePath: string): string {
  if (relativePath === '/') {
    return SANDBOX_BASE_PATH;
  }

  const cleanPath = relativePath.startsWith('/')
    ? relativePath.slice(1)
    : relativePath;

  return `${SANDBOX_BASE_PATH}/${cleanPath}`;
}
