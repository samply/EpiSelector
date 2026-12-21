// Structural pack validation: invalid or incomplete packs are disabled (German fallback stays intact).
export const REQUIRED_NAMESPACES = Object.freeze([
    'common',
    'workflow',
    'results',
    'export',
    'auth',
    'profile',
    'errors',
    'home',
    'help',
]);

const LANGUAGE_TAG_PATTERN = /^[a-z]{2,8}(-[a-z0-9]+)*$/;

function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validatePack(pack, { folder } = {}) {
    if (!isPlainObject(pack)) {
        return { valid: false, tag: undefined, errors: ['pack module must default-export an object'] };
    }

    const errors = [];
    const { tag, name, namespaces, sections, mui, highcharts, pdf } = pack;

    if (typeof tag !== 'string' || !LANGUAGE_TAG_PATTERN.test(tag)) {
        errors.push(`tag must be a lowercase BCP-47 language tag, got ${JSON.stringify(tag)}`);
    } else if (folder && folder !== tag) {
        errors.push(`tag "${tag}" must match its folder name "${folder}"`);
    }

    if (typeof name !== 'string' || name.trim() === '') {
        errors.push('name must be the language autonym shown in the switch, e.g. "Deutsch"');
    }

    if (!isPlainObject(namespaces)) {
        errors.push('namespaces must map namespace names to their JSON resources');
    } else {
        for (const namespace of REQUIRED_NAMESPACES) {
            if (!isPlainObject(namespaces[namespace])) {
                errors.push(`namespaces.${namespace} is missing or not an object`);
            }
        }
        for (const namespace of Object.keys(namespaces)) {
            if (!REQUIRED_NAMESPACES.includes(namespace)) {
                errors.push(`namespaces.${namespace} is outside the bounded set [${REQUIRED_NAMESPACES.join(', ')}]`);
            }
        }
    }

    if (!isPlainObject(sections)) {
        errors.push('sections must be an object of section-keyed React content modules (may be empty)');
    }

    if (!isPlainObject(mui) || !isPlainObject(mui.core) || !isPlainObject(mui.grid)) {
        errors.push('mui must provide { core, grid } locale objects');
    }

    if (!isPlainObject(highcharts) || !isPlainObject(highcharts.lang)) {
        errors.push('highcharts must provide { lang } options');
    }

    if (!isPlainObject(pdf) || typeof pdf.font !== 'string' || pdf.font.trim() === '') {
        errors.push('pdf must provide { font } naming a jsPDF font');
    }

    return { valid: errors.length === 0, tag, errors };
}
