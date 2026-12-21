import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppContext from '../../AppContext';
import MatchingResults from './MatchingResults';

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
        <MemoryRouter>
            <AppContext.Provider value={context}>
                <MatchingResults />
            </AppContext.Provider>
        </MemoryRouter>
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

    test('sends the configured propensity-score caliper to result and summary endpoints', () => {
        renderMatchingResult();

        expect(global.fetch).toHaveBeenCalledTimes(2);

        const requests = global.fetch.mock.calls.map(([url]) => new URL(url, 'http://localhost'));
        expect(requests.map((request) => request.pathname)).toEqual([
            '/control_selection/result_data',
            '/control_selection/summary'
        ]);

        for (const request of requests) {
            expect(request.searchParams.get('mmethod')).toBe('nearest');
            expect(request.searchParams.get('mcaliper')).toBe('0.2');
            expect(request.searchParams.get('mcalipervariables')).toBe('');
        }
    });

    test('keeps named per-variable tolerances for exact matching', () => {
        renderMatchingResult({
            isMatchingMethod: 'Exaktes Matching',
            isVariableGroupIndicator: 'BPMeds',
            isAllMatchingVariables: [{ var: 'age' }, { var: 'BMI' }],
            isMatchingTolerances: ['0', '0.5']
        });

        const requests = global.fetch.mock.calls.map(([url]) => new URL(url, 'http://localhost'));
        for (const request of requests) {
            expect(request.searchParams.get('mmethod')).toBe('exact');
            expect(request.searchParams.get('mcaliper')).toBe('0.5');
            expect(request.searchParams.get('mcalipervariables')).toBe('BMI');
        }
    });

    test('does not send a caliper for optimal matching', () => {
        renderMatchingResult({ isAlgorithm: 'Optimal Matching' });

        const requests = global.fetch.mock.calls.map(([url]) => new URL(url, 'http://localhost'));
        for (const request of requests) {
            expect(request.searchParams.get('mmethod')).toBe('optimal');
            expect(request.searchParams.get('mcaliper')).toBe('');
            expect(request.searchParams.get('mcalipervariables')).toBe('');
        }
    });
});
