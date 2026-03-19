import chalk from "chalk";
import { pipeFrom } from "typed-pipe";
import { argumentsToFiles } from "./argumentsToFiles.js";
import { createTsMorphProject } from "./extractClassProperties.js";
import { processFile } from "./processFile.js";

// recreate ts-morph project after chunkSize processed files
// should improve performance on large batches
const chunkSize = 100;

const emptyArgumentsHelper = `Error: pass path(s) to component files or folders as arguments.

Examples:
  npx angular-mermaider "src/**/*.component.ts"
  npx angular-mermaider src/app/components
  npx angular-mermaider samples/client-info/client-info.component.ts
`;

export function main() {
  const args = process.argv.slice(2);

  if (!args || args.length === 0) {
    console.error(emptyArgumentsHelper);
    process.exit(1);
  }

  pipeFrom(args, { bypassNull: true })(
    argumentsToFiles,
    (files) => {
      if (!files.length) {
        console.log("No component files found to process.");
        return null;
      }
      return files;
    },
    (files) =>
      [
        Array.from(
          { length: Math.ceil(files.length / chunkSize) },
          (_, index) =>
            files.slice(index * chunkSize, index * chunkSize + chunkSize),
        ),
        files.length,
      ] as const,
    ([chunks, total]) => {
      chunks.forEach((files, chunkIdx) => {
        const project = createTsMorphProject();
        const processedCount = chunkIdx * chunkSize;
        files.forEach((filePath, idx) => {
          console.log(
            chalk.cyan(
              `\n[${processedCount + idx + 1}/${total}] Processing: ${filePath}`,
            ),
          );
          processFile(filePath, project);
        });
      });
    },
  );

  process.exit(0);
}
