#!/usr/bin/env node
// Keys looked up through computed strings must be declared in src/i18n/dynamicKeyFamilies.json.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'src');
const referenceDir = path.join(root, 'locales', 'de');
const families = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'dynamicKeyFamilies.json'), 'utf8'));
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

function flattenKeys(node, prefix, out) {
    if (typeof node !== 'object' || node === null || Array.isArray(node)) {
        out.add(prefix.replace(PLURAL_SUFFIX, ''));
        return out;
    }
    for (const [key, value] of Object.entries(node)) {
        flattenKeys(value, prefix ? `${prefix}.${key}` : key, out);
    }
    return out;
}

function sourceFiles(dir, out = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (full !== path.join(root, 'locales')) {
                sourceFiles(full, out);
            }
        } else if (/\.jsx?$/.test(entry.name) && !/\.test\.jsx?$/.test(entry.name)) {
            out.push(full);
        }
    }
    return out;
}

const literals = new Set();
// One pass per quote type so keys quoted inside template literals are found too.
const literalPatterns = [/'((?:\\.|[^'\\\n])*)'/g, /"((?:\\.|[^"\\\n])*)"/g, /`((?:\\.|[^`\\])*)`/g];
for (const file of sourceFiles(root)) {
    const source = fs.readFileSync(file, 'utf8');
    for (const pattern of literalPatterns) {
        for (const match of source.matchAll(pattern)) {
            literals.add(match[1]);
        }
    }
}

const familyPatterns = Object.keys(families).map((family) => ({
    family,
    pattern: new RegExp(`^${family.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`),
    used: false,
}));

const unused = [];
for (const file of fs.readdirSync(referenceDir).filter((name) => name.endsWith('.json')).sort()) {
    const namespace = path.basename(file, '.json');
    const keys = flattenKeys(JSON.parse(fs.readFileSync(path.join(referenceDir, file), 'utf8')), '', new Set());
    for (const key of keys) {
        const qualified = `${namespace}:${key}`;
        const declared = familyPatterns.filter(({ pattern }) => pattern.test(qualified));
        declared.forEach((entry) => { entry.used = true; });
        if (declared.length === 0 && !literals.has(qualified) && !literals.has(key)) {
            unused.push(qualified);
        }
    }
}

for (const key of unused) {
    console.warn(`warning: translation key ${key} looks unused`);
}
for (const { family } of familyPatterns.filter(({ used }) => !used)) {
    console.warn(`warning: dynamic key family ${family} matches no key`);
}
console.log(`${unused.length} possibly unused key(s); warnings only, the build is not affected.`);
