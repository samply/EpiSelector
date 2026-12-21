import '../../App.css';
import * as React from 'react';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import {Link} from 'react-router-dom';
import DeleteIcon from "@mui/icons-material/Delete";
import DoneAllIcon from '@mui/icons-material/DoneAll';
import SimCardDownloadIcon from '@mui/icons-material/SimCardDownload';
import CollectionsBookmarkIcon from '@mui/icons-material/CollectionsBookmark';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import {CardHeader} from "@mui/material";
import Card from "@mui/material/Card";
import {useContext, useEffect, useState} from "react";
import jsPDF from "jspdf";
import "jspdf-autotable";
import AppContext from '../../AppContext';
import {visitedSite} from "../NavB";
import Grid from '@mui/material/Grid';
import { useAuth } from '../../context/AuthContext';
import { TextField, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import {matchingMethodLabel} from "../../model/matchingMethodLabel";
import {buildMatchingParameterRows} from "../../model/matchingParameters";
import {calculateMatchingVariableCounts} from "../../model/matchingVariableCounts";
import {buildMatchingProtokollMarkdown} from "../../model/protocolMarkdown";
import ArticleIcon from '@mui/icons-material/Article';

// EpiSelector color scheme (mirrors App.css and component color values)
const PDF_COLORS = {
    primary: [29, 65, 137],        // #1d4189 – primary blue (top nav, buttons)
    accent: [177, 27, 24],         // #b11b18 – accent red (delete actions)
    lightPrimary: [233, 240, 255],  // #e9f0ff – light blue (card heads)
    gridLines: [203, 214, 235],       // light blue for table grid
    textMuted: [102, 102, 102],    // #666666 – secondary text
};

function DataExport() {
    const { isSummaryData, isResultDataset, isMatchingMethod, isReplacement, setDataSource, setFile, setMatchingMethod, setGroupIndicator, setCovariates, setRatio, setRatioNav, setScoreMethod, setAlgorithm, setReplacement, setCaliper, setDisclaimer, setWorkflow, setFullDataset, isGroupIndicator, isVariableGroupIndicator, isResults, isCovariates, isRatio, isScoreMethod, isAlgorithm, isCaliper, isToleranceRange, isMatchingVariables, isAllMatchingVariables, isMatchingTolerances, isAllCovariates, isColumnNames } = useContext(AppContext);
    const { user, isAuthenticated, saveMatchingProcess } = useAuth();
    const [saveDialogOpen, setSaveDialogOpen] = useState(false);
    const [processName, setProcessName] = useState('');
    const [saving, setSaving] = useState(false);

    const columnHeader0 = isGroupIndicator === 'defaultGroupIndicator'? `${isVariableGroupIndicator}=0` : `${isGroupIndicator}=0`;
    const columnHeader1 = isGroupIndicator === 'defaultGroupIndicator' ? `${isVariableGroupIndicator}=1` : `${isGroupIndicator}=1`;

    // Shared data preparation for the PDF and Markdown exports of the matching protocol
    const buildProtocolData = () => {
        const tableColumn = [
            "Variable",
            columnHeader0,
            columnHeader1,
            "Differenz",
            columnHeader0,
            columnHeader1,
            "Differenz",
            "Balance"
        ];        
        const tableRows = [];

        // Fixed 4 decimals so the decimal points line up; non-numbers (e.g. "Balanced") pass through
        const formatProtocolNumber = (parsedValue) => {
            if (parsedValue === null || parsedValue === undefined || parsedValue === '') return '';
            const number = typeof parsedValue === 'number' ? parsedValue : Number(String(parsedValue).trim());
            return Number.isFinite(number) ? number.toFixed(4) : String(parsedValue);
        };

        // No || here: a legitimate 0 would be skipped as falsy
        const firstNonNullishValue = (...values) => values.find(w => w !== null && w !== undefined) ?? '';

        isSummaryData.forEach((variable, index) => {
            console.log(`Protokoll Export - Variable ${index}:`, variable);
            
            const ticketData = [
                variable.row_names || variable.Variable || "",
                formatProtocolNumber(firstNonNullishValue(variable.unadjusted_means_treated, variable.preMatchingIcu_mort0, variable.prematch_mean_treated)),
                formatProtocolNumber(firstNonNullishValue(variable.unadjusted_means_control, variable.preMatchingIcu_mort1, variable.prematch_mean_control)),
                formatProtocolNumber(firstNonNullishValue(variable.unadjusted_mean_diff, variable.preMatchingDif, variable.prematch_mean_diff)),
                formatProtocolNumber(firstNonNullishValue(variable.adjusted_means_treated, variable.postMatchingIcu_mort0, variable.postmatch_mean_treated)),
                formatProtocolNumber(firstNonNullishValue(variable.adjusted_means_control, variable.postMatchingIcu_mort1, variable.postmatch_mean_control)),
                formatProtocolNumber(firstNonNullishValue(variable.adjusted_mean_diff, variable.postMatchingDif, variable.postmatch_mean_diff)),
                variable.balance_covariats_post_matching || variable.balancePostMat || variable.balance_post_matching || "Balanced",
            ];
            
            console.log(`Protokoll Export - Processed ticketData for variable ${index}:`, ticketData);
            tableRows.push(ticketData);
        });

        const parameterRows = buildMatchingParameterRows({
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
            alert("Fehler: Keine Summary-Daten verfügbar. Bitte führen Sie zuerst das Matching durch.");
            return;
        }
        
        const { tableColumn, tableRows, parameterRows, counts } = buildProtocolData();

        const date = new Date().toString().split(" ");
        const dateStr = date[0] + date[1] + date[2] + date[3] + date[4];
        
        const newDoc = new jsPDF();
        
        newDoc.setFontSize(20);
        newDoc.setTextColor(...PDF_COLORS.primary);
        newDoc.setFont('helvetica', 'bold');
        newDoc.text("Matching Protokoll", 14, 15);
        newDoc.setFont('helvetica', 'normal');
        
        let startY = 25;
        if (parameterRows.length > 0) {
            newDoc.autoTable({
                head: [["Matching-Parameter", "Einstellung"]],
                body: parameterRows,
                startY: startY,
                theme: 'grid',
                styles: { lineColor: PDF_COLORS.gridLines },
                columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' } },
                headStyles: { fillColor: PDF_COLORS.primary, textColor: 255 },
                alternateRowStyles: { fillColor: PDF_COLORS.lightPrimary }
            });
            startY = newDoc.lastAutoTable.finalY + 10;
        }
        
        // Break heading + counts + table to a new page when space runs out
        if (startY > 250) {
            newDoc.addPage();
            startY = 15;
        }
        // "Matching Ergebnisse" as a level-1 heading, same style as the document title
        newDoc.setFontSize(20);
        newDoc.setTextColor(...PDF_COLORS.primary);
        newDoc.setFont('helvetica', 'bold');
        newDoc.text("Matching Ergebnisse", 14, startY);
        newDoc.setFont('helvetica', 'normal');
        startY += 10;
        
        if (counts) {
            const { preMatchingVariableCount, postMatchingVariableCount, preCases, preControls, postCases, postControls } = counts;
            newDoc.setFontSize(9);
            newDoc.setTextColor(...PDF_COLORS.accent);
            newDoc.text(`Pre-Matching: ${preMatchingVariableCount} Variablen, ${preCases + preControls} Beobachtungen`, 14, startY);
            newDoc.setTextColor(...PDF_COLORS.primary);
            newDoc.text(`Post-Matching: ${postMatchingVariableCount} Variablen, ${postCases + postControls} Beobachtungen`, 14, startY + 5);
            startY += 5 + 4;
        }
        
        // Columns 1-6 (means/differences) right-aligned so the decimal points line up exactly
        const columnAlignments = ['left', 'right', 'right', 'right', 'right', 'right', 'right', 'center'];
        const headerCells = tableColumn.map((title, index) => ({
            content: title,
            styles: { halign: columnAlignments[index] },
        }));
        
        // Pre/Post band spans the column groups via colSpan (instead of a separate 9-column table)
        const groupHeaderCells = [
            { content: "", styles: { fillColor: PDF_COLORS.lightPrimary } },
            {
                content: "Pre-Matching",
                colSpan: 3,
                styles: { fillColor: PDF_COLORS.accent, textColor: 255, halign: 'center', fontStyle: 'bold' },
            },
            {
                content: "Post-Matching",
                colSpan: 3,
                styles: { fillColor: PDF_COLORS.primary, textColor: 255, halign: 'center', fontStyle: 'bold' },
            },
            { content: "", styles: { fillColor: PDF_COLORS.lightPrimary } },
        ];
        
        newDoc.autoTable({
            head: [groupHeaderCells, headerCells],
            body: tableRows,
            startY: startY,
            theme: 'striped',
            styles: { lineColor: PDF_COLORS.gridLines },
            headStyles: { fillColor: PDF_COLORS.primary, textColor: 255 },
            alternateRowStyles: { fillColor: PDF_COLORS.lightPrimary },
            columnStyles: {
                0: { halign: 'left' },
                1: { halign: 'right' },
                2: { halign: 'right' },
                3: { halign: 'right' },
                4: { halign: 'right' },
                5: { halign: 'right' },
                6: { halign: 'right' },
                7: { halign: 'center' },
            },
        });
        
        // Break legend to a new page when space runs out
        let legendY = newDoc.lastAutoTable.finalY + 6;
        if (legendY > 270) {
            newDoc.addPage();
            legendY = 15;
        }
        newDoc.setFontSize(8);
        newDoc.setTextColor(...PDF_COLORS.textMuted);
        newDoc.text("PS: Propensity Score", 14, legendY);
        newDoc.text("stetige Variablen: Mittelwert bzw. standardisierte Mittelwertsdifferenz (SMD)", 14, legendY + 4);
        newDoc.text("kategoriale Variablen: Anteile bzw. rohe Differenz in den Anteilen", 14, legendY + 8);
        
        newDoc.save(`matchingprotokoll${dateStr}.pdf`);
    };

    const downloadCSV = () => {
        if (!isResultDataset || !Array.isArray(isResultDataset) || isResultDataset.length === 0) {
            alert("Fehler: Keine Result-Daten verfügbar. Bitte führen Sie zuerst das Matching durch.");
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
            alert(
                'Hinweis: Der exportierte Datensatz enthält keine Spalte "MatchingID".\n\n' +
                'Bei Matching mit Zurücklegen (Ersetzung) vergibt MatchIt keine Paar-IDs, da dieselbe ' +
                'Kontrolleinheit mehreren Paaren zugehören kann. Die Spalte erscheint bei Matching ohne ' +
                'Zurücklegen sowie bei Exaktem und Optimalem Matching.'
            );
        }
        
        let csvContent = headers.join(',') + '\n';
        
        isResultDataset.forEach(row => {
            const values = headers.map(header => {
                let value = row[header];
                // Rows without this key (e.g. MatchingID of unmatched units) export as empty cells
                if (value === undefined || value === null) {
                    return '';
                }
                if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
                    value = '"' + value.replace(/"/g, '""') + '"';
                }
                return value;
            });
            csvContent += values.join(',') + '\n';
        });
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            
            const date = new Date().toString().split(" ");
            const dateStr = date[0] + date[1] + date[2] + date[3] + date[4];
            link.setAttribute('download', `matching_datensatz_${dateStr}.csv`);
            
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    // Markdown export of the matching protocol: same content as the PDF, formatting in model/protokollMarkdown.js
    const downloadMarkdown = () => {
        if (!isSummaryData || !Array.isArray(isSummaryData) || isSummaryData.length === 0) {
            alert("Fehler: Keine Summary-Daten verfügbar. Bitte führen Sie zuerst das Matching durch.");
            return;
        }

        const markdown = buildMatchingProtokollMarkdown(buildProtocolData());

        const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });
        const link = document.createElement('a');

        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);

            const date = new Date().toString().split(" ");
            const dateStr = date[0] + date[1] + date[2] + date[3] + date[4];
            link.setAttribute('download', `matchingprotokoll${dateStr}.md`);

            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const handleSaveProcess = () => {
        if (!isAuthenticated) {
            alert('Sie müssen angemeldet sein, um eine Maske zu speichern.');
            return;
        }
        setSaveDialogOpen(true);
    };

    const saveCurrentProcess = async () => {
        if (!processName.trim()) {
            alert('Bitte geben Sie einen Namen für die Maske ein.');
            return;
        }

        setSaving(true);
        
        try {
            const backendData = {
                groupindicator: null,
                controllvariables: [],
                mmethod: isMatchingMethod || null,
                mdistance: null,
                mscoremethod: null,
                mreplace: false,
                mratio: null,
                mcaliper: null,
                mcalipervariables: null,
                dataset_json: '',
            };

            if (isMatchingMethod === "Propensity Score") {
                // Effective group indicator: target variable if set, otherwise the chosen group indicator (mirrors the protocol column heads)
                backendData.groupindicator = isGroupIndicator !== "defaultGroupIndicator"
                    ? isGroupIndicator
                    : (isVariableGroupIndicator && isVariableGroupIndicator !== 'defaultVariableGroupIndicator'
                        ? isVariableGroupIndicator
                        : null);
                
                if (isAllCovariates && Array.isArray(isAllCovariates)) {
                    backendData.controllvariables = isAllCovariates.map(variable =>
                        typeof variable === 'object' && variable !== null 
                            ? variable.var || variable.name || variable.label || variable.text || variable
                            : variable
                    ).filter(name => name);
                }
                
                backendData.mdistance = isAlgorithm !== "defaultAlgorithm" ? isAlgorithm : 'nearest';
                
                backendData.mscoremethod = isScoreMethod && isScoreMethod !== "defaultScoreMethod" ? isScoreMethod : null;
                
                backendData.mreplace = isReplacement === "TRUE" || isReplacement === true;
                backendData.mratio = isRatio !== "defaultRatio" ? parseInt(isRatio) : 1;
                
                if (isCaliper && isCaliper !== "defaultCaliper") {
                    backendData.mcaliper = parseFloat(isCaliper);
                }
                
            } else if (isMatchingMethod === "Exaktes Matching") {
                backendData.groupindicator = isVariableGroupIndicator || null;
                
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
                    backendData.controllvariables = extractVariableNames(isAllMatchingVariables);
                }
                
                backendData.mdistance = 'exact';
                backendData.mratio = isRatio !== "defaultRatio" ? parseInt(isRatio) : 1;
                
                // Tolerances stored per-variable so each entry maps to mcalipervariables (parseFloat on the whole array would only take the first value)
                if (isMatchingTolerances && isMatchingTolerances !== '') {
                    backendData.mcaliper = Array.isArray(isMatchingTolerances)
                        ? isMatchingTolerances.map(toleranceValue => {
                            if (typeof toleranceValue === 'number') return Number.isFinite(toleranceValue) ? toleranceValue : null;
                            if (typeof toleranceValue === 'string' && toleranceValue.trim() !== '') {
                                const parsedValue = parseFloat(toleranceValue.trim());
                                return Number.isFinite(parsedValue) ? parsedValue : null;
                            }
                            return null;
                        })
                        : parseFloat(isMatchingTolerances);
                    backendData.mcalipervariables = backendData.controllvariables;
                }
            }

            if (isResultDataset && Array.isArray(isResultDataset)) {
                backendData.dataset_json = JSON.stringify(isResultDataset);
            } else {
                backendData.dataset_json = JSON.stringify([]);
            }

            console.log('💾 Sending to Django Backend:', backendData);
            
            const result = await saveMatchingProcess(backendData);
            
            if (result.success) {
                alert('Maske erfolgreich gespeichert!');
                setSaveDialogOpen(false);
                setProcessName('');
                console.log('✅ Matching-Prozess erfolgreich im Backend gespeichert');
            } else {
                throw new Error(result.message || 'Fehler beim Speichern');
            }
        } catch (error) {
            console.error('❌ Fehler beim Speichern:', error);
            alert('Fehler beim Speichern der Maske: ' + error.message);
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
                title="Matching"
                titleTypographyProps={{ fontSize: 14, color: "text.secondary" }}
                sx={{ backgroundColor: "#E9F0FF", minWidth: "100%" }} />
            <CardContent sx={{ backgroundColor: "white", width: "100%" }}>

                <Typography sx={{ fontSize: 18, paddingTop: "1%", paddingBottom: "4%", paddingLeft: "3%" }}>
                    Datenexport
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
                            <SimCardDownloadIcon sx={{ fontSize: "xxx-large" }} /> Matchingprotokoll <br />herunterladen (PDF)
                        </Button>
                        <Button onClick={() => downloadMarkdown()} style={{ flexFlow: "column" }}>
                            <ArticleIcon sx={{ fontSize: "xxx-large" }} /> Matchingprotokoll <br />herunterladen (Markdown)
                        </Button>
                        <Button onClick={() => downloadCSV()} style={{ flexFlow: "column" }}>
                            <CollectionsBookmarkIcon sx={{ fontSize: "xxx-large" }} /> Datensatz <br /> herunterladen
                        </Button>
                        <Button 
                            onClick={handleSaveProcess} 
                            style={{ 
                                flexFlow: "column", 
                                color: isAuthenticated ? "#1976d2" : "grey" 
                            }}
                            disabled={!isAuthenticated}
                        >
                            <DashboardIcon sx={{ fontSize: "xxx-large" }} />Maske speichern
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
                    }} variant="outlined"><ArrowBackIcon />Zurück</Button></Link>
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
                    }}><DoneAllIcon />Beenden</Button></Link>
                </Grid>
            </Grid>
        </Card>

        <Dialog open={saveDialogOpen} onClose={() => setSaveDialogOpen(false)} maxWidth="sm" fullWidth>
            <DialogTitle>Maske speichern</DialogTitle>
            <DialogContent>
                <TextField
                    autoFocus
                    margin="dense"
                    label="Name der Maske"
                    fullWidth
                    variant="outlined"
                    value={processName}
                    onChange={(e) => setProcessName(e.target.value)}
                    placeholder="z. B. Herzinsuffizienz-Studie 2024"
                    sx={{ mt: 2 }}
                />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    Die folgenden Einstellungen werden gespeichert:
                </Typography>
                <Typography variant="body2" sx={{ mt: 1, pl: 2 }}>
                    • Matching-Methode: {matchingMethodLabel(isMatchingMethod)}<br/>
                    {isMatchingMethod === "Propensity Score" ? (
                        <>
                            {isGroupIndicator && isGroupIndicator !== "defaultGroupIndicator" && (
                                <>• Zielvariable: {isGroupIndicator}<br/></>
                            )}
                            {isCovariates && isCovariates !== "defaultCovariates" && isCovariates.length > 0 && (
                                <>• Kontrollvariablen: {
                                    (() => {
                                        // isAllCovariates holds the actual variable names; isCovariates may hold a display string
                                        const variables = isAllCovariates || isCovariates;
                                        console.log('DEBUG variables:', variables, 'Type:', typeof variables, 'IsArray:', Array.isArray(variables));
                                        
                                        if (Array.isArray(variables)) {
                                            return variables.map(variable => 
                                                typeof variable === 'object' && variable !== null 
                                                    ? variable.var || variable.name || variable.label || variable.text || variable
                                                    : variable
                                            ).filter(name => name).join(', ');
                                        }
                                        
                                        if (typeof variables === 'string' && variables.includes('Kontrollvariablen')) {
                                            return 'Kontrollvariablen ausgewählt (Details nicht verfügbar)';
                                        }
                                        
                                        return variables;
                                    })()
                                }<br/></>
                            )}
                            {isRatio && isRatio !== "defaultRatio" && (
                                <>• Verhältnis: 1:{isRatio}<br/></>
                            )}
                            {isScoreMethod && isScoreMethod !== "defaultScoreMethod" && (
                                <>• Score-Methode: {isScoreMethod}<br/></>
                            )}
                            {isAlgorithm && isAlgorithm !== "defaultAlgorithm" && (
                                <>• Algorithmus: {isAlgorithm}<br/></>
                            )}
                            {isCaliper && isCaliper !== "defaultCaliper" && (
                                <>• Übereinstimmungswert: ±{isCaliper}<br/></>
                            )}
                            {isReplacement !== undefined && (
                                <>• Ersetzung: {isReplacement === "TRUE" || isReplacement === true ? 'Ja' : 'Nein'}<br/></>
                            )}
                        </>
                    ) : isMatchingMethod === "Exaktes Matching" ? (
                        <>
                            {isVariableGroupIndicator && (
                                <>• Vergleichsgruppen: {isVariableGroupIndicator}<br/></>
                            )}
                            {isAllMatchingVariables && isAllMatchingVariables !== '' && (
                                <>• Matching-Variablen: {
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
                                <>• Matching-Toleranz: {
                                    Array.isArray(isMatchingTolerances)
                                        ? isMatchingTolerances.map(tol => typeof tol === 'string' ? tol.trim() : tol).join(', ')
                                        : (typeof isMatchingTolerances === 'object'
                                            ? JSON.stringify(isMatchingTolerances)
                                            : isMatchingTolerances)
                                }<br/></>
                            )}
                            {isRatio && isRatio !== "defaultRatio" && (
                                <>• Matching-Verhältnis: 1:{isRatio}<br/></>
                            )}
                        </>
                    ) : (
                        <>• Algorithmus: {isAlgorithm}<br/></>
                    )}
                </Typography>
            </DialogContent>
            <DialogActions>
                <Button onClick={() => setSaveDialogOpen(false)} disabled={saving}>
                    Abbrechen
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
                    {saving ? 'Speichern...' : 'Speichern'}
                </Button>
            </DialogActions>
        </Dialog>
        </>
    );
}

export default DataExport;
