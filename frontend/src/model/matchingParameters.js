// Builds the "Matching-Parameter" rows for the matching protocol: only parameters relevant to the chosen method and actually set (default values = unset)
import { matchingMethodLabel } from "./matchingMethodLabel";

const DEFAULTS = {
    matchingMethod: "defaultMatchingMethod",
    groupIndicator: "defaultGroupIndicator",
    variableGroupIndicator: "defaultVariableGroupIndicator",
    ratio: "defaultRatio",
    scoreMethod: "defaultScoreMethod",
    algorithm: "defaultAlgorithm",
    caliper: "defaultCaliper",
};

// Display names for the internal algorithm values (see MatchingAlgorithmus.js)
const ALGORITHM_LABELS = {
    nearest: "Nearest Neighbour",
    "Optimal Matching": "Optimal Matching",
};

const isSet = (value, defaultValue) =>
    value !== undefined && value !== null && value !== "" && value !== defaultValue;

const variableName = variable =>
    typeof variable === "object" && variable !== null
        ? variable.var || variable.name || variable.label || variable.text || ""
        : variable;

const variableNames = variables => {
    if (Array.isArray(variables)) {
        return variables.map(variableName).filter(name => name !== "" && name !== null && name !== undefined);
    }
    if (typeof variables === "object" && variables !== null) {
        const name = variableName(variables);
        return name ? [name] : [];
    }
    return variables ? [variables] : [];
};

const ratioDescription = isRatio =>
    isSet(isRatio, DEFAULTS.ratio) ? `1:${isRatio}` : null;

// Toleranzen liegen als Array parallel zu den Matching-Variablen
// (eintragsweise Variable + Toleranzwert, siehe Matchingtoleranz.js).
const toleranceDescription = (isMatchingTolerances, isAllMatchingVariables) => {
    if (!isSet(isMatchingTolerances, "")) return null;
    const toleranceValues = Array.isArray(isMatchingTolerances)
        ? isMatchingTolerances.map(toleranceValue => (typeof toleranceValue === "string" ? toleranceValue.trim() : toleranceValue))
        : [isMatchingTolerances];
    const variableNamesList = variableNames(isAllMatchingVariables);
    if (variableNamesList.length > 0 && variableNamesList.length === toleranceValues.length) {
        return variableNamesList.map((name, index) => `${name}: ±${toleranceValues[index]}`).join(", ");
    }
    return toleranceValues.join(", ");
};

/** Builds [parameter, value] rows for the matching protocol from the AppContext values. */
export function buildMatchingParameterRows({
    t,
    isMatchingMethod,
    isGroupIndicator,
    isVariableGroupIndicator,
    isAllCovariates,
    isAllMatchingVariables,
    isRatio,
    isScoreMethod,
    isAlgorithm,
    isReplacement,
    isCaliper,
    isMatchingTolerances,
}) {
    if (!isSet(isMatchingMethod, DEFAULTS.matchingMethod)) return [];

    const rows = [["Matching-Methode", matchingMethodLabel(isMatchingMethod, t)]];

    const push = (label, value) => {
        if (isSet(value, null)) rows.push([label, String(value)]);
    };

    if (isMatchingMethod === "Propensity Score") {
        const groupIndicator = isSet(isGroupIndicator, DEFAULTS.groupIndicator)
            ? isGroupIndicator
            : (isSet(isVariableGroupIndicator, DEFAULTS.variableGroupIndicator)
                ? isVariableGroupIndicator
                : null);
        push("Gruppenindikator", groupIndicator);
        push("Zu balancierende Variablen", variableNames(isAllCovariates).join(", ") || null);
        push("Methode zur Berechnung des Propensity Scores", isSet(isScoreMethod, DEFAULTS.scoreMethod) ? isScoreMethod : null);
        push("Matching Algorithmus", isSet(isAlgorithm, DEFAULTS.algorithm)
            ? (ALGORITHM_LABELS[isAlgorithm] || isAlgorithm)
            : null);
        push("Toleranzwert (Caliper)", isSet(isCaliper, DEFAULTS.caliper)
            ? `±${isCaliper}`
            : null);
        push("Zurücklegen bzw. Mehrfachverwendung der Kontrollen", isReplacement === "TRUE" || isReplacement === true
            ? "Ja"
            : (isReplacement === "FALSE" || isReplacement === false ? "Nein" : null));
        push("Matching-Verhältnis", ratioDescription(isRatio));
    } else if (isMatchingMethod === "Exaktes Matching") {
        push("Vergleichsgruppen", isSet(isVariableGroupIndicator, DEFAULTS.variableGroupIndicator)
            ? isVariableGroupIndicator
            : null);
        push("Matching-Variablen", variableNames(isAllMatchingVariables).join(", ") || null);
        push("Matching-Toleranz", toleranceDescription(isMatchingTolerances, isAllMatchingVariables));
        push("Matching-Verhältnis", ratioDescription(isRatio));
    }

    return rows;
}
