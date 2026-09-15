import { JSDOM } from "jsdom";
import pMemoize from "p-memoize";

const PULSAR = "https://pulsar.feeds.blue";

export async function fetchRelaysUncached() {
  const res = await fetch(PULSAR);
  if (!res.ok) {
    throw Error(`Error on fetching data from Pulsar: ${res.status}`);
  }

  const root = new JSDOM(await res.text());
  const relays = root.window.document
    .querySelectorAll('#results > tbody > tr:has(i[aria-label~="Firehose"]) > td:first-child')
    .values()
    .map((e) => `https://${e.textContent.trim()}`)
    .toArray()
    .toSorted();

  return relays;
}

export const fetchRelays = pMemoize(fetchRelaysUncached);
