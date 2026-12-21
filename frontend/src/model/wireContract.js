// Frontend-internal display values → stable wire/DB codes (and back). Everything
// sent to Django/R or stored in a matching template uses these snake_case codes.

export const MATCHING_METHOD_CODES = {
    propensity_score: 'propensity_score',
    variable_matching: 'variable_matching',
};

const MATCHING_METHOD_CODE_BY_INTERNAL = {
    'Propensity Score': 'propensity_score',
    'Exaktes Matching': 'variable_matching',
};

const ALGORITHM_CODE_BY_INTERNAL = {
    nearest: 'nearest',
    'Optimal Matching': 'optimal',
};

const SCORE_METHOD_CODE_BY_INTERNAL = {
    'Logistische Regression': 'logistic_regression',
    'Machine Learning Methode': 'machine_learning',
};

export function toMatchingMethodCode(internalValue) {
    return MATCHING_METHOD_CODE_BY_INTERNAL[internalValue] ?? null;
}

export function toAlgorithmCode(internalValue) {
    return ALGORITHM_CODE_BY_INTERNAL[internalValue] ?? null;
}

export function toScoreMethodCode(internalValue) {
    return SCORE_METHOD_CODE_BY_INTERNAL[internalValue] ?? null;
}

export function isPropensityScoreMethod(internalValue) {
    return internalValue === 'Propensity Score';
}

export function isVariableMatchingMethod(internalValue) {
    return internalValue === 'Exaktes Matching';
}
