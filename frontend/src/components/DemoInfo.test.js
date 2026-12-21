import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import DemoInfo from './DemoInfo';
import { createPackTestInstance } from '../i18n/testI18n';

const renderDemoInfo = () => {
    const instance = createPackTestInstance();
    instance.changeLanguage('de');
    return render(
        <I18nextProvider i18n={instance}>
            <DemoInfo />
        </I18nextProvider>
    );
};

const readyConfig = {
    demoMode: true,
    demo: { username: 'demo-user', password: 'demo-pass' },
};

const originalFetch = global.fetch;

afterEach(() => {
    global.fetch = originalFetch;
});

test('shows the credentials advertised by the runtime config', async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(readyConfig),
    });

    renderDemoInfo();

    expect(await screen.findByText('Demo-Modus')).toBeInTheDocument();
    expect(screen.getByText('demo-user')).toBeInTheDocument();
    expect(screen.getByText('demo-pass')).toBeInTheDocument();
});

test('stays hidden when the runtime config advertises no ready demo account', async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ demoMode: true }),
    });

    renderDemoInfo();

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Demo-Modus')).not.toBeInTheDocument();
    expect(screen.queryByText('testuser')).not.toBeInTheDocument();
    expect(screen.queryByText('123123')).not.toBeInTheDocument();
});

test('stays hidden when the runtime config responds with an error status', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });

    renderDemoInfo();

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Demo-Modus')).not.toBeInTheDocument();
});

test('stays hidden when the runtime config request fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('backend unreachable'));

    renderDemoInfo();

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Demo-Modus')).not.toBeInTheDocument();
});

test('closes the demo notice when the close button is pressed', async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(readyConfig),
    });

    renderDemoInfo();

    expect(await screen.findByText('Demo-Modus')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Demo-Hinweis schließen' }));
    expect(screen.queryByText('Demo-Modus')).not.toBeInTheDocument();
});
