import chalk from "chalk";
import fg from "fast-glob";
import * as fs from "fs";
import ora from "ora";
import * as path from "path";
import { combineProperties } from "./combineProperties.js";
import {
  extractClassProperties,
  getClassDeclarations,
} from "./extractClassProperties.js";
import { toMermaidGraph } from "./mermaidFormatter.js";
import { analyzeTemplate, extractTemplateContent } from "./templateAnalyzer.js";
import { ComponentInputsOutputsResult } from "./types.js";
export function main() {
  const args = process.argv.slice(2);
  if (!args || args.length === 0) {
    console.error(
      `Error: pass path(s) to component files or folders as arguments.

Examples:
  npx angular-mermaider "src/**/*.component.ts"
  npx angular-mermaider src/app/components
  npx angular-mermaider samples/client-info/client-info.component.ts
`,
    );
    process.exit(1);
  }

  // collect files to process
  const filesToProcess: string[] = [];

  const collectFilesFromDir = (dir: string) => {
    try {
      const entries = fs.readdirSync(dir);
      for (const entry of entries) {
        const full = path.join(dir, entry);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
          collectFilesFromDir(full);
        } else if (stat.isFile() && full.endsWith(".component.ts")) {
          filesToProcess.push(full);
        }
      }
    } catch (e) {
      // ignore unreadable directories
    }
  };

  for (const arg of args) {
    // expand globs if fast-glob available and arg looks like a glob
    const looksLikeGlob = /[*?\[]/.test(arg);
    if (looksLikeGlob && fg) {
      try {
        const matches = fg.sync(arg, { onlyFiles: true, absolute: true });
        for (const m of matches) filesToProcess.push(m);
        continue;
      } catch (e) {
        // fall through to normal path on errors
      }
    }
    const resolved = path.resolve(arg);
    if (!fs.existsSync(resolved)) {
      console.warn(`Warning: path not found: ${resolved}`);
      continue;
    }
    const stat = fs.statSync(resolved);
    if (stat.isDirectory()) {
      collectFilesFromDir(resolved);
    } else if (stat.isFile()) {
      filesToProcess.push(resolved);
    }
  }

  if (filesToProcess.length === 0) {
    console.log("No component files found to process.");
    process.exit(0);
  }

  let exitCode = 0;
  const total = filesToProcess.length;
  for (let i = 0; i < total; i++) {
    const filePath = filesToProcess[i];
    const idx = i + 1;
    const title = `\n[${idx}/${total}] Processing: ${filePath}`;
    if (chalk) console.log(chalk.cyan(title));
    else console.log(title);
    const spinner = ora({
      text: `Processing ${path.basename(filePath)}`,
    }).start();

    try {
      const classDeclarations = getClassDeclarations(filePath);

      const componentClasses = classDeclarations.filter(
        (cls) => cls.getDecorator("Component") !== undefined,
      );
      if (componentClasses.length === 0) {
        const msg = `  Skipped: no @Component decorator in ${filePath}`;
        if (spinner) spinner.info(msg);
        else if (chalk) console.log(chalk.yellow(msg));
        else console.log(msg);
        continue;
      }

      const targetClass = componentClasses[0];

      const templateContent = extractTemplateContent(
        targetClass,
        path.dirname(filePath),
      );

      const result: ComponentInputsOutputsResult = {
        component: targetClass.getName() || "Unknown",
        file: filePath,

        properties: extractClassProperties(targetClass),
        templateProperties: templateContent
          ? analyzeTemplate(templateContent)
          : [],
      };

      const parsedPath = path.parse(filePath);

      const combined = combineProperties(
        result.properties,
        result.templateProperties,
      );
      const mermaid = toMermaidGraph(combined);

      const fileName = `${parsedPath.name}.dataflow.md`;

      fs.writeFileSync(
        path.join(parsedPath.dir, fileName),
        `# ${parsedPath.name}\n\n` + "```mermaid\n" + mermaid + "\n```\n\n",
        "utf-8",
      );

      const msg = `  Success: wrote ${fileName}`;
      if (spinner) spinner.succeed(msg);
      else if (chalk) console.log(chalk.green(msg));
      else console.log(msg);
    } catch (error) {
      const msg = `  Error processing ${filePath}: ${error && (error as any).message ? (error as any).message : error}`;
      if (spinner) spinner.fail(msg);
      else if (chalk) console.error(chalk.red(msg));
      else console.error(`  Error processing ${filePath}:`, error);
      exitCode = 1;
    }
  }

  process.exit(exitCode);
}
