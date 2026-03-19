import { describe, expect, it } from "vitest";

import { analyzeTemplate } from "../src/mermaider/templateAnalyzer";

describe("analyzeTemplate", () => {
  it("extracts attribute binding function calls", () => {
    const tpl = `<button (click)="onClick(item.id)"></button>`;
    const res = analyzeTemplate(tpl);

    const found = res.some((entry) =>
      entry.propertyReferences.some(
        (r) =>
          r.path === "onClick" &&
          r.type === "function" &&
          r.argument === "item.id",
      ),
    );

    expect(found).toBe(true);
  });

  it("extracts attribute binding value with pipes", () => {
    const tpl = `<div [class.loading]="stream.pending$ | async"></div>`;
    const res = analyzeTemplate(tpl);

    const found = res.some((entry) =>
      entry.propertyReferences.some(
        (r) => r.path === "stream.pending$" && r.type === "value",
      ),
    );

    expect(found).toBe(true);
  });

  it("extracts text interpolation", () => {
    const tpl = `<div>{{ user.name }}</div>`;
    const res = analyzeTemplate(tpl);

    const found = res.some((entry) =>
      entry.propertyReferences.some(
        (r) => r.path === "user.name" && r.type === "value",
      ),
    );

    expect(found).toBe(true);
  });

  it("extracts function inside @if block (expansion form)", () => {
    const tpl = `@if (myService.get(id); as data) { <div></div> }`;
    const res = analyzeTemplate(tpl);

    const found = res.some((entry) =>
      entry.propertyReferences.some(
        (r) =>
          r.path === "myService.get" &&
          r.type === "function" &&
          r.argument === "id",
      ),
    );

    expect(found).toBe(true);
  });

  it("extracts function inside @else block", () => {
    const tpl = `
    @if (stream.error$ | async; as error) {
      <div></div> 
    } @else {
      @if ( clientRequestFactory.get(client.clientId) | async; as clientDetails$ ) {
        <div></div> 
      } 
    }`;
    const res = analyzeTemplate(tpl);

    const found = res.some((entry) =>
      entry.propertyReferences.some(
        (r) =>
          r.path === "clientRequestFactory.get" &&
          r.type === "function" &&
          r.argument === "client.clientId",
      ),
    );

    expect(found).toBe(true);
  });

  it("extracts function inside @else block in attribute", () => {
    const tpl = `@if (clientStore.error | async; as error) {
      <app-generic-error
        [showReload]="true"
        [text]="error"
        (reload)="clientStore.reload()"
      ></app-generic-error>
    } @else {
      <app-client-info
        [displayData]="clientStore.data | async"
      ></app-client-info>
    }`;
    const res = analyzeTemplate(tpl);

    const found = res.some((entry) =>
      entry.propertyReferences.some((r) => r.path === "clientStore.data"),
    );

    expect(found).toBe(true);
  });

  it("detects signal call inside interpolation", () => {
    const tpl = `{{ mySignal() }}`;
    const res = analyzeTemplate(tpl);

    expect(res).toEqual([
      {
        nodeType: "text interpolation",
        path: "  >  {{ mySignal() }} ",
        propertyReferences: [
          {
            argument: "",
            key: "mySignal",
            path: "mySignal",
            type: "function",
          },
        ],
        type: "read",
      },
    ]);
  });

  it("split refs with multiple interpolation", () => {
    const tpl = `{{ mySignal() }} {{ prop }}`;
    const res = analyzeTemplate(tpl);

    expect(res[0].propertyReferences.length).toBe(1);
    expect(res[0].propertyReferences[0].key).toBe("mySignal");
    expect(res[1].propertyReferences.length).toBe(1);
    expect(res[1].propertyReferences[0].key).toBe("prop");
  });

  it("extracts attribute binding with tuples", () => {
    const tpl = `<component [param]="[GTR.l, GTR['2s']"></component>`;
    const res = analyzeTemplate(tpl);

    expect(res).toEqual([
      {
        nodeType: "attribute binding",
        path: " > component > [param]=\"[GTR.l, GTR['2s']\"",
        propertyReferences: [
          {
            argument: "",
            key: "GTR",
            path: "GTR.l",
            type: "value",
          },
          {
            argument: "",
            key: "GTR",
            path: "GTR",
            type: "value",
          },
        ],
        type: "read",
      },
    ]);
  });
});
