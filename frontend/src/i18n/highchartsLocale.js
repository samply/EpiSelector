import Highcharts from 'highcharts';

export function applyHighchartsLanguage(langOptions) {
    if (langOptions && typeof langOptions === 'object') {
        Highcharts.setOptions({ lang: { ...langOptions } });
    }
}
