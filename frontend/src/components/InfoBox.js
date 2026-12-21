import * as React from 'react';
import '../App.css';
import { styled } from '@mui/material/styles';
import ArrowForwardIosSharpIcon from '@mui/icons-material/ArrowForwardIosSharp';
import MuiAccordion from '@mui/material/Accordion';
import MuiAccordionSummary from '@mui/material/AccordionSummary';
import MuiAccordionDetails from '@mui/material/AccordionDetails';
import Typography from '@mui/material/Typography';
import Box from "@mui/material/Box";
import { useTranslation } from 'react-i18next';
import LocaleContext from '../i18n/LocaleContext';


const Accordion = styled((props) => (
    <MuiAccordion disableGutters elevation={0} square {...props} />
))(({ theme }) => ({
    backgroundColor:'#f7f7f7',
    _minHeight: '100%',
    marginBottom:'4px',
    borderRadius: '3px 3px 3px 3px',
   "&.Mui-expanded":{
        overflow:'auto',
   }
}));

const AccordionSummary = styled((props) => (
    <MuiAccordionSummary
        expandIcon={<ArrowForwardIosSharpIcon sx={{ fontSize: '0.9rem' }} />}
        {...props}
    />
))(({ theme }) => ({
paddingBottom:'10px',
    backgroundColor:
        theme.palette.mode === 'dark'
            ? 'rgba(255, 255, 255, .05)'
            : 'rgba(0, 0, 0, .03)',
    flexDirection: 'row-reverse',
    '& .MuiAccordionSummary-expandIconWrapper.Mui-expanded': {
        transform: 'rotate(90deg)',

    },
    '& .MuiAccordionSummary-content': {
        marginLeft: theme.spacing(1),

    },
}));

const AccordionDetails = styled(MuiAccordionDetails)(({ theme }) => ({
    fontsize:'small',
    backgroundColor:'white',
    padding: theme.spacing(2),
    borderTop: '1px solid rgba(0, 0, 0, .125)',


}));



// Renders the active pack's guidebook sections; headings come from the help namespace.
function InfoBox({isWorkflow}) {
    const { t } = useTranslation();
    const { sections } = React.useContext(LocaleContext) ?? {};
    const [expanded, setExpanded] = React.useState('panel1');

    const handleChange = (panel) => (event, newExpanded) => {
        setExpanded(newExpanded ? panel : false);
    };

    const infoBoxSections = sections?.infoBox ?? {};
    const content = infoBoxSections[isWorkflow] ?? {};

    return (
        <Box className="InfoBox"  >
           <Accordion expanded={expanded === 'panel1'} onChange={handleChange('panel1')} sx={{boxShadow: 1}}>
                <AccordionSummary aria-controls="panel1d-content" id="panel1d-header">
                    <Typography>{t('help:infoBox.overview')}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Typography>
                        {content.overview ?? null}
                        </Typography>
                </AccordionDetails>

            </Accordion>
            <Accordion expanded={expanded === 'panel2'} onChange={handleChange('panel2')} sx={{boxShadow: 1}}>
                <AccordionSummary aria-controls="panel2d-content" id="panel2d-header">
                    <Typography fontSize={"medium"}>{t('help:infoBox.glossary')}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Typography>
                        {content.glossary ?? null}
                    </Typography>

                </AccordionDetails>
            </Accordion>
            <Accordion expanded={expanded === 'panel3'} onChange={handleChange('panel3')} sx={{boxShadow: 1}}>
                <AccordionSummary aria-controls="panel3d-content" id="panel3d-header">
                    <Typography>{t('help:infoBox.tips')}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Typography>
                        {content.tips ?? null}
                    </Typography>
                </AccordionDetails>
            </Accordion>
        </Box>

    );
}

export default InfoBox;
