import * as fs from "fs";
import * as path from "path";
import { describe, expect, it } from "vitest";
import { combineProperties } from "../src/mermaider/combineProperties";
import {
  createTsMorphProject,
  extractClassProperties,
  getClassDeclarations,
} from "../src/mermaider/extractClassProperties";
import { toMermaidGraph } from "../src/mermaider/mermaidFormatter";
import {
  analyzeTemplate,
  extractTemplateContent,
} from "../src/mermaider/templateAnalyzer";

type Sample = {
  name: string;
  expected?: any;
};

const samples: Sample[] = [
  {
    name: "clients-filter-form",
  },
];

describe("combineProperties", () => {
  const validateSample = (sample: Sample) => {
    it(`should analyze ${sample.name} and produce non-empty data`, () => {
      const samplePath = path.resolve(
        __dirname,
        "../",
        "samples",
        "components",
        sample.name,
        `${sample.name}.component.ts`,
      );
      const project = createTsMorphProject();

      const classDeclrations = getClassDeclarations(project, samplePath);
      expect(classDeclrations.length).toBeGreaterThan(0);

      const targetClass = classDeclrations[0];

      const properties = extractClassProperties(targetClass);

      const templateContent = extractTemplateContent(
        targetClass,
        path.dirname(samplePath),
      );

      const templateProperties = analyzeTemplate(templateContent || "");

      const combined = combineProperties(properties, templateProperties);

      // console.log("Combined:", JSON.stringify(combined, undefined, 2));

      const mermaid = toMermaidGraph(combined);

      // console.log("Combined properties:", combined);
      // console.log("Mermaid graph:\n", mermaid);

      const outputPath = path.resolve(
        __dirname,
        "../",
        "samples",
        "components",
        sample.name,
        `dataflow.md`,
      );

      fs.writeFileSync(
        outputPath,
        sample.name +
          "\n\n```mermaid\n" +
          mermaid +
          "\n```\n\n\n```json\n" +
          JSON.stringify(combined, undefined, 2) +
          "```",
        "utf-8",
      );

      expect(combined).toBeDefined();

      for (const [x, y] of combined.relations) {
        // no cycles
        expect(x).not.equal(y);
      }
      combined.relations.reduce(
        (acc, curr) => {
          // no duplication arrows
          expect(acc["" + curr]).toBeFalsy();
          acc["" + curr] = true;
          return acc;
        },
        {} as Record<string, true>,
      );

      // expect(combined).toEqual(sample.expected);
    });
  };

  for (const sample of samples) {
    validateSample(sample);
  }
});
