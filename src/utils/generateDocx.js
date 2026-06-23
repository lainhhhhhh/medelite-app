import {
  Document, Paragraph, TextRun, Table, TableRow, TableCell,
  Packer, WidthType, AlignmentType, HeadingLevel, BorderStyle,
  ShadingType, ExternalHyperlink, UnderlineType,
} from 'docx'

const NAVY_HEX = '1A2547'
const NAVY_LIGHT_HEX = 'F0F4FF'
const WHITE_HEX = 'FFFFFF'

function val(v) {
  return v && String(v).trim() ? String(v).trim() : 'N/A'
}

function stars(n) {
  const num = parseInt(n, 10)
  if (!num || num < 1 || num > 5) return val(n)
  return '★'.repeat(num) + '☆'.repeat(5 - num) + `  (${num}/5)`
}

function headerCell(text) {
  return new TableCell({
    width: { size: 45, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.SOLID, color: NAVY_LIGHT_HEX },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'D0D8F0' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D0D8F0' },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'D0D8F0' },
    },
    children: [new Paragraph({
      children: [new TextRun({ text, bold: true, size: 20, color: '1E2850', font: 'Calibri' })],
      spacing: { before: 60, after: 60 },
    })],
  })
}

function valueCell(text) {
  return new TableCell({
    width: { size: 55, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'D0D8F0' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D0D8F0' },
      left: { style: BorderStyle.SINGLE, size: 4, color: 'D0D8F0' },
      right: { style: BorderStyle.NONE },
    },
    children: [new Paragraph({
      children: [new TextRun({ text, size: 20, color: '141414', font: 'Calibri' })],
      spacing: { before: 60, after: 60 },
    })],
  })
}

function dataRow(label, value) {
  return new TableRow({ children: [headerCell(label), valueCell(value)] })
}

function sectionHeader(title) {
  return new Paragraph({
    children: [new TextRun({ text: title, bold: true, color: WHITE_HEX, size: 20, font: 'Calibri' })],
    shading: { type: ShadingType.SOLID, color: NAVY_HEX },
    spacing: { before: 160, after: 0 },
    indent: { left: 120 },
  })
}

function makeTable(rows) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows,
    borders: {
      insideH: { style: BorderStyle.SINGLE, size: 4, color: 'D0D8F0' },
      insideV: { style: BorderStyle.SINGLE, size: 4, color: 'D0D8F0' },
      top: { style: BorderStyle.NONE },
      bottom: { style: BorderStyle.NONE },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
    },
  })
}

export async function generateDocx(cmsData, manualData, ccn) {
  const facilityName = manualData.customName?.trim() || cmsData.name
  const qm = cmsData.qualityMeasures || {}
  const medicareUrl = `https://www.medicare.gov/care-compare/details/nursing-home/${ccn}`

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 22 },
        },
      },
    },
    sections: [{
      children: [
        // ── Branding header ──────────────────────────────────────────────
        new Paragraph({
          children: [new TextRun({
            text: 'INFINITE — Managed by MEDELITE',
            bold: true, size: 32, color: WHITE_HEX, font: 'Calibri',
          })],
          shading: { type: ShadingType.SOLID, color: NAVY_HEX },
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 0 },
          indent: { left: 0, right: 0 },
        }),
        new Paragraph({
          children: [new TextRun({
            text: 'FACILITY ASSESSMENT SNAPSHOT',
            size: 24, color: WHITE_HEX, font: 'Calibri',
          })],
          shading: { type: ShadingType.SOLID, color: NAVY_HEX },
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 0 },
        }),
        new Paragraph({
          children: [new TextRun({
            text: val(cmsData.state),
            bold: true, size: 40, color: WHITE_HEX, font: 'Calibri',
          })],
          shading: { type: ShadingType.SOLID, color: NAVY_HEX },
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 200 },
        }),

        // ── Facility info ─────────────────────────────────────────────────
        makeTable([
          dataRow('Name of Facility',                          val(facilityName)),
          dataRow('Location',                                  val(cmsData.address)),
          dataRow('EMR',                                       val(manualData.emr)),
          dataRow('Census Capacity',                           val(cmsData.beds)),
          dataRow('Current Census',                            val(manualData.currentCensus)),
          dataRow('Type of Patient',                           val(manualData.patientType)),
          dataRow('Previous Coverage from Medelite',           val(manualData.prevCoverage)),
          dataRow('Previous Provider Performance from Medelite', val(manualData.prevPerformance)),
          dataRow('Medical Coverage',                          val(manualData.medicalCoverage)),
        ]),

        // ── Star ratings ──────────────────────────────────────────────────
        sectionHeader('STAR RATINGS'),
        makeTable([
          dataRow('Overall Star Rating',      stars(cmsData.overallRating)),
          dataRow('Health Inspection',        stars(cmsData.healthInspectionRating)),
          dataRow('Staffing',                 stars(cmsData.staffingRating)),
          dataRow('Quality of Resident Care', stars(cmsData.qualityRating)),
        ]),

        // ── Hospitalization & ED metrics ──────────────────────────────────
        sectionHeader('HOSPITALIZATION & ED METRICS'),
        makeTable([
          dataRow('Short Term Hospitalization',             val(qm.strHosp)),
          dataRow('STR National Avg. for Hospitalization',  val(qm.strHospNat)),
          dataRow('STR State Avg. for Hospitalization',     val(qm.strHospState)),
          dataRow('STR ED Visit',                           val(qm.strED)),
          dataRow('STR ED Visits National Avg.',            val(qm.strEDNat)),
          dataRow('STR ED Visits State Avg.',               val(qm.strEDState)),
          dataRow('LT Hospitalization',                     val(qm.ltHosp)),
          dataRow('LT National Avg. for Hospitalization',   val(qm.ltHospNat)),
          dataRow('LT State Avg. for Hospitalization',      val(qm.ltHospState)),
          dataRow('ED Visit (Long-Stay)',                   val(qm.ltED)),
          dataRow('LT ED Visits National Avg.',             val(qm.ltEDNat)),
          dataRow('LT ED Visits State Avg.',                val(qm.ltEDState)),
        ]),

        // ── Medicare Care Compare hyperlink ───────────────────────────────
        new Paragraph({
          children: [
            new TextRun({ text: 'Source: ', size: 18, color: '555555', font: 'Calibri' }),
            new ExternalHyperlink({
              link: medicareUrl,
              children: [new TextRun({
                text: medicareUrl,
                size: 18,
                color: '3464BA',
                underline: { type: UnderlineType.SINGLE },
                font: 'Calibri',
              })],
            }),
          ],
          spacing: { before: 200 },
        }),

        // Footer rule
        new Paragraph({
          children: [new TextRun({
            text: 'INFINITE — Managed by MEDELITE  |  Confidential',
            size: 16, color: '888888', font: 'Calibri',
          })],
          alignment: AlignmentType.CENTER,
          spacing: { before: 200 },
          border: { top: { style: BorderStyle.SINGLE, size: 6, color: NAVY_HEX } },
        }),
      ],
    }],
  })

  const blob = await Packer.toBlob(doc)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `Facility_Assessment_${ccn}.docx`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
