import {
    buildBalancePieChartOptions,
    buildBoxplotChartOptions,
    buildHistogramChartOptions,
} from './chartOptions';
import { createPackTestInstance } from '../i18n/testI18n';

const i18next = createPackTestInstance();

describe('results chart options', () => {
    afterEach(async () => {
        await i18next.changeLanguage('de');
    });

    test('builds histogram labels per language, including the decisioned group numbering', async () => {
        await i18next.changeLanguage('de');
        const german = buildHistogramChartOptions(i18next.t, { width: 140, height: 215, showYLabels: false, pre: true });
        expect(german.subtitle.text).toBe('Prä-Matching');
        expect(german.xAxis[0].title.text).toBe('Ausgewählte Variable');
        expect(german.xAxis[0].accessibility.description).toBe('Kategorien der ausgewählten Variable');
        expect(german.series.map((series) => series.name)).toEqual(['Gruppe 1', 'Gruppe 2']);

        await i18next.changeLanguage('en');
        const english = buildHistogramChartOptions(i18next.t, { width: 185, height: 215, showYLabels: true, pre: false });
        expect(english.subtitle.text).toBe('Post-matching');
        expect(english.xAxis[0].title.text).toBe('Selected variable');
        // Accepted divergence: EN numbers groups 0/1, DE keeps Gruppe 1/2.
        expect(english.series.map((series) => series.name)).toEqual(['Group 0', 'Group 1']);
    });

    test('switches histogram y-axis labels with showYLabels', () => {
        const hidden = buildHistogramChartOptions(i18next.t, { width: 140, height: 215, showYLabels: false, pre: true });
        expect(hidden.yAxis.labels.enabled).toBe(false);
        const shown = buildHistogramChartOptions(i18next.t, { width: 185, height: 215, showYLabels: true, pre: false });
        expect(shown.yAxis.labels.enabled).toBe(true);
        expect(typeof shown.yAxis.labels.formatter).toBe('function');
    });

    test('builds boxplot labels per language with axis texts and tooltip formats', async () => {
        await i18next.changeLanguage('de');
        const german = buildBoxplotChartOptions(i18next.t, { width: 140, height: 251, showYLabels: false, pre: true });
        expect(german.subtitle.text).toBe('Prä-Matching');
        expect(german.xAxis.title.text).toBe('Gruppenindikator');
        expect(german.yAxis.title.text).toBe('Ausgewählte Variable');
        expect(german.yAxis.title.enabled).toBe(false);
        expect(german.series[1].name).toBe('Ausreißer');
        expect(german.series[1].tooltip.pointFormat).toBe('Wert: {point.y:.2f}');

        await i18next.changeLanguage('en');
        const english = buildBoxplotChartOptions(i18next.t, { width: 185, height: 251, showYLabels: true, pre: false });
        expect(english.subtitle.text).toBe('Post-matching');
        expect(english.xAxis.title.text).toBe('Group indicator');
        expect(english.yAxis.title.text).toBe('Selected variable');
        expect(english.yAxis.title.enabled).toBeUndefined();
        expect(english.yAxis.labels.format).toBe('{value:.2f}');
        expect(english.series[1].name).toBe('Outliers');
        expect(english.series[1].tooltip.pointFormat).toBe('Value: {point.y:.2f}');
    });

    test('builds the balance pie chart labels per language', async () => {
        await i18next.changeLanguage('de');
        const german = buildBalancePieChartOptions(i18next.t, ['#1c4189', '#b11b18']);
        expect(german.subtitle.text).toBe('Anteile der balancierten Kontrollvariablen');
        expect(german.series[0].name).toBe('Anteil');
        expect(german.plotOptions.pie.colors).toEqual(['#1c4189', '#b11b18']);

        await i18next.changeLanguage('en');
        const english = buildBalancePieChartOptions(i18next.t, ['#1c4189', '#b11b18']);
        expect(english.subtitle.text).toBe('Balance of Covariates after Matching');
        expect(english.series[0].name).toBe('Proportion');
    });
});
