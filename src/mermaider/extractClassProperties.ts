import * as fs from "fs";
import {
  ClassDeclaration,
  Identifier,
  ImportSpecifier,
  ModuleKind,
  Node,
  Project,
  PropertyAccessExpression,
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

export const createTsMorphProject = () =>
  new Project({
    useInMemoryFileSystem: false,
    skipAddingFilesFromTsConfig: true,
    skipFileDependencyResolution: true,
    compilerOptions: {
      target: ScriptTarget.ES2020,
      module: ModuleKind.CommonJS,
      allowJs: true,
      strict: false,
      noLib: true,
      lib: [],
    },
  });

export function getClassDeclarations(project: Project, absolutePath: string) {
  if (!fs.existsSync(absolutePath)) {
    console.error(`Error: file "${absolutePath}" not found.`);
    process.exit(1);
  }

  const sourceFile = project.addSourceFileAtPath(absolutePath);

  return sourceFile.getClasses();
}

export function getCtorsProps(classDecl: ClassDeclaration): PropertyInfo[] {
  return classDecl
    .getConstructors()
    .flatMap((ctor) => ctor.getParameters())
    .map((param) => ({ param, type: typeToString(param.getType()) }))
    .map(({ param, type }) => ({
      name: param.getName(),
      type,
      visibility: param.hasModifier(SyntaxKind.PrivateKeyword)
        ? "private"
        : param.hasModifier(SyntaxKind.ProtectedKeyword)
          ? "protected"
          : "public",
      isReadonly: param.hasModifier(SyntaxKind.ReadonlyKeyword),
      isInput: false,
      isOutput: false,
      isInjected: true,
      isImported: false,
      isSignal: type.includes("Signal"),
      isObservable: isObservable(type),
      isSetter: false,
      isForm: isForm(type),
      projectionOf: [],
      writesTo: [],
    }));
}
export function getClassProps(
  classDecl: ClassDeclaration,
  propertyTypeMap: Map<string, string>,
): PropertyInfo[] {
  return classDecl
    .getProperties()
    .map((prop) => ({ prop, type: typeToString(prop.getType()) }))
    .map(({ prop, type }) => ({
      name: prop.getName(),
      type,
      visibility: prop.hasModifier(SyntaxKind.PrivateKeyword)
        ? "private"
        : prop.hasModifier(SyntaxKind.ProtectedKeyword)
          ? "protected"
          : "public",
      isReadonly: prop.hasModifier(SyntaxKind.ReadonlyKeyword),
      isInput:
        isInputSignal(prop) || prop.getDecorator(DECORATOR_INPUT) !== undefined,
      isOutput:
        isOutputSignal(prop) ||
        prop.getDecorator(DECORATOR_OUTPUT) !== undefined,
      isInjected: prop.getInitializer()?.getText().includes("inject(") || false,
      isImported: isInitializedWithImportedEntity(prop),
      isSignal: type.includes("Signal"),
      isObservable: isObservable(type),
      isSetter: false,
      isForm: isForm(type),
      projectionOf: getDependencies(classDecl, prop.getName(), propertyTypeMap),
      writesTo: [],
    }));
}

export function getClassSetters(
  classDecl: ClassDeclaration,
  propertyTypeMap: Map<string, string>,
): PropertyInfo[] {
  return classDecl
    .getSetAccessors()
    .map((prop) => ({ prop, type: typeToString(prop.getType()) }))
    .map(({ prop, type }) => ({
      name: prop.getName(),
      type,
      visibility: prop.hasModifier(SyntaxKind.PrivateKeyword)
        ? "private"
        : prop.hasModifier(SyntaxKind.ProtectedKeyword)
          ? "protected"
          : "public",
      isReadonly: prop.hasModifier(SyntaxKind.ReadonlyKeyword),
      isInput: prop.getDecorator(DECORATOR_INPUT) !== undefined,
      isOutput: false,
      isInjected: false,
      isImported: false,
      isSignal: false,
      isObservable: false,
      isSetter: true,
      isForm: isForm(type),
      projectionOf: [],
      writesTo: findWritesInNode(prop, propertyTypeMap),
    }));
}

export function extractClassProperties(
  classDecl: ClassDeclaration,
): PropertyInfo[] {
  const propertyTypeMap = getPropertyTypeMap(classDecl);

  return [
    ...getCtorsProps(classDecl),
    ...getClassProps(classDecl, propertyTypeMap),
    ...getClassSetters(classDecl, propertyTypeMap),
  ];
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

function hasNewExpression(node: Node): boolean {
  if (node.getKind() === SyntaxKind.NewExpression) {
    return true;
  }

  return node.getChildren().some(hasNewExpression);
}

function unwrapExpression(node: Node): Node {
  const kind = node.getKind();
  if (
    kind === SyntaxKind.ParenthesizedExpression ||
    kind === SyntaxKind.AsExpression ||
    kind === SyntaxKind.NonNullExpression ||
    kind === SyntaxKind.TypeAssertionExpression
  ) {
    const expr = (node as any).getExpression?.();
    return expr ? unwrapExpression(expr) : node;
  }
  return node;
}

function isInitializedWithImportedEntity(prop: PropertyDeclaration): boolean {
  const initializer = prop.getInitializer();
  if (!initializer) return false;

  if (hasNewExpression(initializer)) return false;

  const unwrapped = unwrapExpression(initializer);
  if (!(unwrapped instanceof Identifier)) return false;

  const symbol = unwrapped.getSymbol();
  if (!symbol) return false;

  const declarations = symbol.getDeclarations();
  if (declarations.length === 0) return false;

  // Проверяем, что все объявления символа — импорты
  return declarations.every((decl) => decl instanceof ImportSpecifier);
}

export function getPropertyTypeMap(classDecl: ClassDeclaration) {
  // Create a map of existing properties for quick lookup
  const propertyTypeMap = new Map<string, string>();
  for (const prop of classDecl.getProperties()) {
    propertyTypeMap.set(prop.getName(), prop.getType().getText());
  }
  for (const prop of classDecl.getSetAccessors()) {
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

  return propertyTypeMap;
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
  propertyTypeMap: Map<string, string>,
): PropertyReference[] {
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

function findWritesInNode(
  node: Node,
  propertyTypeMap: Map<string, string>,
): PropertyReference[] {
  const writes: PropertyReference[] = [];

  const calls = node.getDescendantsOfKind(SyntaxKind.CallExpression);
  for (const call of calls) {
    const expr = call.getExpression();
    if (expr.getKind() !== SyntaxKind.PropertyAccessExpression) continue;
    const propAccess = expr as PropertyAccessExpression;
    if (propAccess.getName() !== "next") continue;

    const object = propAccess.getExpression();
    if (object.getKind() !== SyntaxKind.PropertyAccessExpression) continue;
    const thisProp = object as PropertyAccessExpression;
    if (thisProp.getExpression().getKind() !== SyntaxKind.ThisKeyword) continue;

    const name = thisProp.getName();
    if (propertyTypeMap.has(name)) {
      writes.push({
        key: name,
        path: name,
        type: "value",
        argument: "",
      });
    }
  }

  const binaryExpressions = node.getDescendantsOfKind(
    SyntaxKind.BinaryExpression,
  );
  for (const binExpr of binaryExpressions) {
    if (binExpr.getOperatorToken().getKind() !== SyntaxKind.EqualsToken)
      continue;
    const left = binExpr.getLeft();
    if (left.getKind() !== SyntaxKind.PropertyAccessExpression) continue;
    const leftProp = left as PropertyAccessExpression;
    if (leftProp.getExpression().getKind() !== SyntaxKind.ThisKeyword) continue;
    const name = leftProp.getName();
    if (propertyTypeMap.has(name)) {
      writes.push({
        key: name,
        path: name,
        type: "value",
        argument: "",
      });
    }
  }

  return writes;
}
