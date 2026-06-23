import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const NAVY = [26, 37, 71]
const NAVY_LIGHT = [240, 244, 255]
const GRAY = [100, 100, 100]
const WHITE = [255, 255, 255]
const ACCENT = [52, 100, 186]

function stars(n) {
  const num = parseInt(n, 10)
  if (!num || num < 1 || num > 5) return n || 'N/A'
  return '★'.repeat(num) + '☆'.repeat(5 - num) + `  (${num}/5)`
}

function val(v) {
  return v && String(v).trim() ? String(v).trim() : 'N/A'
}

export function generatePDF(cmsData, manualData, ccn) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()

  // ── Header block ──────────────────────────────────────────────────────────
  doc.setFillColor(...NAVY)
  doc.rect(0, 0, pageW, 48, 'F')

  doc.setTextColor(...WHITE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('INFINITE — Managed by MEDELITE', pageW / 2, 16, { align: 'center' })

  doc.setFontSize(13)
  doc.setFont('helvetica', 'normal')
  doc.text('FACILITY ASSESSMENT SNAPSHOT', pageW / 2, 27, { align: 'center' })

  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text(val(cmsData.state), pageW / 2, 41, { align: 'center' })

  // ── Facility info table ───────────────────────────────────────────────────
  const facilityName = manualData.customName?.trim() || cmsData.name

  const infoRows = [
    ['Name of Facility',                          val(facilityName)],
    ['Location',                                  val(cmsData.address)],
    ['EMR',                                       val(manualData.emr)],
    ['Census Capacity',                           val(cmsData.beds)],
    ['Current Census',                            val(manualData.currentCensus)],
    ['Type of Patient',                           val(manualData.patientType)],
    ['Previous Coverage from Medelite',           val(manualData.prevCoverage)],
    ['Previous Provider Performance from Medelite', val(manualData.prevPerformance)],
    ['Medical Coverage',                          val(manualData.medicalCoverage)],
  ]

  autoTable(doc, {
    startY: 54,
    body: infoRows,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: { top: 3, bottom: 3, left: 5, right: 5 }, valign: 'middle' },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: NAVY_LIGHT, cellWidth: 80, textColor: [30, 40, 80] },
      1: { cellWidth: 110, textColor: [20, 20, 20] },
    },
    alternateRowStyles: { fillColor: [250, 252, 255] },
  })

  // ── Star ratings section ──────────────────────────────────────────────────
  const ratingsY = doc.lastAutoTable.finalY + 6

  doc.setFillColor(...NAVY)
  doc.rect(14, ratingsY, pageW - 28, 8, 'F')
  doc.setTextColor(...WHITE)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.text('STAR RATINGS', 17, ratingsY + 5.5)

  const ratingsRows = [
    ['Overall Star Rating',      stars(cmsData.overallRating)],
    ['Health Inspection',        stars(cmsData.healthInspectionRating)],
    ['Staffing',                 stars(cmsData.staffingRating)],
    ['Quality of Resident Care', stars(cmsData.qualityRating)],
  ]

  autoTable(doc, {
    startY: ratingsY + 10,
    body: ratingsRows,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: { top: 3, bottom: 3, left: 5, right: 5 }, valign: 'middle' },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: NAVY_LIGHT, cellWidth: 80, textColor: [30, 40, 80] },
      1: { cellWidth: 110, textColor: [20, 20, 20] },
    },
    alternateRowStyles: { fillColor: [250, 252, 255] },
  })

  // ── Hospitalization & ED Metrics (bonus) ──────────────────────────────────
  const qm = cmsData.qualityMeasures || {}
  const hospRows = [
    ['Short Term Hospitalization',              val(qm.strHosp)],
    ['STR National Avg. for Hospitalization',   val(qm.strHospNat)],
    ['STR State Avg. for Hospitalization',      val(qm.strHospState)],
    ['STR ED Visit',                            val(qm.strED)],
    ['STR ED Visits National Avg.',             val(qm.strEDNat)],
    ['STR ED Visits State Avg.',                val(qm.strEDState)],
    ['LT Hospitalization',                      val(qm.ltHosp)],
    ['LT National Avg. for Hospitalization',    val(qm.ltHospNat)],
    ['LT State Avg. for Hospitalization',       val(qm.ltHospState)],
    ['ED Visit (Long-Stay)',                    val(qm.ltED)],
    ['LT ED Visits National Avg.',              val(qm.ltEDNat)],
    ['LT ED Visits State Avg.',                 val(qm.ltEDState)],
  ]

  const hospY = doc.lastAutoTable.finalY + 6

  doc.setFillColor(...NAVY)
  doc.rect(14, hospY, pageW - 28, 8, 'F')
  doc.setTextColor(...WHITE)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.text('HOSPITALIZATION & ED METRICS', 17, hospY + 5.5)

  autoTable(doc, {
    startY: hospY + 10,
    body: hospRows,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: { top: 3, bottom: 3, left: 5, right: 5 }, valign: 'middle' },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: NAVY_LIGHT, cellWidth: 80, textColor: [30, 40, 80] },
      1: { cellWidth: 110, textColor: [20, 20, 20] },
    },
    alternateRowStyles: { fillColor: [250, 252, 255] },
  })

  // ── Footer with Medicare hyperlink ────────────────────────────────────────
  const footerY = Math.min(doc.lastAutoTable.finalY + 12, pageH - 20)
  const medicareUrl = `https://www.medicare.gov/care-compare/details/nursing-home/${ccn}`

  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...GRAY)
  doc.text('Source: ', 14, footerY)

  const sourceWidth = doc.getTextWidth('Source: ')
  doc.setTextColor(...ACCENT)
  doc.textWithLink(medicareUrl, 14 + sourceWidth, footerY, { url: medicareUrl })

  // Bottom rule
  doc.setDrawColor(...NAVY)
  doc.setLineWidth(0.5)
  doc.line(14, pageH - 10, pageW - 14, pageH - 10)
  doc.setTextColor(...GRAY)
  doc.setFontSize(7)
  doc.text('INFINITE — Managed by MEDELITE  |  Confidential', pageW / 2, pageH - 6, { align: 'center' })

  const filename = `Facility_Assessment_${ccn}.pdf`
  doc.save(filename)
}
