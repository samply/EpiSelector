// Interne Werte der Matching-Methode werden an vielen Stellen verglichen und in gespeicherten Masken
// abgelegt; diese Funktion liefert den angezeigten Namen. Gespeicherte Masken enthalten seit dem
// Vertragsschnitt die stabilen Codes (propensity_score/variable_matching); auch diese werden hier
// auf die Anzeigenamen abgebildet.
const LABELS = {
    'Exaktes Matching': 'Variablen Matching',
    propensity_score: 'Propensity Score',
    variable_matching: 'Variablen Matching',
};

const ALGORITHM_LABELS = {
    nearest: 'Nearest Neighbour',
    optimal: 'Optimal Matching',
};

const SCORE_METHOD_LABELS = {
    logistic_regression: 'Logistische Regression',
    machine_learning: 'Machine Learning Methode',
};

export function matchingMethodLabel(method) {
    return LABELS[method] ?? method;
}

export function algorithmLabel(algorithm) {
    return ALGORITHM_LABELS[algorithm] ?? algorithm;
}

export function scoreMethodLabel(scoreMethod) {
    return SCORE_METHOD_LABELS[scoreMethod] ?? scoreMethod;
}
