import { jsPDF } from 'jspdf';
import type { AnalysisDetail } from '../types/deepshield';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function generateAnalysisPdfReport(detail: AnalysisDetail): void {
  const { summary } = detail;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = 20;

  // Header band
  doc.setFillColor(6, 12, 24);
  doc.rect(0, 0, pageWidth, 38, 'F');
  doc.setFillColor(6, 182, 212);
  doc.rect(0, 38, pageWidth, 1.2, 'F');

  doc.setTextColor(241, 245, 249);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('DeepShield AI — Forensic Analysis Report', margin, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'A Hybrid CNN–Vision Transformer Framework for Robust Deepfake Image and Video Detection',
    margin,
    24
  );

  const modeLabel =
    summary.mode === 'demo'
      ? 'MODE: DEMO SAMPLE (NOT TRAINED MODEL INFERENCE)'
      : 'MODE: PRODUCTION AI INFERENCE';
  doc.setTextColor(summary.mode === 'demo' ? 245 : 34, summary.mode === 'demo' ? 158 : 211, summary.mode === 'demo' ? 11 : 238);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(modeLabel, margin, 32);

  y = 50;

  // Verdict summary block
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, y, contentWidth, 26, 2, 2, 'F');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('CLASSIFICATION RESULT', margin + 5, y + 7);
  doc.setFontSize(18);
  const verdictColor: [number, number, number] =
    summary.prediction === 'REAL'
      ? [5, 150, 105]
      : summary.prediction === 'FAKE'
      ? [220, 38, 38]
      : [217, 119, 6];
  doc.setTextColor(verdictColor[0], verdictColor[1], verdictColor[2]);
  doc.text(summary.prediction, margin + 5, y + 17);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);
  doc.text('CONFIDENCE SCORE', margin + 65, y + 7);
  doc.setFontSize(18);
  doc.text(`${summary.confidenceScore.toFixed(1)}%`, margin + 65, y + 17);

  doc.setFontSize(9);
  doc.text('FRAMES ANALYSED', margin + 120, y + 7);
  doc.setFontSize(14);
  doc.text(
    `${summary.frameCount} (${summary.suspiciousFrameCount} flagged)`,
    margin + 120,
    y + 17
  );

  y += 36;

  // File & Analysis Metadata table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Analysis Metadata', margin, y);
  y += 6;

  const metaRows: Array<[string, string]> = [
    ['Analysis ID', summary.id],
    ['File Name', summary.fileName],
    ['Media Type', summary.mediaType.toUpperCase()],
    ['MIME Type', summary.mimeType],
    ['File Size', formatBytes(summary.fileSizeBytes)],
    ['Model Version', summary.modelVersion],
    ['Operating Mode', summary.mode === 'demo' ? 'Demo Mode (Sample Fixture)' : 'Production AI Mode'],
    ['Analysis Date', new Date(summary.createdAt).toLocaleString()],
  ];

  if (detail.width && detail.height) {
    metaRows.push(['Resolution', `${detail.width} x ${detail.height} px`]);
  }
  if (typeof detail.durationSeconds === 'number') {
    metaRows.push(['Duration', `${detail.durationSeconds.toFixed(1)} s`]);
  }

  doc.setFontSize(9.5);
  for (const [label, value] of metaRows) {
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 2, margin + contentWidth, y + 2);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin + 2, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(value, contentWidth - 52);
    doc.text(wrapped, margin + 52, y);
    y += Math.max(6.5, wrapped.length * 4.5 + 2);
  }

  y += 6;

  // Backbone summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Model Architecture & Explanation', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const backboneLines = doc.splitTextToSize(detail.backboneSummary, contentWidth);
  doc.text(backboneLines, margin, y);
  y += backboneLines.length * 4.8 + 4;

  const explanationLines = doc.splitTextToSize(detail.explanationSummary, contentWidth);
  doc.text(explanationLines, margin, y);
  y += explanationLines.length * 4.8 + 6;

  // Frame summary table (up to 12 rows on page 1, continue cleanly if needed)
  if (detail.frameScores.length > 0) {
    if (y > 225) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Frame-Level Analysis Summary', margin, y);
    y += 6;

    doc.setFillColor(15, 23, 42);
    doc.rect(margin, y - 4, contentWidth, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8.5);
    doc.text('Frame', margin + 2, y);
    doc.text('Time (s)', margin + 22, y);
    doc.text('Label', margin + 48, y);
    doc.text('Confidence', margin + 82, y);
    doc.text('Fake Prob.', margin + 112, y);
    doc.text('Flagged', margin + 142, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    for (const frame of detail.frameScores.slice(0, 32)) {
      if (y > 268) {
        doc.addPage();
        y = 20;
      }
      doc.text(`#${frame.frameIndex + 1}`, margin + 2, y);
      doc.text(frame.timestampSeconds.toFixed(1), margin + 22, y);
      doc.text(frame.label, margin + 48, y);
      doc.text(`${frame.confidenceScore.toFixed(1)}%`, margin + 82, y);
      doc.text(frame.fakeProbability.toFixed(3), margin + 112, y);
      doc.text(frame.suspicious ? 'Yes' : 'No', margin + 142, y);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 2, margin + contentWidth, y + 2);
      y += 6;
    }
    y += 6;
  }

  // Limitations & Disclaimer
  if (y > 245) {
    doc.addPage();
    y = 20;
  }
  doc.setFillColor(254, 243, 199);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(146, 64, 14);
  doc.text('Limitations & Responsible Use Disclaimer', margin + 4, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 53, 15);
  const limLines = doc.splitTextToSize(
    `${detail.limitationsNote} Results should be reviewed by a qualified analyst and never used as sole proof of authenticity or manipulation.`,
    contentWidth - 8
  );
  doc.text(limLines, margin + 4, y + 12);

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `DeepShield AI · Analysis ${summary.id} · Page ${i} of ${pageCount}`,
      margin,
      doc.internal.pageSize.getHeight() - 10
    );
  }

  const safeId = summary.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`DeepShield_Report_${safeId}.pdf`);
}
