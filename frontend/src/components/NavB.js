import * as React from 'react';
import Timeline from '@mui/lab/Timeline';
import TimelineItem from '@mui/lab/TimelineItem';
import TimelineSeparator from '@mui/lab/TimelineSeparator';
import TimelineConnector from '@mui/lab/TimelineConnector';
import TimelineContent from '@mui/lab/TimelineContent';
import TimelineDot from '@mui/lab/TimelineDot';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import JoinLeftIcon from '@mui/icons-material/JoinLeft';
import ListAltIcon from '@mui/icons-material/ListAlt';
import SquareFootIcon from '@mui/icons-material/SquareFoot';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import SimCardDownloadOutlinedIcon from '@mui/icons-material/SimCardDownloadOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import BlurCircularOutlinedIcon from '@mui/icons-material/BlurCircularOutlined';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import {Link} from 'react-router-dom';
import CalculateIcon from '@mui/icons-material/Calculate';
import BlurOnIcon from '@mui/icons-material/BlurOn';
import TollIcon from '@mui/icons-material/Toll';
import { CardHeader} from "@mui/material";
import {TimelineOppositeContent} from "@mui/lab";
import DonutSmallIcon from '@mui/icons-material/DonutSmall';
import PhotoSizeSelectSmallIcon from '@mui/icons-material/PhotoSizeSelectSmall';
import WorkspacesIcon from '@mui/icons-material/Workspaces';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Collapse from '@mui/material/Collapse';
import styled from "@emotion/styled";
import IconButton from "@mui/material/IconButton";
import {useState} from "react";
import {matchingMethodLabel} from "../model/matchingMethodLabel";


export function visitedSite(icon){
    const elem = document.getElementById(icon);
    elem.style.backgroundColor="#1d4189";
}



