import chalk from "chalk";
import { pipeFrom } from "typed-pipe";
import { argumentsToFiles } from "./argumentsToFiles.js";
import { createTsMorphProject } from "./extractClassProperties.js";
import { processFile } from "./processFile.js";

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

  const project = createTsMorphProject();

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
      files.forEach((filePath, idx) => {
        console.log(
          chalk.cyan(`\n[${idx + 1}/${files.length}] Processing: ${filePath}`),
        );
        processFile(filePath, project);
      }),
  );

  process.exit(0);
}
