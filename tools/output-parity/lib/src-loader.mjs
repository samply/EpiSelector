// Imports frontend/src without a bundler: extensionless paths, JSON, and stubs for JSX/MUI modules the outputs never use.
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { frontendRequire } from './upload.mjs';

const STUBS = {
  sections: 'export const infoBoxSections = {}; export const mainpageSections = {};',
  mui: 'export const deDE = {}; export const enUS = {};',
};

// Bundler-style default import: module.exports.default for __esModule packages, else module.exports.
function packageInterop(file) {
  const loaded = frontendRequire(file);
  const names = Object.keys(loaded).filter((name) => name !== 'default' && name !== '__esModule' && /^[A-Za-z_$][\w$]*$/.test(name));
  return [
    `import { createRequire } from 'node:module';`,
    `const m = createRequire(${JSON.stringify(pathToFileURL(file).href)})(${JSON.stringify(file)});`,
    `export default (m && (m.__esModule || m[Symbol.toStringTag] === 'Module') && 'default' in m) ? m.default : m;`,
    names.length ? `export const { ${names.join(', ')} } = m;` : '',
  ].join('\n');
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (/^@mui\//.test(specifier)) return { url: 'parity-stub:mui', shortCircuit: true };
    const fromSrc = context.parentURL?.includes('/frontend/src/');
    if (fromSrc && specifier.startsWith('.')) {
      if (/(^|\/)sections$/.test(specifier)) return { url: 'parity-stub:sections', shortCircuit: true };
      const base = new URL(specifier, context.parentURL);
      for (const candidate of [base.href, `${base.href}.js`, `${base.href}/index.js`]) {
        const file = fileURLToPath(candidate);
        if (fs.existsSync(file) && fs.statSync(file).isFile()) return { url: candidate, shortCircuit: true };
      }
    }
    if (fromSrc && !specifier.startsWith('.') && !specifier.startsWith('node:')) {
      return { url: `parity-package:${frontendRequire.resolve(specifier)}`, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('parity-stub:')) {
      return { format: 'module', source: STUBS[url.slice('parity-stub:'.length)], shortCircuit: true };
    }
    if (url.startsWith('parity-package:')) {
      return { format: 'module', source: packageInterop(url.slice('parity-package:'.length)), shortCircuit: true };
    }
    if (url.endsWith('.json')) {
      return { format: 'json', source: fs.readFileSync(fileURLToPath(url), 'utf8'), shortCircuit: true };
    }
    if (url.includes('/frontend/src/') && url.endsWith('.js')) {
      return { format: 'module', source: fs.readFileSync(fileURLToPath(url), 'utf8'), shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});
