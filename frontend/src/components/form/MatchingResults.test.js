import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import AppContext from '../../AppContext';
import MatchingResults from './MatchingResults';
import { createPackTestInstance } from '../../i18n/testI18n';

const noop = jest.fn();

function renderMatchingResult(overrides = {}) {
    const context = {
        setResults: noop,
        setSummaryData: noop,
        setResultDataset: noop,
        isFile: 'data.csv',
        isFullDataset: {
            BPMeds: [0, 1],
            age: [40, 50]
        },
        isAllCovariates: [{ var: 'age' }],
        isCovariates: 'age',
        isMatchingMethod: 'Propensity Score',
        isColumnNames: ['BPMeds', 'age'],
        isObservations: 2,
        isVariableGroupIndicator: '',
        isGroupIndicator: 'BPMeds',
        setWorkflow: noop,
        isReplacement: 'FALSE',
        isToleranceRangeSet: 'FALSE',
        isRatio: '1',
        isCaliper: '0.2',
        isToleranceRange: '',
        isAlgorithm: 'nearest',
        isScoreMethod: 'glm',
        isMatchingTolerances: [],
        isMatchingVariables: [],
        isAllMatchingVariables: [],
        ...overrides
    };

    return render(
        <I18nextProvider i18n={createPackTestInstance()}>
            <MemoryRouter>
                <AppContext.Provider value={context}>
                    <MatchingResults />
                </AppContext.Provider>
            </MemoryRouter>
        </I18nextProvider>
    );
}

describe('matching caliper requests', () => {
    beforeEach(() => {
        global.fetch = jest.fn(() => new Promise(() => {}));
        jest.spyOn(console, 'log').mockImplementation(() => {});
        jest.spyOn(console, 'error').mockImplementation(() => {});
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('sends the stable propensity-score query contract to result and summary endpoints', () => {
        renderMatchingResult();

        expect(global.fetch).toHaveBeenCalledTimes(2);

        const requests = global.fetch.mock.calls.map(([url]) => new URL(url, 'http://localhost'));
        expect(requests.map((request) => request.pathname)).toEqual([
            '/control_selection/result_data',
            '/control_selection/summary'
        ]);

        for (const request of requests) {
            expect(request.searchParams.get('matching_method')).toBe('propensity_score');
            expect(request.searchParams.get('algorithm')).toBe('nearest');
            expect(request.searchParams.get('group_indicator')).toBe('BPMeds');
            expect(request.searchParams.get('covariates')).toBe('["age"]');
            expect(request.searchParams.get('replace')).toBe('false');
            expect(request.searchParams.get('ratio')).toBe('1');
            expect(request.searchParams.get('caliper')).toBe('0.2');
            expect(request.searchParams.has('matching_variables')).toBe(false);
            expect(request.searchParams.has('matching_tolerances')).toBe(false);
        }
        expect(requests[1].searchParams.get('balance_threshold')).toBe('0.1');
        expect(requests[0].searchParams.has('balance_threshold')).toBe(false);
    });

    test('keeps the per-variable tolerance association for variable matching', () => {
        renderMatchingResult({
            isMatchingMethod: 'Exaktes Matching',
            isVariableGroupIndicator: 'BPMeds',
            isAllMatchingVariables: [{ var: 'age' }, { var: 'BMI' }],
            isMatchingTolerances: ['0', '0.5']
        });

        const requests = global.fetch.mock.calls.map(([url]) => new URL(url, 'http://localhost'));
        for (const request of requests) {
            expect(request.searchParams.get('matching_method')).toBe('variable_matching');
            expect(request.searchParams.get('matching_variables')).toBe('["age","BMI"]');
            expect(request.searchParams.get('matching_tolerances')).toBe('{"BMI":0.5}');
            expect(request.searchParams.has('caliper')).toBe(false);
            expect(request.searchParams.has('algorithm')).toBe(false);
            expect(request.searchParams.has('covariates')).toBe(false);
        }
    });

    test('does not send a caliper for optimal matching', () => {
        renderMatchingResult({ isAlgorithm: 'Optimal Matching' });

        const requests = global.fetch.mock.calls.map(([url]) => new URL(url, 'http://localhost'));
        for (const request of requests) {
            expect(request.searchParams.get('matching_method')).toBe('propensity_score');
            expect(request.searchParams.get('algorithm')).toBe('optimal');
            expect(request.searchParams.has('caliper')).toBe(false);
        }
    });
});
