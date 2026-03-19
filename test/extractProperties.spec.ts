import { ModuleKind, Project, ScriptTarget, SyntaxKind } from "ts-morph";
import { describe, expect, it } from "vitest";
import { extractClassProperties } from "../src/mermaider/extractClassProperties";

function makeParam(name: string, typeText: string, modifiers: number[] = []) {
  return {
    getName: () => name,
    getType: () => ({ getText: () => typeText }),
    hasModifier: (m: number) => modifiers.includes(m),
  } as any;
}

function makeProp(
  name: string,
  typeText: string,
  opts: {
    modifiers?: number[];
    decoratorInput?: boolean;
    decoratorOutput?: boolean;
    initializerText?: string | null;
  } = {},
) {
  return {
    getName: () => name,
    getType: () => ({ getText: () => typeText }),
    hasModifier: (m: number) => (opts.modifiers || []).includes(m),
    getDecorator: (decoratorName: string) => {
      if (decoratorName === "Input" && opts.decoratorInput) return {};
      if (decoratorName === "Output" && opts.decoratorOutput) return {};
      return undefined;
    },
    getInitializer: () =>
      opts.initializerText == null
        ? undefined
        : {
            getText: () => opts.initializerText,
            // minimal Node-like shape for dependency traversal
            getKind: () => -1,
            getChildren: () => [],
            asKindOrThrow: () => {
              throw new Error("not a property access");
            },
          },
  } as any;
}

function makeClassDecl(params: any[] = [], props: any[] = []) {
  return {
    getConstructors: () => [{ getParameters: () => params }],
    getProperties: () => props,
    getProperty: (name: string) => props.find((p: any) => p.getName() === name),
    getSetAccessors: () => [],
  } as any;
}

