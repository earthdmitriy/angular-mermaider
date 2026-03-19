import { filterTemplateNodes } from "./filterTemplateNodes.js";
import {
  PropertyInfo,
  PropertyReference,
  TemplatePropertyInfo,
} from "./types.js";

export enum NodeType {
  Input = "Input",
  Output = "Output",
  Injected = "Injected",
  Imported = "Imported",
  TemplateRead = "TemplateRead",
  TemplateWrite = "TemplateWrite",
  Processing = "Processing",
  // virtual node to represent user input in the graph
  UserInput = "UserInput",
  Unknown = "Unknown",
}
export enum NodeGroup {
  Source = "Source",
  Processing = "Processing",
  Consumer = "Consumer",
}

export type NodeName = `${NodeGroup}_${string}`;

export type OmniNode = {
  key: string;
  nodeKey: `${NodeGroup}_${string}`;
  nodeName: string;
  type: NodeType;
  group: NodeGroup;
  withUserInput: boolean;
  isMutable: boolean;
  isBypass: boolean;
  isReactive: boolean;
  projectionOf: PropertyReference[];
  writesTo: PropertyReference[];
  count: number;
};

const stripProp = (prop: string) => {
  const dotIndex = prop.indexOf(".");
  if (dotIndex === -1) return prop.replace("()", "");
  return prop.substring(0, dotIndex).replace("()", "");
};

const getPropertyType = (node: PropertyInfo): NodeType => {
  if (node.isInput) return NodeType.Input;
  if (node.isOutput) return NodeType.Output;
  if (node.isInjected) return NodeType.Injected;
  if (node.isImported) return NodeType.Imported;

  return NodeType.Processing;
};

const classPropToOmniNode = (
  prop: PropertyInfo,
  group: NodeGroup,
): OmniNode => ({
  key: stripProp(prop.name),
  nodeKey: `${group}_${stripProp(prop.name)}`,
  nodeName: prop.name,
  type: getPropertyType(prop),
  group,
  withUserInput: prop.isForm,
  isBypass: false,
  isReactive: prop.isObservable || prop.isSignal,
  isMutable: !prop.isReadonly && !prop.isSetter,
  projectionOf: prop.projectionOf,
  writesTo: prop.writesTo,
  count: 1,
});

const templatePropToOmniNodes = (
  prop: TemplatePropertyInfo,
  group: NodeGroup,
): OmniNode[] => {
  if (group === NodeGroup.Source && prop.type === "read") return [];
  if (group === NodeGroup.Consumer && prop.type === "write") return [];

  return prop.propertyReferences.map(
    (propertyReference): OmniNode => ({
      key: propertyReference.key,
      // path, to show what exatly template peek
      nodeKey: `${group}_${propertyReference.path}`,
      nodeName: propertyReference.path,
      type:
        group === NodeGroup.Consumer
          ? NodeType.TemplateRead
          : NodeType.TemplateWrite,
      group,
      withUserInput: false,
      isBypass: false,
      isReactive: false,
      isMutable: false,
      projectionOf: prop.propertyReferences,
      writesTo: [],
      count: 1,
    }),
  );
};

