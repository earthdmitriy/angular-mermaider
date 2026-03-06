import { PropertyInfo, TemplatePropertyInfo } from "./types.js";

export function filterTemplateNodes(
  nodes: TemplatePropertyInfo[],
  properties: PropertyInfo[],
): TemplatePropertyInfo[] {
  // value.prop => value
  const getProp = (prop: string) => {
    const dotIndex = prop.indexOf(".");
    if (dotIndex === -1) return prop;
    return prop.substring(0, dotIndex);
  };

  const knownPropertyNames = new Set(
    properties
      .filter((p) => p.visibility === "public" || p.visibility === "protected")
      .map((prop) => prop.name),
  );
  return nodes
    .map((node) => ({
      ...node,
      propertyReferences:
        node.propertyReferences?.filter((p) =>
          knownPropertyNames.has(getProp(p.key)),
        ) || [],
    }))
    .filter((node) => node.propertyReferences.length > 0);
}
