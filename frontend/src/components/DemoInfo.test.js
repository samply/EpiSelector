import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import DemoInfo from './DemoInfo';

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

    render(<DemoInfo />);

    expect(await screen.findByText('Demo-Modus')).toBeInTheDocument();
    expect(screen.getByText('demo-user')).toBeInTheDocument();
    expect(screen.getByText('demo-pass')).toBeInTheDocument();
});

test('stays hidden when the runtime config advertises no ready demo account', async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ demoMode: true }),
    });

    render(<DemoInfo />);

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Demo-Modus')).not.toBeInTheDocument();
    expect(screen.queryByText('testuser')).not.toBeInTheDocument();
    expect(screen.queryByText('123123')).not.toBeInTheDocument();
});

test('stays hidden when the runtime config responds with an error status', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });

    render(<DemoInfo />);

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Demo-Modus')).not.toBeInTheDocument();
});

test('stays hidden when the runtime config request fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('backend unreachable'));

    render(<DemoInfo />);

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Demo-Modus')).not.toBeInTheDocument();
});

test('closes the demo notice when the close button is pressed', async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(readyConfig),
    });

    render(<DemoInfo />);

    expect(await screen.findByText('Demo-Modus')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Demo-Hinweis schließen' }));
    expect(screen.queryByText('Demo-Modus')).not.toBeInTheDocument();
});
