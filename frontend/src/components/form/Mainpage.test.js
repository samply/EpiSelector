import React from 'react';
import { render, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import MainPage from './Mainpage';
import { createPackTestInstance, PackLocaleProvider } from '../../i18n/testI18n';

function renderMainpage(instance) {
    return render(
        <I18nextProvider i18n={instance}>
            <PackLocaleProvider instance={instance}>
                <MemoryRouter>
                    <MainPage setMatchingStart={() => {}} isDisclaimer={true} setWorkflow={() => {}} />
                </MemoryRouter>
            </PackLocaleProvider>
        </I18nextProvider>,
    );
}

test('renders the German disclaimer body and citations from the language pack', async () => {
    const instance = createPackTestInstance();
    await instance.changeLanguage('de');
    renderMainpage(instance);
    // MUI Dialog portals to document.body, so body text covers the dialog content.
    expect(document.body.textContent).toContain('größtmöglicher Sorgfalt');
    // Gender-inclusive colon form.
    expect(document.body.textContent).toContain('Statistikerin:eines Statistikers');
    // R/MatchIt/cobalt/ggplot2 citations stay English in both packs.
    expect(document.body.textContent).toContain('MatchIt: Nonparametric');
    const hughes = within(document.body).getByRole('link', { name: 'Hughes et al. 2019' });
    expect(hughes).toHaveAttribute('href', 'https://doi.org/10.1093/ije/dyz032');
});

test('switching to English swaps the disclaimer content without German residue', async () => {
    const instance = createPackTestInstance();
    await instance.changeLanguage('de');
    renderMainpage(instance);
    await instance.changeLanguage('en');
    expect(document.body.textContent).toContain('greatest possible care');
    expect(document.body.textContent).not.toContain('größtmöglicher Sorgfalt');
    const cobalt = within(document.body).getByRole('link', { name: 'https://CRAN.R-project.org/package=cobalt' });
    expect(cobalt).toHaveAttribute('href', 'https://CRAN.R-project.org/package=cobalt');
});
