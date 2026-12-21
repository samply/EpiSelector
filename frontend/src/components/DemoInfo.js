import React, { useEffect, useState } from 'react';
import { Card, CardContent, Typography, Box, IconButton } from '@mui/material';
import { Info, Person, Lock, Close } from '@mui/icons-material';
import { API_BASE_URL } from '../apiBaseUrl';

// The backend runtime config is the single source for demo mode and credentials; the card
// hides unless a verified-ready demo account is advertised.
function DemoInfo() {
    const [open, setOpen] = useState(true);
    const [demo, setDemo] = useState(null);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/api/runtime-config/`);
                if (!response.ok) return;
                const config = await response.json();
                if (!cancelled && config && config.demo && config.demo.username && config.demo.password) {
                    setDemo(config.demo);
                }
            } catch (error) {
                // Runtime config unavailable: hide the demo card instead of guessing credentials.
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, []);

    if (!open || !demo) return null;

    return (
        <Card sx={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            maxWidth: 300,
            zIndex: 1000,
            backgroundColor: '#f5f5f5',
            border: '2px solid #2196f3'
        }}>
            <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <Info color="primary" />
                    <Typography variant="h6" color="primary" sx={{ flexGrow: 1 }}>
                        Demo-Modus
                    </Typography>
                    <IconButton aria-label="Demo-Hinweis schließen" onClick={() => setOpen(false)} size="small">
                        <Close fontSize="small" />
                    </IconButton>
                </Box>

                <Typography variant="body2" sx={{ mb: 2 }}>
                    Testbenutzer für Demo:
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Person fontSize="small" />
                        <Typography variant="body2">
                            <strong>Benutzername:</strong> {demo.username}
                        </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Lock fontSize="small" />
                        <Typography variant="body2">
                            <strong>Passwort:</strong> {demo.password}
                        </Typography>
                    </Box>
                </Box>
            </CardContent>
        </Card>
    );
}

export default DemoInfo;
