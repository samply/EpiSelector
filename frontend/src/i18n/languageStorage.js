// Only explicit choices persist here; the detector never caches.
import { STORAGE_KEY } from './i18nConfig';

export function readStoredLanguage() {
    try {
        return window.localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

export function storeLanguage(tag) {
    window.localStorage.setItem(STORAGE_KEY, tag);
}
