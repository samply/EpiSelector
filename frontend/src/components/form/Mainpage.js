import '../../App.css';
import {Link} from 'react-router-dom';
import * as React from 'react';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import PlayCircleFilledIcon from '@mui/icons-material/PlayCircleFilled';
import Button from '@mui/material/Button';
import {visitedSite} from "../NavB";
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import {CardHeader} from "@mui/material";
import Card from "@mui/material/Card";
import Grid from '@mui/material/Grid';
import { useTranslation } from 'react-i18next';

const BootstrapDialog = styled(Dialog)(({ theme }) => ({
    '& .MuiDialogContent-root': {
        padding: theme.spacing(2),
    },
    '& .MuiDialogActions-root': {
        padding: theme.spacing(1),
    },
}));

function BootstrapDialogTitle(props) {
    const { children, onClose, ...other } = props;

    return (
        <DialogTitle sx={{ m: 0, p: 2 }} {...other}>
            {children}
            {onClose ? (
                <IconButton
                    aria-label="close"
                    onClick={onClose}
                    sx={{
                        position: 'absolute',
                        right: 8,
                        top: 8,
                        color: (theme) => theme.palette.grey[500],
                    }}
                >
                    <CloseIcon />
                </IconButton>
            ) : null}
        </DialogTitle>
    );
}

BootstrapDialogTitle.propTypes = {
    children: PropTypes.node,
    onClose: PropTypes.func.isRequired,
};

