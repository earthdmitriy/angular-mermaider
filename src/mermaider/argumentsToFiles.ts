import fg from "fast-glob";
import * as fs from "fs";
import * as path from "path";

const collectFilesFromDir = (dir: string, files: string[] = []): string[] =>
  files.concat(
    fs.readdirSync(dir).flatMap((entry) => {
      try {
        const full = path.join(dir, entry);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
          return collectFilesFromDir(full);
        } else if (stat.isFile() && full.endsWith(".component.ts")) {
          return [full];
        }
        return [];
      } catch (e) {
        return [];
      }
    }),
  );

export const argumentsToFiles = (args: string[]): string[] =>
  args.flatMap((arg) => {
    // expand globs if fast-glob available and arg looks like a glob
    const looksLikeGlob = /[*?\[]/.test(arg);
    if (looksLikeGlob && fg) {
      try {
        const matches = fg.sync(arg, { onlyFiles: true, absolute: true });
        return matches;
      } catch (e) {
        // fall through to normal path on errors
      }
    }
    const resolved = path.resolve(arg);
    if (!fs.existsSync(resolved)) {
      console.warn(`Warning: path not found: ${resolved}`);
      return [] as string[];
    }
    const stat = fs.statSync(resolved);
    if (stat.isDirectory()) {
      return collectFilesFromDir(resolved);
    } else if (stat.isFile()) {
      return [resolved];
    }

    return [];
  });
