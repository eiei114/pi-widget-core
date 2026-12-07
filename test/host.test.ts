import assert from "node:assert/strict";
import test from "node:test";
import * as hostApi from "../src/host.ts";
import * as protocolApi from "../src/protocol.ts";

test("host lane re-exports are the same function instances as the protocol lane", (t) => {
  t.after(() => {
    hostApi.clearProviderEntries();
    hostApi.clearHostPresent();
  });

  assert.equal(hostApi.publishProviderEntry, protocolApi.publishProviderEntry);
  assert.equal(hostApi.removeProviderEntry, protocolApi.removeProviderEntry);
  assert.equal(hostApi.clearProviderEntries, protocolApi.clearProviderEntries);
  assert.equal(hostApi.listProviderEntries, protocolApi.listProviderEntries);
  assert.equal(hostApi.isHostPresent, protocolApi.isHostPresent);
  assert.equal(hostApi.subscribeToHostPresence, protocolApi.subscribeToHostPresence);
  assert.equal(hostApi.getWidgetHostRegistry, protocolApi.getWidgetHostRegistry);

  hostApi.markHostPresent();
  assert.equal(hostApi.isHostPresent(), true);
  hostApi.clearHostPresent();
  assert.equal(hostApi.isHostPresent(), false);

  hostApi.publishProviderEntry({
    providerId: "lane-provider",
    available: true,
    lines: ["hello"],
    updatedAt: "2026-06-15T12:00:00.000Z",
  });
  assert.deepEqual(hostApi.listProviderEntries(), [
    {
      providerId: "lane-provider",
      available: true,
      lines: ["hello"],
      updatedAt: "2026-06-15T12:00:00.000Z",
      priority: 0,
      tags: undefined,
      mode: undefined,
      ttlMs: undefined,
    },
  ]);
  assert.deepEqual(protocolApi.listProviderEntries(), hostApi.listProviderEntries());

  hostApi.clearProviderEntries();
  assert.deepEqual(hostApi.listProviderEntries(), []);
});

test("subscribeToProviderEntries notifies on publish and unsubscribe is idempotent", (t) => {
  t.after(() => {
    hostApi.clearProviderEntries();
    hostApi.clearHostPresent();
  });

  let notifications = 0;
  const unsubscribe = hostApi.subscribeToProviderEntries(() => {
    notifications += 1;
  });

  hostApi.publishProviderEntry({
    providerId: "notify-provider",
    available: true,
    lines: ["first"],
    updatedAt: "2026-06-15T12:00:00.000Z",
  });
  assert.equal(notifications, 1);

  unsubscribe();
  unsubscribe();

  hostApi.publishProviderEntry({
    providerId: "notify-provider",
    available: true,
    lines: ["second"],
    updatedAt: "2026-06-15T12:01:00.000Z",
  });
  assert.equal(notifications, 1);
});

test("subscribeToProviderEntries stays silent for no-op sets of the same normalized entry", (t) => {
  t.after(() => {
    hostApi.clearProviderEntries();
    hostApi.clearHostPresent();
  });

  let notifications = 0;
  const unsubscribe = hostApi.subscribeToProviderEntries(() => {
    notifications += 1;
  });
  t.after(unsubscribe);

  hostApi.publishProviderEntry({
    providerId: " refresh-provider ",
    available: true,
    lines: ["hello"],
    updatedAt: "2026-06-15T12:00:00.000Z",
    tags: ["music", " music "],
  });
  hostApi.publishProviderEntry({
    providerId: "refresh-provider",
    available: true,
    lines: ["hello"],
    updatedAt: "2026-06-15T12:00:00.000Z",
    tags: ["music"],
  });

  assert.equal(notifications, 1);
  assert.equal(hostApi.listProviderEntries()[0]?.providerId, "refresh-provider");
});

test("subscribeToHostPresence through the host lane fires only on real presence changes", (t) => {
  t.after(() => {
    hostApi.clearProviderEntries();
    hostApi.clearHostPresent();
  });

  const changes: boolean[] = [];
  const unsubscribe = hostApi.subscribeToHostPresence((active) => {
    changes.push(active);
  });
  t.after(unsubscribe);

  hostApi.markHostPresent();
  hostApi.markHostPresent();
  assert.deepEqual(changes, [true]);

  hostApi.clearHostPresent();
  hostApi.clearHostPresent();
  assert.deepEqual(changes, [true, false]);
});
