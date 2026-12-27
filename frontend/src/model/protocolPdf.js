import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { formatNumber } from '../i18n/localeFormat';

// EpiSelector color scheme (mirrors App.css and component color values)
const PDF_COLORS = {
    primary: [29, 65, 137],        // #1d4189 – primary blue (top nav, buttons)
    accent: [177, 27, 24],         // #b11b18 – accent red (delete actions)
    lightPrimary: [233, 240, 255],  // #e9f0ff – light blue (card heads)
    gridLines: [203, 214, 235],       // light blue for table grid
    textMuted: [102, 102, 102],    // #666666 – secondary text
};

export function buildProtocolPdf({ t, locale, font = 'helvetica', protocolData }) {
    const { tableColumn, tableRows, parameterRows, counts } = protocolData;
    const tableHead = t('export:protocol.tableHead', { returnObjects: true });

    const newDoc = new jsPDF();

    newDoc.setFontSize(20);
    newDoc.setTextColor(...PDF_COLORS.primary);
    newDoc.setFont(font, 'bold');
    newDoc.text(t('export:protocol.title'), 14, 15);
    newDoc.setFont(font, 'normal');

    let startY = 25;
    if (parameterRows.length > 0) {
        newDoc.autoTable({
            head: [tableHead],
            body: parameterRows,
            startY: startY,
            theme: 'grid',
            styles: { lineColor: PDF_COLORS.gridLines },
            columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' } },
            headStyles: { fillColor: PDF_COLORS.primary, textColor: 255 },
            alternateRowStyles: { fillColor: PDF_COLORS.lightPrimary }
        });
        startY = newDoc.lastAutoTable.finalY + 10;
    }

    // Break heading + counts + table to a new page when space runs out
    if (startY > 250) {
        newDoc.addPage();
        startY = 15;
    }
    // Results heading in the same style as the document title
    newDoc.setFontSize(20);
    newDoc.setTextColor(...PDF_COLORS.primary);
    newDoc.setFont(font, 'bold');
    newDoc.text(t('export:protocol.resultsTitle'), 14, startY);
    newDoc.setFont(font, 'normal');
    startY += 10;

    if (counts) {
        const { preMatchingVariableCount, postMatchingVariableCount, preCases, preControls, postCases, postControls } = counts;
        newDoc.setFontSize(9);
        newDoc.setTextColor(...PDF_COLORS.accent);
        newDoc.text(t('export:protocol.countsPre', {
            variables: formatCount(preMatchingVariableCount, locale),
            observations: formatCount(preCases + preControls, locale),
        }), 14, startY);
        newDoc.setTextColor(...PDF_COLORS.primary);
        newDoc.text(t('export:protocol.countsPost', {
            variables: formatCount(postMatchingVariableCount, locale),
            observations: formatCount(postCases + postControls, locale),
        }), 14, startY + 5);
        startY += 5 + 4;
    }

    // Columns 1-6 (means/differences) right-aligned so the decimal marks line up exactly
    const columnAlignments = ['left', 'right', 'right', 'right', 'right', 'right', 'right', 'center'];
    const headerCells = tableColumn.map((title, index) => ({
        content: title,
        styles: { halign: columnAlignments[index] },
    }));

    // Pre/Post band spans the column groups via colSpan (instead of a separate 9-column table)
    const groupHeaderCells = [
        { content: "", styles: { fillColor: PDF_COLORS.lightPrimary } },
        {
            content: t('results:colPreMatching'),
            colSpan: 3,
            styles: { fillColor: PDF_COLORS.accent, textColor: 255, halign: 'center', fontStyle: 'bold' },
        },
        {
            content: t('results:colPostMatching'),
            colSpan: 3,
            styles: { fillColor: PDF_COLORS.primary, textColor: 255, halign: 'center', fontStyle: 'bold' },
        },
        { content: "", styles: { fillColor: PDF_COLORS.lightPrimary } },
    ];

    newDoc.autoTable({
        head: [groupHeaderCells, headerCells],
        body: tableRows,
        startY: startY,
        theme: 'striped',
        styles: { lineColor: PDF_COLORS.gridLines },
        headStyles: { fillColor: PDF_COLORS.primary, textColor: 255 },
        alternateRowStyles: { fillColor: PDF_COLORS.lightPrimary },
        columnStyles: {
            0: { halign: 'left' },
            1: { halign: 'right' },
            2: { halign: 'right' },
            3: { halign: 'right' },
            4: { halign: 'right' },
            5: { halign: 'right' },
            6: { halign: 'right' },
            7: { halign: 'center' },
        },
    });

    // Break legend to a new page when space runs out
    let legendY = newDoc.lastAutoTable.finalY + 6;
    if (legendY > 270) {
        newDoc.addPage();
        legendY = 15;
    }
    newDoc.setFontSize(8);
    newDoc.setTextColor(...PDF_COLORS.textMuted);
    newDoc.text(t('export:protocol.legendPs'), 14, legendY);
    newDoc.text(t('export:protocol.legendContinuous'), 14, legendY + 4);
    newDoc.text(t('export:protocol.legendCategorical'), 14, legendY + 8);

    return newDoc;
}

function formatCount(value, locale) {
    return formatNumber(value, locale, { maximumFractionDigits: 0 });
}
