import * as fs from "fs";
import * as path from "path";

import { Element, HtmlParser, Text } from "@angular/compiler";
import { extractRefetencedProperties } from "./extractReferencedProperties";
import {
  TSClassDeclaration,
  TemplateNode,
  TemplatePropertyInfo,
} from "./types";

export function analyzeTemplate(
  templateContent: string,
): TemplatePropertyInfo[] {
  const htmlParser = new HtmlParser();

  const parseResult = htmlParser.parse(templateContent, "template.html", {
    tokenizeExpansionForms: true,
  });

  const rootNodes = parseResult.rootNodes;

  const result = traverseNodes(rootNodes, "", templateContent);

  // Fallback: run a global extraction over the whole template and add any
  // references that were missed by AST traversal (this handles odd AST shapes
  // produced by tokenized expansion/else branches).
  try {
    const globalRefs = extractRefetencedProperties(templateContent);
    for (const ref of globalRefs) {
      // Only add function-call style references as a fallback to avoid
      // capturing HTML tag names or attribute identifiers.
      if (ref.type !== "function") continue;

      const already = result.some((node) =>
        node.propertyReferences.some(
          (r) => r.key === ref.key && r.path === ref.path,
        ),
      );
      if (!already) {
        result.push({
          propertyReferences: [ref],
          path: `template fallback > ${ref.path}`,
          type: "read",
          noteType: "fallback",
        });
      }
    }
  } catch (e) {
    // ignore fallback errors
  }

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
              noteType: "attribute binding",
            });
        }
      }

      result.push(...traverseNodes(node.children, node.name));
    } else if ((node as any).parameters && (node as any).parameters.length) {
      // Some AST forms (especially when expansion forms are tokenized)
      // produce nodes that are not instances of Block but have the
      // same shape (parameters, children, name). Handle these generically.
      const blockNode = node as any;
      if (
        blockNode.name === "if" ||
        blockNode.name === "for" ||
        blockNode.name === "switch"
      ) {
        // Iterate over all parameters. Some params are control tokens like
        // `as foo` or `track ...` and shouldn't be processed as expressions.
        for (const param of blockNode.parameters) {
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
              path: `${pathStr} > ${blockNode.name} > @${blockNode.name}="${trim(expr)}"`,
              type: "read",
              noteType: "block parameter",
            });
          }
        }
      }

      if (blockNode.children) {
        result.push(...traverseNodes(blockNode.children, blockNode.name));
      }
    } else if (node instanceof Text && node.value.includes("{{")) {
      const propertyNames = extractRefetencedProperties(node.value);
      propertyNames.length &&
        result.push({
          propertyReferences: propertyNames,
          path: `${pathStr}  >  ${trim(node.value)} `,
          type: "read",
          noteType: "text interpolation",
        });
    } else {
      // unknown node type
    }
  }

  return result;
};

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
