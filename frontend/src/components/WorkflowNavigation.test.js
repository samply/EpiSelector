import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import NavB from './NavB';
import InfoBox from './InfoBox';
import { createPackTestInstance, PackLocaleProvider } from '../i18n/testI18n';

function NavigationWithHelp({ method }) {
    const [workflow, setWorkflow] = useState('home');
    const location = useLocation();
    return <>
        <NavB
            isMatchingMethod={method}
            isAllCovariates={[]}
            isAllMatchingVariables={[]}
            setWorkflow={setWorkflow}
        />
        <InfoBox isWorkflow={workflow} />
        <output data-testid="route">{location.pathname}</output>
    </>;
}

test.each([
    ['Propensity Score', '/group-indicator', 'Gruppenindikator', 'Um den Propensity Score zu berechnen'],
    ['Exaktes Matching', '/matching-variables', 'Matching-Variablen', 'Anhand der Matching-Variablen'],
])('navigates the %s workflow and shows its help', async (method, route, linkText, helpText) => {
    const instance = createPackTestInstance();
    await instance.changeLanguage('de');
    const { container } = render(
        <I18nextProvider i18n={instance}>
            <PackLocaleProvider instance={instance}>
                <MemoryRouter><NavigationWithHelp method={method} /></MemoryRouter>
            </PackLocaleProvider>
        </I18nextProvider>
    );
    const link = screen.getAllByRole('link').find((candidate) => candidate.getAttribute('href') === route);
    expect(link).toHaveTextContent(linkText);
    fireEvent.click(link);
    expect(screen.getByTestId('route')).toHaveTextContent(route);
    expect(container).toHaveTextContent(helpText);
});

test('renders the side navigation title and chips from the language pack', async () => {
    const instance = createPackTestInstance();
    await instance.changeLanguage('de');
    const { container } = render(
        <I18nextProvider i18n={instance}>
            <PackLocaleProvider instance={instance}>
                <MemoryRouter><NavigationWithHelp method="Propensity Score" /></MemoryRouter>
            </PackLocaleProvider>
        </I18nextProvider>
    );
    expect(container.textContent).toContain('Ablauf');
    // The stored internal value is translated through the label helpers.
    expect(container.textContent).toContain('Propensity Score');
    await instance.changeLanguage('en');
    expect(container.textContent).toContain('Steps');
    expect(container.textContent).toContain('Group indicator');
});
