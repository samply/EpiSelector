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
import { formatProfileDate, formatProfileDateTime } from '../i18n/localeFormat';
import { useTranslation } from 'react-i18next';

function ProfilePage() {
    const { currentUser, getSavedProcesses, deleteMatchingProcess, getMatchingProcess } = useAuth();
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage ?? i18n.language;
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
                    name: `${matchingMethodLabel(process.matching_method, t) || t('profile:placeholder.unknown')} - ${process.group_indicator || 'Matching'}`,
                    created_at: process.created_at,
                    matching_method: process.matching_method || null,
                    algorithm: process.algorithm || null,
                    score_method: process.score_method || null,
                    // Raw value; the unknown placeholder is applied at render time.
                    target_variable: process.group_indicator,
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
                setError(result.message || t('profile:error.loadingProcesses'));
                setSavedProcesses([]);
            }
        } catch (error) {
            console.error('❌ Fehler beim Laden der gespeicherten Prozesse:', error);
            setError(t('profile:error.loadingSaved'));
            setSavedProcesses([]);
        } finally {
            setLoading(false);
        }
    };

    // Display helpers derive text at render time so switches re-translate without reloading.
    const renderTemplateName = (process) => {
        if (!process) return '';
        return `${matchingMethodLabel(process.rawData?.matching_method ?? process.matching_method, t) || t('profile:placeholder.unknown')} - ${process.rawData?.group_indicator ?? process.group_indicator ?? 'Matching'}`;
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

    const formatDate = (dateString) => formatProfileDateTime(dateString, locale);

    const formatDay = (dateString) => formatProfileDate(dateString, locale);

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
            case 'completed': return t('profile:status.completed');
            case 'running': return t('profile:status.running');
            case 'failed': return t('profile:status.failed');
            default: return t('profile:placeholder.unknown');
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
                setError(result.message || t('profile:error.deleting'));
            }
        } catch (error) {
            console.error('❌ Fehler beim Löschen des Prozesses:', error);
            setError(t('profile:error.deleting'));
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
                setError(t('profile:error.downloadNoData'));
            }
        } catch (error) {
            console.error('❌ Fehler beim Download:', error);
            setError(t('profile:error.downloadFailed'));
        }
    };

    if (!currentUser) {
        return (
            <Card sx={{ maxWidth: 600, margin: 'auto', mt: 4 }}>
                <CardContent>
                    <Typography variant="h6" color="text.secondary">
                        {t('profile:loginPrompt')}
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
                    title={t('profile:title')}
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
                            {t('profile:username')} {currentUser.username}
                        </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <DateRange sx={{ color: 'primary.main' }} />
                        <Typography variant="body1">
                            {t('profile:memberSince')} {formatDate(currentUser.created_at || new Date())}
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
                    title={t('profile:savedProcesses.title')}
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
                        <Typography>{t('profile:savedProcesses.loading')}</Typography>
                    ) : savedProcesses.length === 0 ? (
                        <Typography color="text.secondary">
                            {t('profile:savedProcesses.empty')}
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
                                        <TableCell sx={{ minWidth: 100, padding: '4px 6px' }}><strong>{t('profile:col.name')}</strong></TableCell>
                                        <TableCell sx={{ minWidth: 80, padding: '4px 6px' }}><strong>{t('profile:col.created')}</strong></TableCell>
                                        <TableCell sx={{ minWidth: 80, padding: '4px 6px' }}><strong>{t('profile:col.method')}</strong></TableCell>
                                        <TableCell sx={{ minWidth: 60, padding: '4px 6px' }}><strong>{t('profile:col.groupIndicator')}</strong></TableCell>
                                        <TableCell sx={{ minWidth: 60, padding: '4px 6px' }}><strong>{t('profile:col.results')}</strong></TableCell>
                                        <TableCell sx={{ minWidth: 60, padding: '4px 6px' }}><strong>{t('profile:col.status')}</strong></TableCell>
                                        <TableCell sx={{ width: 110, padding: '4px 4px' }}><strong>{t('profile:col.actions')}</strong></TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {savedProcesses.map((process) => (
                                        <TableRow key={process.id}>
                                            <TableCell sx={{ maxWidth: 120, padding: '4px 6px' }}>
                                                <Typography variant="body2" noWrap title={renderTemplateName(process)} sx={{ fontSize: '14px' }}>
                                                    {renderTemplateName(process)}
                                                </Typography>
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '14px', padding: '4px 6px' }}>
                                                {formatDay(process.created_at)}
                                            </TableCell>
                                            <TableCell sx={{ padding: '4px 6px' }}>
                                                <Chip
                                                    label={process.matching_method === 'propensity_score' ? 'PS' : process.matching_method === 'variable_matching' ? 'VM' : matchingMethodLabel(process.matching_method, t)}
                                                    size="small"
                                                    variant="outlined"
                                                    sx={{ fontSize: '14px', height: 20, minWidth: 30 }}
                                                />
                                            </TableCell>
                                            <TableCell sx={{ padding: '4px 6px' }}>
                                                <Typography variant="body2" component="code" sx={{ fontSize: '14px' }} noWrap>
                                                    {process.target_variable ?? t('profile:placeholder.unknown')}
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
                                                    label={getStatusText(process.status, t)}
                                                    size="small"
                                                    color={getStatusColor(process.status)}
                                                    sx={{ fontSize: '12px', height: 20, minWidth: 50 }}
                                                />
                                            </TableCell>
                                            <TableCell sx={{ padding: '4px 4px' }}>
                                                <Box sx={{ display: 'flex', gap: 0.3 }}>
                                                    <Tooltip title={t('profile:action.viewDetails')}>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => handleViewClick(process)}
                                                        >
                                                            <Visibility />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip title={t('profile:action.downloadResults')}>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => handleDownload(process)}
                                                            disabled={process.status !== 'completed'}
                                                        >
                                                            <Download />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip title={t('profile:action.delete')}>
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
                <DialogTitle>{t('profile:delete.title')}</DialogTitle>
                <DialogContent>
                    <Typography>
                        {t('profile:delete.confirmBody', { name: renderTemplateName(processToDelete) })}{' '}
                        {t('profile:delete.confirmIrreversible')}
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialogOpen(false)}>
                        {t('common:button.cancel')}
                    </Button>
                    <Button onClick={handleDeleteConfirm} color="error" variant="contained">
                        {t('profile:action.delete')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* View Details Dialog */}
            <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>{t('profile:details.title', { name: renderTemplateName(selectedProcess) })}</DialogTitle>
                <DialogContent>
                    {selectedProcess && (
                        <Box sx={{ mt: 2 }}>
                            <Typography variant="h6" gutterBottom>{t('profile:details.configTitle')}</Typography>
                            <Typography><strong>{t('profile:config.method')}</strong> {matchingMethodLabel(selectedProcess.matching_method || selectedProcess.matchingMethod, t)}</Typography>

                            {/* Zeige Parameter je nach Matching-Methode (stabile Codes) */}
                            {(selectedProcess.matching_method === 'propensity_score') && (
                                <>
                                    {selectedProcess.target_variable && (
                                        <Typography><strong>{t('profile:config.groupIndicator')}</strong> {selectedProcess.target_variable ?? t('profile:placeholder.unknown')}</Typography>
                                    )}
                                    {(selectedProcess.covariates && selectedProcess.covariates.length > 0) && (
                                        <>
                                            <Typography><strong>{t('profile:config.covariates')}</strong></Typography>
                                            <Box sx={{ ml: 2, mt: 1 }}>
                                                {selectedProcess.covariates.map((variable, index) => (
                                                    <Chip key={index} label={variable} size="small" sx={{ mr: 1, mb: 1 }} />
                                                ))}
                                            </Box>
                                        </>
                                    )}
                                    {(selectedProcess.ratio != null) && (
                                        <Typography><strong>{t('profile:config.ratio')}</strong> 1:{selectedProcess.ratio}</Typography>
                                    )}
                                    {selectedProcess.score_method && (
                                        <Typography><strong>{t('profile:config.scoreMethod')}</strong> {scoreMethodLabel(selectedProcess.score_method, t)}</Typography>
                                    )}
                                    {(selectedProcess.caliper != null) && (
                                        <Typography><strong>{t('profile:config.caliper')}</strong> ±{selectedProcess.caliper}</Typography>
                                    )}
                                </>
                            )}

                            {/* Variablen-Matching Parameter */}
                            {(selectedProcess.matching_method === 'variable_matching') && (
                                <>
                                    {selectedProcess.target_variable && (
                                        <Typography><strong>{t('profile:config.comparisonGroups')}</strong> {selectedProcess.target_variable ?? t('profile:placeholder.unknown')}</Typography>
                                    )}
                                    {(selectedProcess.matching_variables && selectedProcess.matching_variables.length > 0) && (
                                        <>
                                            <Typography><strong>{t('profile:config.matchingVariables')}</strong></Typography>
                                            <Box sx={{ ml: 2, mt: 1 }}>
                                                {selectedProcess.matching_variables.map((variable, index) => (
                                                    <Chip key={index} label={variable} size="small" sx={{ mr: 1, mb: 1 }} />
                                                ))}
                                            </Box>
                                        </>
                                    )}
                                    {selectedProcess.matching_tolerances && (
                                        <Typography><strong>{t('profile:config.matchingTolerances')}</strong> {
                                            Object.entries(selectedProcess.matching_tolerances)
                                                .map(([name, tolerance]) => `${name}: ±${tolerance}`)
                                                .join(', ')
                                        }</Typography>
                                    )}
                                    {(selectedProcess.ratio != null) && (
                                        <Typography><strong>{t('profile:config.ratio')}</strong> 1:{selectedProcess.ratio}</Typography>
                                    )}
                                </>
                            )}

                            {/* Für alle Methoden relevante Parameter */}
                            {selectedProcess.algorithm && (
                                <Typography><strong>{t('profile:config.algorithm')}</strong> {algorithmLabel(selectedProcess.algorithm, t)}</Typography>
                            )}

                            {(selectedProcess.replace !== null && selectedProcess.replace !== undefined) && (
                                <Typography><strong>{t('profile:config.replacement')}</strong> {
                                    selectedProcess.replace === true ? t('profile:config.yes') : t('profile:config.no')
                                }</Typography>
                            )}

                            <Typography sx={{ mt: 2 }}><strong>{t('profile:config.resultCount')}</strong> {selectedProcess.result_count || selectedProcess.resultCount || 0}</Typography>
                            <Typography><strong>{t('profile:config.createdOn')}</strong> {formatDate(selectedProcess.created_at)}</Typography>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setViewDialogOpen(false)}>
                        {t('profile:close')}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

export default ProfilePage;
