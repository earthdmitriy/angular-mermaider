import { ParseTreeResult } from "@angular/compiler";
import { ClassDeclaration } from "ts-morph";

export type PropertyReference = {
  // property
  key: string;
  // property.param
  path: string;
  type: "value" | "function" | "setter";

  // getThing($event) => $event
  argument: string;
};

export type TemplatePropertyInfo = {
  propertyReferences: PropertyReference[];
  path: string;
  type: "read" | "write" | "twoWayBinding";
  nodeType: string;
};

export type TemplateNode = ParseTreeResult["rootNodes"][0];

export type PropertyInfo = {
  name: string;
  type: string;
  visibility: "public" | "protected" | "private";
  isReadonly: boolean;

  isInput: boolean;
  isOutput: boolean;

  isInjected: boolean;
  isImported: boolean;

  isSignal: boolean;
  isObservable: boolean;
  isSetter: boolean;

  isForm: boolean;
  // For properties that are assigned from other properties, e.g. via
  // this.someProp = this.otherProp
  // client$ = this.clientId$.pipe(switchMap(id => fetchClient(id));
  // clientSettings$ = this.clientId$.pipe(switchMap(id => fetchClientSettings(id));
  // clientWithSettings$ = combineLatest([this.client$,this.clientSettings])
  projectionOf: PropertyReference[];
  // for setters writing into mutable props or subjects
  writesTo: PropertyReference[];
};

export type InputInfo = {
  type: string;
  name: string;
  required: boolean;
  isSignal: boolean;
};

export type OutputInfo = {
  type: string;
  name: string;
  isSignal: boolean;
};

export type FormInfo = {
  type: string;
  name: string;
  initialization: "new" | "FormBuilder" | "unknown";
};

export type ChainNode = {
  type: string;
  name: string;
  sources: string[];
};

export type InjectedPropertyInfo = {
  type: string;
  name: string;
};

// Exported helper type to allow template extraction to accept a class declaration
export type TSClassDeclaration = ClassDeclaration;
