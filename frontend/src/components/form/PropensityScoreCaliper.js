import '../../App.css';
import * as React from 'react';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';
import { TextField } from "@mui/material";
import { visitedSite } from "../NavB";
import Button from "@mui/material/Button";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useState } from "react";
import { CardHeader } from "@mui/material";
import Card from "@mui/material/Card";
import Grid from '@mui/material/Grid';
import { useTranslation } from 'react-i18next';


function PropensityScoreCaliper({ isAlgorithm, isReplacement, isGroupIndicator, isAllCovariates, isScoreMethod, isMatchingMethod, isFullDataset, isRatio, setCaliper, isCaliper, setWorkflow, setReplacementToResult }) {
    const { t } = useTranslation();

    const [caliperInput, setCaliperInput] = useState(0);
    const [value, setValue] = useState(() => { if (isCaliper !== "defaultCaliper") { return isCaliper } else { return '' } });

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
                title={t('common:cardHeader.matching')}
                titleTypographyProps={{fontSize: 14, color: "text.secondary"}}
                sx={{backgroundColor: "#E9F0FF", minWidth: "100%"}}/>

            <CardContent sx={{backgroundColor: "white", width: "100%"}}>

                <Typography sx={{fontSize: 18, paddingTop: "1%", paddingLeft: "3%"}}>
                    {t('workflow:caliper.title')}
                </Typography>

                <Typography sx={{fontSize: 15, paddingTop: "5%", paddingLeft: "3%"}}>
                    {t('workflow:caliper.valueHint')}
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
                    <TextField label={t('workflow:caliper.fieldLabel')} variant="outlined" defaultValue={value}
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
                }} variant="outlined"><ArrowBackIcon/>{t('common:button.back')}</Button></Link>
                </Grid>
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
                }} variant="filled" onClick={() =>{ setReplacementToResult('TRUE');}}>{t('common:button.finish')} <ArrowForwardIcon/></Button></Link>
                </Grid>
            </Grid>
        </Card>
    );
}

export default PropensityScoreCaliper;
