import * as fs from "fs";
import {
  ClassDeclaration,
  ModuleKind,
  Node,
  Project,
  PropertyDeclaration,
  ScriptTarget,
  SyntaxKind,
  ts,
  Type,
} from "ts-morph";
import { PropertyInfo, PropertyReference } from "./types.js";

const FUNCTION_INPUT = "input";
const FUNCTION_INPUT_REQUIRED = "input.required";
const FUNCTION_OUTPUT = "output";
const DECORATOR_INPUT = "Input";
const DECORATOR_OUTPUT = "Output";

export function getClassDeclarations(absolutePath: string) {
  if (!fs.existsSync(absolutePath)) {
    console.error(`Error: file "${absolutePath}" not found.`);
    process.exit(1);
  }

  const project = new Project({
    useInMemoryFileSystem: false,
    skipAddingFilesFromTsConfig: true,
    skipFileDependencyResolution: true,
    compilerOptions: {
      target: ScriptTarget.ES2020,
      module: ModuleKind.CommonJS,
      allowJs: true,
      strict: false,
    },
  });

  const sourceFile = project.addSourceFileAtPath(absolutePath);

  return sourceFile.getClasses();
}

export function extractClassProperties(
  classDecl: ClassDeclaration,
): PropertyInfo[] {
  const properties: PropertyInfo[] = [];

  const ctors = classDecl.getConstructors();
  if (ctors.length) {
    const ctor = ctors[0];

    for (const param of ctor.getParameters()) {
      const type = typeToString(param.getType());

      properties.push({
        name: param.getName(),
        type,
        visibility: param.hasModifier(SyntaxKind.PrivateKeyword)
          ? "private"
          : param.hasModifier(SyntaxKind.ProtectedKeyword)
            ? "protected"
            : "public",
        readonly: param.hasModifier(SyntaxKind.ReadonlyKeyword),
        isInput: false,
        isOutput: false,
        isInjected: true,
        isSignal: type.includes("Signal"),
        isObservable: isObservable(type),
        isForm: isForm(type),
        projectionOf: [],
      });
    }
  }

  for (const prop of classDecl.getProperties()) {
    const type = typeToString(prop.getType());

    properties.push({
      name: prop.getName(),
      type,
      visibility: prop.hasModifier(SyntaxKind.PrivateKeyword)
        ? "private"
        : prop.hasModifier(SyntaxKind.ProtectedKeyword)
          ? "protected"
          : "public",
      readonly: prop.hasModifier(SyntaxKind.ReadonlyKeyword),
      isInput:
        isInputSignal(prop) || prop.getDecorator(DECORATOR_INPUT) !== undefined,
      isOutput:
        isOutputSignal(prop) ||
        prop.getDecorator(DECORATOR_OUTPUT) !== undefined,
      isInjected: prop.getInitializer()?.getText().includes("inject(") || false,
      isSignal: type.includes("Signal"),
      isObservable: isObservable(type),
      isForm: isForm(type),
      projectionOf: getDependencies(classDecl, prop.getName()),
    });
  }

  return properties;
}

export function typeToString(node: Type<ts.Type>): string {
  const typeText = node.getText();

  return typeText.replace(/import\("[^"]*"\)\./g, "");
}

export function isObservable(typeText: string): boolean {
  return typeText.includes("Observable") || typeText.includes("Subject");
}

export function isForm(typeText: string): boolean {
  return (
    typeText.includes("FormGroup") ||
    typeText.includes("FormControl") ||
    typeText.includes("FormArray")
  );
}

export function isInputSignal(prop: PropertyDeclaration): boolean {
  const initializer = prop.getInitializer();
  if (!initializer) return false;

  const text = initializer.getText();
  return (
    text.startsWith(FUNCTION_INPUT) || text.startsWith(FUNCTION_INPUT_REQUIRED)
  );
}

export function isOutputSignal(prop: PropertyDeclaration): boolean {
  const initializer = prop.getInitializer();
  if (!initializer) return false;

  const text = initializer.getText();
  return text.startsWith(FUNCTION_OUTPUT + "(");
}

/**
 * Returns names of class properties that the specified property directly depends on.
 * A dependency is detected via explicit `this.<name>` references inside the property's initializer.
 * If the target property is not found or has no initializer, an empty array is returned.
 *
 * @param classDecl - target class (ts-morph ClassDeclaration)
 * @param propertyName - property name to analyze
 * @returns array of property names that the target depends on
 */
export function getDependencies(
  classDecl: ClassDeclaration,
  propertyName: string,
): PropertyReference[] {
  // Create a map of existing properties for quick lookup
  const propertyTypeMap = new Map<string, string>();
  for (const prop of classDecl.getProperties()) {
    propertyTypeMap.set(prop.getName(), prop.getType().getText());
  }

  // Also include constructor parameter properties (parameter properties like `private readonly fb`)
  const ctors = classDecl.getConstructors();
  if (ctors.length) {
    const ctor = ctors[0];
    for (const param of ctor.getParameters()) {
      // Only include parameter if it becomes a class property (has accessibility modifier or readonly)
      try {
        const hasAccessibility = param.getScope ? !!param.getScope() : false;
        const hasReadonly =
          param.hasModifier && param.hasModifier(SyntaxKind.ReadonlyKeyword);
        // ts-morph provides hasModifier; include parameter if it has modifiers that create a parameter property
        if (hasAccessibility || hasReadonly) {
          propertyTypeMap.set(param.getName(), param.getType().getText());
        }
      } catch (e) {
        // defensive: if param shapes differ in tests/mocks, fall back to including by name only
        try {
          propertyTypeMap.set(param.getName(), param.getType().getText());
        } catch (inner) {
          propertyTypeMap.set(param.getName(), "any");
        }
      }
    }
  }

  // Find the target property
  const targetProp = classDecl.getProperty(propertyName);
  if (!targetProp) {
    return [];
  }

  const initializer = targetProp.getInitializer();
  if (!initializer) {
    return [];
  }

  // Collect all `this.xxx` references inside the initializer
  const dependencies = findThisPropertyReferences(initializer, propertyTypeMap);
  return Array.from(dependencies).map((name) => ({
    key: name,
    path: name,
    type: "value",
    argument: "",
  }));
}

/**
 * Recursively walks an AST node and collects names of properties accessed via `this`.
 * Returns a Set with the found property names.
 */
function findThisPropertyReferences(
  node: Node,
  propertyTypeMap: Map<string, string>,
): Set<string> {
  const result = new Set<string>();

  function visit(n: Node) {
    if (n.getKind() === SyntaxKind.PropertyAccessExpression) {
      const propAccess = n.asKindOrThrow(SyntaxKind.PropertyAccessExpression);
      const expression = propAccess.getExpression();
      if (expression.getKind() === SyntaxKind.ThisKeyword) {
        const name = propAccess.getName();
        // Check that such property actually exists on the class
        if (propertyTypeMap.has(name)) {
          result.add(name);
        }
      }
    }
    n.getChildren().forEach(visit);
  }

  visit(node);
  return result;
}
