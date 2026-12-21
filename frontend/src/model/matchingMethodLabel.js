// Display names for method codes and legacy internal values; the translation function is passed at call time.
const METHOD_KEYS = {
    'Exaktes Matching': 'workflow:matchingMethod.tileVariableMatching',
    variable_matching: 'workflow:matchingMethod.tileVariableMatching',
    'Propensity Score': 'workflow:matchingMethod.tilePropensityScore',
    propensity_score: 'workflow:matchingMethod.tilePropensityScore',
};

const ALGORITHM_KEYS = {
    nearest: 'workflow:algorithm.optionNearest',
    'Nearest Neighbour': 'workflow:algorithm.optionNearest',
    optimal: 'workflow:algorithm.optionOptimal',
    'Optimal Matching': 'workflow:algorithm.optionOptimal',
};

const SCORE_METHOD_KEYS = {
    logistic_regression: 'workflow:scoreMethod.optionLogistic',
    'Logistische Regression': 'workflow:scoreMethod.optionLogistic',
    machine_learning: 'workflow:scoreMethod.optionMachineLearning',
    'Machine Learning Methode': 'workflow:scoreMethod.optionMachineLearning',
};

export function matchingMethodLabel(method, t) {
    const key = METHOD_KEYS[method];
    return key ? t(key) : method;
}

export function algorithmLabel(algorithm, t) {
    const key = ALGORITHM_KEYS[algorithm];
    return key ? t(key) : algorithm;
}

export function scoreMethodLabel(scoreMethod, t) {
    const key = SCORE_METHOD_KEYS[scoreMethod];
    return key ? t(key) : scoreMethod;
}
