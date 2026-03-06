clients-filter-form

```mermaid
---
title: Component dataflow
---
graph LR
    subgraph Sources
        subgraph Injected
        direction LR
            Source_fb["
                fb
            "]
        end
    end
    subgraph Processing
        Processing_filters["
            filters
        "]
    end
    subgraph Consumers
        subgraph Output
        direction LR
            Consumer_formValue$["
                formValue$
            "]
        end
        subgraph TemplateRead
        direction LR
            Consumer_filters["
                filters
            "]
        end
    end
    Sources ~~~ Processing
    Processing ~~~ Consumers
    Source_fb --> Processing_filters
    Processing_filters --> Consumer_formValue$
    Processing_filters --> Consumer_filters

```


```json
{
  "sources": {
    "Source_fb": {
      "key": "fb",
      "nodeKey": "Source_fb",
      "nodeName": "fb",
      "type": "Injected",
      "group": "Source",
      "withUserInput": false,
      "isBypass": false,
      "projectionOf": [],
      "count": 1
    }
  },
  "processing": {
    "Processing_filters": {
      "key": "filters",
      "nodeKey": "Processing_filters",
      "nodeName": "filters",
      "type": "Processing",
      "group": "Processing",
      "withUserInput": false,
      "isBypass": false,
      "projectionOf": [
        {
          "key": "fb",
          "path": "fb",
          "type": "value",
          "argument": ""
        }
      ],
      "count": 1
    }
  },
  "consumers": {
    "Consumer_formValue$": {
      "key": "formValue$",
      "nodeKey": "Consumer_formValue$",
      "nodeName": "formValue$",
      "type": "Output",
      "group": "Consumer",
      "withUserInput": false,
      "isBypass": false,
      "projectionOf": [
        {
          "key": "filters",
          "path": "filters",
          "type": "value",
          "argument": ""
        }
      ],
      "count": 1
    },
    "Consumer_filters": {
      "key": "filters",
      "nodeKey": "Consumer_filters",
      "nodeName": "filters",
      "type": "TemplateRead",
      "group": "Consumer",
      "withUserInput": false,
      "isBypass": false,
      "projectionOf": [
        {
          "key": "filters",
          "path": "filters",
          "type": "value",
          "argument": ""
        }
      ],
      "count": 1
    }
  },
  "relations": [
    [
      "Source_fb",
      "Processing_filters"
    ],
    [
      "Processing_filters",
      "Consumer_formValue$"
    ],
    [
      "Processing_filters",
      "Consumer_filters"
    ]
  ],
  "classProperties": [
    {
      "name": "fb",
      "type": "NonNullableFormBuilder",
      "visibility": "private",
      "readonly": true,
      "isInput": false,
      "isOutput": false,
      "isInjected": true,
      "isSignal": false,
      "isObservable": false,
      "isForm": false,
      "projectionOf": []
    },
    {
      "name": "filters",
      "type": "any",
      "visibility": "public",
      "readonly": true,
      "isInput": false,
      "isOutput": false,
      "isInjected": false,
      "isSignal": false,
      "isObservable": false,
      "isForm": false,
      "projectionOf": [
        {
          "key": "fb",
          "path": "fb",
          "type": "value",
          "argument": ""
        }
      ]
    },
    {
      "name": "formValue$",
      "type": "any",
      "visibility": "public",
      "readonly": true,
      "isInput": false,
      "isOutput": true,
      "isInjected": false,
      "isSignal": false,
      "isObservable": false,
      "isForm": false,
      "projectionOf": [
        {
          "key": "filters",
          "path": "filters",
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
          "key": "filters",
          "path": "filters",
          "type": "value",
          "argument": ""
        }
      ],
      "path": " > form > [formGroup]=\"filters\"",
      "type": "read",
      "noteType": "attribute binding"
    }
  ]
}```