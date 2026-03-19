import * as fs from "fs";
import ora from "ora";
import * as path from "path";
import { ClassDeclaration, Project } from "ts-morph";
import { pipeFrom } from "typed-pipe";
import { combineProperties } from "./combineProperties.js";
import {
  extractClassProperties,
  getClassDeclarations,
} from "./extractClassProperties.js";
import { legend } from "./legend.js";
import { toMermaidGraph } from "./mermaidFormatter.js";
import { analyzeTemplate, extractTemplateContent } from "./templateAnalyzer.js";

export const processFile = (filePath: string, project: Project) => {
  const spinner = ora({
    text: `  Start`,
  }).start();

  const withSpinnerText =
    <T, X>(msgBefore: string, fnc: (value: T) => X, msgOnNull?: string) =>
    (value: T) => {
      spinner.text = `  ${msgBefore}`;
      const res = fnc(value);

      if (msgOnNull && res === null) spinner.info(`  ${msgOnNull}`);

      return res;
    };

  const makeMermaid = (classDecl: ClassDeclaration) =>
    pipeFrom(classDecl, {
      bypassNull: true,
    })(
      withSpinnerText(
        "Checking @Component decorator",
        (classDecl) => (classDecl.getDecorator("Component") ? classDecl : null),
        `Skipped: no @Component decorator in ${filePath}`,
      ),
      withSpinnerText(`Extracting class properties`, (classDecl) => ({
        classDecl,
        properties: extractClassProperties(classDecl),
      })),
      withSpinnerText(
        `Reading template`,
        ({ classDecl, properties }) => {
          const templateContent = extractTemplateContent(
            classDecl,
            path.dirname(filePath),
          );

          if (!templateContent) return null;

          return {
            properties,
            templateContent,
          };
        },
        `Skipped: no template found for ${filePath}`,
      ),
      withSpinnerText(
        `Analyzing template`,
        ({ properties, templateContent }) => ({
          properties,
          templateProperties: analyzeTemplate(templateContent),
        }),
      ),
      (res) => combineProperties(res.properties, res.templateProperties),
      toMermaidGraph,
    );

  try {
    pipeFrom(filePath, { bypassNull: true })(
      withSpinnerText(
        `Reading component ${path.basename(filePath)}`,
        (filePath) => getClassDeclarations(project, filePath),
      ),
      (classDeclarations) => classDeclarations.map(makeMermaid),
    )
      .filter((x) => x !== null)
      .forEach((mermaid) => {
        const parsedPath = path.parse(filePath);
        const fileName = `${parsedPath.name}.dataflow.md`;

        fs.writeFileSync(
          path.join(parsedPath.dir, fileName),
          `# ${parsedPath.name}\n\n` +
            "```mermaid\n" +
            mermaid +
            "\n```\n\n" +
            legend,
          "utf-8",
        );
        spinner.succeed(`  Success: wrote ${fileName}`);
      });
  } catch (error) {
    spinner.fail(
      `  Error processing ${filePath}: ${
        error && (error as any).message ? (error as any).message : error
      }`,
    );
  }
};