function NavB({ isClickedMatchingVariables, setClickedMatchingVariables, isClickedCovariates, setClickedCovariates, setWorkflow, isDataSource, isFile, isMatchingMethod, isGroupIndicator, isCovariates, isAllMatchingVariables, isAllCovariates, isMatchingVariables, isMatchingTolerances, isMatchingTolerancesChip, isVariableGroupIndicator,isGroupIndicatorChip, isRatio,isRatioNav, isScoreMethod, isScoreMethodNav, isAlgorithm, isAlgorithmNav, isReplacement, isReplacementNav, isCaliper}) {
    const [expanded, setExpanded] = React.useState(false);
    const [expanded1, setExpanded1] = React.useState(false);

    const[isCovariatesArray, setCovariatesArray] = useState(isAllCovariates);
    const[isMatchingVariablesArray, setMatchingVariablesArray] = useState(isAllMatchingVariables);


    const handleExpandClick = () => {
        setExpanded(!expanded);
    };
    const handleExpandClick1 = () => {
        setExpanded1(!expanded1);
    };

    const linkStyle = {
        textDecoration: "none",
        color: 'black',

    };

    let openNavigation;
    if(isMatchingMethod === "defaultMatchingMethod"){
        openNavigation = false;
    }else{
        openNavigation=true;
    }

    let isPropensityScoreMethod = false;
    if(isMatchingMethod==="Exaktes Matching"){
        isPropensityScoreMethod = false;
    }else{
        if(isMatchingMethod==="Propensity Score"){
            isPropensityScoreMethod = true;
        }
    }


    function dropCovariates() {
        isAllCovariates.map(fruit => <div key={fruit}>{fruit.var}</div>)
    }

    return (
            <Card variant="outlined" className="NavBStyle" sx={{borderRadius: '10px 10px 10px 10px', boxShadow: '1' }}>
                <CardHeader
                    title="Ablauf"
                    titleTypographyProps={{fontSize:14, color:"text.secondary"}}
                    sx={{backgroundColor:"#E9F0FF", minWidth:"100%"}}/>

                    <CardContent>
                        <Timeline position="right" sx={{flex:0.1, marginTop:"-7px", marginLeft:"-20px"}}>

                           <TimelineItem>
                                <TimelineOppositeContent sx={{flex: 0}} color="textSecondary">
                                </TimelineOppositeContent>
                                <TimelineSeparator>
                                    <TimelineDot id="data-source"><BlurCircularOutlinedIcon/></TimelineDot>
                                    <TimelineConnector/>
                                </TimelineSeparator>
                                <TimelineContent>
                                    <Link to='/data-source' style={linkStyle} onClick={() => {
                                        visitedSite("data-source");
                                        setWorkflow("dataSource");
                                    }}>Datenquelle wählen
                                        <br/>
                                        <div style={{
                                            display: "flex",
                                            paddingLeft: "10%",
                                            paddingRight: "10%",
                                            left: "60px",
                                            backgroundColor: "#B11B18",
                                            width: "auto",
                                            height: "42%",
                                            borderRadius: "15px",
                                            color: "white",
                                            justifyContent: "baseline",
                                            paddingTop: "1%",
                                            visibility: isDataSource === "defaultDataSource" ? "hidden" : "visible",
                                        }}>{isDataSource}</div>
                                    </Link>
                                </TimelineContent>
                            </TimelineItem>

                                <TimelineItem>
                                <TimelineOppositeContent sx={{flex: 0}} color="textSecondary">
                                </TimelineOppositeContent>
                                <TimelineSeparator>
                                <TimelineDot id="upload-data"><UploadFileIcon/></TimelineDot>
                                <TimelineConnector/>
                                </TimelineSeparator>
                                <TimelineContent>
                                <Link to='/upload-data' onClick={()=>{visitedSite("upload-data");  setWorkflow("uploadData");}} style={linkStyle}>
                                Datei hochladen<br/>
                                    <div
                                        style={{display: "flex",
                                        paddingLeft: "10%",
                                        paddingRight: "10%",
                                        left: "60px",
                                        backgroundColor: "#B11B18",
                                        width: "auto",
                                        height: "42%",
                                        borderRadius: "15px",
                                        color: "white",
                                        justifyContent: "baseline",
                                        paddingTop:"1%",
                                        visibility: isFile === "defaultFile" ? "hidden" : "visible" ,
                                    }}> {isFile}</div>
                                </Link>
                                </TimelineContent>
                                </TimelineItem>

                            <TimelineItem>
                                <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">
                                </TimelineOppositeContent>
                                <TimelineSeparator>
                                    <TimelineDot id="matching-method"><JoinLeftIcon/></TimelineDot>
                                    <TimelineConnector/>
                                </TimelineSeparator>
                                <TimelineContent><Link to='/matching-method' onClick={()=>{visitedSite("matching-method"); setWorkflow("matchingMethod")}}
                                                       style={linkStyle}>Matching-Methode <br/><div style={{  display: "flex",
                                    paddingLeft: "10%",
                                    paddingRight: "10%",
                                    left: "60px",
                                    backgroundColor: "#B11B18",
                                    width: "auto",
                                    height: "42%",
                                    borderRadius: "15px",
                                    color: "white",
                                    justifyContent: "baseline",
                                    paddingTop:"1%",
                                    visibility: isMatchingMethod === "defaultMatchingMethod" ? "hidden" : "visible" ,
                                }}> {matchingMethodLabel(isMatchingMethod)}</div></Link></TimelineContent>
                            </TimelineItem>

                             {
                                 openNavigation ? (

                                 isPropensityScoreMethod ? (
                                     <div>
                                         <TimelineItem>
                                             <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                             </TimelineOppositeContent>
                                             <TimelineSeparator>
                                                 <TimelineDot id="group-indicator"><TollIcon/></TimelineDot>
                                                 <TimelineConnector/>
                                             </TimelineSeparator>
                                             <TimelineContent> <Link to='/group-indicator' onClick={()=> {
                                                 visitedSite("group-indicator");
                                                 setWorkflow("groupIndicator");
                                             }}
                                                 style={linkStyle}>Zielvariable <br/><div style={{  display: "flex",
                                                 paddingLeft: "10%",
                                                 paddingRight: "10%",
                                                 left: "60px",
                                                 backgroundColor: "#B11B18",
                                                 width: "auto",
                                                 height: "42%",
                                                 borderRadius: "15px",
                                                 color: "white",
                                                 justifyContent: "baseline",
                                                 paddingTop:"1%",
                                                 visibility: isGroupIndicator === "defaultGroupIndicator" ? "hidden" : "visible" ,
                                             }}> {isGroupIndicator}</div></Link></TimelineContent>
                                         </TimelineItem>

                                     <TimelineItem>
                                         <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">
                                         </TimelineOppositeContent>
                                         <TimelineSeparator>
                                             <TimelineDot id="covariates"><ListAltIcon/></TimelineDot>
                                             <TimelineConnector/>
                                         </TimelineSeparator>
                                         <TimelineContent>
                                             <Link to='/covariates' onClick={()=> {
                                             visitedSite("covariates");
                                             setWorkflow("covariates");
                                             setExpanded(!expanded);
                                         }}
                                             style={linkStyle}>Kontrollvariablen <br/>

                                             </Link><div style={{  display: "flex",
                                             paddingLeft: "10%",
                                             paddingRight: "10%",
                                             left: "60px",
                                             backgroundColor: "#B11B18",
                                             width: "auto",
                                             height: "auto",
                                             borderRadius: "15px",
                                             color: "white",
                                             justifyContent: "baseline",
                                             paddingTop:"1%",
                                             marginBottom:"4px",
                                             visibility: isCovariates === "defaultCovariates" ? "hidden" : "visible"}}>
                                             {isCovariates}
                                         </div>
                                             <Collapse in={expanded}  >
                                                 {() => {
                                                     if(isAllCovariates.length > 0){
                                                         isAllCovariates.map(fruit => <div key={fruit}>{fruit.var}</div>)}
                                                 }}
                                             </Collapse>
                                         </TimelineContent>
                                     </TimelineItem>


                                         <TimelineItem> {/*style={{display: 'none'}}*/}
                                             <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                             </TimelineOppositeContent>
                                             <TimelineSeparator>
                                                 <TimelineDot id="matching-ratio"><AnalyticsIcon/></TimelineDot>
                                                 <TimelineConnector/>
                                             </TimelineSeparator>
                                             <TimelineContent><Link to='/matching-ratio' onClick={()=> {
                                                 visitedSite("matching-ratio");
                                                 setWorkflow("matchingRatio")
                                             }} style={linkStyle}>
                                                 Matching-Verhältnis  <br/><div style={{  display: "flex",
                                                 paddingLeft: "10%",
                                                 paddingRight: "10%",
                                                 left: "60px",
                                                 backgroundColor: "#B11B18",
                                                 width: "auto",
                                                 height: "42%",
                                                 borderRadius: "15px",
                                                 color: "white",
                                                 justifyContent: "baseline",
                                                 paddingTop:"1%",
                                                 visibility: isRatioNav === "defaultRatio" ? "hidden" : "visible" ,
                                             }}> {isRatioNav}</div></Link></TimelineContent>
                                         </TimelineItem>

                                         <TimelineItem>
                                             <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                             </TimelineOppositeContent>
                                             <TimelineSeparator>
                                                 <TimelineDot id="score-method" size="small"><CalculateIcon/></TimelineDot>
                                                 <TimelineConnector/>
                                             </TimelineSeparator>
                                             <TimelineContent size="small"> <Link to='/score-method' onClick={()=> {
                                                 visitedSite("score-method");
                                                 setWorkflow("scoreMethod");
                                             }}
                                                 style={linkStyle}>Methode der Score-Berechnung<br/><div style={{  display: "flex",
                                                 paddingLeft: "10%",
                                                 paddingRight: "10%",
                                                 left: "60px",
                                                 backgroundColor: "#B11B18",
                                                 width: "auto",
                                                 height: "42%",
                                                 borderRadius: "15px",
                                                 color: "white",
                                                 justifyContent: "baseline",
                                                 paddingTop:"1%",
                                                 visibility: isScoreMethodNav === "defaultScoreMethod" ? "hidden" : "visible" ,
                                             }}> {isScoreMethodNav}</div></Link></TimelineContent>
                                         </TimelineItem>

                                         <TimelineItem>
                                             <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                             </TimelineOppositeContent>
                                             <TimelineSeparator>
                                                 <TimelineDot id="matching-algorithm" size="small"><BlurOnIcon/></TimelineDot>
                                                 <TimelineConnector/>
                                             </TimelineSeparator>
                                             <TimelineContent size="small"> <Link to='/matching-algorithm' onClick={()=> {
                                                 visitedSite("matching-algorithm");
                                                 setWorkflow("matchingAlgorithm");
                                             }}
                                                 style={linkStyle}>Matching-Algorithmus<br/><div style={{  display: "flex",
                                                 paddingLeft: "10%",
                                                 paddingRight: "10%",
                                                 left: "60px",
                                                 backgroundColor: "#B11B18",
                                                 width: "auto",
                                                 height: "auto",
                                                 borderRadius: "15px",
                                                 color: "white",
                                                 justifyContent: "baseline",
                                                 paddingTop:"1%",
                                                 visibility: isAlgorithmNav === "defaultAlgorithm" ? "hidden" : "visible" ,
                                             }}>{isAlgorithmNav} </div></Link></TimelineContent>
                                         </TimelineItem>

                                         <TimelineItem sx={{display: isAlgorithm === "Optimal Matching" ? "none" : undefined}}>
                                             <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                             </TimelineOppositeContent>
                                             <TimelineSeparator>
                                                 <TimelineDot id="caliper" size="small"><SquareFootIcon/></TimelineDot>
                                                 <TimelineConnector/>
                                             </TimelineSeparator>
                                             <TimelineContent size="small"> <Link to='/propensity-score-caliper' onClick={()=> {
                                                 visitedSite("caliper");
                                                 setWorkflow("caliper");
                                             }}
                                                 style={linkStyle}>Übereinstimmung des Prop.-Scores <br/><div style={{  display: "flex",
                                                 paddingLeft: "10%",
                                                 paddingRight: "10%",
                                                 left: "60px",
                                                 backgroundColor: "#B11B18",
                                                 width: "auto",
                                                 height: "42%",
                                                 borderRadius: "15px",
                                                 color: "white",
                                                 justifyContent: "baseline",
                                                 paddingTop:"1%",
                                                 visibility: isCaliper === "defaultCaliper" ? "hidden" : "visible" ,
                                             }}> ±{isCaliper}</div></Link></TimelineContent>
                                         </TimelineItem>
                                     </div>

                                 ) : ( <div>
                                     <TimelineItem>
                                         <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                         </TimelineOppositeContent>
                                         <TimelineSeparator>
                                             <TimelineDot id="matching-variables"><ListAltIcon/></TimelineDot>
                                             <TimelineConnector/>
                                         </TimelineSeparator>
                                         <TimelineContent>
                                             <Link to='/matching-variables' onClick={()=> {
                                                 visitedSite("matching-variables");
                                                 setWorkflow("matchingVariables");
                                                 setExpanded1(!expanded1);
                                             }}
                                                   style={linkStyle}>Matching-Variablen <br/>

                                             </Link><div style={{  display: "flex",
                                             paddingLeft: "10%",
                                             paddingRight: "10%",
                                             left: "60px",
                                             backgroundColor: "#B11B18",
                                             width: "auto",
                                             height: "auto",
                                             borderRadius: "15px",
                                             color: "white",
                                             justifyContent: "baseline",
                                             paddingTop:"1%",
                                             marginBottom:"4px",
                                             visibility: isMatchingVariables === "defaultMatchingVariables" ? "hidden" : "visible"}}>
                                             {isMatchingVariables}
                                         </div>
                                             {/* <div style={{  display: "flex",
                                                 paddingLeft: "10%",
                                                 paddingRight: "10%",
                                                 left: "60px",
                                                 backgroundColor: "#B11B18",
                                                 width: "auto",
                                                 height: "21%",
                                                 borderRadius: "15px",
                                                 color: "white",
                                                 justifyContent: "baseline",
                                                 paddingTop:"1%",
                                                 marginBottom:"4px",
                                                 visibility: isCovariates === "defaultCovariates" ? "hideen" : "visible",

                                             }}>{isCovariates}</div>*/}
                                             <Collapse in={expanded1} style={{  display: "flex",
                                                 paddingLeft: "10%",
                                                 paddingRight: "10%",
                                                 left: "60px",
                                                 backgroundColor: "#B11B18",
                                                 width: "auto",
                                                 height: "21%",
                                                 borderRadius: "15px",
                                                 color: "white",
                                                 justifyContent: "baseline",
                                                 paddingTop:"1%",
                                                 marginBottom:"4px",}} >
                                                 {() => {
                                                     if(isAllMatchingVariables.length > 0){
                                                         isAllMatchingVariables.map(fruit => <div key={fruit}>{fruit.var}</div>)}
                                                 }}
                                             </Collapse>
                                         </TimelineContent>
                                     </TimelineItem>

                                         <TimelineItem>
                                             <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                             </TimelineOppositeContent>
                                             <TimelineSeparator>
                                                 <TimelineDot id="matching-tolerances"><PhotoSizeSelectSmallIcon/></TimelineDot>
                                                 <TimelineConnector/>
                                             </TimelineSeparator>
                                             <TimelineContent> <Link to='/matching-tolerances' onClick={()=> {
                                                 visitedSite("matching-tolerances");
                                                 setWorkflow("matchingTolerances");
                                             }}
                                                 style={linkStyle}>Matching-Toleranz <br/><div style={{  display: "flex",
                                                 paddingLeft: "10%",
                                                 paddingRight: "10%",
                                                 left: "60px",
                                                 backgroundColor: "#B11B18",
                                                 width: "auto",
                                                 height: "42%",
                                                 borderRadius: "15px",
                                                 color: "white",
                                                 justifyContent: "baseline",
                                                 paddingTop:"1%",
                                                 visibility: isMatchingTolerancesChip === "" ? "hidden" : "visible" ,
                                             }}>{isMatchingTolerancesChip} </div></Link></TimelineContent>
                                         </TimelineItem>

                                         <TimelineItem>
                                             <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                             </TimelineOppositeContent>
                                             <TimelineSeparator>
                                                 <TimelineDot id="variable-group-indicator"><DonutSmallIcon/></TimelineDot>
                                                 <TimelineConnector/>
                                             </TimelineSeparator>
                                             <TimelineContent> <Link to='/variable-group-indicator' onClick={()=> {
                                                 visitedSite("variable-group-indicator");
                                                 setWorkflow("variableGroupIndicator");
                                             }}
                                                 style={linkStyle}>Definition der Vergleichsgruppen<br/><div style={{  display: "flex",
                                                 paddingLeft: "10%",
                                                 paddingRight: "10%",
                                                 left: "60px",
                                                 backgroundColor: "#B11B18",
                                                 width: "auto",
                                                 height: "auto",
                                                 borderRadius: "15px",
                                                 color: "white",
                                                 justifyContent: "baseline",
                                                 paddingTop:"1%",
                                                 visibility: isVariableGroupIndicator === "defaultVariableGroupIndicator" ? "hidden" : "visible" ,
                                             }}>{isGroupIndicatorChip}</div></Link></TimelineContent>
                                         </TimelineItem>


                                 <TimelineItem> {/*style={{display: 'none'}}*/}
                                 <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">
                                 </TimelineOppositeContent>
                                 <TimelineSeparator>
                                 <TimelineDot id="matching-ratio"><AnalyticsIcon/></TimelineDot>
                                 <TimelineConnector/>
                                 </TimelineSeparator>
                                 <TimelineContent><Link to='/matching-ratio' onClick={()=> {
                                     visitedSite("matching-ratio");
                                     setWorkflow("matchingRatio");
                                 }} style={linkStyle}>
                                 Matching-Verhältnis  <br/><div style={{  display: "flex",
                                 paddingLeft: "10%",
                                 paddingRight: "10%",
                                 left: "60px",
                                 backgroundColor: "#B11B18",
                                 width: "auto",
                                 height: "42%",
                                 borderRadius: "15px",
                                 color: "white",
                                 justifyContent: "baseline",
                                 paddingTop:"1%",
                                 visibility: isRatioNav === "defaultRatio" ? "hidden" : "visible" ,
                             }}> {isRatioNav}</div></Link></TimelineContent>
                                 </TimelineItem>

                                     </div>
                                 )): (
                                     <div>
                                         <TimelineItem>
                                             <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                             </TimelineOppositeContent>
                                             <TimelineSeparator>
                                                 <TimelineDot><WorkspacesIcon/></TimelineDot>
                                                 <TimelineConnector/>
                                             </TimelineSeparator>
                                             <TimelineContent><Link style={linkStyle}>Matching
                                                  </Link></TimelineContent>
                                         </TimelineItem>
                                 </div>
                                 )
                             }
                            <TimelineItem>
                                <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                </TimelineOppositeContent>
                                <TimelineSeparator>
                                    <TimelineDot id="matching-results"><FactCheckOutlinedIcon/></TimelineDot>
                                    <TimelineConnector/>
                                </TimelineSeparator>
                                <TimelineContent><Link to='/matching-results' onClick={()=> {
                                    visitedSite("matching-results");
                                    setWorkflow("matchingResults");
                                }} style={linkStyle}>Matching-Ergebnis </Link></TimelineContent>
                            </TimelineItem>


                            <TimelineItem>
                                <TimelineOppositeContent sx={{ flex: 0 }} color="textSecondary">

                                </TimelineOppositeContent>
                                <TimelineSeparator>
                                    <TimelineDot id="data-export"><SimCardDownloadOutlinedIcon/></TimelineDot>
                                </TimelineSeparator>
                                <TimelineContent> <Link to='/data-export' onClick={()=> {
                                    visitedSite("data-export");
                                    setWorkflow("dataExport");
                                }}
                                style={linkStyle}>Datenexport </Link></TimelineContent>
                            </TimelineItem>
                        </Timeline>


                    </CardContent>
            </Card>
        );

}



export default NavB;


