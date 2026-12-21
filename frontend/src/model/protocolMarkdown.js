/** Builds the matching protocol as Markdown, mirroring the PDF export in Dataexport.js. */
export function buildMatchingProtokollMarkdown({ parameterRows, tableColumn, tableRows, counts }) {
    // Escape pipes and newlines so they cannot break the markdown table body
    const escapeCell = (value) => String(value ?? '')
        .replace(/\|/g, '\\|')
        .replace(/\r?\n/g, ' ');

    const lines = [];

    lines.push('# Matching Protokoll', '');

    if (parameterRows.length > 0) {
        lines.push('## Matching-Parameter', '');
        lines.push('| Matching-Parameter | Einstellung |');
        lines.push('| --- | --- |');
        parameterRows.forEach(([label, value]) => {
            lines.push(`| ${escapeCell(label)} | ${escapeCell(value)} |`);
        });
        lines.push('');
    }

    lines.push('# Matching Ergebnisse', '');

    if (counts) {
        const { preMatchingVariableCount, postMatchingVariableCount, preCases, preControls, postCases, postControls } = counts;
        lines.push(`- **Pre-Matching:** ${preMatchingVariableCount} Variablen, ${preCases + preControls} Beobachtungen`);
        lines.push(`- **Post-Matching:** ${postMatchingVariableCount} Variablen, ${postCases + postControls} Beobachtungen`);
        lines.push('');
    }

    // Markdown has no column groups (colSpan like the PDF band), so group membership becomes a column-head prefix
    const headers = tableColumn.map((title, index) => {
        if (index >= 1 && index <= 3) return `Pre: ${title}`;
        if (index >= 4 && index <= 6) return `Post: ${title}`;
        return title;
    });

    // Right-align numeric columns so the decimal points line up in monospace rendering
    const alignmentRow = ['---', '---:', '---:', '---:', '---:', '---:', '---:', ':---:'];

    lines.push(`| ${headers.map(escapeCell).join(' | ')} |`);
    lines.push(`| ${alignmentRow.join(' | ')} |`);
    tableRows.forEach(tableRow => {
        lines.push(`| ${tableRow.map(escapeCell).join(' | ')} |`);
    });
    lines.push('');

    // Legend text must match the PDF verbatim; two trailing spaces force the line break
    lines.push('PS: Propensity Score  ');
    lines.push('stetige Variablen: Mittelwert bzw. standardisierte Mittelwertsdifferenz (SMD)  ');
    lines.push('kategoriale Variablen: Anteile bzw. rohe Differenz in den Anteilen');

    return lines.join('\n') + '\n';
}
