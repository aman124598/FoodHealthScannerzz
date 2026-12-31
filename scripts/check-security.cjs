// Offline regression tests with fake credentials, no Gemini or real browser storage.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(file, mocks = {}, env = {}) {
  const source = fs.readFileSync('src/services/' + file + '.ts', 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  }).outputText;
  const out = {};
  new Function('exports', 'require', ...Object.keys(env), js)(
    out,
    (id) => mocks[id],
    ...Object.values(env),
  );
  return out;
}
function storage() {
  const items = new Map();
  return {
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => items.set(k, v),
    removeItem: (k) => items.delete(k),
    items,
  };
}

async function check() {
  let stored = null,
    legacy = 'old-key';
  const native = load('key', {
    'expo-secure-store': {
      getItemAsync: async () => stored,
      setItemAsync: async (k, v) => {
        stored = v;
      },
      deleteItemAsync: async () => {
        stored = null;
      },
    },
    './database': {
      getSetting: async () => legacy,
      saveSetting: async (k, v) => {
        legacy = v;
      },
    },
  });
  await Promise.all([native.readKey(), native.saveKey('new-key')]);
  assert.equal(stored, 'new-key');
  assert.equal(legacy, '');
  await native.saveKey('');
  assert.equal(await native.readKey(), '');

  const env = {
    window: { isSecureContext: false },
    localStorage: storage(),
    sessionStorage: storage(),
  };
  const web = load('key.web', {}, env);
  await assert.rejects(web.saveKey('dummy'));
  await assert.rejects(web.readKey());
  env.window.isSecureContext = true;
  await web.saveKey('dummy');
  assert.equal(env.localStorage.items.size, 0);
  assert.equal(await web.readKey(), 'dummy');
  await web.saveKey('replace', true);
  assert.equal(env.sessionStorage.items.size, 0);
  assert.equal(await web.readKey(), 'replace');
  await web.saveKey('');
  assert.equal(await web.readKey(), '');

  let requests = 0;
  const api = load(
    'geminiApi',
    { './key': { readKey: async () => 'dummy-test' } },
    {
      fetch: async (url, opts) => {
        requests++;
        assert.equal(
          new URL(url).origin,
          'https://generativelanguage.googleapis.com',
        );
        assert(!url.includes('dummy-test'));
        assert.equal(opts.headers['x-goog-api-key'], 'dummy-test');
        assert.equal(opts.redirect, 'error');
        assert.equal(opts.credentials, 'omit');
        return {
          ok: true,
          json: async () => ({
            candidates: [
              {
                content: {
                  parts: [
                    { thought: true, text: 'ignored' },
                    { text: '{"rating":4,"product_name":"Oats",' },
                    {
                      text: '"summary":"Oats","ingredients":[{"name":"Oats"}]}',
                    },
                  ],
                },
              },
            ],
          }),
        };
      },
    },
  );
  const abort = new AbortController();
  abort.abort();
  await assert.rejects(api.analyzeIngredients('jpeg', abort.signal));
  assert.equal(requests, 0);
  assert.equal((await api.analyzeIngredients('jpeg')).product_name, 'Oats');
  assert.throws(() => api.readStoredReport('{"rating":-1}'));
  const normalized = api.readStoredReport(
    '{"rating":4,"key_positives":[null,{}],"panels":[null]}',
  );
  assert.deepEqual(normalized.panels, []);
  assert.deepEqual(normalized.key_positives, []);
  const size = require('image-size');
  assert.equal(size('assets/foodhealth/icon.png').width, 1024);
  assert.equal(
    size(fs.readFileSync('assets/foodhealth/icon.png')).height,
    1024,
  );
  assert.equal(
    require('query-string').parse('q=Food%20Health').q,
    'Food Health',
  );
  console.log(
    'Storage, request handling, saved report and dependency adapter checks passed',
  );
}
check().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
