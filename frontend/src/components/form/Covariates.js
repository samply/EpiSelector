import '../../App.css';
import * as React from 'react';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { Link } from "react-router-dom";
import DeleteIcon from "@mui/icons-material/Delete";
import { DataGrid } from '@mui/x-data-grid';
import { visitedSite } from "../NavB";
import Button from "@mui/material/Button";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useEffect, useState } from "react";
import { CardHeader } from "@mui/material";
import Card from "@mui/material/Card";
import Grid from '@mui/material/Grid';


function Covariates({ setCovariates, setAllCovariates, isColumnNames, isAllCovariates, isGroupIndicator, setWorkflow }) {

    console.log(isColumnNames);

    // The group indicator cannot be a covariate, and unnamed columns (e.g. the row number column
    // that R's write.csv adds) cannot be selected. Row ids stay the column index, so saved
    // selections keep pointing at the same columns.
    let resultArray = [];

    for (let i = 0; i < isColumnNames.length; i++) {
        if (isColumnNames[i] === isGroupIndicator || isColumnNames[i].trim() === "") { continue; }
        const tempObj = {
            id: i,
            var: isColumnNames[i]
        };
        resultArray.push(tempObj);
    }
    console.log(resultArray);


    let kVarray = [];
    let selectedRowsData;
    const onRowsSelectionHandler = (ids) => {
        selectedRowsData = ids.map((id) => resultArray.find((row) => row.id === id));
        console.log('selectedRowsData' + selectedRowsData);
        selectedRowsData.forEach((row) => { console.log(row.var); kVarray.push(row); });
        console.log(kVarray);

        setAllCovariates(kVarray);

        if (selectedRowsData.length != []) { setCovariates(selectedRowsData.length + " Kontrollvariablen"); }
    };

    console.log(isAllCovariates);

/*    const [selectionModel, setSelectionModel] = useState(() => {
        for(let i =0; i <isAllCovariates.length ; i++){
            resultArray.filter((r) =>
                r.variable === isAllCovariates[i].var).map((r) => r.id)
        }
    });*/

    const [selectionModel, setSelectionModel] = useState(()=> {let tmpArray=[]; for(let i =0; i<isAllCovariates.length; i++){ if (isAllCovariates[i].var !== isGroupIndicator) { tmpArray.push(isAllCovariates[i].id); } } return tmpArray});

    // Drop the group indicator from covariates chosen before it was picked as group indicator
    useEffect(() => {
        if (Array.isArray(isAllCovariates) && isAllCovariates.some((row) => row.var === isGroupIndicator)) {
            const remaining = isAllCovariates.filter((row) => row.var !== isGroupIndicator);
            setAllCovariates(remaining);
            setCovariates(remaining.length > 0 ? remaining.length + " Kontrollvariablen" : 'defaultCovariates');
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const columns = [
        { field: 'id', headerName: 'ID', width: 70, hide: true },
        { field: 'var', headerName: 'Variable', width: 130 },
    ];

    function clearSelection() {
        setCovariates('defaultCovariates');
        setAllCovariates("");
        onRowsSelectionHandler([]);
        setSelectionModel('');
    }

    return (
        <Card sx={{width: "100%", borderRadius: '10px 10px 10px 10px', position: 'relative'}}>
            <CardHeader
                title="Matching"
                titleTypographyProps={{fontSize: 14, color: "text.secondary"}}
                sx={{backgroundColor: "#E9F0FF", minWidth: "100%"}}/>

            <CardContent sx={{backgroundColor: "white", width: "100%", height: "57.5%"}}>

                <Typography sx={{fontSize: 18, paddingTop: "1%", paddingLeft: "2%"}}>
                    Kontrollvariablen
                </Typography>
                <br/>
                <DataGrid id="datagrid" density="compact"
                          sx={{
                              overflow: 'auto',
                              display: "flex",
                              width: "55%",
                              height: "100%",
                              alignSelf: "center",
                              marginLeft: "23%",
                              marginBottom: "1%"
                          }}
                          rows={resultArray}
                          columns={columns}
                          hideFooterPagination={true}
                          hideFooter={true}
                          checkboxSelection
                          onSelectionModelChange={(newSelectionModel) => {
                              onRowsSelectionHandler(newSelectionModel);
                              setSelectionModel(newSelectionModel);
                          }}
                          selectionModel={selectionModel}
                />
                <br/>


            </CardContent>
            <Grid container justifyContent="flex-end" sx={{ position: 'absolute', float:'right', bottom: 0, gap:'2%', width: '100%', padding: '8px', backgroundColor: '#f5f5f5' }}>
                <Grid item> <Link style={{textDecoration: "none"}} onClick={() => {
                    setWorkflow("groupIndicator")
                }} to='/group-indicator'><Button sx={{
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
                <Link style={{textDecoration: "none"}} onClick={() => {
                    visitedSite("matching-ratio");
                    setWorkflow("matchingRatio")
                }} to='/matching-ratio'><Button sx={{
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

export default Covariates;
