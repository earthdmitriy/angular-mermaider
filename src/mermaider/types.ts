import { ParseTreeResult } from "@angular/compiler";
import { ClassDeclaration } from "ts-morph";

export type PropertyReference = {
  // property
  key: string;
  // property.param
  path: string;
  type: 'value' | 'function';

  // getThing($event) => $event
  argument: string;
}
 
export type TemplatePropertyInfo = {
  propertyReferences: PropertyReference[];
  path: string;
  type: "read" | "write" | "twoWayBinding";
  noteType: string;
};

export type TemplateNode = ParseTreeResult["rootNodes"][0];

export type PropertyInfo = {
  name: string;
  type: string;
  visibility: "public" | "protected" | "private";
  readonly: boolean;

  isInput: boolean;
  isOutput: boolean;

  isInjected: boolean;

  isSignal: boolean;
  isObservable: boolean;
  isForm: boolean;
  // For properties that are assigned from other properties, e.g. via
  // this.someProp = this.otherProp
  // client$ = this.clientId$.pipe(switchMap(id => fetchClient(id));
  // clientSettings$ = this.clientId$.pipe(switchMap(id => fetchClientSettings(id));
  // clientWithSettings$ = combineLatest([this.client$,this.clientSettings])
  projectionOf: PropertyReference[];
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

export type ComponentInputsOutputsResult = {
  component: string;
  file: string;

  properties: PropertyInfo[];

  templateProperties: TemplatePropertyInfo[];
};

// Exported helper type to allow template extraction to accept a class declaration
export type TSClassDeclaration = ClassDeclaration;
