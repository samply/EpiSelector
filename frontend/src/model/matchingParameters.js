// Builds the "Matching parameters" rows for the matching protocol: only parameters relevant to the chosen method and actually set (default values = unset)
import { matchingMethodLabel } from "./matchingMethodLabel";

const DEFAULTS = {
    matchingMethode: "defaultMethode",
    zielvariable: "defaultZielvariable",
    gruppenindikator: "defaultFälleKontrollenGruppenindikator",
    verhältnis: "defaultVerhältnis",
    scoreMethode: "defaultScoreMethode",
    algorithmus: "defaultAlgo",
    übereinstimmungswert: "defaultÜbereinstimmungswert",
};

// Display names for the internal algorithm values (see MatchingAlgorithmus.js)
const ALGORITHMUS_LABELS = {
    nearest: "Nearest Neighbour",
    "Optimal Matching": "Optimal Matching",
};

const isGesetzt = (wert, standard) =>
    wert !== undefined && wert !== null && wert !== "" && wert !== standard;

const variablenName = variable =>
    typeof variable === "object" && variable !== null
        ? variable.var || variable.name || variable.label || variable.text || ""
        : variable;

const variablenNamen = variables => {
    if (Array.isArray(variables)) {
        return variables.map(variablenName).filter(name => name !== "" && name !== null && name !== undefined);
    }
    if (typeof variables === "object" && variables !== null) {
        const name = variablenName(variables);
        return name ? [name] : [];
    }
    return variables ? [variables] : [];
};

const verhältnisText = isVerhältnis =>
    isGesetzt(isVerhältnis, DEFAULTS.verhältnis) ? `1:${isVerhältnis}` : null;

// Tolerances are stored as an array parallel to the matching variables
// (entry-wise variable + tolerance value, see Matchingtoleranz.js).
const toleranzText = (isMatchingtoleranz, isAllMatchingvariablen) => {
    if (!isGesetzt(isMatchingtoleranz, "")) return null;
    const toleranzen = Array.isArray(isMatchingtoleranz)
        ? isMatchingtoleranz.map(toleranz => (typeof toleranz === "string" ? toleranz.trim() : toleranz))
        : [isMatchingtoleranz];
    const variablen = variablenNamen(isAllMatchingvariablen);
    if (variablen.length > 0 && variablen.length === toleranzen.length) {
        return variablen.map((name, index) => `${name}: ±${toleranzen[index]}`).join(", ");
    }
    return toleranzen.join(", ");
};

/** Builds [parameter, value] rows for the matching protocol from the AppContext values. */
export function buildMatchingParameterRows({
    isMatchingMethode,
    isZielvariable,
    isFälleKontrollenGruppenindikator,
    isAllKontrollvariablen,
    isAllMatchingvariablen,
    isVerhältnis,
    isScoreMethode,
    isAlgorithmus,
    isErsetzung,
    isÜbereinstimmungswert,
    isMatchingtoleranz,
}) {
    if (!isGesetzt(isMatchingMethode, DEFAULTS.matchingMethode)) return [];

    const rows = [["Matching method", matchingMethodLabel(isMatchingMethode)]];

    const push = (label, value) => {
        if (isGesetzt(value, null)) rows.push([label, String(value)]);
    };

    if (isMatchingMethode === "Propensity Score") {
        const zielvariable = isGesetzt(isZielvariable, DEFAULTS.zielvariable)
            ? isZielvariable
            : (isGesetzt(isFälleKontrollenGruppenindikator, DEFAULTS.gruppenindikator)
                ? isFälleKontrollenGruppenindikator
                : null);
        push("Group indicator", zielvariable);
        push("Variables to balance", variablenNamen(isAllKontrollvariablen).join(", ") || null);
        push("Propensity score method", isGesetzt(isScoreMethode, DEFAULTS.scoreMethode) ? isScoreMethode : null);
        push("Matching algorithm", isGesetzt(isAlgorithmus, DEFAULTS.algorithmus)
            ? (ALGORITHMUS_LABELS[isAlgorithmus] || isAlgorithmus)
            : null);
        push("Caliper (tolerance)", isGesetzt(isÜbereinstimmungswert, DEFAULTS.übereinstimmungswert)
            ? `±${isÜbereinstimmungswert}`
            : null);
        push("Replacement / reuse of controls", isErsetzung === "TRUE" || isErsetzung === true
            ? "Yes"
            : (isErsetzung === "FALSE" || isErsetzung === false ? "No" : null));
        push("Matching ratio", verhältnisText(isVerhältnis));
    } else if (isMatchingMethode === "Exaktes Matching") {
        push("Comparison groups", isGesetzt(isFälleKontrollenGruppenindikator, DEFAULTS.gruppenindikator)
            ? isFälleKontrollenGruppenindikator
            : null);
        push("Matching variables", variablenNamen(isAllMatchingvariablen).join(", ") || null);
        push("Matching tolerance", toleranzText(isMatchingtoleranz, isAllMatchingvariablen));
        push("Matching ratio", verhältnisText(isVerhältnis));
    }

    return rows;
}
