import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import DemoInfo from './DemoInfo';

test('closes the demo notice when the close button is pressed', () => {
    render(<DemoInfo />);

    expect(screen.getByText('Demo-Modus')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Demo-Hinweis schließen' }));
    expect(screen.queryByText('Demo-Modus')).not.toBeInTheDocument();
});
