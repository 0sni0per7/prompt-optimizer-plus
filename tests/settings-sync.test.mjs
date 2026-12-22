import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const managerHtml = await fs.readFile(path.join(root, "manager.html"), "utf8");
const rendererSource = await fs.readFile(path.join(root, "renderer.js"), "utf8");
const managerScript = managerHtml.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(managerScript, "manager.html should contain its settings controller");

const defaults = {
  protocol: "openai",
  baseUrl: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  style: "structured",
  hasApiKey: true,
  revision: 0,
  systemPrompts: {
    concise: "concise-v1",
    structured: "structured-v1",
    coding: "coding-v1",
  },
};

const updatedByDialog = {
  ...defaults,
  revision: 1,
  model: "dialog-model",
  style: "coding",
  systemPrompts: {
    concise: "concise-v2",
    structured: "structured-v2",
    coding: "coding-v2",
  },
};

const updatedByManager = {
  ...defaults,
  revision: 1,
  protocol: "anthropic",
  baseUrl: "https://api.anthropic.com",
  model: "manager-model",
  style: "concise",
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

async function flush() {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
}

class FakeBackend {
  constructor(initial) {
    this.settings = clone(initial);
    if (!Number.isInteger(this.settings.revision)) this.settings.revision = 0;
    this.listeners = new Map();
    this.calls = [];
  }

  on(event, listener) {
    const set = this.listeners.get(event) || new Set();
    set.add(listener);
    this.listeners.set(event, set);
    return () => set.delete(listener);
  }

  emit(event, payload) {
    for (const listener of this.listeners.get(event) || []) listener(clone(payload));
  }

  emitExternalSettings(next) {
    this.settings = clone(next);
    this.emit("settings-changed", this.settings);
  }

  async call(method, payload = {}) {
    this.calls.push({ method, payload: clone(payload) });
    if (method === "getSettings") return clone(this.settings);
    if (method === "saveSettings") {
      if (
        Number.isInteger(payload.expectedRevision) &&
        payload.expectedRevision !== this.settings.revision
      ) {
        throw new Error("设置已在其他面板更新，请重新载入后再保存");
      }
      const {
        apiKey: _discardedSecret,
        expectedRevision: _expectedRevision,
        ...nonSensitive
      } = payload;
      this.settings = {
        ...this.settings,
        ...clone(nonSensitive),
        hasApiKey: this.settings.hasApiKey,
        revision: this.settings.revision + 1,
      };
      this.emit("settings-changed", this.settings);
      return clone(this.settings);
    }
    if (method === "clearApiKey") {
      this.settings.hasApiKey = false;
      this.settings.revision += 1;
      this.emit("settings-changed", this.settings);
      return clone(this.settings);
    }
    if (method === "cancelOptimize" || method === "startOptimize") return { accepted: true };
    throw new Error(`Unexpected backend method: ${method}`);
  }
}

class FakeClassList {
  constructor() {
    this.values = new Set();
  }

  add(...names) {
    names.forEach((name) => this.values.add(name));
  }

  remove(...names) {
    names.forEach((name) => this.values.delete(name));
  }

  toggle(name, force) {
    const next = force === undefined ? !this.values.has(name) : !!force;
    if (next) this.values.add(name);
    else this.values.delete(name);
    return next;
  }

  contains(name) {
    return this.values.has(name);
  }
}

class FakeElement {
  constructor(tagName = "div") {
    this.tagName = tagName.toUpperCase();
    this.attributes = new Map();
    this.children = [];
    this.parentElement = null;
    this.dataset = {};
    this.style = {};
    this.hidden = false;
    this.disabled = false;
    this.inert = false;
    this.value = "";
    this.placeholder = "";
    this.textContent = "";
    this.className = "";
    this.classList = new FakeClassList();
    this.listeners = new Map();
    this.querySelectorMap = new Map();
    this.querySelectorAllMap = new Map();
    this._innerHTML = "";
  }

  get innerHTML() {
    return this._innerHTML;
  }

  set innerHTML(value) {
    this._innerHTML = String(value);
  }

  get isConnected() {
    let node = this;
    while (node) {
      if (node === documentElement) return true;
      node = node.parentElement;
    }
    return false;
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }

  hasAttribute(name) {
    return this.attributes.has(name);
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }

  appendChild(child) {
    if (child.parentElement) child.remove();
    child.parentElement = this;
    this.children.push(child);
    return child;
  }

  insertBefore(child, before) {
    if (child.parentElement) child.remove();
    child.parentElement = this;
    const index = before ? this.children.indexOf(before) : -1;
    if (index >= 0) this.children.splice(index, 0, child);
    else this.children.push(child);
    return child;
  }

  append(...nodes) {
    for (const node of nodes) this.appendChild(node);
  }

  remove() {
    if (!this.parentElement) return;
    const index = this.parentElement.children.indexOf(this);
    if (index >= 0) this.parentElement.children.splice(index, 1);
    this.parentElement = null;
  }

  addEventListener(type, listener) {
    const set = this.listeners.get(type) || new Set();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type, event = {}) {
    const payload = {
      type,
      target: this,
      currentTarget: this,
      preventDefault() {},
      stopPropagation() {},
      ...event,
    };
    for (const listener of this.listeners.get(type) || []) listener(payload);
  }

  querySelector(selector) {
    if (!this.querySelectorMap.has(selector)) this.querySelectorMap.set(selector, new FakeElement("input"));
    return this.querySelectorMap.get(selector);
  }

  querySelectorAll(selector) {
    if (selector === "[data-cpo-reset]" && !this.querySelectorAllMap.has(selector)) {
      this.querySelectorAllMap.set(
        selector,
        ["concise", "structured", "coding"].map((name) => {
          const button = new FakeElement("button");
          button.setAttribute("data-cpo-reset", name);
          return button;
        }),
      );
    }
    return this.querySelectorAllMap.get(selector) || [];
  }

  closest() {
    return null;
  }

  matches() {
    return false;
  }

  contains(node) {
    let current = node;
    while (current) {
      if (current === this) return true;
      current = current.parentElement;
    }
    return false;
  }

  focus() {}

  getBoundingClientRect() {
    return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 };
  }
}

