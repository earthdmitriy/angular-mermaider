import * as path from "path";
import { describe, expect, it } from "vitest";
import {
  createTsMorphProject,
  getClassDeclarations,
} from "../src/mermaider/extractClassProperties";

describe("getClassDeclarations", () => {
  it("should return class declarations from a valid file", () => {
    const samplePath = path.resolve(
      __dirname,
      "../",
      "samples",
      "components",
      "clients-filter-form",
      "clients-filter-form.component.ts",
    );
    const project = createTsMorphProject();

    const classDeclarations = getClassDeclarations(project, samplePath);
    expect(classDeclarations.length).toBeGreaterThan(0);
  });
});
