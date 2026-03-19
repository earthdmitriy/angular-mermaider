export const legend =
  `\n## Legend\n` +
  "```mermaid\n" +
  `
graph TB
  Common["Common"]
  Reactive("Reactive")
  Reactive_writable("Reactive writable")
  Mutable["Mutable"]

  style Mutable fill:#500  
  style Reactive_writable fill:#430
` +
  "```\n";
