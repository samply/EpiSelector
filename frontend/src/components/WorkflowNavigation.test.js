import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import NavB from './NavB';
import InfoBox from './InfoBox';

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
    ['Propensity Score', '/group-indicator', 'Zielvariable', 'Um den Propensity Score zu berechnen'],
    ['Exaktes Matching', '/matching-variables', 'Matching-Variablen', 'Anhand der Matching-Variablen'],
])('navigates the %s workflow and shows its help', (method, route, linkText, helpText) => {
    const { container } = render(<MemoryRouter><NavigationWithHelp method={method} /></MemoryRouter>);
    const link = container.querySelector(`a[href="${route}"]`);
    expect(link).toHaveTextContent(linkText);
    fireEvent.click(link);
    expect(screen.getByTestId('route')).toHaveTextContent(route);
    expect(container).toHaveTextContent(helpText);
});
