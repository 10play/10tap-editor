#!/usr/bin/env node
/**
 * Checks Package.swift as Swift Package Manager evaluates it. Needs Swift, so CI
 * runs it on macOS.
 *
 * - React Native looks the product up by package.json#swiftpmConfig.name.
 * - React Native asks library manifests to define RCT_NEW_ARCH_ENABLED for C and
 *   C++. Without the C++ one the app still builds, but TenTapKeyboard.mm compiles
 *   its old-architecture code.
 * - npm must publish the manifest.
 *
 * Usage: node scripts/check-swiftpm.js
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.resolve(__dirname, '..');

const run = (command, args) =>
  JSON.parse(execFileSync(command, args, { cwd: root, encoding: 'utf8' }));

const evaluateManifest = () => {
  // Keeps Swift's .build folder out of the repo.
  const scratchDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tentap-swiftpm-'));
  try {
    return run('swift', [
      'package',
      '--scratch-path',
      scratchDir,
      'dump-package',
    ]);
  } finally {
    fs.rmSync(scratchDir, { recursive: true, force: true });
  }
};

const main = () => {
  const errors = [];
  const { name, swiftpmConfig } = require(path.join(root, 'package.json'));
  const { products, targets } = evaluateManifest();

  const product = products.find((p) => p.name === swiftpmConfig.name);
  if (!product) errors.push(`no product is named "${swiftpmConfig.name}"`);

  for (const targetName of product?.targets ?? []) {
    const { settings } = targets.find((t) => t.name === targetName);
    for (const tool of ['c', 'cxx']) {
      const defined = settings.some(
        (s) =>
          s.tool === tool &&
          !s.condition &&
          s.kind.define?._0 === 'RCT_NEW_ARCH_ENABLED=1'
      );
      if (!defined) {
        errors.push(
          `${targetName}: ${tool}Settings must define RCT_NEW_ARCH_ENABLED=1`
        );
      }
    }
  }

  const packed = run('npm', [
    'pack',
    '--dry-run',
    '--json',
    '--ignore-scripts',
  ]);
  if (!JSON.stringify(packed).includes('"path":"Package.swift"')) {
    errors.push(`${name} does not publish Package.swift`);
  }

  if (errors.length > 0) {
    console.error('Package.swift check failed:');
    errors.forEach((error) => console.error(`  - ${error}`));
    process.exitCode = 1;
    return;
  }
  console.log(`Package.swift OK: product ${product.name}`);
};

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
