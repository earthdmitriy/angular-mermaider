clients-filter-form

```mermaid
---
title: Component dataflow
---
graph LR
    subgraph Sources
        subgraph Injected
            direction LR
            Source_injected["
                injected
            "]
            Source_mutableInjected["
                mutableInjected
            "]
        end
        subgraph Imported
            direction LR
            Source_imported["
                imported
            "]
        end
        subgraph Inputs
            direction LR
            Source_input("
                input
            ")
            Source_setter["
                setter
            "]
        end
        subgraph TemplateWrite
            direction LR
            Source_subject$.next["
                subject$.next
            "]
            Source_mutable["
                mutable
            "]
        end
    end
    subgraph Processing
        Processing_projection$("
            projection$
        ")
        Processing_mutable["
            mutable
        "]
        Processing_constant["
            constant
        "]
        Processing_importWithNew["
            importWithNew
        "]
        Processing_subject$("
            subject$
        ")
        Processing_input@{ shape: f-circ, label: "Junction" }
        Processing_imported@{ shape: f-circ, label: "Junction" }
    end
    subgraph Consumers
        subgraph Output
            direction LR
            Consumer_output$("
                output$
            ")
        end
        subgraph TemplateRead
            direction LR
            Consumer_projection$("
                projection$
            ")
            Consumer_imported["
                imported
            "]
            Consumer_importWithNew["
                importWithNew
            "]
            Consumer_constant["
                constant
            "]
            Consumer_subject$("
                subject$
            ")
            Consumer_input["
                input
            "]
        end
    end
    Sources ~~~ Processing
    Processing ~~~ Consumers
    Source_input --> Processing_input
    Source_imported --> Processing_imported
    Source_setter --> Processing_subject$
    Source_subject$.next --> Processing_subject$
    Source_mutable --> Processing_mutable
    Source_injected --> Processing_projection$
    Processing_input --> Consumer_input
    Processing_imported --> Consumer_imported
    Processing_projection$ --> Consumer_output$
    Processing_projection$ --> Consumer_projection$
    Processing_importWithNew --> Consumer_importWithNew
    Processing_constant --> Consumer_constant
    Processing_subject$ --> Consumer_subject$
    style Source_mutableInjected fill:#500
    style Processing_mutable fill:#500
    style Processing_subject$ fill:#430

```


