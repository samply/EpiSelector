// Builds the "Matching-Parameter" rows for the matching protocol: only parameters relevant to the chosen method and actually set (default values = unset).
// Dataset-provided variable and group-indicator names are never translated.
import { matchingMethodLabel, algorithmLabel, scoreMethodLabel } from "./matchingMethodLabel";

const DEFAULTS = {
    matchingMethod: "defaultMatchingMethod",
    groupIndicator: "defaultGroupIndicator",
    variableGroupIndicator: "defaultVariableGroupIndicator",
    ratio: "defaultRatio",
    scoreMethod: "defaultScoreMethod",
    algorithm: "defaultAlgorithm",
    caliper: "defaultCaliper",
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

    const rows = [[t("export:params.method"), matchingMethodLabel(isMatchingMethod, t)]];

    const push = (label, value) => {
        if (isSet(value, null)) rows.push([label, String(value)]);
    };

    if (isMatchingMethod === "Propensity Score") {
        const groupIndicator = isSet(isGroupIndicator, DEFAULTS.groupIndicator)
            ? isGroupIndicator
            : (isSet(isVariableGroupIndicator, DEFAULTS.variableGroupIndicator)
                ? isVariableGroupIndicator
                : null);
        push(t("export:params.groupIndicator"), groupIndicator);
        push(t("export:params.covariates"), variableNames(isAllCovariates).join(", ") || null);
        push(t("export:params.scoreMethod"), isSet(isScoreMethod, DEFAULTS.scoreMethod)
            ? scoreMethodLabel(isScoreMethod, t)
            : null);
        push(t("export:params.algorithm"), isSet(isAlgorithm, DEFAULTS.algorithm)
            ? algorithmLabel(isAlgorithm, t)
            : null);
        push(t("export:params.caliper"), isSet(isCaliper, DEFAULTS.caliper)
            ? `±${isCaliper}`
            : null);
        push(t("export:params.replacement"), isReplacement === "TRUE" || isReplacement === true
            ? t("export:params.yes")
            : (isReplacement === "FALSE" || isReplacement === false ? t("export:params.no") : null));
        push(t("export:params.ratio"), ratioDescription(isRatio));
    } else if (isMatchingMethod === "Exaktes Matching") {
        push(t("export:params.comparisonGroups"), isSet(isVariableGroupIndicator, DEFAULTS.variableGroupIndicator)
            ? isVariableGroupIndicator
            : null);
        push(t("export:params.matchingVariables"), variableNames(isAllMatchingVariables).join(", ") || null);
        push(t("export:params.matchingTolerances"), toleranceDescription(isMatchingTolerances, isAllMatchingVariables));
        push(t("export:params.ratio"), ratioDescription(isRatio));
    }

    return rows;
}
