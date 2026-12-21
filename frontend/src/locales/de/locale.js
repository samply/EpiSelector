import { deDE as core } from '@mui/material/locale';
import { deDE as grid } from '@mui/x-data-grid';
import auth from './auth.json';
import common from './common.json';
import errors from './errors.json';
import exportTranslations from './export.json';
import help from './help.json';
import home from './home.json';
import profile from './profile.json';
import results from './results.json';
import workflow from './workflow.json';
import { infoBoxSections, mainpageSections } from './sections';

// German language pack; `sections` holds the section-keyed long-content modules
// (InfoBox guidebook, Mainpage disclaimer) mirrored by the EN pack.
const pack = {
    tag: 'de',
    name: 'Deutsch',
    namespaces: { auth, common, errors, export: exportTranslations, help, home, profile, results, workflow },
    sections: { infoBox: infoBoxSections, mainpage: mainpageSections },
    mui: { core, grid },
    highcharts: {
        lang: {
            decimalPoint: ',',
            thousandsSep: '.',
        },
    },
    pdf: {
        font: 'helvetica',
    },
};

export default pack;
