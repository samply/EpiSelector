import '../../App.css';
import * as React from 'react';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import {Link} from 'react-router-dom';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import SimCardDownloadIcon from '@mui/icons-material/SimCardDownload';
import CollectionsBookmarkIcon from '@mui/icons-material/CollectionsBookmark';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import {CardHeader} from "@mui/material";
import Card from "@mui/material/Card";
import {useContext, useEffect, useState} from "react";
import AppContext from '../../AppContext';
import {visitedSite} from "../NavB";
import Grid from '@mui/material/Grid';
import { useAuth } from '../../context/AuthContext';
import { TextField, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import {matchingMethodLabel, algorithmLabel, scoreMethodLabel} from "../../model/matchingMethodLabel";
import {buildMatchingParameterRows} from "../../model/matchingParameters";
import {toAlgorithmCode, toScoreMethodCode} from "../../model/wireContract";
import {calculateMatchingVariableCounts} from "../../model/matchingVariableCounts";
import {buildMatchingProtokollMarkdown} from "../../model/protocolMarkdown";
import {buildProtocolPdf} from "../../model/protocolPdf";
import {buildResultCsv} from "../../model/resultCsv";
import {formatFilenameTimestamp, formatNumber} from "../../i18n/localeFormat";
import LocaleContext from "../../i18n/LocaleContext";
import ArticleIcon from '@mui/icons-material/Article';
import { useTranslation } from 'react-i18next';

function DataExport() {
    const { isSummaryData, isResultDataset, isMatchingMethod, isReplacement, setDataSource, setFile, setMatchingMethod, setGroupIndicator, setCovariates, setRatio, setRatioNav, setScoreMethod, setAlgorithm, setReplacement, setCaliper, setDisclaimer, setWorkflow, setFullDataset, isGroupIndicator, isVariableGroupIndicator, isResults, isCovariates, isRatio, isScoreMethod, isAlgorithm, isCaliper, isToleranceRange, isMatchingVariables, isAllMatchingVariables, isMatchingTolerances, isAllCovariates, isColumnNames } = useContext(AppContext);
    const { user, isAuthenticated, saveMatchingProcess } = useAuth();
    const { t, i18n } = useTranslation();
    const localeContext = useContext(LocaleContext);
    const pdfFont = localeContext?.pdf?.font ?? 'helvetica';
    const locale = i18n.resolvedLanguage ?? i18n.language;
    const [saveDialogOpen, setSaveDialogOpen] = useState(false);
    const [processName, setProcessName] = useState('');
    const [saving, setSaving] = useState(false);

    const columnHeader0 = isGroupIndicator === 'defaultGroupIndicator'? `${isVariableGroupIndicator}=0` : `${isGroupIndicator}=0`;
    const columnHeader1 = isGroupIndicator === 'defaultGroupIndicator' ? `${isVariableGroupIndicator}=1` : `${isGroupIndicator}=1`;

    const localizedBalance = (value) => {
        if (value === 'Balanced') return t('results:status.balanced');
        if (value === 'Not Balanced') return t('results:status.notBalanced');
        return value || t('results:status.balanced');
    };

    // Shared data preparation for the PDF and Markdown exports of the matching protocol
    const buildProtocolData = () => {
        const tableColumn = [
            t('export:protocol.colVariable'),
            columnHeader0,
            columnHeader1,
            t('export:protocol.colDifference'),
            columnHeader0,
            columnHeader1,
            t('export:protocol.colDifference'),
            t('export:protocol.colBalance')
        ];
        const tableRows = [];

        // Fixed 4 decimals so the decimal marks line up; non-numbers (e.g. the balance status) pass through
        const formatProtocolNumber = (parsedValue) =>
            formatNumber(parsedValue, locale, { minimumFractionDigits: 4, maximumFractionDigits: 4 });

        isSummaryData.forEach((variable, index) => {
            console.log(`Protokoll Export - Variable ${index}:`, variable);

            const ticketData = [
                variable.row_names || "",
                formatProtocolNumber(variable.unadjusted_means_treated),
                formatProtocolNumber(variable.unadjusted_means_control),
                formatProtocolNumber(variable.unadjusted_mean_diff),
                formatProtocolNumber(variable.adjusted_means_treated),
                formatProtocolNumber(variable.adjusted_means_control),
                formatProtocolNumber(variable.adjusted_mean_diff),
                localizedBalance(variable.balance_covariates_post_matching),
            ];

            console.log(`Protokoll Export - Processed ticketData for variable ${index}:`, ticketData);
            tableRows.push(ticketData);
        });

        const parameterRows = buildMatchingParameterRows({
            t,
            isMatchingMethod,
            isGroupIndicator,
            isVariableGroupIndicator,
            isAllCovariates,
            isAllMatchingVariables,
            isRatio,
            isScoreMethod,
            isAlgorithm,
            isReplacement,
            isCaliper,
            isMatchingTolerances,
        });

        // Same source as the results screen (calculateMatchingVariableCounts) so the export cannot diverge; the result-key union
        // would undercount because jsonlite drops keys that are NA in every row
        const variableCounts = calculateMatchingVariableCounts(isColumnNames, isMatchingMethod);
        const firstSummaryRow = isSummaryData[0] || {};
        const preCases = Number(firstSummaryRow.prematch_cases);
        const preControls = Number(firstSummaryRow.prematch_controls);
        const postCases = Number(firstSummaryRow.postmatch_cases);
        const postControls = Number(firstSummaryRow.postmatch_controls);
        const counts = variableCounts.preMatchingVariableCount > 0 && [preCases, preControls, postCases, postControls].every(Number.isFinite)
            ? {
                preMatchingVariableCount: variableCounts.preMatchingVariableCount,
                postMatchingVariableCount: variableCounts.postMatchingVariableCount,
                preCases, preControls, postCases, postControls,
            }
            : null;

        return { tableColumn, tableRows, parameterRows, counts };
    };

    const Matchingprotokoll = () => {
        if (!isSummaryData || !Array.isArray(isSummaryData) || isSummaryData.length === 0) {
            alert(t('export:error.noSummaryData'));
            return;
        }

        const protocolData = buildProtocolData();

        const newDoc = buildProtocolPdf({ t, locale, font: pdfFont, protocolData });
        newDoc.save(`${t('export:filename.protocol')}_${formatFilenameTimestamp()}.pdf`);
    };

    const downloadCSV = () => {
        if (!isResultDataset || !Array.isArray(isResultDataset) || isResultDataset.length === 0) {
            alert(t('export:error.noResultData'));
            return;
        }

        console.log("CSV Export - isResultDataset:", isResultDataset);

        // Header: named dataset columns first (all-NA columns survive jsonlite's omission of NA keys), leftover result keys appended
        const datasetColumns = (Array.isArray(isColumnNames) ? isColumnNames : [])
            .filter(name => typeof name === 'string' && name.trim() !== '');
        const allKeys = [...new Set(isResultDataset.flatMap(row => Object.keys(row)))];
        const firstRowKeys = Object.keys(isResultDataset[0]);
        const headers = datasetColumns.length > 0
            ? datasetColumns.concat(allKeys.filter(key => !datasetColumns.includes(key)))
            : firstRowKeys.concat(allKeys.filter(key => !firstRowKeys.includes(key)));

        // With replacement, MatchIt assigns no pair IDs (one control can serve several pairs) and match.data() drops the MatchingID column entirely
        const hasMatchingID = isResultDataset.some(
            row => Object.prototype.hasOwnProperty.call(row, 'MatchingID')
        );
        if (!hasMatchingID) {
            alert(t('export:csv.pairIdNotice'));
        }

        const csvContent = buildResultCsv(headers, isResultDataset);

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');

        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);

            link.setAttribute('download', `${t('export:filename.dataset')}_${formatFilenameTimestamp()}.csv`);

            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    // Markdown export of the matching protocol: same content as the PDF, formatting in model/protokollMarkdown.js
    const downloadMarkdown = () => {
        if (!isSummaryData || !Array.isArray(isSummaryData) || isSummaryData.length === 0) {
            alert(t('export:error.noSummaryData'));
            return;
        }

        const markdown = buildMatchingProtokollMarkdown({ t, locale, ...buildProtocolData() });

        const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });
        const link = document.createElement('a');

        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);

            link.setAttribute('download', `${t('export:filename.protocol')}_${formatFilenameTimestamp()}.md`);

            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const handleSaveProcess = () => {
        if (!isAuthenticated) {
            alert(t('export:saveTemplate.mustBeLoggedIn'));
            return;
        }
        setSaveDialogOpen(true);
    };

    const saveCurrentProcess = async () => {
        if (!processName.trim()) {
            alert(t('export:saveTemplate.enterName'));
            return;
        }

        setSaving(true);

        try {
            // Stable wire/DB contract: distinct snake_case domain fields, stable enum codes,
            // separate caliper/matching_tolerances and covariates/matching_variables, JSON null for missing values.
            const backendData = {
                group_indicator: null,
                covariates: null,
                matching_variables: null,
                matching_method: null,
                score_method: null,
                algorithm: null,
                replace: false,
                ratio: null,
                caliper: null,
                matching_tolerances: null,
                result_dataset_json: '',
            };

            if (isMatchingMethod === "Propensity Score") {
                backendData.matching_method = 'propensity_score';

                // Effective group indicator: target variable if set, otherwise the chosen group indicator (mirrors the protocol column heads)
                backendData.group_indicator = isGroupIndicator !== "defaultGroupIndicator"
                    ? isGroupIndicator
                    : (isVariableGroupIndicator && isVariableGroupIndicator !== 'defaultVariableGroupIndicator'
                        ? isVariableGroupIndicator
                        : null);

                if (isAllCovariates && Array.isArray(isAllCovariates)) {
                    backendData.covariates = isAllCovariates.map(variable =>
                        typeof variable === 'object' && variable !== null
                            ? variable.var || variable.name || variable.label || variable.text || variable
                            : variable
                    ).filter(name => name);
                }

                backendData.algorithm = toAlgorithmCode(isAlgorithm) ?? 'nearest';

                backendData.score_method = toScoreMethodCode(isScoreMethod);

                backendData.replace = isReplacement === "TRUE" || isReplacement === true;
                backendData.ratio = isRatio !== "defaultRatio" ? parseInt(isRatio) : 1;

                if (isCaliper && isCaliper !== "defaultCaliper") {
                    backendData.caliper = parseFloat(isCaliper);
                }

            } else if (isMatchingMethod === "Exaktes Matching") {
                backendData.matching_method = 'variable_matching';

                backendData.group_indicator = isVariableGroupIndicator || null;

                if (isAllMatchingVariables) {
                    const extractVariableNames = (variables) => {
                        if (Array.isArray(variables)) {
                            return variables.map(variable => {
                                if (typeof variable === 'object' && variable !== null) {
                                    return variable.var || variable.name || variable.label || variable.text || '';
                                }
                                return variable;
                            }).filter(name => name);
                        } else if (typeof variables === 'object' && variables !== null) {
                            const name = variables.var || variables.name || variables.label || variables.text || '';
                            return name ? [name] : [];
                        }
                        return [variables];
                    };
                    backendData.matching_variables = extractVariableNames(isAllMatchingVariables);
                }

                backendData.ratio = isRatio !== "defaultRatio" ? parseInt(isRatio) : 1;

                // Tolerances are stored per unique column name (matching_tolerances maps
                // column → numeric tolerance); entries without a parseable value are skipped.
                if (isMatchingTolerances && isMatchingTolerances !== '') {
                    const toleranceValues = Array.isArray(isMatchingTolerances)
                        ? isMatchingTolerances
                        : [isMatchingTolerances];
                    const tolerancesByName = {};
                    (backendData.matching_variables || []).forEach((name, index) => {
                        const rawValue = toleranceValues[index];
                        if (rawValue === undefined || rawValue === null) return;
                        const parsedValue = typeof rawValue === 'number'
                            ? rawValue
                            : parseFloat(String(rawValue).trim());
                        if (Number.isFinite(parsedValue)) {
                            tolerancesByName[name] = parsedValue;
                        }
                    });
                    if (Object.keys(tolerancesByName).length > 0) {
                        backendData.matching_tolerances = tolerancesByName;
                    }
                }
            }

            if (isResultDataset && Array.isArray(isResultDataset)) {
                backendData.result_dataset_json = JSON.stringify(isResultDataset);
            } else {
                backendData.result_dataset_json = JSON.stringify([]);
            }

            console.log('💾 Sending to Django Backend:', backendData);

            const result = await saveMatchingProcess(backendData);

            if (result.success) {
                alert(t('export:saveTemplate.success'));
                setSaveDialogOpen(false);
                setProcessName('');
                console.log('✅ Matching-Vorlage erfolgreich im Backend gespeichert');
            } else {
                throw new Error(result.message || t('export:saveTemplate.errorSaving'));
            }
        } catch (error) {
            console.error('❌ Fehler beim Speichern:', error);
            alert(t('export:saveTemplate.errorSavingTemplate') + error.message);
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        setDisclaimer(false);
    }, [setDisclaimer]);

    function deleteAllData() {
        setDataSource("defaultDataSource");
        setFile("defaultFile");
        setMatchingMethod("defaultMatchingMethod");
        setGroupIndicator("defaultGroupIndicator");
        setCovariates("defaultCovariates");
        setRatio("defaultRatio");
        setRatioNav("defaultRatio");
        setScoreMethod("defaultScoreMethod");
        setAlgorithm("defaultAlgorithm");
        setReplacement("defaultReplacement");
        setCaliper("defaultCaliper");
        setFullDataset("defaultFullDataset");
    };

    return (
        <>
        <Card sx={{ width: "100%", borderRadius: '10px 10px 10px 10px', position: 'relative' }}>
            <CardHeader
                title={t('common:cardHeader.matching')}
                titleTypographyProps={{ fontSize: 14, color: "text.secondary" }}
                sx={{ backgroundColor: "#E9F0FF", minWidth: "100%" }} />
            <CardContent sx={{ backgroundColor: "white", width: "100%" }}>

                <Typography sx={{ fontSize: 18, paddingTop: "1%", paddingBottom: "4%", paddingLeft: "3%" }}>
                    {t('export:title')}
                </Typography>

                <div style={{ display: "flex", justifyContent: "center", paddingTop: "5%", paddingBottom: "15%" }}>
                    <div style={{
                        display: "flex",
                        flexFlow: "row",
                        width: "100%",
                        height: "80%",
                        border: "bold solid",
                        justifyContent: "space-evenly"
                    }}>
                        <Button onClick={() => Matchingprotokoll()} style={{ flexFlow: "column" }}>
                            <SimCardDownloadIcon sx={{ fontSize: "xxx-large" }} /> {t('export:protocolButton')}
                        </Button>
                        <Button onClick={() => downloadMarkdown()} style={{ flexFlow: "column" }}>
                            <ArticleIcon sx={{ fontSize: "xxx-large" }} /> {t('export:protocolMarkdownButton')}
                        </Button>
                        <Button onClick={() => downloadCSV()} style={{ flexFlow: "column" }}>
                            <CollectionsBookmarkIcon sx={{ fontSize: "xxx-large" }} /> {t('export:datasetButton')}
                        </Button>
                        <Button
                            onClick={handleSaveProcess}
                            style={{
                                flexFlow: "column",
                                color: isAuthenticated ? "#1976d2" : "grey"
                            }}
                            disabled={!isAuthenticated}
                        >
                            <DashboardIcon sx={{ fontSize: "xxx-large" }} />{t('export:saveTemplate.dialogTitle')}
                        </Button>
                    </div>
                </div>


            </CardContent>
            <Grid container justifyContent="flex-end" sx={{ position: 'absolute', float: 'right', bottom: 0, gap: '2%', width: '100%', padding: '8px', backgroundColor: '#f5f5f5' }}>
                <Grid item>
                    <Link style={{ textDecoration: "none" }} to='/matching-results'><Button sx={{
                        height: "100%",
                        width: "auto",
                        borderColor: "#1d4189",
                        "&:hover": { backgroundColor: "white", borderColor: "#1d4189" },
                        color: "#1d4189"
                    }} variant="outlined"><ArrowBackIcon />{t('common:button.back')}</Button></Link>
                </Grid>
                <Grid item>
                    <Link style={{ textDecoration: "none" }} onClick={() => {
                        deleteAllData();
                        setWorkflow("home")
                    }} to='/home'><Button sx={{
                        height: "100%",
                        width: "auto",
                        color: "white",
                        border: "none",
                        backgroundColor: "#1d4189",
                        "&:hover": { backgroundColor: "#1d4189" },
                    }}><DoneAllIcon />{t('common:button.end')}</Button></Link>
                </Grid>
            </Grid>
        </Card>

        <Dialog open={saveDialogOpen} onClose={() => setSaveDialogOpen(false)} maxWidth="sm" fullWidth>
            <DialogTitle>{t('export:saveTemplate.dialogTitle')}</DialogTitle>
            <DialogContent>
                <TextField
                    autoFocus
                    margin="dense"
                    label={t('export:saveTemplate.nameLabel')}
                    fullWidth
                    variant="outlined"
                    value={processName}
                    onChange={(e) => setProcessName(e.target.value)}
                    placeholder={t('export:saveTemplate.placeholder')}
                    sx={{ mt: 2 }}
                />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    {t('export:saveTemplate.summaryIntro')}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1, pl: 2 }}>
                    • {t('profile:config.method')} {matchingMethodLabel(isMatchingMethod, t)}<br/>
                    {isMatchingMethod === "Propensity Score" ? (
                        <>
                            {isGroupIndicator && isGroupIndicator !== "defaultGroupIndicator" && (
                                <>• {t('profile:config.groupIndicator')} {isGroupIndicator}<br/></>
                            )}
                            {isCovariates && isCovariates !== "defaultCovariates" && (
                                <>• {t('profile:config.covariates')} {
                                    (() => {
                                        // isAllCovariates holds the actual variable names; isCovariates
                                        // holds the selected count since the chip states carry raw data.
                                        if (Array.isArray(isAllCovariates) && isAllCovariates.length > 0) {
                                            return isAllCovariates.map(variable =>
                                                typeof variable === 'object' && variable !== null
                                                    ? variable.var || variable.name || variable.label || variable.text || variable
                                                    : variable
                                            ).filter(name => name).join(', ');
                                        }

                                        return t('export:saveTemplate.covariatesUnavailable');
                                    })()
                                }<br/></>
                            )}
                            {isRatio && isRatio !== "defaultRatio" && (
                                <>• {t('profile:config.ratio')} 1:{isRatio}<br/></>
                            )}
                            {isScoreMethod && isScoreMethod !== "defaultScoreMethod" && (
                                <>• {t('profile:config.scoreMethod')} {scoreMethodLabel(isScoreMethod, t)}<br/></>
                            )}
                            {isAlgorithm && isAlgorithm !== "defaultAlgorithm" && (
                                <>• {t('profile:config.algorithm')} {algorithmLabel(isAlgorithm, t)}<br/></>
                            )}
                            {isCaliper && isCaliper !== "defaultCaliper" && (
                                <>• {t('profile:config.caliper')} ±{isCaliper}<br/></>
                            )}
                            {isReplacement !== undefined && (
                                <>• {t('profile:config.replacement')} {isReplacement === "TRUE" || isReplacement === true ? t('profile:config.yes') : t('profile:config.no')}<br/></>
                            )}
                        </>
                    ) : isMatchingMethod === "Exaktes Matching" ? (
                        <>
                            {isVariableGroupIndicator && (
                                <>• {t('profile:config.comparisonGroups')} {isVariableGroupIndicator}<br/></>
                            )}
                            {isAllMatchingVariables && isAllMatchingVariables !== '' && (
                                <>• {t('profile:config.matchingVariables')} {
                                    Array.isArray(isAllMatchingVariables)
                                        ? isAllMatchingVariables.map(variable =>
                                            typeof variable === 'object' && variable !== null
                                                ? variable.var || variable.name || variable.label || variable.text || ''
                                                : variable
                                          ).filter(name => name).join(', ')
                                        : (typeof isAllMatchingVariables === 'object' && isAllMatchingVariables !== null
                                            ? isAllMatchingVariables.var || isAllMatchingVariables.name || isAllMatchingVariables.label || isAllMatchingVariables.text || ''
                                            : isAllMatchingVariables)
                                }<br/></>
                            )}
                            {isMatchingTolerances && isMatchingTolerances !== '' && (
                                <>• {t('profile:config.matchingTolerances')} {
                                    Array.isArray(isMatchingTolerances)
                                        ? isMatchingTolerances.map(tol => typeof tol === 'string' ? tol.trim() : tol).join(', ')
                                        : (typeof isMatchingTolerances === 'object'
                                            ? JSON.stringify(isMatchingTolerances)
                                            : isMatchingTolerances)
                                }<br/></>
                            )}
                            {isRatio && isRatio !== "defaultRatio" && (
                                <>• {t('profile:config.ratio')} 1:{isRatio}<br/></>
                            )}
                        </>
                    ) : (
                        <>• {t('profile:config.algorithm')} {algorithmLabel(isAlgorithm, t)}<br/></>
                    )}
                </Typography>
            </DialogContent>
            <DialogActions>
                <Button onClick={() => setSaveDialogOpen(false)} disabled={saving}>
                    {t('common:button.cancel')}
                </Button>
                <Button
                    onClick={saveCurrentProcess}
                    variant="contained"
                    disabled={saving || !processName.trim()}
                    sx={{
                        backgroundColor: "#1d4189",
                        "&:hover": { backgroundColor: "#1d4189" }
                    }}
                >
                    {saving ? t('export:saveTemplate.saving') : t('export:saveTemplate.save')}
                </Button>
            </DialogActions>
        </Dialog>
        </>
    );
}

export default DataExport;