export function combineProperties(
  classProperties: PropertyInfo[],
  templateProperties: TemplatePropertyInfo[],
) {
  const filteredTemplateProperties = filterTemplateNodes(
    templateProperties,
    classProperties,
  );

  const consumers = [
    ...classProperties
      .filter((x) => x.isOutput)
      .map((x) => classPropToOmniNode(x, NodeGroup.Consumer)),
    ...filteredTemplateProperties
      .filter((x) => x.type === "read" || x.type === "twoWayBinding")
      .flatMap((x) => templatePropToOmniNodes(x, NodeGroup.Consumer)),
  ].reduce(
    (acc, curr) => {
      if (acc[curr.nodeKey]) {
        acc[curr.nodeKey].count += 1;
      } else {
        acc[curr.nodeKey] = curr;
      }

      return acc;
    },
    {} as { [key in NodeName]: OmniNode },
  );

  const processing = [
    ...classProperties
      .filter(
        (x) => !x.isInjected && !x.isInput && !x.isOutput && !x.isImported,
      )
      .map((x) => classPropToOmniNode(x, NodeGroup.Processing)),
  ].reduce(
    (acc, curr) => {
      if (acc[curr.nodeKey]) {
        acc[curr.nodeKey].count += 1;
      } else {
        acc[curr.nodeKey] = curr;
      }
      return acc;
    },
    {} as { [key in NodeName]: OmniNode },
  );

  const sources = [
    ...classProperties
      .filter((x) => x.isInjected || x.isInput || x.isImported)
      .map((x) => classPropToOmniNode(x, NodeGroup.Source)),
    ...filteredTemplateProperties
      .filter((x) => x.type === "write" || x.type === "twoWayBinding")
      .flatMap((x) => templatePropToOmniNodes(x, NodeGroup.Source)),
  ].reduce(
    (acc, curr) => {
      const existing = acc[curr.nodeKey];
      if (existing) {
        acc[curr.nodeKey].count += 1;
      } else {
        acc[curr.nodeKey] = curr;
      }

      const consumerNodeName = `${NodeGroup.Consumer}_${curr.key}` as NodeName;
      const processingNodeName =
        `${NodeGroup.Processing}_${curr.key}` as NodeName;

      if (consumers[consumerNodeName] && !processing[processingNodeName]) {
        // it refer to input
        // adding bypass nodes for better mermaid composition
        processing[processingNodeName] = {
          key: curr.key,
          nodeKey: processingNodeName,
          nodeName: curr.nodeName,
          type: NodeType.Processing,
          group: NodeGroup.Processing,
          withUserInput: false,
          isBypass: true,
          isMutable: false,
          isReactive: false,
          projectionOf: [
            { key: curr.key, path: curr.key, argument: "", type: "value" },
          ],
          writesTo: [],
          count: 1,
        };
        curr.projectionOf.push({
          key: curr.key,
          path: curr.key,
          argument: "",
          type: "value",
        });
      }

      return acc;
    },
    {} as { [key in NodeName]: OmniNode },
  );

  const relations: [NodeName, NodeName][] = [
    ...Object.entries(sources).flatMap(([key, value]) => {
      const res: [NodeName, NodeName][] = value.writesTo
        .map((propInfo) => `${NodeGroup.Processing}_${propInfo.key}` as const)
        .filter((x) => processing[x])
        .map((processingKey) => [value.nodeKey, processingKey] as const);

      const processingKey = `${NodeGroup.Processing}_${value.key}` as const;
      if (processing[processingKey]) {
        res.push([value.nodeKey, processingKey]);
      }
      return res;
    }),
    ...Object.entries(processing).flatMap(([key, value]) =>
      value.projectionOf.flatMap((prop) => {
        const result: [NodeName, NodeName][] = [];

        const inputKey = `${NodeGroup.Source}_${prop.key}` as const;
        if (sources[inputKey]) {
          result.push([inputKey, value.nodeKey] as [NodeName, NodeName]);
        }

        const processingKey = `${NodeGroup.Processing}_${prop.key}` as const;
        // prevent self-reference
        if (processingKey !== value.nodeKey && processing[processingKey]) {
          result.push([processingKey, value.nodeKey] as [NodeName, NodeName]);
        }

        const consumerKey = `${NodeGroup.Consumer}_${prop.key}` as const;
        if (consumers[consumerKey]) {
          result.push([value.nodeKey, consumerKey] as [NodeName, NodeName]);
        }

        return result;
      }),
    ),
    ...Object.entries(consumers).flatMap(([key, value]) =>
      value.projectionOf.flatMap((prop) => {
        const processingKey = `${NodeGroup.Processing}_${prop.key}` as const;

        const processingNode = processing[processingKey];
        if (processingNode) {
          value.isReactive = processingNode.isReactive;

          return [[processingKey, value.nodeKey] as [NodeName, NodeName]];
        }

        return [];
      }),
    ),
  ];

  // Deduplicate relation pairs while preserving order of first appearance.
  // Use JSON.stringify on tuple to produce a stable key (tuple contains only strings).
  const uniqueRelations: [NodeName, NodeName][] = Array.from(
    new Set(relations.map((r) => JSON.stringify(r))),
  ).map((s) => JSON.parse(s) as [NodeName, NodeName]);

  return {
    sources,
    processing,
    consumers,
    relations: uniqueRelations,
    classProperties,
    templateProperties,
  };
}
