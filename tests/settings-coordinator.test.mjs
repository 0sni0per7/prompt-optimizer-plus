import assert from "node:assert/strict";
import test from "node:test";
import { createSettingsCoordinator } from "../backend/settings-coordinator.mjs";

function createHarness(initial) {
  let stored = JSON.parse(JSON.stringify(initial));
  const events = [];
  const writes = [];
  let failValidation = false;
  const coordinator = createSettingsCoordinator({
    async readSettings() {
      return JSON.parse(JSON.stringify(stored));
    },
    async writeSettings(next) {
      writes.push(JSON.parse(JSON.stringify(next)));
      stored = JSON.parse(JSON.stringify(next));
    },
    async validateBaseUrl(baseUrl) {
      if (failValidation) throw new Error("invalid base url");
      assert.equal(baseUrl, "https://api.openai.com/v1");
    },
    normalizeSettings(payload, existingApiKey) {
      return {
        protocol: payload.protocol,
        baseUrl: payload.baseUrl,
        apiKey: payload.apiKey || existingApiKey,
        model: payload.model,
        style: payload.style,
        systemPrompts: payload.systemPrompts,
      };
    },
    publicSettings(settings) {
      return {
        protocol: settings.protocol,
        baseUrl: settings.baseUrl,
        model: settings.model,
        style: settings.style,
        systemPrompts: settings.systemPrompts,
        hasApiKey: !!settings.apiKey,
        revision: settings.revision,
      };
    },
    emit(event, payload) {
      events.push({ event, payload: JSON.parse(JSON.stringify(payload)) });
    },
  });
  return {
    coordinator,
    events,
    writes,
    getStored: () => JSON.parse(JSON.stringify(stored)),
    setValidationFailure(value) {
      failValidation = value;
    },
  };
}

const initial = {
  protocol: "openai",
  baseUrl: "https://api.openai.com/v1",
  apiKey: "fixture-sensitive-value",
  model: "gpt-4o-mini",
  style: "structured",
  systemPrompts: { concise: "c", structured: "s", coding: "d" },
  revision: 0,
};

const payload = {
  protocol: "openai",
  baseUrl: "https://api.openai.com/v1",
  model: "dialog-model",
  style: "coding",
  systemPrompts: { concise: "c2", structured: "s2", coding: "d2" },
  expectedRevision: 0,
};

test("saving non-sensitive settings emits the shared public state only", async () => {
  const harness = createHarness(initial);
  const saved = await harness.coordinator.saveSettings(payload);

  assert.equal(saved.model, "dialog-model");
  assert.equal(saved.revision, 1);
  assert.equal("apiKey" in saved, false);
  assert.deepEqual(harness.events, [{ event: "settings-changed", payload: saved }]);
});

test("concurrent stale saves cannot overwrite the first successful save", async () => {
  const harness = createHarness(initial);
  const first = harness.coordinator.saveSettings(payload);
  const stale = harness.coordinator.saveSettings({
    ...payload,
    model: "stale-manager-model",
    expectedRevision: 0,
  });
  const results = await Promise.allSettled([first, stale]);

  assert.equal(results[0].status, "fulfilled");
  assert.equal(results[1].status, "rejected");
  assert.equal(results[1].reason.code, "SETTINGS_CONFLICT");
  assert.equal(harness.getStored().model, "dialog-model");
  assert.equal(harness.getStored().revision, 1);
  assert.equal(harness.writes.length, 1);
  assert.equal(harness.events.length, 1);
});

test("validation failure leaves persisted state and subscribers unchanged", async () => {
  const harness = createHarness(initial);
  harness.setValidationFailure(true);

  await assert.rejects(() => harness.coordinator.saveSettings(payload), /invalid base url/);

  assert.deepEqual(harness.getStored(), initial);
  assert.equal(harness.writes.length, 0);
  assert.equal(harness.events.length, 0);
});

test("clearing the secret emits only hasApiKey=false and increments revision", async () => {
  const harness = createHarness(initial);
  const result = await harness.coordinator.clearApiKey();

  assert.equal(result.hasApiKey, false);
  assert.equal(result.revision, 1);
  assert.equal("apiKey" in result, false);
  assert.equal(harness.getStored().revision, 1);
  assert.deepEqual(harness.events, [{ event: "settings-changed", payload: result }]);
});