const documentElement = new FakeElement("html");

async function loadManager(initial, providedBackend = null) {
  const ids = [
    "protocol",
    "baseUrl",
    "model",
    "style",
    "apiKey",
    "keyState",
    "promptConcise",
    "promptStructured",
    "promptCoding",
    "save",
    "clearKey",
    "status",
  ];
  const elements = Object.fromEntries(ids.map((id) => [id, new FakeElement()]));
  const backend = providedBackend || new FakeBackend(initial);
  const themeListeners = [];
  const windowListeners = new Map();
  const windowObject = {
    codexPlusManager: {
      backend,
      theme: async () => "dark",
      onTheme(listener) {
        themeListeners.push(listener);
      },
    },
    addEventListener(type, listener) {
      const set = windowListeners.get(type) || new Set();
      set.add(listener);
      windowListeners.set(type, set);
    },
  };
  const documentObject = {
    body: new FakeElement("body"),
    getElementById(id) {
      return elements[id] || null;
    },
    addEventListener() {},
  };
  vm.runInNewContext(
    managerScript,
    {
      window: windowObject,
      document: documentObject,
      Promise,
      String,
      Error,
      console,
    },
    { filename: "manager.html" },
  );
  await flush();
  return {
    backend,
    elements,
    themeListeners,
    dispatchWindowEvent(type) {
      for (const listener of windowListeners.get(type) || []) listener({ type });
    },
  };
}

