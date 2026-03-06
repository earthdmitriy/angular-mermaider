import { HtmlParser } from "@angular/compiler";
import { describe, expect, it } from "vitest";
import { analyzeTemplate } from "../src/mermaider/templateAnalyzer";

describe("debug: with-collapse class properties", () => {
  it("fail", () => {
    const templateContent = ` 
<div class="p-6">

  <div class="bg-white shadow rounded overflow-hidden">

    <div class="overflow-x-auto">
      <table
        class="min-w-full divide-y divide-gray-200"
        [class.loading]="stream.pending$ | async"
      >

        @if (stream.error$ | async; as error) {
          <tbody>

          </tbody>
        } @else {
          @if (stream.value$ | async; as value) {
            <tbody class="bg-white divide-y divide-gray-200">
              @for (client of value.data; track client.clientId) {
                @if (client.isExpanded()) {
                  <tr class="bg-gray-50">
                    <td colspan="4" class="px-6 py-4">
                      @if (
                        clientRequestFactory.get(client.clientId);
                        as clientDetails$
                      ) {
                        <app-stateful-block [stream]="clientDetails$">
                          @if (clientDetails$ | async; as clientDetails) {
                            <app-client-info
                              [displayData]="clientDetails"
                            ></app-client-info>
                          }
                        </app-stateful-block>
                      }
                    </td>
                  </tr>
                }
              }
            </tbody>
          }
        }
      </table>
    </div>
  </div>
</div>

                }`;
    const props = analyzeTemplate(templateContent || "");

    // Debug: also print raw parse tree rootNodes to inspect block shapes
    const parser = new HtmlParser();
    const parseResult = parser.parse(templateContent, "template.html", {
      tokenizeExpansionForms: true,
    });
    // eslint-disable-next-line no-console
    console.log("\nRaw parse rootNodes:");
    // eslint-disable-next-line no-console
    console.dir(parseResult.rootNodes, { depth: 6 });

    console.log(JSON.stringify(props, undefined, 2));
    expect(props).not.empty;

    expect(
      props.some((p) =>
        p.propertyReferences.some((x) => x.key === "clientRequestFactory"),
      ),
    ).toBe(true);
  });

  it("ok", () => {
    const templateContent = ` 
<div class="p-6">

  <div class="bg-white shadow rounded overflow-hidden">

    <div class="overflow-x-auto">
      <table
        class="min-w-full divide-y divide-gray-200"
        [class.loading]="stream.pending$ | async"
      >

        @if (stream.error$ | async; as error) {
          <tbody>
                      @if (
                        clientRequestFactory.get(client.clientId);
                        as clientDetails$
                      ) {
                        <app-stateful-block [stream]="clientDetails$">
                          @if (clientDetails$ | async; as clientDetails) {
                            <app-client-info
                              [displayData]="clientDetails"
                            ></app-client-info>
                          }
                        </app-stateful-block>
                      }
          </tbody>
        } @else {
          @if (stream.value$ | async; as value) {
            <tbody class="bg-white divide-y divide-gray-200">
              @for (client of value.data; track client.clientId) {
                @if (client.isExpanded()) {
                  <tr class="bg-gray-50">
                    <td colspan="4" class="px-6 py-4">

                    </td>
                  </tr>
                }
              }
            </tbody>
          }
        }
      </table>
    </div>
  </div>
</div>

                }`;
    const props = analyzeTemplate(templateContent || "");

    console.log(JSON.stringify(props, undefined, 2));
    expect(props).not.empty;

    expect(
      props.some((p) =>
        p.propertyReferences.some((x) => x.key === "clientRequestFactory"),
      ),
    ).toBe(true);
  });
});
