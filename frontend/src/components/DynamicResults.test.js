// CRA sets resetMocks: true, so mock implementations are wired in beforeEach.
import React from 'react';
import { render, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import AppContext from '../AppContext';
import LocaleContext from '../i18n/LocaleContext';
import { createPackTestInstance } from '../i18n/testI18n';
import DynamicResults from './DynamicResults';

jest.mock('highcharts', () => ({
    chart: jest.fn(),
    attr: jest.fn(),
    charts: [],
    setOptions: jest.fn(),
    getOptions: jest.fn(),
    numberFormat: jest.fn(),
}));

jest.mock('highcharts/highcharts-more', () => jest.fn());

const Highcharts = require('highcharts');

const makeChart = () => ({
    xAxis: [{ setTitle: jest.fn(), setCategories: jest.fn(), update: jest.fn(), setExtremes: jest.fn() }],
    yAxis: [{ setTitle: jest.fn(), update: jest.fn(), setExtremes: jest.fn() }],
    series: [{ setData: jest.fn(), update: jest.fn() }, { setData: jest.fn(), update: jest.fn() }],
    redraw: jest.fn(),
    destroy: jest.fn(),
});

const noop = jest.fn();

function renderResults(i18n, contextOverrides = {}) {
    const context = {
        setResults: noop,
        setSummaryData: noop,
        setResultDataset: noop,
        isResultDataset: [
            { BPMeds: 0, age: 55, 'Matching weight': 1 },
            { BPMeds: 1, age: 60, 'Matching weight': 1 },
        ],
        isSummaryData: [
            { row_names: 'age', unadjusted_means_treated: 55.5, unadjusted_means_control: 60.1,
              unadjusted_mean_diff: -4.6, adjusted_means_treated: 55.2, adjusted_means_control: 55.0,
              adjusted_mean_diff: 0.2, balance_covariates_post_matching: 'Balanced' },
            { row_names: 'BMI', unadjusted_means_treated: 26.1, unadjusted_means_control: 30.4,
              unadjusted_mean_diff: -4.3, adjusted_means_treated: 26.0, adjusted_means_control: 26.4,
              adjusted_mean_diff: -0.4, balance_covariates_post_matching: 'Not Balanced' },
        ],
        ...contextOverrides,
    };

    return render(
        <I18nextProvider i18n={i18n}>
            <MemoryRouter>
                {/* DE pack Highcharts lang, as LocaleContext would supply it */}
                <LocaleContext.Provider value={{
                    language: 'de',
                    supportedLanguages: [{ tag: 'de', name: 'Deutsch' }, { tag: 'en', name: 'English' }],
                    sections: {},
                    highcharts: { lang: { decimalPoint: ',', thousandsSep: '.' } },
                    pdf: { font: 'helvetica' },
                }}>
                    <AppContext.Provider value={context}>
                        <DynamicResults />
                    </AppContext.Provider>
                </LocaleContext.Provider>
            </MemoryRouter>
        </I18nextProvider>
    );
}

describe('results chart recreation on language switch', () => {
    beforeEach(() => {
        // Highcharts stores each chart's registry index on the container's data attribute.
        Highcharts.chart.mockImplementation((containerId) => {
            const chart = makeChart();
            const index = Highcharts.charts.push(chart) - 1;
            // eslint-disable-next-line testing-library/no-node-access -- mirrors Highcharts' own DOM binding
            const container = document.getElementById(containerId);
            if (container) container.setAttribute('data-highcharts-chart', String(index));
            return chart;
        });
        Highcharts.attr.mockImplementation((container, name) => container.getAttribute(name));
        Highcharts.setOptions.mockClear();
        Highcharts.charts.length = 0;
        jest.spyOn(console, 'log').mockImplementation(() => {});
        jest.spyOn(console, 'error').mockImplementation(() => {});
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('creates five charts on mount with the pack lang applied first', async () => {
        const i18n = createPackTestInstance();
        renderResults(i18n);

        expect(Highcharts.setOptions).toHaveBeenCalledWith({ lang: { decimalPoint: ',', thousandsSep: '.' } });
        expect(Highcharts.chart).toHaveBeenCalledTimes(5);
        const containers = Highcharts.chart.mock.calls.map(([containerId]) => containerId);
        expect(containers).toEqual(['container_a', 'container_b', 'container_c', 'container_d', 'container_e']);
    });

    test('recreates the charts with German labels first and English labels after a switch', async () => {
        const i18n = createPackTestInstance();
        renderResults(i18n);

        expect(Highcharts.chart.mock.calls[0][1].subtitle.text).toBe('Prä-Matching');
        expect(Highcharts.chart.mock.calls[0][1].series.map((series) => series.name)).toEqual(['Gruppe 1', 'Gruppe 2']);
        const firstBatch = Highcharts.charts.slice();

        await act(async () => {
            await i18n.changeLanguage('en');
        });

        expect(Highcharts.chart).toHaveBeenCalledTimes(10);
        const recreated = Highcharts.chart.mock.calls.slice(5);
        expect(recreated.map(([containerId]) => containerId)).toEqual(['container_a', 'container_b', 'container_c', 'container_d', 'container_e']);
        // container_a is the pre-matching histogram
        expect(recreated[0][1].subtitle.text).toBe('Pre-matching');
        expect(recreated[0][1].series.map((series) => series.name)).toEqual(['Group 0', 'Group 1']);
        expect(recreated[2][1].xAxis.title.text).toBe('Group indicator');
        expect(recreated[4][1].subtitle.text).toBe('Balance of Covariates after Matching');
        // The pre-switch instances were destroyed, not leaked
        const destroyed = firstBatch.filter((chart) => chart.destroy.mock.calls.length > 0);
        expect(destroyed).toHaveLength(5);
    });

    test('re-applies the balance pie data to the recreated charts', async () => {
        const i18n = createPackTestInstance();
        renderResults(i18n);

        const pieChartBefore = Highcharts.charts[4];
        expect(pieChartBefore.series[0].setData).toHaveBeenCalledTimes(2);

        await act(async () => {
            await i18n.changeLanguage('en');
        });

        expect(Highcharts.charts).toHaveLength(10);
        const pieChartAfter = Highcharts.charts[9];
        expect(pieChartAfter.series[0].setData).toHaveBeenCalledTimes(1);
    });
});
