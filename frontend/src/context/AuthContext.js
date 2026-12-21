import React, { createContext, useContext, useState, useEffect } from 'react';
import { API_BASE_URL } from '../apiBaseUrl';
import { backendErrorMessage, genericBackendError } from '../model/backendErrorMessages';
import { useTranslation } from 'react-i18next';
import { readStoredLanguage } from '../i18n/languageStorage';

const AuthContext = createContext();

const LANGUAGE_PREFERENCE_ENDPOINT = '/api/language-preference/';
const SUPPORTED_PREFERENCES = ['de', 'en'];

export const AuthProvider = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const { t, i18n } = useTranslation();

    // Prüfe beim App-Start ob ein Token vorhanden ist (nur wenn explizit angemeldet)
    useEffect(() => {
        // Für jetzt: Kein automatischer Login
        setLoading(false);
    }, []);

    // Helper function für API calls (ohne Token-Requirement)
    const apiCall = async (endpoint, options = {}) => {
        const token = localStorage.getItem('auth_token');
        const defaultHeaders = {
            'Content-Type': 'application/json',
        };

        // Token nur hinzufügen wenn vorhanden (optional)
        if (token) {
            defaultHeaders['Authorization'] = `Token ${token}`;
        }

        const config = {
            ...options,
            headers: {
                ...defaultHeaders,
                ...options.headers,
            },
        };

        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        return response;
    };

    // Registrierung (nur Benutzername + Passwort)
    const register = async (username, password) => {
        try {
            console.log('📝 Registrierungsversuch für:', username);

            const response = await fetch(`${API_BASE_URL}/api/register/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username,
                    password,
                }),
            });

            const data = await response.json();

            if (response.ok) {
                // Speichere Token und Benutzerdaten
                localStorage.setItem('auth_token', data.token);
                localStorage.setItem('user_data', JSON.stringify(data.user));

                setCurrentUser(data.user);
                setIsAuthenticated(true);

                console.log('✅ Registrierung erfolgreich:', data.user.username);
                return { success: true, message: data.code, user: data.user };
            } else {
                console.error('❌ Registrierung fehlgeschlagen:', data.code);
                return { success: false, message: backendErrorMessage(data, t) };
            }
        } catch (error) {
            console.error('❌ Registrierung Netzwerkfehler:', error);
            return { success: false, message: t('errors:network') };
        }
    };

    // Anmeldung
    const login = async (username, password) => {
        try {
            console.log('🔑 Anmeldeversuch für:', username);

            const response = await fetch(`${API_BASE_URL}/api/login/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username,
                    password,
                }),
            });

            const data = await response.json();

            if (response.ok) {
                // Speichere Token und Benutzerdaten
                localStorage.setItem('auth_token', data.token);
                localStorage.setItem('user_data', JSON.stringify(data.user));

                setCurrentUser(data.user);
                setIsAuthenticated(true);

                console.log('✅ Anmeldung erfolgreich:', data.user.username);
                // Account preference wins over the browser; an unset account seeds once from an explicit browser choice.
                await applyAccountPreference();
                return { success: true, message: data.code, user: data.user };
            } else {
                console.error('❌ Anmeldung fehlgeschlagen:', data.code);
                return { success: false, message: backendErrorMessage(data, t) };
            }
        } catch (error) {
            console.error('❌ Anmeldung Netzwerkfehler:', error);
            return { success: false, message: t('errors:network') };
        }
    };

    // Abmeldung
    const logout = async () => {
        try {
            console.log('🚪 Abmeldeversuch für:', currentUser?.username);

            // Backend-Logout (Token löschen)
            await apiCall('/api/logout/', {
                method: 'POST',
            });
            // Lokale Daten löschen
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_data');

            setCurrentUser(null);
            setIsAuthenticated(false);

            // changeLanguage() without an argument re-runs the detector; only explicit choices are stored.
            await i18n.changeLanguage();

            console.log('✅ Erfolgreich abgemeldet');
            return { success: true, message: 'Erfolgreich abgemeldet' };
        } catch (error) {
            console.error('❌ Abmeldung Netzwerkfehler:', error);
            // Auch bei Fehlern lokale Daten löschen
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_data');
            setCurrentUser(null);
            setIsAuthenticated(false);
            return { success: true, message: 'Abgemeldet (mit Fehlern)' };
        }
    };

    // Best-effort account sync of an explicit choice; a failed write only warns.
    const saveLanguagePreference = async (tag) => {
        if (!SUPPORTED_PREFERENCES.includes(tag)) {
            return { success: false };
        }
        try {
            const response = await apiCall(LANGUAGE_PREFERENCE_ENDPOINT, {
                method: 'PUT',
                body: JSON.stringify({ language: tag }),
            });
            if (!response.ok) {
                const body = await response.json().catch(() => ({}));
                console.warn('Account language preference could not be saved:', backendErrorMessage(body, t));
                return { success: false };
            }
            return { success: true };
        } catch (error) {
            console.warn('Account language preference could not be saved:', t('errors:language.preference_write_failed'));
            return { success: false };
        }
    };

    // After login the account preference wins; an unset account seeds once from the explicit browser choice.
    const applyAccountPreference = async () => {
        try {
            const response = await apiCall(LANGUAGE_PREFERENCE_ENDPOINT);
            if (!response.ok) {
                const body = await response.json().catch(() => ({}));
                console.warn('Account language preference could not be read:', backendErrorMessage(body, t));
                return;
            }
            const data = await response.json().catch(() => ({}));
            if (data && SUPPORTED_PREFERENCES.includes(data.language)) {
                await i18n.changeLanguage(data.language);
                return;
            }
            const stored = readStoredLanguage();
            if (SUPPORTED_PREFERENCES.includes(stored)) {
                await saveLanguagePreference(stored);
            }
        } catch (error) {
            console.warn('Account language preference could not be read:', genericBackendError(t));
        }
    };

    // Matching-Vorlage speichern
    const saveMatchingProcess = async (processData) => {
        try {
            console.log('💾 Speichere Matching-Vorlage:', processData);

            // Füge User-ID hinzu falls ein Benutzer angemeldet ist
            if (currentUser && currentUser.id) {
                processData.user_id = currentUser.id;
            }

            const response = await apiCall('/control_selection/matching-templates/', {
                method: 'POST',
                body: JSON.stringify(processData),
            });

            const data = await response.json();

            if (response.ok) {
                console.log('✅ Matching-Vorlage erfolgreich gespeichert');
                return { success: true, code: data.code, id: data.id };
            } else {
                console.error('❌ Fehler beim Speichern:', data.code);
                return { success: false, message: backendErrorMessage(data, t) };
            }
        } catch (error) {
            console.error('❌ Netzwerkfehler beim Speichern:', error);
            return { success: false, message: t('errors:network') };
        }
    };

    // Gespeicherte Matching-Vorlagen laden
    const getSavedProcesses = async () => {
        try {
            console.log('📋 Lade gespeicherte Vorlagen...');

            const response = await apiCall('/control_selection/matching-templates/');

            if (response.ok) {
                const data = await response.json();
                console.log('✅ Gespeicherte Vorlagen geladen:', data.length);
                return { success: true, processes: data };
            } else {
                const data = await response.json().catch(() => ({}));
                console.error('❌ Fehler beim Laden der Vorlagen:', data.code);
                return { success: false, message: backendErrorMessage(data, t) };
            }
        } catch (error) {
            console.error('❌ Netzwerkfehler beim Laden:', error);
            return { success: false, message: t('errors:network') };
        }
    };

    // Einzelne Matching-Vorlage laden (mit Ergebnisdatensatz)
    const getMatchingProcess = async (processId) => {
        try {
            console.log('📄 Lade Matching-Vorlage:', processId);

            const response = await apiCall(`/control_selection/matching-templates/${processId}/`);

            if (response.ok) {
                const data = await response.json();
                console.log('✅ Matching-Vorlage geladen');
                return { success: true, process: data };
            } else {
                const data = await response.json().catch(() => ({}));
                console.error('❌ Fehler beim Laden der Vorlage:', data.code);
                return { success: false, message: backendErrorMessage(data, t) };
            }
        } catch (error) {
            console.error('❌ Netzwerkfehler beim Laden:', error);
            return { success: false, message: t('errors:network') };
        }
    };

    // Matching-Vorlage löschen
    const deleteMatchingProcess = async (processId) => {
        try {
            console.log('🗑️ Lösche Matching-Vorlage:', processId);

            const response = await apiCall(`/control_selection/matching-templates/${processId}/`, {
                method: 'DELETE',
            });

            if (response.ok) {
                const data = await response.json();
                console.log('✅ Matching-Vorlage gelöscht');
                return { success: true, code: data.code };
            } else {
                const data = await response.json().catch(() => ({}));
                console.error('❌ Fehler beim Löschen:', data.code);
                return { success: false, message: backendErrorMessage(data, t) };
            }
        } catch (error) {
            console.error('❌ Netzwerkfehler beim Löschen:', error);
            return { success: false, message: t('errors:network') };
        }
    };

    const value = {
        // Authentifizierung
        isAuthenticated,
        currentUser,
        loading,
        login,
        register,
        logout,
        saveLanguagePreference,

        // Matching-Prozesse
        saveMatchingProcess,
        getSavedProcesses,
        getMatchingProcess,
        deleteMatchingProcess,

        // Helper
        apiCall,

        // Legacy Support (für bestehende Komponenten)
        user: currentUser,
        savedProcesses: [],
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export default AuthContext;