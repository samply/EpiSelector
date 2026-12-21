import '../../App.css';
import * as React from 'react';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { Link } from "react-router-dom";
import { visitedSite } from "../NavB";
import Button from "@mui/material/Button";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import {CardHeader} from "@mui/material";
import Card from "@mui/material/Card";
import Box from "@mui/material/Box";
import VariableRadioList from './VariableRadioList';
import Grid from '@mui/material/Grid';
import { useTranslation } from 'react-i18next';


function VariableMatchingGroupIndicator({ setVariableGroupIndicator, setGroupIndicatorChip, isAllMatchingVariables, isVariableGroupIndicator, isColumnNames, setWorkflow }) {
    const { t } = useTranslation();

    let filteredArray;

    if (isAllMatchingVariables && isAllMatchingVariables.length > 0) {
        // Wenn isAllMatchingVariables befüllt ist, filtere die Elemente
        filteredArray = isColumnNames.filter(value => !isAllMatchingVariables.some(obj => obj.var === value));
    } else {
        // Wenn isAllMatchingVariables nicht befüllt ist, zeige alle Elemente an
        filteredArray = isColumnNames.slice();     }    console.log('filteredArray' + filteredArray);


    const selectGroupIndicator = (variable) => {
        setVariableGroupIndicator(variable);
        // The chip prefix is translated at render time in NavB; only the raw value is stored.
        setGroupIndicatorChip(variable);
    };


    return (
        <Card sx={{width: "100%", borderRadius: '10px 10px 10px 10px', position: 'relative'}}>
            <CardHeader
                title={t('common:cardHeader.matching')}
                titleTypographyProps={{fontSize: 14, color: "text.secondary"}}
                sx={{backgroundColor: "#E9F0FF", minWidth: "80%"}}/>

            <CardContent sx={{backgroundColor: "white", width: "100%", height: "59%"}}>

                <Typography sx={{fontSize: 18, paddingTop: "1%", paddingLeft: "2%"}}>
                   {t('workflow:variableGroupIndicator.title')}
                </Typography>
                <Typography sx={{fontSize: 14, color: "text.secondary", paddingTop: "1%", paddingLeft: "2%"}}>
                    {t('workflow:variableGroupIndicator.setButton')}
                </Typography>

                <br/>
                <VariableRadioList variables={filteredArray}
                                   value={isVariableGroupIndicator}
                                   onChange={selectGroupIndicator}
                                   height="86%"
                                   ariaLabel={t('workflow:variableGroupIndicator.ariaLabel')}/>

                <br/>


            </CardContent>
            <Grid container justifyContent="flex-end" sx={{ position: 'absolute', float:'right', bottom: 0, gap:'2%', width: '100%', padding: '8px', backgroundColor: '#f5f5f5' }}>
                <Grid item> <Link style={{textDecoration: "none"}} onClick={() => {
                    setWorkflow("matchingTolerances")
                }} to='/matching-tolerances'><Button sx={{
                    height: "100%",
                    width: "auto",
                    borderColor: "#1d4189",
                    "&:hover": {backgroundColor: "white", borderColor: "#1d4189"},
                    color: "#1d4189"
                }} variant="outlined"><ArrowBackIcon/>{t('common:button.back')}</Button></Link>
                </Grid>
                <Grid item>
                <Link style={{textDecoration: "none"}} to='/matching-ratio' onClick={() => {
                    visitedSite("matching-ratio");
                    setWorkflow("matchingRatio")
                }}><Button sx={{
                    height: "100%",
                    width: "auto",
                    color: "white",
                    border: "none",
                    backgroundColor: "#1d4189",
                    "&:hover": {backgroundColor: "#1d4189"}
                }} variant="filled">{t('common:button.next')} <ArrowForwardIcon/></Button></Link>
                </Grid>

            </Grid>
        </Card>
    );
}

export default VariableMatchingGroupIndicator;
