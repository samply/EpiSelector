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
import LocaleContext from '../../i18n/LocaleContext';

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
    const { t } = useTranslation();

    return (
        <DialogTitle sx={{ m: 0, p: 2 }} {...other}>
            {children}
            {onClose ? (
                <IconButton
                    aria-label={t('common:button.close')}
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
    // Disclaimer body and citations come from the active pack's sections module.
    const { sections } = React.useContext(LocaleContext) ?? {};
    const disclaimer = sections?.mainpage?.disclaimer ?? {};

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
                                {disclaimer.body ?? null}
                            </Typography>
                            <br/>
                            {disclaimer.citations ?? null}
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
