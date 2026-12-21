import './App.css';
import TopNav from "./components/TopNav";
import NavB from './components/NavB'
import MainPage from './components/form/Mainpage';
import UploadData from './components/form/dataimport/UploadData';
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import InfoBox from "./components/InfoBox";
import MatchingRatio from "./components/form/MatchingRatio";
import MatchingMethod from "./components/form/MatchingMethod";
import ScoreMethod from "./components/form/ScoreMethod";
import MatchingAlgorithm from "./components/form/MatchingAlgorithm";
import PropensityScoreGroupIndicator from "./components/form/PropensityScoreGroupIndicator";
import Covariates from "./components/form/Covariates";
import MatchingVariables from "./components/form/MatchingVariables";
import MatchingTolerances from "./components/form/MatchingTolerances";
import VariableMatchingGroupIndicator from "./components/form/VariableMatchingGroupIndicator";
import DataSource from "./components/form/dataimport/DataSource";
import PropensityScoreCaliper from "./components/form/PropensityScoreCaliper";
import DataExport from "./components/form/Dataexport";
import MatchingResults from "./components/form/MatchingResults";
import DynamicResults from "./components/DynamicResults";
import * as React from 'react';
import { useState } from "react";
import Foot from "./components/Foot";
import AppContext from './AppContext';
import { AuthProvider } from "./context/AuthContext";
import ProfilePage from "./pages/ProfilePage";
import DemoInfo from "./components/DemoInfo";
import I18nProvider from './i18n/I18nProvider';