describe("extractClassProperties (unit tests with mocks)", () => {
  it("detects constructor-injected parameter properties", () => {
    const param = makeParam("clientApiService", "ClientApiService", [
      SyntaxKind.PrivateKeyword,
      SyntaxKind.ReadonlyKeyword,
    ]);
    const cls = makeClassDecl([param], []);

    const props = extractClassProperties(cls as any);
    expect(props).toHaveLength(1);
    const p = props[0];
    expect(p.name).toBe("clientApiService");
    expect(p.isInjected).toBe(true);
    expect(p.visibility).toBe("private");
    expect(p.isReadonly).toBe(true);
  });

  it("detects @Input and @Output decorators on properties", () => {
    const propInput = makeProp("inProp", "string", { decoratorInput: true });
    const propOutput = makeProp("outProp", "EventEmitter<string>", {
      decoratorOutput: true,
    });
    const cls = makeClassDecl([], [propInput, propOutput]);

    const props = extractClassProperties(cls as any);
    const inP = props.find((x) => x.name === "inProp");
    const outP = props.find((x) => x.name === "outProp");
    expect(inP).toBeTruthy();
    expect(inP!.isInput).toBe(true);
    expect(outP).toBeTruthy();
    expect(outP!.isOutput).toBe(true);
  });

  it("detects input signal and output signal initializers", () => {
    const propInputSignal = makeProp("sigIn", "InputSignal<number>", {
      initializerText: "input()",
    });
    const propOutputSignal = makeProp("sigOut", "OutputSignal<number>", {
      initializerText: "output()",
    });
    const cls = makeClassDecl([], [propInputSignal, propOutputSignal]);

    const props = extractClassProperties(cls as any);
    const inP = props.find((x) => x.name === "sigIn");
    const outP = props.find((x) => x.name === "sigOut");
    expect(inP).toBeTruthy();
    expect(inP!.isInput).toBe(true);
    expect(outP).toBeTruthy();
    expect(outP!.isOutput).toBe(true);
  });

  it("detects property initialized via inject() as injected", () => {
    const propInjected = makeProp("http", "HttpClient", {
      initializerText: "inject(HttpClient)",
    });
    const cls = makeClassDecl([], [propInjected]);

    const props = extractClassProperties(cls as any);
    const p = props.find((x) => x.name === "http");
    expect(p).toBeTruthy();
    expect(p!.isInjected).toBe(true);
  });

  it("detects Signal types from property type names", () => {
    const propSignal = makeProp("mySignal", "Signal<number>");
    const cls = makeClassDecl([], [propSignal]);

    const props = extractClassProperties(cls as any);
    const p = props.find((x) => x.name === "mySignal");
    expect(p).toBeTruthy();
    expect(p!.isSignal).toBe(true);
  });

  it("populates projectionOf from this.<prop> references in initializers (integration via ts-morph)", () => {
    const project = new Project({
      useInMemoryFileSystem: true,
      skipAddingFilesFromTsConfig: true,
      compilerOptions: {
        target: ScriptTarget.ES2020,
        module: ModuleKind.CommonJS,
      },
    });

    const src = project.createSourceFile(
      "temp.ts",
      `export class TestComp { a = 1; b = this.a + 1; c = this.b + this.a; }`,
    );

    const cls = src.getClassOrThrow("TestComp");
    const props = extractClassProperties(cls as any);

    const b = props.find((x) => x.name === "b");
    expect(b).toBeTruthy();
    expect(b!.projectionOf).toEqual([
      { key: "a", path: "a", type: "value", argument: "" },
    ]);

    const c = props.find((x) => x.name === "c");
    expect(c).toBeTruthy();
    // order of collected dependencies may vary, compare as sets by key
    const keys = c!.projectionOf.map((p) => p.key).sort();
    expect(keys).toEqual(["a", "b"].sort());
  });

  it("detects projectionOf when referencing constructor-injected parameter properties", () => {
    const project = new Project({
      useInMemoryFileSystem: true,
      skipAddingFilesFromTsConfig: true,
      compilerOptions: {
        target: ScriptTarget.ES2020,
        module: ModuleKind.CommonJS,
      },
    });

    const src = project.createSourceFile(
      "temp2.ts",
      `export class TestComp {
        constructor(private readonly fb: any) {}
        public readonly filters = this.fb.group({});
      }`,
    );

    const cls = src.getClassOrThrow("TestComp");
    const props = extractClassProperties(cls as any);

    const filters = props.find((x) => x.name === "filters");
    expect(filters).toBeTruthy();
    expect(filters!.projectionOf.some((p) => p.key === "fb")).toBe(true);
  });

  it("detects props initialized with imported things", () => {
    const project = new Project({
      useInMemoryFileSystem: true,
      skipAddingFilesFromTsConfig: true,
      compilerOptions: {
        target: ScriptTarget.ES2020,
        module: ModuleKind.CommonJS,
      },
    });

    const src = project.createSourceFile(
      "temp2.ts",
      `
      import { ReactiveFormsModule } from "@angular/forms";
      
      export class TestComp {
        constructor(private readonly fb: any) {}
        public readonly imported = ReactiveFormsModule;
      }`,
    );

    const cls = src.getClassOrThrow("TestComp");
    const props = extractClassProperties(cls as any);

    const imported = props.find((x) => x.name === "imported");
    expect(imported).toBeTruthy();
    expect(imported?.isImported).toBe(true);
  });

  it("treat props accessed with setters as projections", () => {
    const project = new Project({
      useInMemoryFileSystem: true,
      skipAddingFilesFromTsConfig: true,
      compilerOptions: {
        target: ScriptTarget.ES2020,
        module: ModuleKind.CommonJS,
      },
    });

    const src = project.createSourceFile(
      "temp2.ts",
      `
      import { ReactiveFormsModule } from "@angular/forms";
      
      export class TestComp {
        @Input() set setter(value: boolean) {
          this.subject$.next(value);
        }

        protected readonly subject$ = new BehaviorSubject(false);
      }
        `,
    );

    const cls = src.getClassOrThrow("TestComp");
    const props = extractClassProperties(cls as any);

    const setter = props.find((x) => x.name === "setter");
    expect(setter).toBeTruthy();
    expect(setter?.writesTo[0]?.key).toEqual("subject$");
  });

  it("chain of setters", () => {
    const project = new Project({
      useInMemoryFileSystem: true,
      skipAddingFilesFromTsConfig: true,
      compilerOptions: {
        target: ScriptTarget.ES2020,
        module: ModuleKind.CommonJS,
      },
    });

    const src = project.createSourceFile(
      "temp2.ts",
      `
      import { ReactiveFormsModule } from "@angular/forms";
      
      export class TestComp {
        @Input() set setter(value: boolean) {
          this.chainedSetter = value;
        }

        set chainedSetter(value: boolean) {
          this.subject$.next(value);
        }

        protected readonly subject$ = new BehaviorSubject(false);
      }
        `,
    );

    const cls = src.getClassOrThrow("TestComp");
    const props = extractClassProperties(cls as any);

    const setter = props.find((x) => x.name === "setter");
    expect(setter).toBeTruthy();
    expect(setter?.writesTo[0]?.key).toEqual("chainedSetter");

    const chainedSetter = props.find((x) => x.name === "chainedSetter");
    expect(chainedSetter).toBeTruthy();
    expect(chainedSetter?.writesTo[0]?.key).toEqual("subject$");
  });
});
