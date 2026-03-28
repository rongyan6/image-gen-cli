import fs from 'fs';
import path from 'path';

function defaultFilename() {
  const now = new Date();
  const ts = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `image-gen-${ts}.jpg`;
}

/**
 * Resolve the output file path.
 * - If outputArg is a directory (or ends with /), append default filename.
 * - If outputArg has an extension, treat as full file path.
 * - If outputArg is omitted, use current working directory + default filename.
 */
export function resolveOutputPath(outputArg) {
  if (!outputArg) {
    return path.join(process.cwd(), defaultFilename());
  }

  const resolved = path.resolve(outputArg);

  // If it already exists as a directory, or ends with a path separator
  const endsWithSep = outputArg.endsWith('/') || outputArg.endsWith(path.sep);
  const isExistingDir = fs.existsSync(resolved) && fs.statSync(resolved).isDirectory();

  if (endsWithSep || isExistingDir) {
    return path.join(resolved, defaultFilename());
  }

  // If the basename has no extension, treat as directory
  const ext = path.extname(path.basename(resolved));
  if (!ext) {
    return path.join(resolved, defaultFilename());
  }

  return resolved;
}

export function saveImage(buffer, filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, buffer);
}
