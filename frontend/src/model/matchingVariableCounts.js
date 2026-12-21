/** Dataset scope for the results screen and the protocol export; both must show identical numbers. */
export function calculateMatchingVariableCounts(columnNames, matchingMethod) {
    const names = Array.isArray(columnNames) ? columnNames : [];
    const unnamedColumnCount = names.filter((name) => name.trim() === "").length;
    const preMatchingVariableCount = names.length - unnamedColumnCount;
    // match.data adds propensity score, Matching weight and MatchingID; exact matching has no propensity score
    const addedMatchingColumnCount = matchingMethod === "Exaktes Matching" ? 2 : 3;
    return { preMatchingVariableCount, postMatchingVariableCount: preMatchingVariableCount + addedMatchingColumnCount };
}
