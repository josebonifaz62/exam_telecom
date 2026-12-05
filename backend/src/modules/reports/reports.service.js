const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const AppError = require('../../utils/AppError');
const reportsRepo = require('./reports.repository');

async function generateReport(type, filters) {
  const report = await reportsRepo.getReportData(type, filters);
  if (!report) {
    throw new AppError('Tipo de reporte no válido.', 400, 'INVALID_REPORT_TYPE');
  }
  return report;
}

async function exportExcel(type, filters) {
  const report = await generateReport(type, filters);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ITManager';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Reporte');
  sheet.columns = report.columns.map((col) => ({
    header: col.label,
    key: col.key,
    width: Math.max(16, col.label.length + 6)
  }));

  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E3A8A' }
  };

  for (const row of report.rows) {
    sheet.addRow(row);
  }

  return workbook.xlsx.writeBuffer();
}

function exportPdf(type, filters) {
  return new Promise(async (resolve, reject) => {
    try {
      const report = await generateReport(type, filters);
      const doc = new PDFDocument({ margin: 36, size: 'A4', layout: 'landscape' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(16).fillColor('#0f172a').text(`ITManager — ${report.title}`);
      doc.fontSize(9).fillColor('#475569').text(`Generado: ${new Date().toLocaleString('es-ES')} | Registros: ${report.rows.length}`);
      doc.moveDown(1);

      const pageWidth = doc.page.width - 72;
      const colWidth = pageWidth / Math.max(1, report.columns.length);

      // Encabezado de tabla
      const headerY = doc.y;
      doc.rect(36, headerY, pageWidth, 22).fill('#1e293b');
      doc.fillColor('#ffffff').fontSize(8.5);
      report.columns.forEach((col, idx) => {
        doc.text(col.label, 40 + idx * colWidth, headerY + 6, {
          width: colWidth - 6,
          ellipsis: true
        });
      });

      doc.y = headerY + 26;
      doc.fillColor('#0f172a').fontSize(8);

      if (report.rows.length === 0) {
        doc.moveDown(1).text('No existen registros para los filtros seleccionados.');
      } else {
        report.rows.forEach((row, rowIndex) => {
          if (doc.y > doc.page.height - 60) {
            doc.addPage();
            doc.y = 40;
          }
          const y = doc.y;
          if (rowIndex % 2 === 1) {
            doc.rect(36, y - 2, pageWidth, 18).fill('#f1f5f9');
          }
          doc.fillColor('#0f172a');
          report.columns.forEach((col, idx) => {
            const val = row[col.key] === null || row[col.key] === undefined ? '—' : String(row[col.key]);
            doc.text(val, 40 + idx * colWidth, y + 2, {
              width: colWidth - 6,
              height: 14,
              ellipsis: true
            });
          });
          doc.y = y + 18;
        });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  generateReport,
  exportExcel,
  exportPdf
};
