import '../../App.css';
import * as React from 'react';
import Box from '@mui/material/Box';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import {Link} from 'react-router-dom';
import DeleteIcon from "@mui/icons-material/Delete";
import {useContext, useState} from "react";
import {visitedSite} from "../NavB";
import Button from "@mui/material/Button";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import {CardHeader} from "@mui/material";
import Card from "@mui/material/Card";
import AppContext from "../../AppContext";
import Grid from '@mui/material/Grid';

function MatchingRatio({ratioEdit, setRatioEdit, setRatio, isRatio, setRatioNav, isRatioNav, isMatchingMethod, isVariableGroupIndicator, isMatchingTolerances, isAllMatchingVariables, isFullDataset, setWorkflow, setToleranceRangeSetToResult, isToleranceRangeSet}) {




    
    const [isActive11, setIsActive11] = useState(false);
    const [isActive12, setIsActive12] = useState(false);
    const [isActive13, setIsActive13] = useState(false);
    const [isActive14, setIsActive14] = useState(false);
    const [isActive110, setIsActive110] = useState(false);
    const [isActive1Edit, setIsActive1Edit] = useState(false);

    const handleClickOption11 = () => {
        if (!isActive11) {
            setIsActive11(true);
            setIsActive12(false);
            setIsActive13(false);
            setIsActive14(false);
            setIsActive110(false);
            setIsActive1Edit(false);
            setRatio("1");
            setRatioNav("1:1");
        }
    };
    const handleClickOption12 = () => {
        if (!isActive12) {
            setIsActive12(true);
            setIsActive11(false);
            setIsActive13(false);
            setIsActive14(false);
            setIsActive110(false);
            setIsActive1Edit(false);
            setRatio("2");
            setRatioNav("1:2");

        }
    };
    const handleClickOption13 = () => {
        if (!isActive13) {
            setIsActive13(true);
            setRatio("3");
            setRatioNav("1:3");
            setIsActive12(false);
            setIsActive11(false);
            setIsActive14(false);
            setIsActive110(false);
            setIsActive1Edit(false);
        }
    };
    const handleClickOption14 = () => {
        if (!isActive14) {
            setIsActive14(true);
            setRatio("4");
            setRatioNav("1:4");
            setIsActive12(false);
            setIsActive13(false);
            setIsActive11(false);
            setIsActive110(false);
            setIsActive1Edit(false);
        }
    };
    const handleClickOption110 = () => {
        if (!isActive110) {
            setIsActive110(true);
            setRatio("10");
            setRatioNav("1:10");
            setIsActive12(false);
            setIsActive13(false);
            setIsActive14(false);
            setIsActive11(false);
            setIsActive1Edit(false);
        }
    };
    const handleClickOption1Edit = () => {
        if (!isActive1Edit) {
            setIsActive1Edit(true);
            setRatioEdit("");
            setIsActive12(false);
            setIsActive14(false);
            setIsActive13(false);
            setIsActive11(false);
            setIsActive110(false);
        }
    };
 

   /* let sendVariablesToBackend = () => {
        console.log("Log über Fertig-Button");
        console.log(isFullDataset);
        console.log(isMatchingMethod);
        console.log(isAllMatchingVariables);
        console.log(isMatchingTolerances);
        console.log(isVariableGroupIndicator);
        console.log(isRatio);

        let selectedVariables = [];
        selectedVariables.push(isFullDataset);
        selectedVariables.push(isMatchingMethod);
        selectedVariables.push(isAllMatchingVariables);
        selectedVariables.push(isMatchingTolerances);
        selectedVariables.push(isVariableGroupIndicator);
        selectedVariables.push(isRatio);

        console.log("selectedVariables to Backend:" +selectedVariables);

    }*/

    let toFunction = () => {
        if(isMatchingMethod==="Exaktes Matching"){

            return "/matching-results";

        }else{
            return "/score-method";
        }
    };

    let backFunction = () => {
        if(isMatchingMethod==="Exaktes Matching"){
            return "/variable-group-indicator";
        }else{
            return "/covariates";
        }
    };

    function clearSelection(){
        setIsActive11(false);
        setIsActive12(false);
        setIsActive13(false);
        setIsActive14(false);
        setIsActive110(false);
        setIsActive1Edit(false);
        setRatio("");
        setRatioEdit("");
    }

    return (
        <Card sx={{width: "100%", borderRadius: '10px 10px 10px 10px', position: 'relative'}}>
            <CardHeader
                title="Matching"
                titleTypographyProps={{fontSize: 14, color: "text.secondary"}}
                sx={{backgroundColor: "#E9F0FF", minWidth: "100%"}}/>

            <CardContent sx={{backgroundColor: "white", width: "100%"}}>

                <Typography sx={{fontSize: 18, paddingTop: "1%", paddingBottom: "3%", paddingLeft: "3%"}}>
                    Matching-Verhältnis
                </Typography>

                <div style={{paddingLeft: "35%"}}>
                    <div style={{display: "flex", flexFlow: "row", gap: "100px", paddingBottom: "5%"}}>

                        <Box
                            style={{
                                backgroundColor: isActive11 || isRatioNav === "1:1" ? "#1d4189" : '#E8E9EB',
                                color: isActive11 || isRatioNav === "1:1" ? "white" : "#666666",
                                fontSize: "large",
                                display: "flex",
                                width: "4rem",
                                height: "4rem",
                                alignItems: "center",
                                justifyContent: "space-evenly",
                                borderRadius: "15px",
                                boxShadow: isActive11 || isRatioNav === "1:1" ? "#1d4189 0px 1px 2px 0px, rgba(60, 64, 67, 0.15) 0px 2px 6px 2px" : "",
                            }}
                            onClick={handleClickOption11}
                        > 1:1
                        </Box>

                        <Box
                            style={{
                                backgroundColor: isActive12 || isRatioNav === "1:2" ? "#1d4189" : '#E8E9EB',
                                color: isActive12 || isRatioNav === "1:2" ? "white" : "#666666",
                                fontSize: "large",
                                display: "flex",
                                width: "4rem",
                                height: "4rem",
                                alignItems: "center",
                                justifyContent: "space-evenly",
                                borderRadius: "15px",
                                boxShadow: isActive12 || isRatioNav === "1:2" ? "#1d4189 0px 1px 2px 0px, rgba(60, 64, 67, 0.15) 0px 2px 6px 2px" : "",
                            }}
                            onClick={handleClickOption12}
                        > 1:2
                        </Box>
                    </div>

                    <div style={{display: "flex", flexFlow: "row", gap: "100px", paddingBottom: "5%"}}>

                        <Box
                            style={{
                                backgroundColor: isActive13 || isRatioNav === "1:3" ? "#1d4189" : '#E8E9EB',
                                color: isActive13 || isRatioNav === "1:3" ? "white" : "#666666",
                                fontSize: "large",
                                display: "flex",
                                width: "4rem",
                                height: "4rem",
                                alignItems: "center",
                                justifyContent: "space-evenly",
                                borderRadius: "15px",
                                boxShadow: isActive13 || isRatioNav === "1:3" ? "#1d4189 0px 1px 2px 0px, rgba(60, 64, 67, 0.15) 0px 2px 6px 2px" : "",
                            }}
                            onClick={handleClickOption13}
                        > 1:3
                        </Box>

                        <Box
                            style={{
                                backgroundColor: isActive14 || isRatioNav === "1:4" ? "#1d4189" : '#E8E9EB',
                                color: isActive14 || isRatioNav === "1:4" ? "white" : "#666666",
                                fontSize: "large",
                                display: "flex",
                                width: "4rem",
                                height: "4rem",
                                alignItems: "center",
                                justifyContent: "space-evenly",
                                borderRadius: "15px",
                                boxShadow: isActive14 || isRatioNav === "1:4" ? "#1d4189 0px 1px 2px 0px, rgba(60, 64, 67, 0.15) 0px 2px 6px 2px" : "",
                            }}
                            onClick={handleClickOption14}
                        > 1:4
                        </Box>

                    </div>
                    <div style={{display: "flex", flexFlow: "row", gap: "100px", paddingBottom: "8.5%"}}>

                        <Box
                            style={{
                                backgroundColor: isActive110 || isRatioNav === "1:10" ? "#1d4189" : '#E8E9EB',
                                color: isActive110 || isRatioNav === "1:10" ? "white" : "#666666",
                                fontSize: "large",
                                display: "flex",
                                width: "4rem",
                                height: "4rem",
                                alignItems: "center",
                                justifyContent: "space-evenly",
                                borderRadius: "15px",
                                boxShadow: isActive110 || isRatioNav === "1:10" ? "#1d4189 0px 1px 2px 0px, rgba(60, 64, 67, 0.15) 0px 2px 6px 2px" : "",
                            }}
                            onClick={handleClickOption110}
                        > 1:10
                        </Box>

                        <Box
                            style={{
                                backgroundColor:
                                    isActive1Edit || isRatioNav === ratioEdit ? "#1d4189" : '#E8E9EB',
                                color: isActive1Edit || isRatioNav === ratioEdit ? "white" : "#666666",
                                fontSize: 'large',
                                display: 'flex',
                                width: '4rem',
                                height: '4rem',
                                alignItems: 'center',
                                justifyContent: 'space-evenly',
                                borderRadius: '15px',
                                boxShadow:
                                    isActive1Edit || isRatioNav === ratioEdit ? '0px 1px 2px 0px rgba(29, 65, 137, 1), 0px 2px 6px 2px rgba(60, 64, 67, 0.15)' : '',
                            }}
                            onClick={handleClickOption1Edit}
                        >
                            1:
                            {isActive1Edit ? (
                                <input
                                    type="text"
                                    value={ratioEdit}
                                    onChange={(e) => {
                                        setRatio(e.target.value);
                                        setRatioNav("1:" + e.target.value);
                                        setRatioEdit(e.target.value);
                                    }}
                                    style={{
                                        fontSize: '18px',
                                        width: '30px',
                                        textAlign: 'center',
                                        paddingTop: '4px',
                                        background: 'none',
                                        border: 'none',
                                        color: isActive1Edit || ratioEdit != '' ? 'white' : '#666666',
                                    }}
                                    autoFocus
                                />
                            ) : (
                                ratioEdit
                            )}
                        </Box>
                    </div>
                </div>


            </CardContent>
            <Grid container justifyContent="flex-end" sx={{ position: 'absolute', float:'right', bottom: 0, gap:'2%', width: '100%', padding: '8px', backgroundColor: '#f5f5f5' }}>
                <Grid item> <Link style={{textDecoration: "none"}} onClick={() => {
                    if (isMatchingMethod === "Exaktes Matching") {
                        setWorkflow("variableGroupIndicator");
                    } else {
                        setWorkflow("covariates")
                    }
                }} to={backFunction()}><Button sx={{
                    height: "100%",
                    width: "auto",
                    borderColor: "#1d4189",
                    "&:hover": {backgroundColor: "white", borderColor: "#1d4189"},
                    color: "#1d4189"
                }} variant="outlined"><ArrowBackIcon/>Zurück</Button></Link>
                </Grid>
               {/* <Grid item>
                <Button sx={{
                    width: "auto",
                    borderColor: "#B11B18",
                    color: "#B11B18",
                    "&:hover": {backgroundColor: "white", borderColor: "#B11B18"}
                }} variant="outlined" onClick={clearSelection}><DeleteIcon/>Löschen</Button>
                </Grid>*/}
                <Grid item>
                <Link style={{textDecoration: "none"}} to={toFunction()} onClick={() => {
                    if (isMatchingMethod === "Exaktes Matching") {
                        visitedSite("matching-results");
                        setWorkflow("matchingResults");
                        if(isToleranceRangeSet === "TRUE"){
                            setToleranceRangeSetToResult("TRUE");

                        }
                    } else {
                        visitedSite("score-method");
                        setWorkflow("scoreMethod")
                    }
                }}><Button sx={{
                    height: "100%",
                    width: "auto",
                    color: "white",
                    border: "none",
                    backgroundColor: "#1d4189",
                    "&:hover": {backgroundColor: "#1d4189"}
                }} variant="filled">Weiter <ArrowForwardIcon/></Button></Link>
            </Grid>
            </Grid>
        </Card>
    );
}

export default MatchingRatio;
