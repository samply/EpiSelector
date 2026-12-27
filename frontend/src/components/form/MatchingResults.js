import * as React from 'react';
import { useContext, useEffect, useState } from 'react';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';

import { visitedSite } from "../NavB";
import Button from "@mui/material/Button";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { CardHeader, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from "@mui/material";
import Card from "@mui/material/Card";
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import Cancel from '@mui/icons-material/Cancel';
import AppContext from '../../AppContext';
import { calculateMatchingVariableCounts } from '../../model/matchingVariableCounts';
import Grid from '@mui/material/Grid';
import IconButton from "@mui/material/IconButton";
import Alert from "@mui/material/Alert";
import CloseIcon from "@mui/icons-material/Close";
import { AlertTitle } from "@mui/lab";
import { API_BASE_URL } from '../../apiBaseUrl';
import { BALANCE_THRESHOLD } from '../../matchingConfig';
import { isPropensityScoreMethod, isVariableMatchingMethod, toAlgorithmCode } from '../../model/wireContract';
import { formatNumber } from '../../i18n/localeFormat';
import { useTranslation } from 'react-i18next';


// Derives the wire-level domain fields from the internal state values. Distinct
// snake_case keys and stable codes are applied by buildMatchingQuery; the distance
// metric (glm/mahalanobis) is derived inside the R adapter and is never sent.
function deriveWireFields({ isMatchingMethod, isAlgorithm, isReplacement, isGroupIndicator, isVariableGroupIndicator, covariateNamesCsv, matchingVariableNamesCsv }) {
    if (isVariableMatchingMethod(isMatchingMethod)) {
        return {
            groupIndicator: isVariableGroupIndicator,
            covariates: '',
            matchingVariables: matchingVariableNamesCsv,
            matchingMethod: 'variable_matching',
            algorithm: '',
            // Variable matching is computed without replacement (unchanged behavior).
            replace: 'false',
        };
    }
    if (isPropensityScoreMethod(isMatchingMethod)) {
        return {
            groupIndicator: isGroupIndicator,
            covariates: covariateNamesCsv,
            matchingVariables: '',
            matchingMethod: 'propensity_score',
            algorithm: toAlgorithmCode(isAlgorithm) ?? 'nearest',
            replace: (isReplacement === 'TRUE' || isReplacement === true) ? 'true' : 'false',
        };
    }
    return { groupIndicator: '', covariates: '', matchingVariables: '', matchingMethod: '', algorithm: '', replace: '' };
}

// Caliper (propensity score, scalar) and per-variable matching tolerances (variable
// matching, JSON object of unique column names → numeric tolerances) for the wire query.
function computeToleranceWireValues({ isMatchingMethod, isAlgorithm, isCaliper, isMatchingTolerances, isAllMatchingVariables }) {
    if (isPropensityScoreMethod(isMatchingMethod) && isAlgorithm === 'nearest') {
        const caliperValue = Number(
            typeof isCaliper === 'string'
                ? isCaliper.trim()
                : isCaliper
        );
        return {
            caliper: Number.isFinite(caliperValue) && caliperValue > 0 ? String(caliperValue) : null,
            matchingTolerances: null,
        };
    }
    if (isVariableMatchingMethod(isMatchingMethod) && Array.isArray(isMatchingTolerances) && Array.isArray(isAllMatchingVariables)) {
        const tolerances = {};
        for (let i = 0; i < isMatchingTolerances.length; i++) {
            const toleranceValue = isMatchingTolerances[i];

            // Only tolerances that are actually set (not 0, null or empty)
            const isNonZero = toleranceValue &&
                             toleranceValue !== '0.00' &&
                             toleranceValue !== '0' &&
                             toleranceValue !== '' &&
                             toleranceValue !== null &&
                             parseFloat(toleranceValue) !== 0;

            if (!isNonZero || !isAllMatchingVariables[i]) continue;
            const entry = isAllMatchingVariables[i];
            const variableName = entry.var || entry.variable || entry.name || String(entry);
            const parsedValue = parseFloat(toleranceValue);
            if (Number.isFinite(parsedValue)) {
                tolerances[variableName] = parsedValue;
            }
        }
        return {
            caliper: null,
            matchingTolerances: Object.keys(tolerances).length > 0 ? JSON.stringify(tolerances) : null,
        };
    }
    return { caliper: null, matchingTolerances: null };
}

// Builds the query string for the R-proxied matching endpoints: distinct snake_case
// domain keys, JSON arrays for the variable lists, balance_threshold only for /summary.
function buildMatchingQuery({ wire, toleranceValues, ratio, includeBalanceThreshold }) {
    const namesToArray = (csv) => String(csv || '')
        .split(',')
        .map(name => name.trim())
        .filter(name => name !== '');

    const query = {
        group_indicator: wire.groupIndicator,
        matching_method: wire.matchingMethod,
        replace: wire.replace,
        ratio: ratio ?? '',
    };
    if (wire.matchingMethod === 'propensity_score') {
        query.algorithm = wire.algorithm;
        query.covariates = JSON.stringify(namesToArray(wire.covariates));
        if (toleranceValues.caliper !== null) {
            query.caliper = toleranceValues.caliper;
        }
    } else if (wire.matchingMethod === 'variable_matching') {
        query.matching_variables = JSON.stringify(namesToArray(wire.matchingVariables));
        if (toleranceValues.matchingTolerances !== null) {
            query.matching_tolerances = toleranceValues.matchingTolerances;
        }
    }
    if (includeBalanceThreshold) {
        query.balance_threshold = BALANCE_THRESHOLD;
    }
    return new URLSearchParams(query).toString();
}

function MatchingResults() {
    const { setResults, setSummaryData: setGlobalSummaryData, setResultDataset: setGlobalResultData, isFile, isFullDataset, isAllCovariates, isCovariates, isMatchingMethod, isColumnNames, isObservations, isVariableGroupIndicator, isGroupIndicator, setWorkflow, isReplacement, isToleranceRangeSet, isRatio, isCaliper, isToleranceRange, isAlgorithm, isScoreMethod, isMatchingTolerances, isMatchingVariables, isAllMatchingVariables } = useContext(AppContext);
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage ?? i18n.language;
    const formatDisplayedResult = (value) =>
        formatNumber(value, locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Transform arrays to comma-separated strings once
    const matchingVariableNamesCsv = Array.isArray(isAllMatchingVariables) ? isAllMatchingVariables.map(item => {
        if (typeof item === 'string') return item;
        return item?.var || item?.variable || item?.name || item?.value || String(item);
    }).join(', ') : isAllMatchingVariables;

    const covariateNamesCsv = Array.isArray(isAllCovariates) ? isAllCovariates.map(item => {
        if (typeof item === 'string') return item;
        return item?.var || item?.variable || item?.name || item?.value || String(item);
    }).join(', ') : isAllCovariates;

    console.log("isAllMatchingVariables:", matchingVariableNamesCsv);
    
    // Debug logging to understand the data structure
    console.log("DEBUG - isAllMatchingVariables type:", typeof isAllMatchingVariables);
    console.log("DEBUG - isAllMatchingVariables isArray:", Array.isArray(isAllMatchingVariables));
    console.log("DEBUG - isAllMatchingVariables raw:", isAllMatchingVariables);
    if (Array.isArray(isAllMatchingVariables) && isAllMatchingVariables.length > 0) {
        console.log("DEBUG - First item keys:", Object.keys(isAllMatchingVariables[0]));
        console.log("DEBUG - First item:", isAllMatchingVariables[0]);
    }
    console.log("DEBUG - isAllCovariates type:", typeof isAllCovariates);
    console.log("DEBUG - isAllCovariates isArray:", Array.isArray(isAllCovariates));
    console.log("DEBUG - isAllCovariates raw:", isAllCovariates);
    if (Array.isArray(isAllCovariates) && isAllCovariates.length > 0) {
        console.log("DEBUG - First Kontroll item keys:", Object.keys(isAllCovariates[0]));
        console.log("DEBUG - First Kontroll item:", isAllCovariates[0]);
    }
    

    const [resultData, setLocalResultData] = useState(null);
    const [summaryData, setSummaryData] = useState(null);


    const [isLoading, setIsLoading] = useState(false);

    // Datensatzbeschreibung vor und nach dem Matching, aus den hochgeladenen Daten berechnet (geteilter Helfer,
    // damit der Protokoll-Export dieselben Zahlen zeigt)
    const { preMatchingVariableCount, postMatchingVariableCount: postMatchingVariableCountTotal } = calculateMatchingVariableCounts(isColumnNames, isMatchingMethod);

    const preMatchingObservationCount = Array.isArray(resultData)
        ? resultData.length
        : isObservations;

    const countMatchedObservations = () =>
        Array.isArray(resultData) ? resultData.filter((row) => row['Matching weight'] > 0).length : 0;

    const postMatchingVariableCount = Array.isArray(resultData) ? postMatchingVariableCountTotal : 0;


    useEffect(() => {
        try {
     

            if (isMatchingMethod === "Propensity Score") {
                console.log("Datei: " + isFile);
                console.log("VollständigeDatei:", isFullDataset);
                console.log("MatchingMethode: " + isMatchingMethod);
                console.log("Groupindicator: " + isGroupIndicator);
                console.log("All Kontrollvariablen:", covariateNamesCsv);
                console.log("Kontrollvariablen:", isCovariates);
                console.log("Matchingverhältnis: " + isRatio);
                console.log("Ersetzung: " + isReplacement);
                console.log("Methode für PS-Score: " + isScoreMethod);
                console.log("Matching Algorithmus: " + isAlgorithm);
                console.log("Übereinstimmungswert: " + isCaliper);
                console.log("Toleranzwerte:", isMatchingTolerances);

            }
            else if (isMatchingMethod === "Exaktes Matching") {
                console.log("Datei: " + isFile);
                console.log("VollständigeDatei:", isFullDataset);
                console.log("MatchingMethode: " + isMatchingMethod);
                console.log("Groupindicator: " + isVariableGroupIndicator);
                console.log("All Matchingvariablen:", matchingVariableNamesCsv);
                console.log("Ersetzung: " + isReplacement);
                console.log("Toleranzwerte:", isMatchingTolerances);
                console.log("DEBUG - isToleranceRange in useEffect:", isToleranceRange);
                console.log("DEBUG - isToleranceRangeSet in useEffect:", isToleranceRangeSet);
                console.log("Matchingverhältnis: " + isRatio);
            }

        } catch (error) {
            console.error("Error in useEffect:", error);
            console.log("Fallback: Matching-Konfiguration konnte nicht protokolliert werden");
        }

    }, [isMatchingMethod, isReplacement, isToleranceRangeSet]);





    const receivedResults = (event) => {
        try {
            console.log("Hier startet receivedResults");
            setIsLoading(true);
            setLocalResultData(null); // Reset previous data

           
            // Stable wire contract: derive the domain fields (stable codes; the distance
            // metric is derived inside the R adapter and is never sent).
            const wire = deriveWireFields({ isMatchingMethod, isAlgorithm, isReplacement, isGroupIndicator, isVariableGroupIndicator, covariateNamesCsv, matchingVariableNamesCsv });
            console.log("Wire-Parameter:", wire);
            

            // Caliper/tolerance wire values: only set, non-null, non-zero entries, with the
            // variable-matching tolerances mapped to their unique column names.
            const toleranceValues = computeToleranceWireValues({ isMatchingMethod, isAlgorithm, isCaliper, isMatchingTolerances, isAllMatchingVariables });
            console.log("Tolerance-/Caliper-Wire-Werte:", toleranceValues);


            const baseUrl = `${API_BASE_URL}/control_selection/result_data`;
            const fullUrl = `${baseUrl}?${buildMatchingQuery({ wire, toleranceValues, ratio: isRatio, includeBalanceThreshold: false })}`;

            // Dataset für den Body - jetzt mit verbesserter Typ-Konvertierung
            const bodyData = isFullDataset
            console.log("Sending dataset with improved type conversion:", bodyData);

            // POST-Request mit Fetch API
            fetch(fullUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(bodyData)
            })
                .then(response => {
                    if (!response.ok) {
                        // Console diagnostics stay English; users only see the localized placeholder.
                        console.error("Matching result request failed with status", response.status);
                        return response.json().catch(() => null).then((body) => {
                            if (body && body.code) {
                                console.error("Backend error code:", body.code);
                            }
                            throw new Error(`Matching result request failed with status ${response.status}`);
                        });
                    }
                    return response.json();
                })
                .then(result => {
                    console.log("Antwort vom Server:", result);
                    setLocalResultData(result);
                    setGlobalResultData(result); // Speichere die Result-Daten auch im globalen Context
                    setIsLoading(false);
                })
                .catch(error => {
                    console.error("Fehler beim POST-Aufruf:", error);
                    setIsLoading(false);
                    setLocalResultData(null);
                });
        } catch (error) {
            console.error("Error in receivedResults:", error);
        }

    }  
    



    const receivedSummary = (event) => {
        try {
            console.log("Hier startet receivedSummary");
            setIsLoading(true);
            setSummaryData(null); // Reset previous data

           
            // Stable wire contract: derive the domain fields (stable codes; the distance
            // metric is derived inside the R adapter and is never sent).
            const wire = deriveWireFields({ isMatchingMethod, isAlgorithm, isReplacement, isGroupIndicator, isVariableGroupIndicator, covariateNamesCsv, matchingVariableNamesCsv });
            console.log("Wire-Parameter:", wire);
            

            // Caliper/tolerance wire values: only set, non-null, non-zero entries, with the
            // variable-matching tolerances mapped to their unique column names.
            const toleranceValues = computeToleranceWireValues({ isMatchingMethod, isAlgorithm, isCaliper, isMatchingTolerances, isAllMatchingVariables });
            console.log("Tolerance-/Caliper-Wire-Werte:", toleranceValues);


            const baseUrl = `${API_BASE_URL}/control_selection/summary`;
            const fullUrl = `${baseUrl}?${buildMatchingQuery({ wire, toleranceValues, ratio: isRatio, includeBalanceThreshold: true })}`;

            // Dataset für den Body - jetzt mit verbesserter Typ-Konvertierung
            const bodyData = isFullDataset
            console.log("Sending dataset with improved type conversion:", bodyData);

            // POST-Request mit Fetch API
            fetch(fullUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(bodyData)
            })
                .then(response => {
                    if (!response.ok) {
                        // Console diagnostics stay English; users only see the localized placeholder.
                        console.error("Matching summary request failed with status", response.status);
                        return response.json().catch(() => null).then((body) => {
                            if (body && body.code) {
                                console.error("Backend error code:", body.code);
                            }
                            throw new Error(`Matching summary request failed with status ${response.status}`);
                        });
                    }
                    return response.json();
                })
                .then(result => {
                    console.log("Antwort vom Server - Summary:", result);
                    setSummaryData(result);
                    setResults(result); // Speichere auch die Summary-Daten im AppContext für DataExport
                    setGlobalSummaryData(result); // Speichere Summary-Daten auch im globalen Context
                    setIsLoading(false);
                })
                .catch(error => {
                    console.error("Fehler beim POST-Aufruf:", error);
                    setIsLoading(false);
                    setSummaryData(null);
                });
        } catch (error) {
            console.error("Error in receivedResults:", error);
        }

    }  
















    // useEffect to call receivedResults only once when component mounts
    useEffect(() => {
        receivedResults("start");
        receivedSummary("start");
    }, []); // Empty dependency array means this runs only once on mount

    let backFunction = () => {
        if (isMatchingMethod === "Exaktes Matching") {
            return "/matching-ratio";
        } else {
            return "/propensity-score-caliper";
        }
    };

    const [open, setOpen] = React.useState(false);
    const [isPlaceholder, setPlaceholder] = React.useState(true);

    const noMatches = () => {
        if (isMatchingMethod === "Exaktes Matching" && isToleranceRangeSet === "FALSE") {
            return <div>
                <Alert style={{ maxWidth: "82%", marginLeft: "7%", backgroundColor: '#fdeded' }} action={
                    <IconButton
                        aria-label="close"
                        color="inherit"
                        size="small"
                        onClick={() => {
                            setOpen(false);
                            setPlaceholder(true);
                        }}
                    >
                    </IconButton>
                }
                    sx={{ mb: 2 }} severity="error">
                    <AlertTitle> <strong>{t('results:noPairs.title')}</strong></AlertTitle>
                    {t('results:noPairs.body')}
                </Alert></div>
        }
    }

    const columnHeader0 = isGroupIndicator === 'defaultGroupIndicator' ? `${isVariableGroupIndicator}=0` : `${isGroupIndicator}=0`;
    const columnHeader1 = isGroupIndicator === 'defaultGroupIndicator' ? `${isVariableGroupIndicator}=1` : `${isGroupIndicator}=1`;
    const resultTableNeedsScroll = Array.isArray(summaryData) && summaryData.length > 6;


    return (
        <Card sx={{ width: "100%", borderRadius: '10px 10px 10px 10px', position: 'relative' }}>
            <CardHeader
                title={t('common:cardHeader.matching')}
                titleTypographyProps={{ fontSize: 14, color: "text.secondary" }}
                sx={{ backgroundColor: "#E9F0FF", minWidth: "100%" }} />

            <CardContent sx={{ backgroundColor: "white", width: "100%" }}>
                <div style={{ width: "95%", flexFlow: "row", paddingLeft: "0.5%" }}>
                    <Typography sx={{ fontSize: 18 }}>
                        {t('results:title')}
                    </Typography>

                    <Typography style={{ fontSize: "10px", fontWeight: "bold", float: "right" }}>

                        {t('results:countsPre', { variables: preMatchingVariableCount, observations: preMatchingObservationCount })} <br />
                        {t('results:countsPost', { variables: postMatchingVariableCount, observations: countMatchedObservations() })}
                    </Typography>
                </div>

                <div style={{
                    maxHeight: "1000px",
                    flexFlow: "column",
                    paddingTop: "0%",
                    paddingLeft: "1%",
                    width: "95%",
                    overflowY: "auto",
                    marginBottom: "1%"
                }}>

                    <div style={{ maxHeight: "400px", overflowY: "auto" }}>
                        <TableContainer component={Paper}>
                            <Table sx={{ minWidth: 210, fontSize: "x-small" }} size="small" aria-label={t('results:title')}>
                                <TableBody>
                                    <TableRow sx={{ height: '30px' }}>
                                        <TableCell align="center" colSpan={4} sx={{
                                            border: 'solid 2px',
                                            backgroundColor: "#1d4189",
                                            color: "white",
                                            fontSize: "medium",
                                            padding: "4px"
                                        }}>
                                            {t('results:colPreMatching')}
                                        </TableCell>
                                        <TableCell align="center" colSpan={5} sx={{
                                            border: 'solid 2px',
                                            backgroundColor: "#1d4189",
                                            color: "white",
                                            fontSize: "medium",
                                            padding: "4px",
                                            borderLeft: "solid 1px white"
                                        }}>
                                            {t('results:colPostMatching')}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow sx={{ height: '30px' }}>
                                        <TableCell sx={{ backgroundColor: "#E8E9EB", fontSize: "small", padding: "4px" }}
                                            align="center">{t('results:colVariable')}</TableCell>
                                        <TableCell sx={{ backgroundColor: "#E8E9EB", fontSize: "small", padding: "4px" }}
                                            align="center">{columnHeader0}</TableCell>
                                        <TableCell sx={{ backgroundColor: "#E8E9EB", fontSize: "small", padding: "4px" }}
                                            align="center">{columnHeader1}</TableCell>
                                        <TableCell sx={{ backgroundColor: "#E8E9EB", fontSize: "small", padding: "4px" }}
                                            align="center">{t('results:colDifference')}</TableCell>
                                        <TableCell sx={{ backgroundColor: "#E8E9EB", fontSize: "small", padding: "4px" }}
                                            align="center">{columnHeader0}</TableCell>
                                        <TableCell sx={{ backgroundColor: "#E8E9EB", fontSize: "small", padding: "4px" }}
                                            align="center">{columnHeader1}</TableCell>
                                        <TableCell sx={{ backgroundColor: "#E8E9EB", fontSize: "small", padding: "4px" }}
                                            align="center">{t('results:colDifference')}</TableCell>
                                        <TableCell colSpan={2}
                                            sx={{ backgroundColor: "#E8E9EB", fontSize: "small", padding: "4px" }}
                                            align="center">{t('results:colBalance')}</TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </TableContainer>
                        <div style={{
                            maxHeight: resultTableNeedsScroll ? "300px" : "none",
                            overflowY: resultTableNeedsScroll ? "auto" : "visible",
                            overflowX: "hidden"
                        }}>
                            <TableContainer component={Paper} style={{ overflowX: "none" }}>
                                <Table sx={{ fontSize: "small", border: '1px solid #ddd' }} size="small"
                                    aria-label={t('results:title')}>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow>
                                                <TableCell colSpan={9} style={{ textAlign: "center", padding: "20px" }}>
                                                    {t('results:loading')}
                                                </TableCell>
                                            </TableRow>
                                        ) : summaryData && Array.isArray(summaryData) ? (
                                            summaryData.map((item, index) => (
                                                <TableRow key={index}>
                                                    {Object.entries(item).map(([key, val], index) => {
                                                        // Ignoriere spezifische Spalten
                                                        if (key === "balance_thresholds_post_matching" || 
                                                            key === "postmatch_cases" || 
                                                            key === "postmatch_controls" || 
                                                            key === "prematch_cases" || 
                                                            key === "prematch_controls") {
                                                            return null; // Diese Spalten nicht rendern
                                                        }
                                                        
                                                        if (key === "row_names") {
                                                            // Behandle den Namen anders
                                                            return (
                                                                <TableCell key={index} style={{ textAlign: "left", paddingRight: "2px", padding: "5px", width: '10px' }}>
                                                                    {val}
                                                                </TableCell>

                                                            );
                                                        } else {
                                                            if (val === "Balanced") {
                                                                return (
                                                                    <TableCell key={index} style={{ textAlign: "center", padding: "2px" }}>
                                                                        <CheckCircleIcon style={{ color: "green", background: "none" }} />

                                                                    </TableCell>
                                                                );

                                                            } else if (val === "Not Balanced") {
                                                                return (
                                                                    <TableCell key={index} style={{ textAlign: "center", padding: "2px" }}>
                                                                        <Cancel style={{ color: "red", background: "none" }} />
                                                                    </TableCell>
                                                                );
                                                            } else {
                                                                return (
                                                                    <TableCell key={index} style={{ textAlign: "center", paddingRight: "70px", padding: "8px" }}>
                                                                        {formatDisplayedResult(val)}
                                                                    </TableCell>
                                                                );
                                                            }
                                                        }
                                                    })}
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={9} style={{ textAlign: "center", padding: "20px" }}>
                                                    {t('results:noData')}
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                            {noMatches()}
                        </div>
                    </div>
                </div>


                <Typography style={{ fontSize: "10px", paddingLeft: "1%" }}>
                    <strong>{t('results:legendPsLabel')}</strong> {t('results:legendPsValue')}<br />
                    <strong>{t('results:legendContinuousLabel')}</strong> {t('results:legendContinuousValue')} <br />
                    <strong>{t('results:legendCategoricalLabel')}</strong> {t('results:legendCategoricalValue')} <br />
                </Typography>


            </CardContent>
            <Grid container justifyContent="flex-end" sx={{ position: 'absolute', float: 'right', bottom: 0, gap: '2%', width: '100%', padding: '8px', backgroundColor: '#f5f5f5' }}>
                <Grid item> <Link style={{ textDecoration: "none" }} onClick={() => {
                    if (isMatchingMethod === "Exaktes Matching") {
                        setWorkflow("matchingRatio");
                    } else {
                        setWorkflow("covariates")
                    }
                }} to={backFunction()}><Button sx={{
                    height: "100%",
                    width: "auto",
                    borderColor: "#1d4189",
                    "&:hover": { backgroundColor: "white", borderColor: "#1d4189" },
                    color: "#1d4189"
                }} variant="outlined"><ArrowBackIcon />{t('common:button.back')}</Button></Link>
                </Grid>
                                <Grid item>
                    <Link style={{ textDecoration: "none" }} to='/data-export' onClick={() => {
                        visitedSite("data-export");
                        setWorkflow("dataExport")
                    }}><Button sx={{
                        height: "100%",
                        width: "auto",
                        color: "white",
                        border: "none",
                        backgroundColor: "#1d4189",
                        "&:hover": { backgroundColor: "#1d4189" }
                    }} variant="filled">{t('common:button.next')}<ArrowForwardIcon /></Button></Link>
                </Grid>
            </Grid>
        </Card>
    );
}

export default MatchingResults;
