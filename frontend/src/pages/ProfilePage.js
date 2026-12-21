import React, { useState, useEffect } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Chip,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Box,
    IconButton,
    Tooltip,
    Alert
} from '@mui/material';
import {
    Download,
    Delete,
    Visibility,
    Analytics,
    Person,
    DateRange
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { algorithmLabel, matchingMethodLabel, scoreMethodLabel } from '../model/matchingMethodLabel';

function ProfilePage() {
    const { currentUser, getSavedProcesses, deleteMatchingProcess, getMatchingProcess } = useAuth();
    const [loading, setLoading] = useState(true);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [processToDelete, setProcessToDelete] = useState(null);
    const [selectedProcess, setSelectedProcess] = useState(null);
    const [viewDialogOpen, setViewDialogOpen] = useState(false);
    const [error, setError] = useState('');
    const [savedProcesses, setSavedProcesses] = useState([]);

    // Load saved processes when component mounts
    useEffect(() => {
        if (currentUser) {
            loadSavedProcesses();
        }
    }, [currentUser]);

    const loadSavedProcesses = async () => {
        try {
            setLoading(true);
            setError('');
            console.log('📋 Lade gespeicherte Prozesse...');
            
            const result = await getSavedProcesses();
            
            if (result.success) {
                // Transformiere Backend-Daten in Frontend-Format (stabile Codes → Anzeige)
                const transformedProcesses = result.processes.map(process => ({
                    id: process.id,
                    name: `${matchingMethodLabel(process.matching_method) || 'Unbekannt'} - ${process.group_indicator || 'Matching'}`,
                    created_at: process.created_at,
                    matching_method: process.matching_method || null,
                    algorithm: process.algorithm || null,
                    score_method: process.score_method || null,
                    target_variable: process.group_indicator || 'Unbekannt',
                    covariates: Array.isArray(process.covariates) ? process.covariates : [],
                    matching_variables: Array.isArray(process.matching_variables) ? process.matching_variables : [],
                    matching_tolerances: process.matching_tolerances || null,
                    caliper: process.caliper ?? null,
                    ratio: process.ratio ?? null,
                    replace: process.replace ?? null,
                    result_count: estimateResultCount(process),
                    status: 'completed',
                    // Rohdaten für Details
                    rawData: process
                }));
                
                setSavedProcesses(transformedProcesses);
                console.log('✅ Gespeicherte Prozesse geladen:', transformedProcesses.length);
            } else {
                setError(result.message || 'Fehler beim Laden der Prozesse');
                setSavedProcesses([]);
            }
        } catch (error) {
            console.error('❌ Fehler beim Laden der gespeicherten Prozesse:', error);
            setError('Fehler beim Laden der gespeicherten Prozesse');
            setSavedProcesses([]);
        } finally {
            setLoading(false);
        }
    };

    const estimateResultCount = (process) => {
        try {
            if (process.result_dataset_json) {
                const dataset = JSON.parse(process.result_dataset_json);
                return Array.isArray(dataset) ? dataset.length : 0;
            }
            // Fallback-Schätzung
            return process.ratio ? process.ratio * 50 : 100;
        } catch {
            return 0;
        }
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('de-DE', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return 'success';
            case 'running': return 'warning';
            case 'failed': return 'error';
            default: return 'default';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'completed': return 'Abgeschlossen';
            case 'running': return 'Läuft';
            case 'failed': return 'Fehlgeschlagen';
            default: return 'Unbekannt';
        }
    };

    const handleDeleteClick = (process) => {
        setProcessToDelete(process);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        try {
            console.log('🗑️ Lösche Prozess:', processToDelete.id);
            
            const result = await deleteMatchingProcess(processToDelete.id);
            
            if (result.success) {
                console.log('✅ Prozess erfolgreich gelöscht');
                // Aktualisiere die Liste
                await loadSavedProcesses();
            } else {
                setError(result.message || 'Fehler beim Löschen des Prozesses');
            }
        } catch (error) {
            console.error('❌ Fehler beim Löschen des Prozesses:', error);
            setError('Fehler beim Löschen des Prozesses');
        }
        
        setDeleteDialogOpen(false);
        setProcessToDelete(null);
    };

    const handleViewClick = (process) => {
        setSelectedProcess(process);
        setViewDialogOpen(true);
    };

    const handleDownload = async (process) => {
        try {
            console.log('🔄 Download für Prozess:', process.id);
            
            // Falls es Backend-Download-Funktionalität gibt, können wir sie hier implementieren
            // Für jetzt erstellen wir eine einfache JSON-Download-Lösung
            const result = await getMatchingProcess(process.id);
            
            if (result.success && result.process.result_dataset_json) {
                // JSON-Daten als Download anbieten
                const datasetData = JSON.parse(result.process.result_dataset_json);
                const blob = new Blob([JSON.stringify(datasetData, null, 2)], { type: 'application/json' });
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `matching_results_${process.id}.json`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
                
                console.log('✅ Download erfolgreich');
            } else {
                setError('Keine Daten zum Download verfügbar');
            }
        } catch (error) {
            console.error('❌ Fehler beim Download:', error);
            setError('Download fehlgeschlagen');
        }
    };

    if (!currentUser) {
        return (
            <Card sx={{ maxWidth: 600, margin: 'auto', mt: 4 }}>
                <CardContent>
                    <Typography variant="h6" color="text.secondary">
                        Bitte melden Sie sich an, um Ihr Profil zu sehen.
                    </Typography>
                </CardContent>
            </Card>
        );
    }

    return (
        <Box sx={{ 
            width: "100%", 
            height: "100%",
            display: "flex",
            flexDirection: "column",
            gap: 2,
            padding: 2,
            boxSizing: "border-box",
            overflow: "auto",
            minHeight: 0
        }}>
            {/* User Info Card */}
            <Card sx={{ 
                width: "100%", 
                borderRadius: '10px', 
                height: "auto",
                maxHeight: "220px",
                flexShrink: 0,
                display: "flex",
                flexDirection: "column"
            }}>
                <CardHeader
                    title="Mein Profil"
                    titleTypographyProps={{ fontSize: 14, color: "text.secondary" }}
                    sx={{ backgroundColor: "#E9F0FF", flexShrink: 0 }}
                />
                <CardContent sx={{ 
                    backgroundColor: "white", 
                    boxSizing: "border-box",
                    padding: "16px"
                }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                        <Person sx={{ color: 'primary.main' }} />
                        <Typography variant="body1">
                            Benutzername: {currentUser.username}
                        </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <DateRange sx={{ color: 'primary.main' }} />
                        <Typography variant="body1">
                            Mitglied seit: {formatDate(currentUser.created_at || new Date())}
                        </Typography>
                    </Box>
                </CardContent>
            </Card>

            {/* Let the saved processes card fill the remaining space inside the
                workflow form container; the table scrolls within the card. */}
            <Card sx={{ 
                width: "100%", 
                borderRadius: '10px', 
                flex: "1 1 0%",
                minHeight: 0,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden"
            }}>
                <CardHeader
                    title="Gespeicherte Matching-Prozesse"
                    titleTypographyProps={{ fontSize: 14, color: "text.secondary" }}
                    sx={{ backgroundColor: "#E9F0FF", flexShrink: 0 }}
                />
                <CardContent sx={{ 
                    backgroundColor: "white", 
                    flex: "1 1 0%",
                    minHeight: 0,
                    boxSizing: "border-box",
                    display: "flex",
                    flexDirection: "column",
                    padding: "16px"
                }}>
                    {error && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {error}
                        </Alert>
                    )}
                    
                    {loading ? (
                        <Typography>Lade gespeicherte Prozesse...</Typography>
                    ) : savedProcesses.length === 0 ? (
                        <Typography color="text.secondary">
                            Noch keine Matching-Prozesse gespeichert.
                        </Typography>
                    ) : (
                        <TableContainer 
                            component={Paper} 
                            sx={{ 
                                overflow: 'auto', 
                                flex: "1 1 0%",
                                minHeight: 0
                            }}
                        >
                            <Table size="small" sx={{ tableLayout: 'fixed', width: '100%', '& .MuiTableCell-root': { padding: '4px 8px' } }}>
                                <TableHead sx={{ backgroundColor: "#d7d7d7" }}>
                                    <TableRow>
                                        <TableCell sx={{ minWidth: 100, padding: '4px 6px' }}><strong>Name</strong></TableCell>
                                        <TableCell sx={{ minWidth: 80, padding: '4px 6px' }}><strong>Erstellt</strong></TableCell>
                                        <TableCell sx={{ minWidth: 80, padding: '4px 6px' }}><strong>Methode</strong></TableCell>
                                        <TableCell sx={{ minWidth: 60, padding: '4px 6px' }}><strong>Zielvar.</strong></TableCell>
                                        <TableCell sx={{ minWidth: 60, padding: '4px 6px' }}><strong>Erg.</strong></TableCell>
                                        <TableCell sx={{ minWidth: 60, padding: '4px 6px' }}><strong>Status</strong></TableCell>
                                        <TableCell sx={{ width: 110, padding: '4px 4px' }}><strong>Aktionen</strong></TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {savedProcesses.map((process) => (
                                        <TableRow key={process.id}>
                                            <TableCell sx={{ maxWidth: 120, padding: '4px 6px' }}>
                                                <Typography variant="body2" noWrap title={process.name} sx={{ fontSize: '14px' }}>
                                                    {process.name}
                                                </Typography>
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '14px', padding: '4px 6px' }}>
                                                {formatDate(process.created_at).split(' ')[0]}
                                            </TableCell>
                                            <TableCell sx={{ padding: '4px 6px' }}>
                                                <Chip 
                                                    label={process.matching_method === 'propensity_score' ? 'PS' : process.matching_method === 'variable_matching' ? 'VM' : matchingMethodLabel(process.matching_method)}
                                                    size="small" 
                                                    variant="outlined"
                                                    sx={{ fontSize: '14px', height: 20, minWidth: 30 }}
                                                />
                                            </TableCell>
                                            <TableCell sx={{ padding: '4px 6px' }}>
                                                <Typography variant="body2" component="code" sx={{ fontSize: '14px' }} noWrap>
                                                    {process.target_variable}
                                                </Typography>
                                            </TableCell>
                                            <TableCell sx={{ padding: '4px 6px' }}>
                                                <Typography variant="body2" sx={{ fontSize: '14px', display: 'flex', alignItems: 'center', gap: 0.3 }}>
                                                    <Analytics fontSize="inherit" />
                                                    {process.result_count}
                                                </Typography>
                                            </TableCell>
                                            <TableCell sx={{ padding: '4px 6px' }}>
                                                <Chip 
                                                    label={getStatusText(process.status)} 
                                                    size="small" 
                                                    color={getStatusColor(process.status)}
                                                    sx={{ fontSize: '12px', height: 20, minWidth: 50 }}
                                                />
                                            </TableCell>
                                            <TableCell sx={{ padding: '4px 4px' }}>
                                                <Box sx={{ display: 'flex', gap: 0.3 }}>
                                                    <Tooltip title="Details anzeigen">
                                                        <IconButton 
                                                            size="small" 
                                                            onClick={() => handleViewClick(process)}
                                                        >
                                                            <Visibility />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip title="Ergebnisse herunterladen">
                                                        <IconButton 
                                                            size="small" 
                                                            onClick={() => handleDownload(process)}
                                                            disabled={process.status !== 'completed'}
                                                        >
                                                            <Download />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip title="Löschen">
                                                        <IconButton 
                                                            size="small" 
                                                            onClick={() => handleDeleteClick(process)}
                                                            color="error"
                                                        >
                                                            <Delete />
                                                        </IconButton>
                                                    </Tooltip>
                                                </Box>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </CardContent>
            </Card>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
                <DialogTitle>Prozess löschen</DialogTitle>
                <DialogContent>
                    <Typography>
                        Möchten Sie den Prozess "{processToDelete?.name}" wirklich löschen? 
                        Diese Aktion kann nicht rückgängig gemacht werden.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialogOpen(false)}>
                        Abbrechen
                    </Button>
                    <Button onClick={handleDeleteConfirm} color="error" variant="contained">
                        Löschen
                    </Button>
                </DialogActions>
            </Dialog>

            {/* View Details Dialog */}
            <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>Prozess Details: {selectedProcess?.name}</DialogTitle>
                <DialogContent>
                    {selectedProcess && (
                        <Box sx={{ mt: 2 }}>
                            <Typography variant="h6" gutterBottom>Konfiguration</Typography>
                            <Typography><strong>Matching-Methode:</strong> {matchingMethodLabel(selectedProcess.matching_method || selectedProcess.matchingMethod)}</Typography>
                            
                            {/* Zeige Parameter je nach Matching-Methode (stabile Codes) */}
                            {(selectedProcess.matching_method === 'propensity_score') && (
                                <>
                                    {selectedProcess.target_variable && (
                                        <Typography><strong>Zielvariable:</strong> {selectedProcess.target_variable}</Typography>
                                    )}
                                    {(selectedProcess.covariates && selectedProcess.covariates.length > 0) && (
                                        <>
                                            <Typography><strong>Kontrollvariablen:</strong></Typography>
                                            <Box sx={{ ml: 2, mt: 1 }}>
                                                {selectedProcess.covariates.map((variable, index) => (
                                                    <Chip key={index} label={variable} size="small" sx={{ mr: 1, mb: 1 }} />
                                                ))}
                                            </Box>
                                        </>
                                    )}
                                    {(selectedProcess.ratio != null) && (
                                        <Typography><strong>Verhältnis:</strong> 1:{selectedProcess.ratio}</Typography>
                                    )}
                                    {selectedProcess.score_method && (
                                        <Typography><strong>Score-Methode:</strong> {scoreMethodLabel(selectedProcess.score_method)}</Typography>
                                    )}
                                    {(selectedProcess.caliper != null) && (
                                        <Typography><strong>Übereinstimmungswert:</strong> ±{selectedProcess.caliper}</Typography>
                                    )}
                                </>
                            )}
                            
                            {/* Variablen-Matching Parameter */}
                            {(selectedProcess.matching_method === 'variable_matching') && (
                                <>
                                    {selectedProcess.target_variable && (
                                        <Typography><strong>Vergleichsgruppen:</strong> {selectedProcess.target_variable}</Typography>
                                    )}
                                    {(selectedProcess.matching_variables && selectedProcess.matching_variables.length > 0) && (
                                        <>
                                            <Typography><strong>Matching-Variablen:</strong></Typography>
                                            <Box sx={{ ml: 2, mt: 1 }}>
                                                {selectedProcess.matching_variables.map((variable, index) => (
                                                    <Chip key={index} label={variable} size="small" sx={{ mr: 1, mb: 1 }} />
                                                ))}
                                            </Box>
                                        </>
                                    )}
                                    {selectedProcess.matching_tolerances && (
                                        <Typography><strong>Matching-Toleranz:</strong> {
                                            Object.entries(selectedProcess.matching_tolerances)
                                                .map(([name, tolerance]) => `${name}: ±${tolerance}`)
                                                .join(', ')
                                        }</Typography>
                                    )}
                                    {(selectedProcess.ratio != null) && (
                                        <Typography><strong>Matching-Verhältnis:</strong> 1:{selectedProcess.ratio}</Typography>
                                    )}
                                </>
                            )}
                            
                            {/* Für alle Methoden relevante Parameter */}
                            {selectedProcess.algorithm && (
                                <Typography><strong>Algorithmus:</strong> {algorithmLabel(selectedProcess.algorithm)}</Typography>
                            )}
                            
                            {(selectedProcess.replace !== null && selectedProcess.replace !== undefined) && (
                                <Typography><strong>Ersetzung:</strong> {
                                    selectedProcess.replace === true ? 'Ja' : 'Nein'
                                }</Typography>
                            )}
                            
                            <Typography sx={{ mt: 2 }}><strong>Anzahl Ergebnisse:</strong> {selectedProcess.result_count || selectedProcess.resultCount || 0}</Typography>
                            <Typography><strong>Erstellt am:</strong> {formatDate(selectedProcess.created_at)}</Typography>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setViewDialogOpen(false)}>
                        Schließen
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

export default ProfilePage;
