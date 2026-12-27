import { formatNumber } from '../i18n/localeFormat';

export function buildMatchingProtokollMarkdown({ t, locale, parameterRows, tableColumn, tableRows, counts }) {
    // Escape pipes and newlines so they cannot break the markdown table body
    const escapeCell = (value) => String(value ?? '')
        .replace(/\|/g, '\\|')
        .replace(/\r?\n/g, ' ');

    const formatCount = (value) => formatNumber(value, locale, { maximumFractionDigits: 0 });

    const lines = [];

    lines.push(`# ${t('export:protocol.title')}`, '');

    if (parameterRows.length > 0) {
        const [paramColumn, settingColumn] = t('export:protocol.tableHead', { returnObjects: true });
        lines.push(`## ${paramColumn}`, '');
        lines.push(`| ${paramColumn} | ${settingColumn} |`);
        lines.push('| --- | --- |');
        parameterRows.forEach(([label, value]) => {
            lines.push(`| ${escapeCell(label)} | ${escapeCell(value)} |`);
        });
        lines.push('');
    }

    lines.push(`# ${t('export:protocol.resultsTitle')}`, '');

    if (counts) {
        const { preMatchingVariableCount, postMatchingVariableCount, preCases, preControls, postCases, postControls } = counts;
        lines.push(`- **${t('export:protocol.countsPre', {
            variables: formatCount(preMatchingVariableCount),
            observations: formatCount(preCases + preControls),
        })}**`);
        lines.push(`- **${t('export:protocol.countsPost', {
            variables: formatCount(postMatchingVariableCount),
            observations: formatCount(postCases + postControls),
        })}**`);
        lines.push('');
    }

    // Markdown has no column groups (colSpan like the PDF band), so group membership becomes a column-head prefix
    const headers = tableColumn.map((title, index) => {
        if (index >= 1 && index <= 3) return t('export:protocol.mdPrefixPre', { column: title });
        if (index >= 4 && index <= 6) return t('export:protocol.mdPrefixPost', { column: title });
        return title;
    });

    // Right-align numeric columns so the decimal marks line up in monospace rendering
    const alignmentRow = ['---', '---:', '---:', '---:', '---:', '---:', '---:', ':---:'];

    lines.push(`| ${headers.map(escapeCell).join(' | ')} |`);
    lines.push(`| ${alignmentRow.join(' | ')} |`);
    tableRows.forEach(tableRow => {
        lines.push(`| ${tableRow.map(escapeCell).join(' | ')} |`);
    });
    lines.push('');

    // Legend text must match the PDF verbatim; two trailing spaces force the line break
    lines.push(`${t('export:protocol.legendPs')}  `);
    lines.push(`${t('export:protocol.legendContinuous')}  `);
    lines.push(t('export:protocol.legendCategorical'));

    return lines.join('\n') + '\n';
}
