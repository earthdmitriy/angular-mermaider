import * as fs from "fs";
import * as path from "path";

import { Block, Element, HtmlParser, Text } from "@angular/compiler";
import { extractRefetencedProperties } from "./extractReferencedProperties.js";
import {
  TemplateNode,
  TemplatePropertyInfo,
  TSClassDeclaration,
} from "./types.js";

export function analyzeTemplate(
  templateContent: string,
): TemplatePropertyInfo[] {
  const htmlParser = new HtmlParser();

  const parseResult = htmlParser.parse(templateContent, "template.html", {
    tokenizeExpansionForms: true,
  });

  const rootNodes = parseResult.rootNodes;

  const result = traverseNodes(rootNodes, "", templateContent);

  return result;
}

export const getPipeSource = (value: string): string => {
  const pipePattern = /^\s*([^|]+?)\s*(\|.*)?$/;
  const match = value.match(pipePattern);
  if (!match) return value.trim();
  return match[1].trim();
};

export const traverseNodes = (
  nodes: TemplateNode[],
  pathStr: string = "",
  originalText?: string,
): TemplatePropertyInfo[] => {
  const result: TemplatePropertyInfo[] = [];

  for (const node of nodes) {
    if (node instanceof Element) {
      // attribute bindings
      for (const attr of node.attrs) {
        const name = attr.name;
        const value = attr.value;

        const isWrite = name.startsWith("(") && name.endsWith(")");
        const isTwoWay = name.startsWith("[(") && name.endsWith(")]");
        const isRead = name.startsWith("[") && name.endsWith("]");

        if (isWrite || isTwoWay || isRead) {
          const propertyNames = extractRefetencedProperties(value);

          propertyNames.length &&
            result.push({
              propertyReferences: propertyNames,
              path: `${pathStr} > ${node.name} > ${name}="${trim(value)}"`,
              type: isWrite ? "write" : isTwoWay ? "twoWayBinding" : "read",
              nodeType: "attribute binding",
            });
        }
      }

      result.push(...traverseNodes(node.children, node.name));
    } else if (node instanceof Block) {
      if (
        node.name === "if" ||
        node.name === "else" ||
        node.name === "for" ||
        node.name === "switch"
      ) {
        // Iterate over all parameters. Some params are control tokens like
        // `as foo` or `track ...` and shouldn't be processed as expressions.
        for (const param of node.parameters) {
          if (!param) continue;

          // Try param.expression first
          let expr = (param.expression || "").trim();

          // If expression is missing, try to extract raw text from sourceSpan using originalText
          if (!expr && originalText && (param as any).sourceSpan) {
            try {
              const ss: any = (param as any).sourceSpan;
              const start = ss.start?.offset ?? ss.start?.col ?? null;
              const end = ss.end?.offset ?? ss.end?.col ?? null;
              if (start !== null && end !== null && start < end) {
                expr = originalText.slice(start, end).trim();
              } else if (typeof ss.toString === "function") {
                expr = ss.toString().trim();
              }
            } catch (e) {
              // ignore fallback errors
            }
          }

          if (!expr) continue;

          // normalize: skip control tokens that are not expressions
          if (expr.startsWith("as ") || expr.startsWith("track ")) continue;

          // remove trailing semicolon that may appear in tokenized forms
          expr = expr.replace(/;\s*$/, "");

          let propertyNames = extractRefetencedProperties(expr);

          // If extraction failed, try a looser fallback: remove surrounding parentheses
          if (!propertyNames.length) {
            const stripped = expr.replace(/^\(|\)$/g, "").trim();
            if (stripped !== expr) {
              propertyNames = extractRefetencedProperties(stripped);
            }
          }

          if (propertyNames.length) {
            result.push({
              propertyReferences: propertyNames,
              path: `${pathStr} > ${node.name} > @${node.name}="${trim(expr)}"`,
              type: "read",
              nodeType: "block parameter",
            });
          }
        }
      }

      if (node.children) {
        result.push(...traverseNodes(node.children, node.name));
      }
    } else if (node instanceof Text && node.value.includes("{{")) {
      const refs = extracInterpolationContent(node.value)
        .map(extractRefetencedProperties)
        .map(
          (propertyReferences): TemplatePropertyInfo => ({
            propertyReferences,
            path: `${pathStr}  >  ${trim(node.value)} `,
            type: "read",
            nodeType: "text interpolation",
          }),
        );
      result.push(...refs);
    } else {
      // unknown node type
    }
  }

  return result;
};

const extracInterpolationContent = (template: string) =>
  Array.from(template.matchAll(/{{\s*([^}]*?)\s*}}/g)).map((match) =>
    match[1].replace(/\s+/g, ""),
  );

export function trim(value: string): string {
  // replace new lines and multiple spaces with a single space, and trim leading/trailing spaces
  return value.replace(/\n/g, " ").replace(/\s+/g, " ").trim();
}

export function extractTemplateContent(
  classDecl: TSClassDeclaration,
  sourceFileDir: string,
): string | null {
  const componentDecorator = classDecl.getDecorator("Component");
  if (!componentDecorator) return null;
  const decoratorArg = componentDecorator.getArguments()[0];
  if (!decoratorArg) return null;

  const argText = decoratorArg.getText();

  const templateMatch = argText.match(/template:\s*`([^`]*)`/);
  if (templateMatch) return templateMatch[1];

  const templateUrlMatch = argText.match(/templateUrl:\s*['"]([^'"]*)['"]/);
  if (templateUrlMatch) {
    const templateUrl = templateUrlMatch[1];
    const fullPath = path.resolve(sourceFileDir, templateUrl);
    if (fs.existsSync(fullPath)) {
      return fs.readFileSync(fullPath, "utf-8");
    }
  }
  return null;
}
