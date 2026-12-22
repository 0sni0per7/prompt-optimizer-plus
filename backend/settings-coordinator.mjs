function revisionOf(settings) {
  return Number.isInteger(settings?.revision) && settings.revision >= 0 ? settings.revision : 0;
}

function conflictError() {
  const error = new Error("设置已在其他面板更新，请重新载入后再保存");
  error.code = "SETTINGS_CONFLICT";
  return error;
}

export function createSettingsCoordinator({
  readSettings,
  writeSettings,
  validateBaseUrl,
  normalizeSettings,
  publicSettings,
  emit,
}) {
  let mutationQueue = Promise.resolve();

  function enqueueMutation(task) {
    const run = mutationQueue.then(task, task);
    mutationQueue = run.catch(() => {});
    return run;
  }

  function publish(settings) {
    const shared = publicSettings(settings);
    emit?.("settings-changed", shared);
    return shared;
  }

  return {
    async getSettings() {
      return publicSettings(await readSettings());
    },

    saveSettings(payload) {
      return enqueueMutation(async () => {
        const current = await readSettings();
        const expectedRevision = payload?.expectedRevision;
        if (
          Number.isInteger(expectedRevision) &&
          expectedRevision !== revisionOf(current)
        ) {
          throw conflictError();
        }
        const next = normalizeSettings(payload, current.apiKey);
        next.revision = revisionOf(current) + 1;
        await validateBaseUrl(next.baseUrl);
        await writeSettings(next);
        return publish(next);
      });
    },

    clearApiKey() {
      return enqueueMutation(async () => {
        const current = await readSettings();
        const next = {
          ...current,
          apiKey: "",
          revision: revisionOf(current) + 1,
        };
        await writeSettings(next);
        return publish(next);
      });
    },
  };
}
