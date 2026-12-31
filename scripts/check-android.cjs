// Exercise the actual scanner component and native adapter contracts without a device.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const React = require('react');
const { create, act } = require('react-test-renderer');
global.IS_REACT_ACT_ENVIRONMENT = true;

function load(file, mocks = {}) {
  const { outputText } = ts.transpileModule(
    fs.readFileSync('src/' + file, 'utf8'),
    {
      fileName: file,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  );
  const exports = {};
  new Function('exports', 'require', outputText)(
    exports,
    (id) => mocks[id] ?? require(id),
  );
  return exports;
}

async function checkCamera() {
  let stateChange,
    permission = { granted: false, canAskAgain: true };
  let settings = 0,
    requests = 0,
    refreshes = 0,
    captures = 0,
    route,
    root;
  const store = load('services/imageStore.ts').imageStore;
  const refresh = async () => {
    refreshes++;
    return permission;
  };
  const picture = { uri: 'file:///label.jpg', width: 4032, height: 3024 };
  const Camera = load('app/camera.tsx', {
    'react-native': {
      ActivityIndicator: 'Spinner',
      Image: 'Image',
      View: 'View',
      Text: 'Text',
      TouchableOpacity: 'Button',
      StyleSheet: { create: (styles) => styles },
      Platform: { OS: 'android' },
      Linking: {
        openSettings: async () => {
          settings++;
        },
      },
      AppState: {
        addEventListener: (_, fn) => {
          stateChange = fn;
          return {
            remove() {
              stateChange = null;
            },
          };
        },
      },
    },
    'expo-router': { useRouter: () => ({ replace: (path) => (route = path) }) },
    'react-native-safe-area-context': {
      useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
    },
    'expo-camera': {
      CameraView: 'Camera',
      useCameraPermissions: () => [
        permission,
        async () => {
          requests++;
        },
        refresh,
      ],
    },
    'expo-image-picker': {
      launchImageLibraryAsync: async () => ({
        canceled: false,
        assets: [picture],
      }),
    },
    '@expo/vector-icons': { MaterialIcons: 'Icon' },
    '@/services/imageStore': { imageStore: store },
    '@/services/imageService': { discardSource: async () => {} },
  }).default;
  const view = () => React.createElement(Camera);
  await act(async () => {
    root = create(view(), {
      createNodeMock: (node) =>
        node.type === 'Camera'
          ? {
              takePictureAsync: async (opts) => {
                assert.equal(opts.base64, false);
                captures++;
                return picture;
              },
            }
          : null,
    });
  });
  const button = (label) =>
    root.root
      .findAllByType('Button')
      .find(
        (b) =>
          b.props.accessibilityLabel === label ||
          b.findAllByType('Text').some((t) => t.children.includes(label)),
      );
  const press = async (label) =>
    act(async () => {
      await button(label).props.onPress();
    });
  const camera = () => root.root.findByType('Camera');
  assert(!button('Take photo'));
  await press('Allow camera');
  assert.equal(requests, 1);
  permission = { granted: false, canAskAgain: false };
  await act(async () => root.update(view()));
  await press('Open settings');
  assert.equal(settings, 1);
  await act(async () => stateChange('background'));
  permission = { granted: true, canAskAgain: true };
  await act(async () => stateChange('active'));
  assert.equal(refreshes, 1);
  assert.equal(button('Take photo').props.disabled, true);
  await act(async () => camera().props.onCameraReady());
  assert.equal(button('Take photo').props.disabled, false);
  await press('Toggle torch');
  assert.equal(camera().props.enableTorch, true);
  await press('Flip');
  assert.equal(camera().props.facing, 'front');
  assert.equal(camera().props.enableTorch, false);
  await act(async () => camera().props.onMountError());
  await press('Try again');
  await act(async () => camera().props.onCameraReady());
  await press('Take photo');
  assert.equal(captures, 1);
  assert(button('Analyze photo'));
  await press('Retake');
  await act(async () => stateChange('background'));
  assert.equal(root.root.findAllByType('Camera').length, 0);
  permission = { granted: false, canAskAgain: false };
  await act(async () => stateChange('active'));
  assert(!button('Take photo'));
  await press('Gallery');
  await press('Analyze photo');
  assert.deepEqual(store.get(), picture);
  assert.equal(route, '/analyzing');
  await act(async () => root.unmount());
  assert.equal(stateChange, null);
}

async function checkCompression() {
  let calls = [],
    releases = 0,
    large = false;
  const deleted = [];
  const files = {
    cacheDirectory: 'file:///cache/',
    documentDirectory: 'file:///documents/',
    deleteAsync: async (uri) => deleted.push(uri),
    makeDirectoryAsync: async () => {},
    copyAsync: async () => {
      throw Error('Expired cache');
    },
    EncodingType: { Base64: 'base64' },
    writeAsStringAsync: async (_, value) => assert.equal(value, 'abcd'),
  };
  const service = load('services/imageService.ts', {
    'react-native': {
      Image: { getSize: async () => ({ width: 800, height: 600 }) },
    },
    'expo-file-system/legacy': files,
    'expo-image-manipulator': {
      SaveFormat: { JPEG: 'jpeg' },
      ImageManipulator: {
        manipulate(uri) {
          const call = { uri };
          calls.push(call);
          return {
            resize: (size) => (call.size = size),
            release: () => releases++,
            renderAsync: async () => ({
              release: () => releases++,
              saveAsync: async (opts) => {
                assert.equal(opts.format, 'jpeg');
                assert.equal(opts.base64, true);
                call.quality = opts.compress;
                return {
                  uri:
                    'file:///cache/ImageManipulator/' + calls.length + '.jpg',
                  width: 1600,
                  height: 1200,
                  base64:
                    large && opts.compress > 0.8 ? 'a'.repeat(1500000) : 'abcd',
                };
              },
            }),
          };
        },
      },
    },
  });
  await service.processImageForAnalysis('file:///small.jpg');
  assert.equal(calls[0].size, undefined);
  await service.processImageForAnalysis('file:///portrait.jpg', {
    width: 3024,
    height: 4032,
  });
  assert.deepEqual(calls[1].size, { height: 1600 });
  large = true;
  const final = await service.processImageForAnalysis('content://large', {
    width: 5000,
    height: 4000,
  });
  assert.deepEqual(calls[2].size, { width: 1600 });
  assert.deepEqual(calls[3].size, { width: 1280 });
  assert(calls[3].quality < calls[2].quality);
  assert.equal(releases, 8);
  assert.equal(deleted.length, 1);
  assert.equal(final.base64, 'abcd');
  const saved = await service.saveImageLocallyFromBase64(
    final.compressedUri,
    final.base64,
  );
  await service.deleteLocalImage('file:///gallery/photo.jpg');
  assert.equal(deleted.length, 1);
  await service.deleteLocalImage(saved);
  assert.equal(deleted[1], saved);
  await service.discardSource('file:///cache/Camera/../private.jpg');
  await service.discardSource('file:///cache/Camera/%2E%2E%2Fprivate.jpg');
  await service.discardSource('content://gallery/picture.jpg');
  await service.discardSource('file:///documents/scans/scan_1.jpg');
  assert.equal(deleted.length, 2);
  await service.discardSource('file:///cache/Camera/temp-45.jpg');
  assert.equal(deleted[2], 'file:///cache/Camera/temp-45.jpg');
}

async function checkMatching() {
  let codes = [{ type: 'ean13', data: '4006381333931' }];
  const { lookupBarcode } = load('services/lookup.android.ts', {
    'expo-camera': {
      scanFromURLAsync: async () => {
        if (!codes) throw Error();
        return codes;
      },
    },
    './matching': { readBarcode: () => 'fallback' },
  });
  assert.equal(await lookupBarcode('file:///image', ''), 'gtin:04006381333931');
  codes.push(codes[0]);
  assert.equal(await lookupBarcode('file:///image', ''), null);
  codes = null;
  assert.equal(await lookupBarcode('file:///image', ''), 'fallback');
}

async function checkSaveRetry() {
  let root,
    route,
    requests = 0,
    saves = 0,
    discarded = 0;
  const router = { replace: (r) => (route = r) };
  const store = load('services/imageStore.ts').imageStore;
  store.set('file:///camera.jpg');
  const Screen = load('app/analyzing.tsx', {
    'react-native': {
      ActivityIndicator: 'Spinner',
      Image: 'Image',
      ScrollView: 'ScrollView',
      Text: 'Text',
      TouchableOpacity: 'Button',
      View: 'View',
      StyleSheet: { create: (s) => s },
    },
    'expo-router': { useRouter: () => router },
    'react-native-safe-area-context': {
      useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
    },
    '@expo/vector-icons': { MaterialIcons: 'Icon' },
    '@/context/ThemeContext': { useTheme: () => ({ colors: {} }) },
    '@/services/imageStore': { imageStore: store },
    '@/services/imageService': {
      processImageForAnalysis: async () => ({
        base64: 'abcd',
        compressedUri: 'cache.jpg',
      }),
      saveImageLocallyFromBase64: async () => {
        if (++saves === 1) throw Error('Storage full');
        return 'saved.jpg';
      },
      discardPrepared: async () => {
        discarded++;
      },
      discardSource: async () => {},
    },
    '@/services/geminiApi': {
      GeminiApiError: class extends Error {},
      analyzeIngredients: async () => {
        requests++;
        return { product_name: 'Oats' };
      },
    },
    '@/services/matching': { photoKey: () => 'hash' },
    '@/services/lookup': { lookupBarcode: async () => null },
    '@/services/database': {
      findSaved: async () => null,
      saveScan: async () => 'saved',
    },
  }).default;
  await act(async () => {
    root = create(React.createElement(Screen));
  });
  const retry = root.root
    .findAllByType('Button')
    .find((b) =>
      b.findAllByType('Text').some((t) => t.children.includes('Retry saving')),
    );
  assert(retry);
  await act(async () => retry.props.onPress());
  assert.equal(route.params.id, 'saved');
  assert.equal(requests, 1);
  assert.equal(saves, 2);
  await act(async () => root.unmount());
  assert.equal(discarded, 1);
}

async function check() {
  const config = require('../app.json').expo;
  assert.equal(require('../eas.json').build.preview.android.buildType, 'apk');
  assert(
    config.android.blockedPermissions.includes(
      'android.permission.RECORD_AUDIO',
    ),
  );
  for (const file of [
    config.icon,
    config.android.adaptiveIcon.foregroundImage,
    config.android.adaptiveIcon.monochromeImage,
    config.plugins.find((p) => p[0] === 'expo-splash-screen')[1].image,
  ])
    assert(fs.existsSync(file));
  await checkCamera();
  await checkCompression();
  await checkMatching();
  await checkSaveRetry();
  console.log(
    'Simulated Android camera, permissions, image handling and barcode checks passed',
  );
}
check().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
