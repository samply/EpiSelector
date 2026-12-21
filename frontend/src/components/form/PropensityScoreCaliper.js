import '../../App.css';
import * as React from 'react';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';
import DeleteIcon from '@mui/icons-material/Delete';
import { TextField } from "@mui/material";
import { visitedSite } from "../NavB";
import Button from "@mui/material/Button";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useState } from "react";
import { CardHeader } from "@mui/material";
import Card from "@mui/material/Card";
import Grid from '@mui/material/Grid';

// let ip_django = "127.0.0.1:8000";


function PropensityScoreCaliper({ isAlgorithm, isReplacement, isGroupIndicator, isAllCovariates, isScoreMethod, isMatchingMethod, isFullDataset, isRatio, setCaliper, isCaliper, setWorkflow, setReplacementToResult }) {

    const [caliperInput, setCaliperInput] = useState(0);
    const [value, setValue] = useState(() => { if (isCaliper !== "defaultCaliper") { return isCaliper } else { return '' } });

   /* let sendVariablesToBackend = () => {
        console.log("Log über Fertig-Button");
        console.log(isAlgorithm);
        console.log(isReplacement);
        console.log(isGroupIndicator);
        console.log(isAllCovariates);
        console.log(isScoreMethod);
        console.log(isMatchingMethod);
        console.log(isFullDataset);
        console.log(isRatio);

        let selectedVariables = [];
        selectedVariables.push(isFullDataset);
        selectedVariables.push(isMatchingMethod);
        selectedVariables.push(isAlgorithm);
        selectedVariables.push(isReplacement);
        selectedVariables.push(isAllCovariates);
        selectedVariables.push(isScoreMethod);
        selectedVariables.push(isGroupIndicator);
        selectedVariables.push(isCaliper);
        selectedVariables.push(isRatio);

        var temp_string = "["
        for (var i = 0; i <= isAllCovariates.length - 2; i++) {
            console.log(isAllCovariates[i])
            console.log(isAllCovariates[i].var)
            temp_string += isAllCovariates[i].var + ","
        }
        temp_string += isAllCovariates[isAllCovariates.length - 1].var
        temp_string += "]"

        var param = {
            groupindicator: isGroupIndicator,
            controllvariables: temp_string,
            mmethod: isAlgorithm,
            mdistance: "glm",
            mreplace: isReplacement,
            mratio: isRatio,
            mcaliper: isCaliper,
        };

        console.log("selectedVariables to Backend:" +selectedVariables);

        // (B) BUILD URL
        var url = new URL("http://" + ip_django + "/control_selection/summary");
        for (let k in param) {
            url.searchParams.append(k, param[k]);
        }
        //Richtige url einfügen
          fetch('http://127.0.0.1:8000/control_selection/summary', {
              method: "post",
              headers: {
                  'Accept': 'application/json',
                  'Content-Type': 'application/json'
              },
              body: JSON.stringify(isFullDataset)
          })
              .then((response) => response.json())
              .then((data) => {
                  console.log("Data:", data);
              })
              .catch((err) => {
                  console.log(err.message);
              });
    }*/

    function clearSelection() {
        setCaliper('defaultCaliper');
        setCaliperInput(0);
        setValue('');
    }

    // global.aktuellerStatus = 'übereinstimmungswert';
    let toFunction = () => {
            if(isReplacement === "TRUE"){
                setReplacementToResult("TRUE");
                console.log("setReplacementToResult GERADE AUF TRUE GESETZT");
                return "/matching-results";

            }  else{
            setReplacementToResult("FALSE");
                console.log("setReplacementToResult GERADE AUF FALSE GESETZT");
                return "/matching-results";


            }
    };

    return (
        <Card sx={{width: "100%", borderRadius: '10px 10px 10px 10px', position: 'relative'}}>
            <CardHeader
                title="Matching"
                titleTypographyProps={{fontSize: 14, color: "text.secondary"}}
                sx={{backgroundColor: "#E9F0FF", minWidth: "100%"}}/>

            <CardContent sx={{backgroundColor: "white", width: "100%"}}>

                <Typography sx={{fontSize: 18, paddingTop: "1%", paddingLeft: "3%"}}>
                    Bereich der Übereinstimmung der Propensity-Scores (Caliper)
                </Typography>

                <Typography sx={{fontSize: 15, paddingTop: "5%", paddingLeft: "3%"}}>
                    Geben Sie einen Wert zwischen 0 und 1 an:
                </Typography>

                <div style={{
                    display: "flex",
                    flexFlow: "row",
                    gap: "1%",
                    justifyContent: "center",
                    paddingTop: "3%",
                    paddingBottom: "17.5%"
                }}>
                    <Typography sx={{fontSize: 25}}>±</Typography>
                    <TextField label="Übereinstimmungswert" variant="outlined" defaultValue={value}
                               // MUI v5 truncates the unshrunk outlined label; keep the full label as in v4.
                               InputLabelProps={{ sx: { maxWidth: "none" } }}
                               value={value}
                               onChange={(newValue) => {
                                   setValue(newValue.target.value);
                                   if (newValue.target.value <= 1 && newValue.target.value >= 0) {
                                       setCaliper(newValue.target.value);
                                   }
                                   setCaliperInput(newValue.target.value);
                               }}
                               error={caliperInput > 1 || caliperInput < 0}
                               required="true"
                    />
                </div>
                <br/>

            </CardContent>
            <Grid container justifyContent="flex-end" sx={{ position: 'absolute', float:'right', bottom: 0, gap:'2%', width: '100%', padding: '8px', backgroundColor: '#f5f5f5' }}>
                <Grid item> <Link style={{textDecoration: "none"}} onClick={() => {
                    setWorkflow("matchingAlgorithm")
                }} to='/matching-algorithm'><Button sx={{
                    height: "100%",
                    width: "auto",
                    borderColor: "#1d4189",
                    "&:hover": {backgroundColor: "white", borderColor: "#1d4189"},
                    color: "#1d4189"
                }} variant="outlined"><ArrowBackIcon/>Zurück</Button></Link>
                </Grid>
                {/*<Grid item>
                <Button sx={{
                    width: "auto",
                    borderColor: "#B11B18",
                    color: "#B11B18",
                    "&:hover": {backgroundColor: "white", borderColor: "#B11B18"}
                }} variant="outlined" onClick={clearSelection}><DeleteIcon/>Löschen</Button>
                </Grid>*/}
                <Grid item>
                <Link style={{textDecoration: "none"}} to={toFunction()} onClick={() => {
                    visitedSite("matching-results");
                    setWorkflow("matchingResults");
                    setReplacementToResult('TRUE');
                }}><Button sx={{
                    height: "100%",
                    width: "auto",
                    color: "white",
                    border: "none",
                    backgroundColor: "#1d4189",
                    "&:hover": {backgroundColor: "#1d4189"}
                }} variant="filled" onClick={() =>{ setReplacementToResult('TRUE');}}>Fertig <ArrowForwardIcon/></Button></Link>
                </Grid>
            </Grid>
        </Card>
    );
}

export default PropensityScoreCaliper;
