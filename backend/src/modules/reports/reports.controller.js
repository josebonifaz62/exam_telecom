const { sendSuccess } = require('../../utils/response');
const reportsService = require('./reports.service');

async function getReport(req, res, next) {
  try {
    const type = req.query.type || 'general_inventory';
    const data = await reportsService.generateReport(type, req.query);
    return sendSuccess(res, data, 'Reporte generado correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function exportReport(req, res, next) {
  try {
    const type = req.query.type || 'general_inventory';
    const format = (req.query.format || 'pdf').toLowerCase();

    if (format === 'excel' || format === 'xlsx') {
      const buffer = await reportsService.exportExcel(type, req.query);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="itmanager-${type}.xlsx"`);
      return res.send(buffer);
    }

    const pdfBuffer = await reportsService.exportPdf(type, req.query);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="itmanager-${type}.pdf"`);
    return res.send(pdfBuffer);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getReport,
  exportReport
};