async function loadRenderer(initial, providedBackend = null) {
  const backend = providedBackend || new FakeBackend(initial);
  let extensionCallback = null;
  const documentObject = {
    documentElement,
    createElement(tag) {
      return new FakeElement(tag);
    },
    getElementById() {
      return null;
    },
    querySelector() {
      return null;
    },
    querySelectorAll(selector) {
      const matches = [];
      const walk = (node) => {
        for (const child of node.children) {
          if (
            String(selector).includes("panel") &&
            [...child.attributes.keys()].some((name) => name.includes("-panel-"))
          ) {
            matches.push(child);
          }
          walk(child);
        }
      };
      walk(documentElement);
      return matches;
    },
    addEventListener() {},
    removeEventListener() {},
  };
  const windowObject = {
    document: documentObject,
    innerHeight: 1104,
    innerWidth: 2048,
    location: { href: "app://-/index.html" },
    addEventListener() {},
    removeEventListener() {},
    setTimeout() {
      return 1;
    },
    clearTimeout() {},
    setInterval() {
      return 1;
    },
    clearInterval() {},
    requestAnimationFrame() {
      return 1;
    },
    cancelAnimationFrame() {},
    crypto: globalThis.crypto,
    console: { log() {}, info() {}, warn() {}, error() {} },
  };
  class FakeMutationObserver {
    observe() {}
    disconnect() {}
  }
  const sandbox = {
    window: windowObject,
    document: documentObject,
    navigator: { userAgent: "test" },
    location: windowObject.location,
    HTMLElement: FakeElement,
    Element: FakeElement,
    Node: FakeElement,
    MutationObserver: FakeMutationObserver,
    getComputedStyle() {
      return { display: "block", visibility: "visible", opacity: "1", position: "static" };
    },
    URL,
    URLSearchParams,
    AbortController,
    DOMException,
    Uint8Array,
    Promise,
    console: windowObject.console,
    codexPlus: {
      extension(callback) {
        extensionCallback = callback;
      },
    },
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(rendererSource, sandbox, { filename: "renderer.js" });
  assert.equal(typeof extensionCallback, "function");
  extensionCallback({
    backend,
    effect(callback) {
      const cleanup = callback();
      return cleanup;
    },
    toast() {},
  });
  await flush();
  return {
    backend,
    api: windowObject.__codexPlusPromptOptimize,
    documentElement,
  };
}

function findSettingsPanel() {
  return documentElement.children.find(
    (node) =>
      node.getAttribute("role") === "dialog" ||
      node.innerHTML.includes("Prompt Optimize 设置"),
  );
}

test("Codex++ manager reflects a saved dialog change immediately", async () => {
  const { backend, elements } = await loadManager(defaults);
  assert.equal(elements.model.value, "gpt-4o-mini");

  backend.emitExternalSettings(updatedByDialog);
  await flush();

  assert.equal(elements.model.value, "dialog-model");
  assert.equal(elements.style.value, "coding");
  assert.equal(elements.promptConcise.value, "concise-v2");
});

test("dialog settings cache reflects a saved Codex++ manager change immediately", async () => {
  const { backend, api } = await loadRenderer(defaults);
  assert.equal(api.getSettings().model, "gpt-4o-mini");

  backend.emitExternalSettings(updatedByManager);
  await flush();

  assert.equal(api.getSettings().protocol, "anthropic");
  assert.equal(api.getSettings().model, "manager-model");
});

test("an open dialog receives a manager save without being reopened", async () => {
  const { backend, api } = await loadRenderer(defaults);
  await api.openSettings();
  const panel = findSettingsPanel();
  assert.equal(panel.querySelector('[data-cpo="model"]').value, "gpt-4o-mini");

  backend.emitExternalSettings(updatedByManager);
  await flush();

  assert.equal(panel.querySelector('[data-cpo="model"]').value, "manager-model");
  assert.equal(panel.querySelector('[data-cpo="protocol"]').value, "anthropic");
});

test("manager preserves local unsaved edits while updating its known revision", async () => {
  const { backend, elements } = await loadManager(defaults);
  elements.model.value = "unsaved-manager-model";
  elements.model.dispatch("input");

  backend.emitExternalSettings(updatedByDialog);
  await flush();

  assert.equal(elements.model.value, "unsaved-manager-model");
  assert.match(elements.status.textContent, /未保存|更新/);
});

test("dialog preserves local unsaved edits and reloads latest settings when reopened", async () => {
  const { backend, api } = await loadRenderer(defaults);
  await api.openSettings();
  const panel = findSettingsPanel();
  const modelInput = panel.querySelector('[data-cpo="model"]');
  modelInput.value = "unsaved-dialog-model";
  modelInput.dispatch("input");

  backend.emitExternalSettings(updatedByManager);
  await flush();

  assert.equal(panel.querySelector('[data-cpo="model"]').value, "unsaved-dialog-model");
  panel.querySelector('[data-cpo-action="close"]').dispatch("click");
  await api.openSettings();
  const reopened = findSettingsPanel();
  assert.notEqual(reopened, panel);
  assert.equal(reopened.querySelector('[data-cpo="model"]').value, "manager-model");
});

test("saving in the Codex++ manager updates an already-open dialog", async () => {
  const backend = new FakeBackend(defaults);
  const renderer = await loadRenderer(defaults, backend);
  const manager = await loadManager(defaults, backend);
  await renderer.api.openSettings();
  const panel = findSettingsPanel();

  manager.elements.model.value = "manager-live-model";
  manager.elements.model.dispatch("input");
  manager.elements.save.dispatch("click");
  await flush();

  assert.equal(panel.querySelector('[data-cpo="model"]').value, "manager-live-model");
  assert.equal(backend.settings.revision, 1);
});

test("resetting a prompt in the dialog and saving updates the manager immediately", async () => {
  const backend = new FakeBackend(defaults);
  const renderer = await loadRenderer(defaults, backend);
  const manager = await loadManager(defaults, backend);
  await renderer.api.openSettings();
  const panel = findSettingsPanel();

  panel.querySelectorAll("[data-cpo-reset]")[0].dispatch("click");
  panel.querySelector('[data-cpo-action="save"]').dispatch("click");
  await flush();

  assert.match(manager.elements.promptConcise.value, /prompt editor/i);
  assert.equal(backend.settings.systemPrompts.concise, manager.elements.promptConcise.value);
  assert.equal(backend.settings.revision, 1);
});

test("a stale manager save is rejected without overwriting the dialog change", async () => {
  const backend = new FakeBackend(defaults);
  const renderer = await loadRenderer(defaults, backend);
  const manager = await loadManager(defaults, backend);
  await renderer.api.openSettings();
  const panel = findSettingsPanel();

  manager.elements.model.value = "unsaved-stale-manager";
  manager.elements.model.dispatch("input");
  panel.querySelector('[data-cpo="model"]').value = "winning-dialog-model";
  panel.querySelector('[data-cpo="model"]').dispatch("input");
  panel.querySelector('[data-cpo-action="save"]').dispatch("click");
  await flush();

  manager.elements.save.dispatch("click");
  await flush();

  assert.equal(backend.settings.model, "winning-dialog-model");
  assert.equal(backend.settings.revision, 1);
  assert.equal(manager.elements.model.value, "unsaved-stale-manager");
  assert.match(manager.elements.status.textContent, /其他面板更新/);
});

test("manager refreshes clean fields when shown again even if an event was missed", async () => {
  const { backend, elements, dispatchWindowEvent } = await loadManager(defaults);
  backend.settings = clone(updatedByDialog);

  dispatchWindowEvent("focus");
  await flush();

  assert.equal(elements.model.value, "dialog-model");
  assert.equal(elements.promptStructured.value, "structured-v2");
});

test("manager protocol changes migrate untouched default endpoint and model like the dialog", async () => {
  const { elements } = await loadManager(defaults);

  elements.protocol.value = "anthropic";
  elements.protocol.dispatch("change");

  assert.equal(elements.baseUrl.value, "https://api.anthropic.com");
  assert.equal(elements.model.value, "claude-haiku-4-5-20251001");
});
