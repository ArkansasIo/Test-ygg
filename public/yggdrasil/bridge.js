(() => {
  const databaseName = 'yggdrasil-chronicles';
  let databasePromise;

  function openDatabase() {
    if (databasePromise) return databasePromise;
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('state');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return databasePromise;
  }

  async function readState(key) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = database.transaction('state', 'readonly').objectStore('state').get(key);
      request.onsuccess = () => resolve({ value: request.result ?? null });
      request.onerror = () => reject(request.error);
    });
  }

  async function writeState(key, value) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('state', 'readwrite');
      transaction.objectStore('state').put(value, key);
      transaction.oncomplete = () => resolve({ saved: true });
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  const noop = () => () => {};
  window.AuraSlice = {
    state: { get: readState, set: writeState },
    expose: noop,
    exposeAction: noop,
    registerInput: noop,
    registerScene: noop,
  };
})();