```json
{
  "sources": {
    "Source_injected": {
      "key": "injected",
      "nodeKey": "Source_injected",
      "nodeName": "injected",
      "type": "Injected",
      "group": "Source",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [],
      "writesTo": [],
      "count": 1
    },
    "Source_mutableInjected": {
      "key": "mutableInjected",
      "nodeKey": "Source_mutableInjected",
      "nodeName": "mutableInjected",
      "type": "Injected",
      "group": "Source",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": true,
      "projectionOf": [],
      "writesTo": [],
      "count": 1
    },
    "Source_input": {
      "key": "input",
      "nodeKey": "Source_input",
      "nodeName": "input",
      "type": "Input",
      "group": "Source",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": true,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "input",
          "path": "input",
          "argument": "",
          "type": "value"
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Source_imported": {
      "key": "imported",
      "nodeKey": "Source_imported",
      "nodeName": "imported",
      "type": "Imported",
      "group": "Source",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "imported",
          "path": "imported",
          "argument": "",
          "type": "value"
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Source_setter": {
      "key": "setter",
      "nodeKey": "Source_setter",
      "nodeName": "setter",
      "type": "Input",
      "group": "Source",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [],
      "writesTo": [
        {
          "key": "subject$",
          "path": "subject$",
          "type": "value",
          "argument": ""
        }
      ],
      "count": 1
    },
    "Source_subject$.next": {
      "key": "subject$",
      "nodeKey": "Source_subject$.next",
      "nodeName": "subject$.next",
      "type": "TemplateWrite",
      "group": "Source",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "subject$",
          "path": "subject$.next",
          "type": "function",
          "argument": "$event"
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Source_mutable": {
      "key": "mutable",
      "nodeKey": "Source_mutable",
      "nodeName": "mutable",
      "type": "TemplateWrite",
      "group": "Source",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "mutable",
          "path": "mutable",
          "type": "value",
          "argument": ""
        }
      ],
      "writesTo": [],
      "count": 1
    }
  },
  "processing": {
    "Processing_projection$": {
      "key": "projection$",
      "nodeKey": "Processing_projection$",
      "nodeName": "projection$",
      "type": "Processing",
      "group": "Processing",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": true,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "injected",
          "path": "injected",
          "type": "value",
          "argument": ""
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Processing_mutable": {
      "key": "mutable",
      "nodeKey": "Processing_mutable",
      "nodeName": "mutable",
      "type": "Processing",
      "group": "Processing",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": true,
      "projectionOf": [],
      "writesTo": [],
      "count": 1
    },
    "Processing_constant": {
      "key": "constant",
      "nodeKey": "Processing_constant",
      "nodeName": "constant",
      "type": "Processing",
      "group": "Processing",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [],
      "writesTo": [],
      "count": 1
    },
    "Processing_importWithNew": {
      "key": "importWithNew",
      "nodeKey": "Processing_importWithNew",
      "nodeName": "importWithNew",
      "type": "Processing",
      "group": "Processing",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [],
      "writesTo": [],
      "count": 1
    },
    "Processing_subject$": {
      "key": "subject$",
      "nodeKey": "Processing_subject$",
      "nodeName": "subject$",
      "type": "Processing",
      "group": "Processing",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": true,
      "isMutable": false,
      "projectionOf": [],
      "writesTo": [],
      "count": 1
    },
    "Processing_input": {
      "key": "input",
      "nodeKey": "Processing_input",
      "nodeName": "input",
      "type": "Processing",
      "group": "Processing",
      "withUserInput": false,
      "isBypass": true,
      "isMutable": false,
      "isReactive": false,
      "projectionOf": [
        {
          "key": "input",
          "path": "input",
          "argument": "",
          "type": "value"
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Processing_imported": {
      "key": "imported",
      "nodeKey": "Processing_imported",
      "nodeName": "imported",
      "type": "Processing",
      "group": "Processing",
      "withUserInput": false,
      "isBypass": true,
      "isMutable": false,
      "isReactive": false,
      "projectionOf": [
        {
          "key": "imported",
          "path": "imported",
          "argument": "",
          "type": "value"
        }
      ],
      "writesTo": [],
      "count": 1
    }
  },
  "consumers": {
    "Consumer_output$": {
      "key": "output$",
      "nodeKey": "Consumer_output$",
      "nodeName": "output$",
      "type": "Output",
      "group": "Consumer",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": true,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "projection$",
          "path": "projection$",
          "type": "value",
          "argument": ""
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Consumer_projection$": {
      "key": "projection$",
      "nodeKey": "Consumer_projection$",
      "nodeName": "projection$",
      "type": "TemplateRead",
      "group": "Consumer",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": true,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "projection$",
          "path": "projection$",
          "type": "value",
          "argument": ""
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Consumer_imported": {
      "key": "imported",
      "nodeKey": "Consumer_imported",
      "nodeName": "imported",
      "type": "TemplateRead",
      "group": "Consumer",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "imported",
          "path": "imported",
          "type": "value",
          "argument": ""
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Consumer_importWithNew": {
      "key": "importWithNew",
      "nodeKey": "Consumer_importWithNew",
      "nodeName": "importWithNew",
      "type": "TemplateRead",
      "group": "Consumer",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "importWithNew",
          "path": "importWithNew",
          "type": "value",
          "argument": ""
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Consumer_constant": {
      "key": "constant",
      "nodeKey": "Consumer_constant",
      "nodeName": "constant",
      "type": "TemplateRead",
      "group": "Consumer",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "constant",
          "path": "constant",
          "type": "value",
          "argument": ""
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Consumer_subject$": {
      "key": "subject$",
      "nodeKey": "Consumer_subject$",
      "nodeName": "subject$",
      "type": "TemplateRead",
      "group": "Consumer",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": true,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "subject$",
          "path": "subject$",
          "type": "value",
          "argument": ""
        }
      ],
      "writesTo": [],
      "count": 1
    },
    "Consumer_input": {
      "key": "input",
      "nodeKey": "Consumer_input",
      "nodeName": "input",
      "type": "TemplateRead",
      "group": "Consumer",
      "withUserInput": false,
      "isBypass": false,
      "isReactive": false,
      "isMutable": false,
      "projectionOf": [
        {
          "key": "input",
          "path": "input",
          "type": "function",
          "argument": ""
        }
      ],
      "writesTo": [],
      "count": 1
    }
  },
  "relations": [
    [
      "Source_input",
      "Processing_input"
    ],
    [
      "Source_imported",
      "Processing_imported"
    ],
    [
      "Source_setter",
      "Processing_subject$"
    ],
    [
      "Source_subject$.next",
      "Processing_subject$"
    ],
    [
      "Source_mutable",
      "Processing_mutable"
    ],
    [
      "Source_injected",
      "Processing_projection$"
    ],
    [
      "Processing_input",
      "Consumer_input"
    ],
    [
      "Processing_imported",
      "Consumer_imported"
    ],
    [
      "Processing_projection$",
      "Consumer_output$"
    ],
    [
      "Processing_projection$",
      "Consumer_projection$"
    ],
    [
      "Processing_importWithNew",
      "Consumer_importWithNew"
    ],
    [
      "Processing_constant",
      "Consumer_constant"
    ],
    [
      "Processing_subject$",
      "Consumer_subject$"
    ]
  ],
  "classProperties": [
    {
      "name": "injected",
      "type": "SampleService",
      "visibility": "private",
      "isReadonly": true,
      "isInput": false,
      "isOutput": false,
      "isInjected": true,
      "isImported": false,
      "isSignal": false,
      "isObservable": false,
      "isSetter": false,
      "isForm": false,
      "projectionOf": [],
      "writesTo": []
    },
    {
      "name": "mutableInjected",
      "type": "SampleService",
      "visibility": "protected",
      "isReadonly": false,
      "isInput": false,
      "isOutput": false,
      "isInjected": true,
      "isImported": false,
      "isSignal": false,
      "isObservable": false,
      "isSetter": false,
      "isForm": false,
      "projectionOf": [],
      "writesTo": []
    },
    {
      "name": "input",
      "type": "InputSignal<string>",
      "visibility": "public",
      "isReadonly": true,
      "isInput": true,
      "isOutput": false,
      "isInjected": false,
      "isImported": false,
      "isSignal": true,
      "isObservable": false,
      "isSetter": false,
      "isForm": false,
      "projectionOf": [
        {
          "key": "input",
          "path": "input",
          "argument": "",
          "type": "value"
        }
      ],
      "writesTo": []
    },
    {
      "name": "projection$",
      "type": "Subject<boolean>",
      "visibility": "protected",
      "isReadonly": true,
      "isInput": false,
      "isOutput": false,
      "isInjected": false,
      "isImported": false,
      "isSignal": false,
      "isObservable": true,
      "isSetter": false,
      "isForm": false,
      "projectionOf": [
        {
          "key": "injected",
          "path": "injected",
          "type": "value",
          "argument": ""
        }
      ],
      "writesTo": []
    },
    {
      "name": "mutable",
      "type": "string",
      "visibility": "protected",
      "isReadonly": false,
      "isInput": false,
      "isOutput": false,
      "isInjected": false,
      "isImported": false,
      "isSignal": false,
      "isObservable": false,
      "isSetter": false,
      "isForm": false,
      "projectionOf": [],
      "writesTo": []
    },
    {
      "name": "constant",
      "type": "\"constant\"",
      "visibility": "protected",
      "isReadonly": true,
      "isInput": false,
      "isOutput": false,
      "isInjected": false,
      "isImported": false,
      "isSignal": false,
      "isObservable": false,
      "isSetter": false,
      "isForm": false,
      "projectionOf": [],
      "writesTo": []
    },
    {
      "name": "imported",
      "type": "ComponentDecorator",
      "visibility": "protected",
      "isReadonly": true,
      "isInput": false,
      "isOutput": false,
      "isInjected": false,
      "isImported": true,
      "isSignal": false,
      "isObservable": false,
      "isSetter": false,
      "isForm": false,
      "projectionOf": [
        {
          "key": "imported",
          "path": "imported",
          "argument": "",
          "type": "value"
        }
      ],
      "writesTo": []
    },
    {
      "name": "importWithNew",
      "type": "Component",
      "visibility": "protected",
      "isReadonly": true,
      "isInput": false,
      "isOutput": false,
      "isInjected": false,
      "isImported": false,
      "isSignal": false,
      "isObservable": false,
      "isSetter": false,
      "isForm": false,
      "projectionOf": [],
      "writesTo": []
    },
    {
      "name": "subject$",
      "type": "BehaviorSubject<boolean>",
      "visibility": "protected",
      "isReadonly": true,
      "isInput": false,
      "isOutput": false,
      "isInjected": false,
      "isImported": false,
      "isSignal": false,
      "isObservable": true,
      "isSetter": false,
      "isForm": false,
      "projectionOf": [],
      "writesTo": []
    },
    {
      "name": "output$",
      "type": "Observable<boolean>",
      "visibility": "public",
      "isReadonly": true,
      "isInput": false,
      "isOutput": true,
      "isInjected": false,
      "isImported": false,
      "isSignal": false,
      "isObservable": true,
      "isSetter": false,
      "isForm": false,
      "projectionOf": [
        {
          "key": "projection$",
          "path": "projection$",
          "type": "value",
          "argument": ""
        }
      ],
      "writesTo": []
    },
    {
      "name": "setter",
      "type": "boolean",
      "visibility": "public",
      "isReadonly": false,
      "isInput": true,
      "isOutput": false,
      "isInjected": false,
      "isImported": false,
      "isSignal": false,
      "isObservable": false,
      "isSetter": true,
      "isForm": false,
      "projectionOf": [],
      "writesTo": [
        {
          "key": "subject$",
          "path": "subject$",
          "type": "value",
          "argument": ""
        }
      ]
    }
  ],
  "templateProperties": [
    {
      "propertyReferences": [
        {
          "key": "projection$",
          "path": "projection$",
          "type": "value",
          "argument": ""
        }
      ],
      "path": " > form > [value]=\"projection$ | async\"",
      "type": "read",
      "nodeType": "attribute binding"
    },
    {
      "propertyReferences": [
        {
          "key": "imported",
          "path": "imported",
          "type": "value",
          "argument": ""
        }
      ],
      "path": "  >  {{ imported }} {{ importWithNew }} {{ constant }} {{ subject$ | async }} {{ input() }} ",
      "type": "read",
      "nodeType": "text interpolation"
    },
    {
      "propertyReferences": [
        {
          "key": "importWithNew",
          "path": "importWithNew",
          "type": "value",
          "argument": ""
        }
      ],
      "path": "  >  {{ imported }} {{ importWithNew }} {{ constant }} {{ subject$ | async }} {{ input() }} ",
      "type": "read",
      "nodeType": "text interpolation"
    },
    {
      "propertyReferences": [
        {
          "key": "constant",
          "path": "constant",
          "type": "value",
          "argument": ""
        }
      ],
      "path": "  >  {{ imported }} {{ importWithNew }} {{ constant }} {{ subject$ | async }} {{ input() }} ",
      "type": "read",
      "nodeType": "text interpolation"
    },
    {
      "propertyReferences": [
        {
          "key": "subject$",
          "path": "subject$",
          "type": "value",
          "argument": ""
        }
      ],
      "path": "  >  {{ imported }} {{ importWithNew }} {{ constant }} {{ subject$ | async }} {{ input() }} ",
      "type": "read",
      "nodeType": "text interpolation"
    },
    {
      "propertyReferences": [
        {
          "key": "input",
          "path": "input",
          "type": "function",
          "argument": ""
        }
      ],
      "path": "  >  {{ imported }} {{ importWithNew }} {{ constant }} {{ subject$ | async }} {{ input() }} ",
      "type": "read",
      "nodeType": "text interpolation"
    },
    {
      "propertyReferences": [
        {
          "key": "subject$",
          "path": "subject$.next",
          "type": "function",
          "argument": "$event"
        },
        {
          "key": "$event",
          "path": "$event",
          "type": "value",
          "argument": ""
        }
      ],
      "path": " > button > (click)=\"subject$.next($event)\"",
      "type": "write",
      "nodeType": "attribute binding"
    },
    {
      "propertyReferences": [
        {
          "key": "mutable",
          "path": "mutable",
          "type": "value",
          "argument": ""
        },
        {
          "key": "$event",
          "path": "$event",
          "type": "value",
          "argument": ""
        }
      ],
      "path": " > button > (click)=\"mutable = $event\"",
      "type": "write",
      "nodeType": "attribute binding"
    }
  ]
}```