function MainPage({setMatchingStart, isDisclaimer, setWorkflow}) {
    const { t } = useTranslation();

    const [open, setOpen] = React.useState({isDisclaimer});

    const handleClose = () => {
        setOpen(false);
    };

    return (
        <Card sx={{width: "100%", borderRadius: '10px 10px 10px 10px', position: 'relative'}}>

            <CardHeader
                title={t('common:cardHeader.matching')}
                titleTypographyProps={{fontSize: 14, color: "text.secondary"}}
                sx={{backgroundColor: "#E9F0FF", minWidth: "100%"}}/>

            <CardContent>

                <br/>
                <Typography variant="h4">
                    {t('home:welcome.titleLine1')} <br/>
                   {t('home:welcome.titleLine2')}
                </Typography>
                <br/><br/>
                <Typography variant="h6">
                    {t('home:welcome.intro')}
                </Typography><br/>
                <Typography component="div">
                    <strong>{t('home:welcome.noteHeading')}</strong> <br/>
                    {t('home:welcome.noteIntro')}
                   <ul>
                       <li>{t('home:welcome.noteCasesItem')}</li>
                    <li>{t('home:welcome.noteExposedItem')}</li></ul></Typography>

                <br/>
                <div>
                    <br/>

                    <BootstrapDialog
                        onClose={handleClose}
                        aria-labelledby="customized-dialog-title"
                        open={open}
                    >
                        <BootstrapDialogTitle id="customized-dialog-title" onClose={handleClose}>
                            {t('home:disclaimer.title')}
                        </BootstrapDialogTitle>
                        <DialogContent dividers>
                            <Typography textAlign={"justify"}>
                                Dieser Beobachtungsstudienassistent wurde mit größtmöglicher Sorgfalt erstellt. Der
                                Anbieter dieser Applikation übernimmt jedoch keine Gewähr für die Richtigkeit und
                                Aktualität der bereitgestellten Matching-Prozeduren und dazugehörigen Inhalte und
                                Informationen. Die Nutzung dieser Applikation erfolgt auf eigene Gefahr und ersetzt
                                nicht die Konsultation einer Statistikerin/eines Statistikers bzw. einer
                                Epidemiologin/eines Epidemiologen.
                                <br/><br/>
                                Der Studienassistent basiert auf der kostenlosen und frei zugänglichen Software R (R
                                Core Team, 2022) und Software-Paketen in R. Das Matching wurde mit dem „MatchIt“-Paket
                                (Ho, 2011) durchgeführt, die Ausgewogenheit der Kovariaten wurde mit dem „Cobalt“-Paket
                                (Greifer, 2022) bewertet und die Graphiken mit dem Paket „ggplot2“ erstellt.
                                <br/><br/>
                                EpiSelector führt keine Datenaufbereitung oder Behandlung fehlender Daten durch. Nutzer sind dafür verantwortlich, das Ausmaß fehlender Daten zu beurteilen und eine geeignete Strategie, wie beispielsweise multiple Imputation oder Complete-Case-Analyse, zu wählen, da dies Verzerrungen, die Stichprobengröße und die Generalisierbarkeit der Ergebnisse beeinflussen kann (<a href="https://doi.org/10.1093/ije/dyz032">Hughes et al. 2019</a>; <a href="https://doi.org/10.1136/bmj.b2393">Sterne et al. 2009</a>; <a href ="https://doi.org/10.1002/sim.3944">White et al. 2010</a>).
                                <br/><br/>
                                EpiSelector unterstützt die Auswahl von Vergleichsgruppen, führt jedoch keine anschließenden statistischen Analysen durch. Nutzer sind dafür verantwortlich, Analysemethoden anzuwenden, die für das jeweilige Matching-Design geeignet sind (z. B. 1:n Matching, Matching mit Zurücklegen, Matching-Sets, Matching-Gewichte und Abhängigkeiten zwischen Beobachtungen). Werden diese Eigenschaften nicht angemessen berücksichtigt, kann dies zu ungenauen Standardfehlern und fehlerhaften statistischen Schlussfolgerungen führen (<a href="https://doi.org/10.1111/j.1468-0262.2006.00655.x">Abadie et al. 2006</a>; <a href="https://doi.org/10.1080/01621459.2020.1840383">Abadie et al. 2022</a>; <a href="https://doi.org/10.1080/00273171.2011.568786">Austin 2011</a>; <a href="https://doi.org/10.1002/sim.8502">Austin et al. 2020</a>; <a href="https://stat.ethz.ch/CRAN/web/packages/MatchIt/vignettes/estimating-effects.html">Greifer 2026</a>; <a href="https://doi.org/10.1002/sim.4200">Austin 2011</a>).
                            </Typography>
                            <br/>
                            <Typography textAlign={"justify"} fontSize={"x-small"} gutterBottom>
                                Daniel E. Ho, Kosuke Imai, Gary King, Elizabeth A. Stuart (2011). MatchIt: Nonparametric
                                Preprocessing for Parametric Causal Inference. Journal of Statistical Software, Vol. 42,
                                No. 8, pp. 1-28.
                                <Link
                                    href={"https://doi.org/10.18637/jss.v042.i08"}>https://doi.org/10.18637/jss.v042.i08</Link>
                            </Typography>
                            <Typography textAlign={"justify"} fontSize={"x-small"}>Greifer N (2022). _cobalt: Covariate
                                Balance Tables and Plots_. R package version 4.4.0,
                                <Link
                                    href={"https://CRAN.R-project.org/package=cobalt"}>https://CRAN.R-project.org/package=cobalt</Link></Typography>
                            <Typography textAlign={"justify"} fontSize={"x-small"}> H. Wickham. ggplot2: Elegant
                                Graphics for Data Analysis. Springer-Verlag New York, 2016.
                                <Link
                                    href={"https://ggplot2.tidyverse.org/"}>https://ggplot2.tidyverse.org/</Link></Typography>
                            <Typography textAlign={"justify"} fontSize={"x-small"}> R Core Team (2022). R: A language
                                and environment for statistical computing. R Foundation for Statistical Computing,
                                Vienna, Austria.
                                <Link href={"https://www.R-project.org/"}>https://www.R-project.org/</Link></Typography>
                        </DialogContent>
                        <DialogActions>
                            <Button sx={{
                                height: "100%",
                                width: "auto",
                                color: "white",
                                border: "none",
                                backgroundColor: "#1d4189",
                                "&:hover": {backgroundColor: "#1d4189"}
                            }} variant="filled" autoFocus onClick={handleClose}>
                                {t('home:disclaimer.understoodButton')}
                            </Button>
                        </DialogActions>
                    </BootstrapDialog>
                </div>

            </CardContent>
            <Grid container justifyContent="flex-end" sx={{ position: 'absolute', float:'right', bottom: 0, gap:'2%', width: '100%', padding: '8px', backgroundColor: '#f5f5f5' }}>
                <Grid item> <Link style={{textDecoration: "none"}} to='/data-source' onClick={() => {
                    setWorkflow("dataSource");
                    visitedSite("data-source");
                }}>
                    <Button sx={{
                        height: "100%",
                        width: "auto",
                        color: "white",
                        border: "none",
                        backgroundColor: "#1d4189",
                        "&:hover": {backgroundColor: "#1d4189"}
                    }} variant="filled" startIcon={<PlayCircleFilledIcon/>}>
                        {t('home:startButton')}
                    </Button>
                </Link>
                </Grid>
            </Grid>
        </Card>
    );
}

export default MainPage;
