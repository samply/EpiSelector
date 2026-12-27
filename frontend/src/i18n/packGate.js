// Jest-only (check:i18n, prebuild); keep it out of app imports, it pulls in react-dom/server.
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { REQUIRED_NAMESPACES, validatePack } from './packValidation';

export const REFERENCE_TAG = 'de';

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;
const INTERPOLATION = /\{\{\s*-?\s*([^,}\s]+)[^}]*\}\}/g;
const NESTING = /\$t\(\s*([^,)\s]+)/g;
const NAMESPACED_KEY = new RegExp(`^(${REQUIRED_NAMESPACES.join('|')}):[A-Za-z0-9_.]+$`);

function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function flattenResource(node, prefix, out, errors, namespace) {
    if (typeof node === 'string') {
        out.set(prefix, node);
        return out;
    }
    if (Array.isArray(node) || isPlainObject(node)) {
        const entries = Array.isArray(node) ? node.map((value, index) => [String(index), value]) : Object.entries(node);
        if (entries.length === 0) {
            errors.push(`${namespace}:${prefix || '<root>'} is an empty ${Array.isArray(node) ? 'array' : 'object'}`);
        }
        for (const [key, value] of entries) {
            flattenResource(value, prefix ? `${prefix}.${key}` : key, out, errors, namespace);
        }
        return out;
    }
    errors.push(`${namespace}:${prefix} must be a string, got ${node === null ? 'null' : typeof node}`);
    return out;
}

function placeholders(value, pattern) {
    return [...value.matchAll(pattern)].map((match) => match[1]);
}

function groupByPluralBase(leaves) {
    const groups = new Map();
    for (const [path, value] of leaves) {
        const match = PLURAL_SUFFIX.exec(path);
        const base = match ? path.slice(0, -match[0].length) : path;
        if (!groups.has(base)) {
            groups.set(base, { variants: new Map() });
        }
        groups.get(base).variants.set(match ? match[1] : null, value);
    }
    return groups;
}

function variableSet(group, pattern) {
    const names = new Set();
    for (const value of group.variants.values()) {
        placeholders(value, pattern).forEach((name) => names.add(name));
    }
    return [...names].sort();
}

function requiredPluralCategories(tag) {
    try {
        return new Intl.PluralRules(tag).resolvedOptions().pluralCategories;
    } catch {
        return ['one', 'other'];
    }
}

function flattenNamespaces(pack, errors) {
    const result = {};
    for (const namespace of REQUIRED_NAMESPACES) {
        const resource = pack?.namespaces?.[namespace];
        result[namespace] = isPlainObject(resource)
            ? groupByPluralBase(flattenResource(resource, '', new Map(), errors, namespace))
            : new Map();
    }
    return result;
}

function knownKeyNames(groupsByNamespace) {
    const names = new Set();
    for (const [namespace, groups] of Object.entries(groupsByNamespace)) {
        for (const [base, group] of groups) {
            for (const variant of group.variants.keys()) {
                const path = variant ? `${base}_${variant}` : base;
                if (path.includes('.')) {
                    names.add(path);
                }
                names.add(`${namespace}:${path}`);
            }
        }
    }
    return names;
}

function checkValues(tag, groupsByNamespace, keyNames, errors) {
    const categories = requiredPluralCategories(tag);
    for (const [namespace, groups] of Object.entries(groupsByNamespace)) {
        for (const [base, group] of groups) {
            const plural = !group.variants.has(null);
            if (plural) {
                const present = [...group.variants.keys()];
                const missing = categories.filter((category) => !present.includes(category));
                const extra = present.filter((category) => !categories.includes(category) && category !== 'zero');
                if (missing.length > 0) {
                    errors.push(`${namespace}:${base} lacks plural forms [${missing.join(', ')}] required for "${tag}"`);
                }
                if (extra.length > 0) {
                    errors.push(`${namespace}:${base} has plural forms [${extra.join(', ')}] that "${tag}" never selects`);
                }
            } else if (group.variants.size > 1) {
                errors.push(`${namespace}:${base} mixes a plain value with plural variants`);
            }
            for (const [variant, value] of group.variants) {
                const path = `${namespace}:${variant ? `${base}_${variant}` : base}`;
                if (value.trim() === '') {
                    errors.push(`${path} is empty`);
                } else if (keyNames.has(value.trim()) || NAMESPACED_KEY.test(value.trim())) {
                    errors.push(`${path} leaks a translation key as its text: "${value}"`);
                }
            }
        }
    }
}

