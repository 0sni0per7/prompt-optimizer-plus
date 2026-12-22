import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import createBackend, { normalizeBaseUrl, normalizeSettings, publicSettings, redactError } from "./main.mjs";

const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "secure-prompt-optimize-"));
const events = [];
const context = {
  dataDir: tempRoot,
  emit: (name, payload) => events.push({ name, payload }),
};

try {
  const backend = createBackend(context);
  const initial = await backend.getSettings();
  assert.equal(initial.hasApiKey, false);

  const dummySecret = "fixture-only-not-a-real-api-key-1234567890";
  let dpapiSkipped = false;
  try {
    const saved = await backend.saveSettings({
      protocol: "openai",
      baseUrl: "https://api.openai.com/v1",
      apiKey: dummySecret,
      model: "gpt-4o-mini",
      style: "structured",
      systemPrompts: {},
    });
    assert.equal(saved.hasApiKey, true);
    assert.equal("apiKey" in saved, false);

    const storePath = path.join(tempRoot, "settings-v1.dpapi");
    const rawStore = await fs.readFile(storePath, "utf8");
    assert.equal(rawStore.includes(dummySecret), false);
    assert.equal(rawStore.includes("api.openai.com"), false);
    assert.equal(rawStore.includes("windows-dpapi-current-user"), true);

    const reloadedBackend = createBackend(context);
    const reloaded = await reloadedBackend.getSettings();
    assert.equal(reloaded.hasApiKey, true);
    assert.equal(reloaded.baseUrl, "https://api.openai.com/v1");

    const preserved = await reloadedBackend.saveSettings({
      protocol: "openai",
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini-2024-07-18",
      style: "coding",
      systemPrompts: {},
    });
    assert.equal(preserved.hasApiKey, true);
    assert.equal(preserved.model, "gpt-4o-mini-2024-07-18");

    const cleared = await reloadedBackend.clearApiKey();
    assert.equal(cleared.hasApiKey, false);
    const rawAfterClear = await fs.readFile(storePath, "utf8");
    assert.equal(rawAfterClear.includes(dummySecret), false);
  } catch (error) {
    if (!/Windows DPAPI.*不可用|解析到了私有或保留地址/.test(String(error?.message || error))) throw error;
    dpapiSkipped = true;
  }

  assert.throws(() => normalizeBaseUrl("http://api.openai.com/v1"), /HTTPS/);
  assert.throws(() => normalizeBaseUrl("https://127.0.0.1/v1"), /本机|私有/);
  assert.throws(() => normalizeBaseUrl("https://localhost/v1"), /本机|私有/);
  assert.throws(() => normalizeBaseUrl("https://user:pass@api.openai.com/v1"), /用户名|密码/);
  assert.throws(
    () => normalizeSettings({
      protocol: "openai",
      baseUrl: "https://api.openai.com/v1",
      apiKey: "fixture\r\nInjected: value",
      model: "gpt-4o-mini",
      style: "structured",
      systemPrompts: {},
    }),
    /非法字符/,
  );
  const normalized = normalizeSettings({
    protocol: "openai",
    baseUrl: "https://api.openai.com/v1",
    apiKey: "fixture-public-settings-value",
    model: "gpt-4o-mini",
    style: "structured",
    systemPrompts: {},
  });
  assert.equal("apiKey" in publicSettings(normalized), false);
  const redacted = redactError(
    "Authorization: Bearer fixture-public-settings-value prompt=secret prompt body",
    "fixture-public-settings-value",
    "secret prompt body",
  );
  assert.equal(redacted.includes("fixture-public-settings-value"), false);
  assert.equal(redacted.includes("secret prompt body"), false);

  console.log(dpapiSkipped ? "security-test: ok (host-only DPAPI/DNS check skipped by current sandbox)" : "security-test: ok");
} finally {
  await fs.rm(tempRoot, { recursive: true, force: true });
}