function App() {

    const [isDataSource, setDataSource] = useState('defaultDataSource');
    const [isFile, setFile] = useState('defaultFile');
    const [isMatchingMethod, setMatchingMethod] = useState('defaultMatchingMethod');
    const [isRatio, setRatio] = useState('defaultRatio');
    const [isRatioNav, setRatioNav] = useState('defaultRatio');
    const [isScoreMethod, setScoreMethod] = useState('defaultScoreMethod');
    const [isScoreMethodNav, setScoreMethodNav] = useState('defaultScoreMethod');
    const [isAlgorithm, setAlgorithm] = useState('defaultAlgorithm');
    const [isAlgorithmNav, setAlgorithmNav] = useState('defaultAlgorithm');
    const [isCaliper, setCaliper] = useState('defaultCaliper');
    const [isGroupIndicator, setGroupIndicator] = useState('defaultGroupIndicator');
    const [isCovariates, setCovariates] = useState('defaultCovariates');
    const [isMatchingVariables, setMatchingVariables] = useState('defaultMatchingVariables');
    const [isAllMatchingVariables, setAllMatchingVariables] = useState('');
    const [isMatchingTolerances, setMatchingTolerances] = useState("");
    const [isMatchingTolerancesChip, setMatchingTolerancesChip] = useState("");
    const [isVariableGroupIndicator, setVariableGroupIndicator] = useState('defaultVariableGroupIndicator');
    const [isReplacement, setReplacement] = useState('');
    const [isReplacementToResult, setReplacementToResult] = useState('');
    const [isReplacementNav, setReplacementNav] = useState('Ohne Ersetzung');
    const [isColumnNames, setColumnNames] = useState('');
    const [isFullDataset, setFullDataset] = useState('defaultFullDataset');
    const [isAllCovariates, setAllCovariates] = useState('');
    const [isObservations, setObservations] = useState('');
    const [isDisclaimer, setDisclaimer] = useState(true);
    const [isGroupIndicatorChip, setGroupIndicatorChip] = useState(" ");
    const [isClickedCovariates, setClickedCovariates] = useState(false);
    const [isClickedMatchingVariables, setClickedMatchingVariables] = useState(false);
    const [isWorkflow, setWorkflow] = useState("home");
    const [isOnlyBinaryColumns, setOnlyBinaryColumns] = useState('default');
    const [isToleranceRangeSet, setToleranceRangeSet] = useState('FALSE');
    const [isToleranceRangeSetToResult, setToleranceRangeSetToResult] = useState('');
    const [isToleranceRange, setToleranceRange] = useState('FALSE');
    const [isResults, setResults] = useState({});
    const [isSummaryData, setSummaryData] = useState(null);
    const [isResultDataset, setResultDataset] = useState(null);


    return (
        <I18nProvider>
        <AuthProvider>
            <AppContext.Provider value={{setResults, isResults, setSummaryData, isSummaryData, setResultDataset, isResultDataset, setMatchingMethod, isMatchingMethod, isFullDataset, setFullDataset, setWorkflow, setColumnNames, setFile, isFile, setObservations, setOnlyBinaryColumns, setDataSource, setGroupIndicator, setCovariates, isCovariates, setRatio, isRatio, setScoreMethod, isScoreMethod, setAlgorithm, isAlgorithm, setReplacement, setCaliper, isCaliper, setDisclaimer, isAllCovariates, isColumnNames, isObservations, isVariableGroupIndicator, isGroupIndicator, isReplacement, isToleranceRangeSet, setToleranceRange, isToleranceRange, isMatchingTolerances, isAllMatchingVariables, isMatchingVariables}}>
            <div className="App">
                <Router>
                    {/*Kopfzeile*/}
                    <TopNav />
                    {/*alles unter der Kopfzeile*/}
                    <div className="Main">
                        {/*Navigations-Container*/}
                        <div className="LeftContainer">
                            <NavB isClickedMatchingVariables={isClickedMatchingVariables}
                                setClickedMatchingVariables={setClickedMatchingVariables}
                                isClickedCovariates={isClickedCovariates}
                                setClickedCovariates={setClickedCovariates}
                                setWorkflow={setWorkflow}
                                isDataSource={isDataSource}
                                isFile={isFile}
                                isMatchingMethod={isMatchingMethod}
                                isGroupIndicator={isGroupIndicator}
                                isCovariates={isCovariates}
                                isMatchingVariables={isMatchingVariables}
                                isMatchingTolerances={isMatchingTolerances}
                                isVariableGroupIndicator={isVariableGroupIndicator}
                                isRatio={isRatio}
                                isRatioNav={isRatioNav}
                                isScoreMethod={isScoreMethod}
                                isScoreMethodNav={isScoreMethodNav}
                                isAlgorithm={isAlgorithm}
                                isAlgorithmNav={isAlgorithmNav}
                                isReplacement={isReplacement}
                                isReplacementNav={isReplacementNav}
                                isCaliper={isCaliper}
                                isMatchingTolerancesChip={isMatchingTolerancesChip}
                                isGroupIndicatorChip={isGroupIndicatorChip}
                                isAllCovariates={isAllCovariates}
                                isAllMatchingVariables={isAllMatchingVariables}
                            />
                        </div>
                        {/*Fragebogen und Graphische-Ergebnisse*/}
                        <div className="MiddleContainer">

                            <div className="FormContainer">
                                <Routes sx={{ borderRadius: '10px 10px 10px 10px' }}>
                                    <Route path='/' exact element={<MainPage isDisclaimer={isDisclaimer} setWorkflow={setWorkflow} />} />
                                    <Route path="/home" element={<MainPage isDisclaimer={isDisclaimer} setWorkflow={setWorkflow} />} />
                                    <Route path="/profile" element={<ProfilePage />} />
                                    <Route path="/data-source"
                                        element={<DataSource setDataSource={setDataSource}
                                            isDataSource={isDataSource} setWorkflow={setWorkflow}/>}
                                    />
                                <Route path="/upload-data"
                                    element={<UploadData isObservations={isObservations}
                                                         setFile={setFile}
                                        setColumnNames={setColumnNames}
                                        setFullDataset={setFullDataset}
                                        isFullDataset={isFullDataset}
                                        isFile={isFile}
                                        setObservations={setObservations}
                                        setOnlyBinaryColumns={setOnlyBinaryColumns}/>}
                                />
                                <Route path="/matching-method"
                                    element={<MatchingMethod setMatchingMethod={setMatchingMethod}
                                                isMatchingMethod={isMatchingMethod}
                                                isFullDataset={isFullDataset}
                                                setWorkflow={setWorkflow}/>}
                                />
                                <Route path="/group-indicator"
                                    element={<PropensityScoreGroupIndicator setGroupIndicator={setGroupIndicator}
                                        isColumnNames={isColumnNames}
                                        isGroupIndicator={isGroupIndicator}
                                        isMatchingMethod={isMatchingMethod}
                                        isOnlyBinaryColumns={isOnlyBinaryColumns}
                                    setWorkflow={setWorkflow}/>}
                                />
                                <Route path="/covariates"
                                    element={<Covariates setCovariates={setCovariates}
                                        setAllCovariates={setAllCovariates}
                                        isColumnNames={isColumnNames}
                                        isAllCovariates={isAllCovariates}
                                        isGroupIndicator={isGroupIndicator}
                                        setWorkflow={setWorkflow}/>}
                                />
                                <Route path="/matching-variables"
                                    element={<MatchingVariables setMatchingVariables={setMatchingVariables}
                                        setAllMatchingVariables={setAllMatchingVariables}
                                        isColumnNames={isColumnNames}
                                        isAllMatchingVariables={isAllMatchingVariables}
                                        setWorkflow={setWorkflow}/>}
                                />
                                <Route path="/matching-tolerances"
                                    element={<MatchingTolerances isMatchingTolerances={isMatchingTolerances}
                                        setMatchingTolerances={setMatchingTolerances}
                                        isAllMatchingVariables={isAllMatchingVariables}
                                        setMatchingTolerancesChip={setMatchingTolerancesChip}
                                        setWorkflow={setWorkflow}
                                        setToleranceRangeSet={setToleranceRangeSet}
                                        setToleranceRange={setToleranceRange}
                                    />}
                                />
                                <Route path="/variable-group-indicator"
                                    element={<VariableMatchingGroupIndicator setVariableGroupIndicator={setVariableGroupIndicator}
                                        isAllMatchingVariables={isAllMatchingVariables}
                                        isVariableGroupIndicator={isVariableGroupIndicator}
                                        setGroupIndicatorChip={setGroupIndicatorChip}
                                        isColumnNames={isColumnNames}
                                        isMatchingVariables={isMatchingVariables}
                                        setWorkflow={setWorkflow}
                                    />}
                                />
                                <Route path="/matching-ratio"
                                    element={<MatchingRatio setRatio={setRatio}
                                                                 setRatioNav={setRatioNav}
                                                                 isRatio={isRatio}
                                                                 isRatioNav={isRatioNav}
                                                                 isMatchingMethod={isMatchingMethod}
                                                                 isVariableGroupIndicator={isVariableGroupIndicator}
                                                                 isMatchingTolerances={isMatchingTolerances}
                                                                 isAllMatchingVariables={isAllMatchingVariables}
                                                                 isFullDataset={isFullDataset}
                                                                 setWorkflow={setWorkflow}
                                                                 isToleranceRangeSet={isToleranceRangeSet}
                                                                 setToleranceRangeSetToResult={setToleranceRangeSetToResult}
                                                                />}
                                />
                                <Route path="/score-method"
                                    element={<ScoreMethod setScoreMethod={setScoreMethod}
                                                                     isScoreMethod={isScoreMethod}
                                                                     isScoreMethodNav={isScoreMethodNav}
                                                                     setScoreMethodNav={setScoreMethodNav}
                                                                     setWorkflow={setWorkflow}
                                                                     isReplacement={isReplacement}
                                                                     />}
                                />
                                <Route path="/matching-algorithm"
                                    element={<MatchingAlgorithm setAlgorithm={setAlgorithm}
                                                                  isAlgorithm={isAlgorithm}
                                                                  isAlgorithmNav={isAlgorithmNav}
                                                                  setAlgorithmNav={setAlgorithmNav}
                                                                  setReplacement={setReplacement}
                                                                  isReplacement={isReplacement}
                                                                  isReplacementNav={isReplacementNav}
                                                                  setReplacementNav={setReplacementNav}
                                                                  setWorkflow={setWorkflow}
                                                                  setCaliper={setCaliper}
                                                                 />}
                                />
                                <Route path="/propensity-score-caliper"
                                    element={<PropensityScoreCaliper isAlgorithm={isAlgorithm}
                                        isAllCovariates={isAllCovariates}
                                        isRatio={isRatio}
                                        isReplacement={isReplacement}
                                        setReplacementToResult={setReplacementToResult}
                                        isGroupIndicator={isGroupIndicator}
                                        isMatchingMethod={isMatchingMethod}
                                        isFullDataset={isFullDataset}
                                        isScoreMethod={isScoreMethod}
                                        setCaliper={setCaliper}
                                        isCaliper={isCaliper}
                                    setWorkflow={setWorkflow}/>}
                                />
                                <Route path="/matching-results"
                                    element={<MatchingResults isMatchingMethod={isMatchingMethod}
                                                               isReplacement={isReplacement}
                                                               isToleranceRangeSet={isToleranceRangeSet}
                                                                setResults={setResults}
                                                               isObservations={isObservations}
                                                               isAllCovariates={isAllCovariates}
                                                               isColumnNames={isColumnNames}
                                                               isGroupIndicator={isGroupIndicator}
                                                               isRatio={isRatio}
                                                               isCaliper={isCaliper}
                                                               isToleranceRange={isToleranceRange}
                                                               isAlgorithm={isAlgorithm}
                                                               isVariableGroupIndicator={isVariableGroupIndicator}
                                                               setWorkflow={setWorkflow}/>}
                                  isObservations={isObservations}
                                    isAllCovariates={isAllCovariates}
                                    isMatchingMethod={isMatchingMethod}
                                    isColumnNames={isColumnNames}
                                    isAlgorithm={isAlgorithm}
                                    isRatio={isRatio} isReplacement={isReplacement}
                                    isGroupIndicator={isGroupIndicator}
                                    isFullDataset={isFullDataset}
                                    isScoreMethod={isScoreMethod}
                                    isToleranceRangeSet={isToleranceRangeSet}
                                    isMatchingVariables={isMatchingVariables}
                                    isAllMatchingVariables={isAllMatchingVariables}
                                    isCaliper={isCaliper}
                                />
                                <Route path="/data-export" element={<DataExport setDisclaimer={setDisclaimer} setWorkflow={setWorkflow} isResults={isResults} isVariableGroupIndicator={isVariableGroupIndicator} isGroupIndicator={isGroupIndicator}/>} />
                            </Routes>
                        </div>
                        <div className="dynamicResults">
                                <DynamicResults isAlgorithm={isAlgorithm}
                                               isAllCovariates={isAllCovariates}
                                               isRatio={isRatio}
                                               isReplacement={isReplacement}
                                               isGroupIndicator={isGroupIndicator}
                                               isMatchingMethod={isMatchingMethod}
                                               isFullDataset={isFullDataset}
                                               isScoreMethod={isScoreMethod}
                                               isCaliper={isCaliper}
                                               isToleranceRangeSet={isToleranceRangeSet}
                                               isToleranceRangeSetToResult={isToleranceRangeSetToResult}
                                               isReplacementToResult={isReplacementToResult}
                                               isVariableGroupIndicator={isVariableGroupIndicator}/>
                        </div>
                    </div>
                    {/*Infobox in einem Container*/}
                    <div className="RightContainer">
                        {/*<InputProtokoll/>*/}
                        <InfoBox isWorkflow={isWorkflow}/>
                        <Foot/>
                    </div>
                </div>
            </Router>
            {/*Fußzeile*/}
            
            {/* Demo Info Panel */}
            <DemoInfo />

        </div>
        </AppContext.Provider>
        </AuthProvider>
        </I18nProvider>
    );
}

export default App;

