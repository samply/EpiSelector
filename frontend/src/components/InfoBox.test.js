import React from 'react';
import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import InfoBox from './InfoBox';
import { createPackTestInstance, PackLocaleProvider } from '../i18n/testI18n';

function renderInfoBox(instance, workflow) {
    return render(
        <I18nextProvider i18n={instance}>
            <PackLocaleProvider instance={instance}>
                <InfoBox isWorkflow={workflow} />
            </PackLocaleProvider>
        </I18nextProvider>,
    );
}

test('renders the German guidebook sections from the language pack', async () => {
    const instance = createPackTestInstance();
    await instance.changeLanguage('de');
    const { container } = renderInfoBox(instance, 'home');
    expect(screen.getByText('Worum geht es hier')).toBeInTheDocument();
    expect(screen.getByText('Fachbegriffe')).toBeInTheDocument();
    expect(screen.getByText('Tipps zur Eingabe')).toBeInTheDocument();
    expect(container.textContent).toContain('Warum Matching?');
    expect(container.textContent).toContain('Bitte beachten Sie Folgendes:');
});

test('the propensity-score help carries the approved group-indicator note', async () => {
    const instance = createPackTestInstance();
    await instance.changeLanguage('de');
    const { container } = renderInfoBox(instance, 'groupIndicator');
    expect(container.textContent).toContain('Regressionsmethode');
    await instance.changeLanguage('en');
    expect(container.textContent).toContain('regression method');
});

test('switching to English swaps section content and headings without German residue', async () => {
    const instance = createPackTestInstance();
    await instance.changeLanguage('de');
    const { container } = renderInfoBox(instance, 'dataExport');
    expect(container.textContent).toContain('Matching-Vorlage');
    await instance.changeLanguage('en');
    expect(screen.getByText('Overview')).toBeInTheDocument();
    expect(screen.getByText('Glossary')).toBeInTheDocument();
    expect(screen.getByText('Tips for entering data')).toBeInTheDocument();
    expect(container.textContent).toContain('matching template');
    expect(container.textContent).not.toContain('Matching-Vorlage');
});

test('renders empty panels for unknown workflows instead of crashing', () => {
    const instance = createPackTestInstance();
    renderInfoBox(instance, 'unknown');
    expect(screen.getByText('Worum geht es hier')).toBeInTheDocument();
});
