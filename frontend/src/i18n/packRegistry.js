// Turns the injected require.context (see packContext.js) into the supported-language configuration.
import { validatePack } from './packValidation';

function folderOf(contextKey) {
    const match = /^\.\/([^/]+)\/locale\.js$/.exec(contextKey);
    return match ? match[1] : undefined;
}

export function buildRegistry(packContext) {
    const packs = [];
    if (packContext) {
        for (const key of packContext.keys()) {
            const folder = folderOf(key);
            let candidate;
            try {
                candidate = packContext(key).default;
            } catch (error) {
                packs.push({ valid: false, tag: undefined, folder, errors: [`importing the pack failed: ${error}`] });
                continue;
            }
            const result = validatePack(candidate, { folder });
            packs.push({ ...result, folder, pack: candidate });
        }
        packs.sort((left, right) => String(left.tag ?? left.folder).localeCompare(String(right.tag ?? right.folder)));
    }

    const enabledPacks = packs.filter((entry) => entry.valid).map((entry) => entry.pack);
    const resources = Object.fromEntries(enabledPacks.map((pack) => [pack.tag, pack.namespaces]));
    const supportedLngs = enabledPacks.map((pack) => pack.tag);
    return { packs, enabledPacks, resources, supportedLngs };
}
