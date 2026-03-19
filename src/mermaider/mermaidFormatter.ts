import { combineProperties, NodeType, OmniNode } from "./combineProperties.js";

const colorMutable = "fill:#500";
// subject or writable signals
const colorReactiveMutable = "fill:#430";

const legend = `
graph LR
  Mutable["Mutable"]
  Reactive("Reactive")
  Reactive_writable("Reactive_writable")

      
  style Mutable fill:#500  
  style Reactive_writable$ fill:#430
`;

const pad = (pad: number) => " ".repeat(pad * 4);

const toNodeLabel = (lvl: number, node: OmniNode) => {
  // dot should be escaped in id
  const key = node.nodeKey.replace(".", ".");
  if (node.isBypass)
    return `${pad(lvl)}${key}@{ shape: f-circ, label: "Junction" }\n`;

  if (node.isReactive)
    return `${pad(lvl)}${key}("\n${pad(lvl + 1) + node.nodeName}${
      node.count > 1 ? "\n" + pad(lvl + 1) + "x" + node.count : ""
    }\n${pad(lvl)}")\n`;

  return `${pad(lvl)}${key}["\n${pad(lvl + 1) + node.nodeName}${
    node.count > 1 ? "\n" + pad(lvl + 1) + "x" + node.count : ""
  }\n${pad(lvl)}"]\n`;
};
const toSubgraphLabel = (lvl: number, name: string) =>
  `${pad(lvl)}subgraph ${name}\n`;
const toEndLabel = (lvl: number) => `${pad(lvl)}end\n`;
const toDirectionLabel = (lvl: number, direction: string) =>
  `${pad(lvl)}direction ${direction}\n`;
const toStyle = (lvl: number, name: string, style: string) =>
  `${pad(lvl)}style ${name} ${style}\n`;

const makeSubgraph = (
  level: number,
  name: string,
  content: () => string,
): string => {
  const contentStr = content();
  if (!contentStr.trim()) {
    return "";
  }

  let subgraphResult = "";

  subgraphResult += toSubgraphLabel(level, name);
  subgraphResult += contentStr;
  subgraphResult += toEndLabel(level);
  return subgraphResult;
};

const makeSubghaphFromArray = (
  level: number,
  name: string,
  content: OmniNode[],
): string => {
  if (!content.length) {
    return "";
  }
  return makeSubgraph(level, name, () => {
    let inner = "";
    inner += toDirectionLabel(level + 1, "LR");
    for (const node of Object.values(content)) {
      inner += toNodeLabel(level + 1, node);
    }
    return inner;
  });
};

export function toMermaidGraph(
  data: ReturnType<typeof combineProperties>,
): string {
  let result = "---\ntitle: Component dataflow\n---\ngraph LR\n";

  const sources = Object.values(data.sources);

  result += makeSubgraph(1, "Sources", () => {
    let subResult = "";

    subResult += makeSubghaphFromArray(
      2,
      "Injected",
      sources.filter((x) => x.type === NodeType.Injected),
    );
    subResult += makeSubghaphFromArray(
      2,
      "Imported",
      sources.filter((x) => x.type === NodeType.Imported),
    );
    subResult += makeSubghaphFromArray(
      2,
      "Inputs",
      sources.filter((x) => x.type === NodeType.Input),
    );
    subResult += makeSubghaphFromArray(
      2,
      "TemplateWrite",
      sources.filter((x) => x.type === NodeType.TemplateWrite),
    );

    return subResult;
  });

  const processing = Object.values(data.processing);

  result += makeSubgraph(1, "Processing", () => {
    let subResult = "";
    for (const node of processing) {
      subResult += toNodeLabel(2, node);
    }
    return subResult;
  });

  const consumers = Object.values(data.consumers);

  result += makeSubgraph(1, "Consumers", () => {
    let subResult = "";

    subResult += makeSubghaphFromArray(
      2,
      "Output",
      consumers.filter((x) => x.type === NodeType.Output),
    );
    subResult += makeSubghaphFromArray(
      2,
      "TemplateRead",
      consumers.filter((x) => x.type === NodeType.TemplateRead),
    );

    return subResult;
  });

  // invisible lines to improve aligning
  result += `${pad(1)}Sources ~~~ Processing\n`;
  result += `${pad(1)}Processing ~~~ Consumers\n`;
  for (const [from, to] of data.relations) {
    result += `${pad(1)}${from} --> ${to}\n`;
  }

  for (const node of [...sources, ...processing]) {
    if (node.isMutable) {
      result += toStyle(1, node.nodeKey, colorMutable);
    }
  }

  for (const node of processing) {
    // probably it's subject or signal populated with side effects
    if (node.isReactive && !node.projectionOf.length) {
      result += toStyle(1, node.nodeKey, colorReactiveMutable);
    }
  }

  return result;
}