function compareKeys(reference, candidate, tag, errors) {
    for (const namespace of REQUIRED_NAMESPACES) {
        const referenceGroups = reference[namespace];
        const candidateGroups = candidate[namespace];
        for (const [base, referenceGroup] of referenceGroups) {
            const candidateGroup = candidateGroups.get(base);
            if (!candidateGroup) {
                errors.push(`${namespace}:${base} is missing in "${tag}"`);
                continue;
            }
            const referencePlural = !referenceGroup.variants.has(null);
            const candidatePlural = !candidateGroup.variants.has(null);
            if (referencePlural !== candidatePlural) {
                errors.push(`${namespace}:${base} is ${referencePlural ? '' : 'not '}pluralized in "${REFERENCE_TAG}" but ${candidatePlural ? '' : 'not '}in "${tag}"`);
            }
            for (const [label, pattern] of [['interpolation variables', INTERPOLATION], ['nested keys', NESTING]]) {
                const expected = variableSet(referenceGroup, pattern);
                const actual = variableSet(candidateGroup, pattern);
                if (expected.join('|') !== actual.join('|')) {
                    errors.push(`${namespace}:${base} ${label} differ: "${REFERENCE_TAG}" [${expected.join(', ')}], "${tag}" [${actual.join(', ')}]`);
                }
            }
        }
        for (const base of candidateGroups.keys()) {
            if (!referenceGroups.has(base)) {
                errors.push(`${namespace}:${base} exists in "${tag}" but not in "${REFERENCE_TAG}"`);
            }
        }
    }
}

export function flattenSections(node, prefix = [], out = [], errors = []) {
    const path = prefix.join('.');
    if (node === null || node === undefined || React.isValidElement(node)) {
        out.push({ path, node: node ?? null });
    } else if (isPlainObject(node)) {
        for (const key of Object.keys(node)) {
            flattenSections(node[key], [...prefix, key], out, errors);
        }
    } else {
        errors.push(`section ${path || '<root>'} must be a React element, null or an object of sections, got ${typeof node}`);
    }
    return out;
}

// Element tags, nesting and link targets only; prose is free to differ between languages.
export function markupFingerprint(element) {
    if (element === null) {
        return [];
    }
    const view = renderToStaticMarkup(element);
    const events = [];
    const tagPattern = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^"'>])*)(\/?)>/g;
    const hrefPattern = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/;
    let match;
    while ((match = tagPattern.exec(view)) !== null) {
        const [, closing, rawTag, rawAttributes, selfClosing] = match;
        const tag = rawTag.toLowerCase();
        if (tag === 'a' && !closing) {
            const href = hrefPattern.exec(rawAttributes);
            events.push(`a:${href ? (href[1] ?? href[2]) : '<missing href>'}`);
        } else {
            events.push(`${closing ? '/' : ''}${tag}${selfClosing ? '/self' : ''}`);
        }
    }
    return events;
}

function compareSections(reference, candidate, tag, errors) {
    const referenceLeaves = flattenSections(reference?.sections ?? {}, [], [], []);
    const candidateLeaves = flattenSections(candidate?.sections ?? {}, [], [], errors);
    const candidateByPath = new Map(candidateLeaves.map(({ path, node }) => [path, node]));
    const referencePaths = new Set(referenceLeaves.map(({ path }) => path));
    for (const { path, node } of referenceLeaves) {
        if (!candidateByPath.has(path)) {
            errors.push(`section ${path} is missing in "${tag}"`);
            continue;
        }
        let expected;
        let actual;
        try {
            expected = markupFingerprint(node);
            actual = markupFingerprint(candidateByPath.get(path));
        } catch (error) {
            errors.push(`section ${path} failed to render in "${tag}": ${error.message}`);
            continue;
        }
        const firstDifference = expected.findIndex((event, index) => event !== actual[index]);
        if (firstDifference !== -1 || expected.length !== actual.length) {
            const index = firstDifference === -1 ? Math.min(expected.length, actual.length) : firstDifference;
            errors.push(`section ${path} markup differs at element ${index}: "${REFERENCE_TAG}" ${expected[index] ?? '<end>'}, "${tag}" ${actual[index] ?? '<end>'}`);
        }
    }
    for (const { path } of candidateLeaves) {
        if (!referencePaths.has(path)) {
            errors.push(`section ${path} exists in "${tag}" but not in "${REFERENCE_TAG}"`);
        }
    }
}

export function checkPack(reference, candidate, { folder } = {}) {
    const errors = [...validatePack(candidate, { folder }).errors];
    const tag = candidate?.tag ?? folder ?? '<unknown>';
    const referenceGroups = flattenNamespaces(reference, []);
    const candidateGroups = flattenNamespaces(candidate, errors);
    const keyNames = new Set([...knownKeyNames(referenceGroups), ...knownKeyNames(candidateGroups)]);
    checkValues(tag, candidateGroups, keyNames, errors);
    if (candidate !== reference) {
        compareKeys(referenceGroups, candidateGroups, tag, errors);
        compareSections(reference, candidate, tag, errors);
    } else {
        flattenSections(candidate?.sections ?? {}, [], [], errors);
    }
    return errors;
}
