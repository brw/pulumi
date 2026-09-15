import { afterEach, beforeEach, expect, it, jest, spyOn } from "bun:test";

import { pMemoizeClear } from "p-memoize";

import { fetchRelays, fetchRelaysUncached } from "./relay-hosts";

const firehoseRow = (host: string) => html`
  <tr>
    <td><a>${host}</a></td>
    <td><i aria-label="Firehose (CBOR)"></i></td>
  </tr>
`;

const jetstreamRow = (host: string) => html`
  <tr>
    <td><a>${host}</a></td>
    <td><i aria-label="Jetstream (JSON)"></i></td>
  </tr>
`;

const page = (rows: string[]) => html`
  <table id="results">
    <tbody>
      ${rows.join("")}
    </tbody>
  </table>
`;

beforeEach(() => {
  pMemoizeClear(fetchRelays);
});

afterEach(() => {
  jest.restoreAllMocks();
});

it("returns sorted list of firehose relays", async () => {
  spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(page([firehoseRow("b.example"), firehoseRow("a.example")])),
  );
  expect(fetchRelaysUncached()).resolves.toEqual(["https://a.example", "https://b.example"]);
});

it("excludes non-firehose relays", async () => {
  spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(page([firehoseRow("d.example"), jetstreamRow("c.example")])),
  );
  expect(fetchRelaysUncached()).resolves.toEqual(["https://d.example"]);
});

it("throws on http error", async () => {
  spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(null, { status: 503 }));
  expect(fetchRelays()).rejects.toThrow(/Pulsar: 503/);
});

it("memoizes results", async () => {
  spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(page([firehoseRow("f.example"), firehoseRow("e.example")])),
  );
  await Promise.allSettled([fetchRelays(), fetchRelays(), fetchRelays()]);
  expect(globalThis.fetch).toHaveBeenCalledTimes(1);
});

it("doesn't memorize for uncached variant", async () => {
  spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(page([firehoseRow("f.example"), firehoseRow("e.example")])),
  );
  await Promise.allSettled([fetchRelays(), fetchRelaysUncached(), fetchRelaysUncached()]);
  expect(globalThis.fetch).toHaveBeenCalledTimes(3);
});

it("handles no found elements", async () => {
  spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(page([])));
  expect(fetchRelaysUncached()).resolves.toEqual([]);

  spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(null));
  expect(fetchRelaysUncached()).resolves.toEqual([]);
});

it("discards whitespace", async () => {
  spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(page([firehoseRow("a.example"), firehoseRow(" b.example ")])),
  );
  expect(fetchRelaysUncached()).resolves.toEqual(["https://a.example", "https://b.example"]);
});
