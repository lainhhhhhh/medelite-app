import { useState } from 'react'
import { fetchProviderInfo, fetchQualityMeasures } from './api/cms'
import { generatePDF } from './utils/generatePDF'
import { generateDocx } from './utils/generateDocx'

const INITIAL_MANUAL = {
  customName: '',
  emr: '',
  currentCensus: '',
  patientType: '',
  prevCoverage: '',
  prevPerformance: '',
  medicalCoverage: '',
}

function StarDisplay({ value }) {
  const n = parseInt(value, 10)
  if (!n || n < 1 || n > 5) return <span className="star-value">{value || '—'}</span>
  return (
    <span className="star-value">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < n ? 'star filled' : 'star empty'}>★</span>
      ))}
      <span className="star-num"> {n}/5</span>
    </span>
  )
}

function Field({ label, value, children }) {
  return (
    <div className="field-row">
      <span className="field-label">{label}</span>
      <span className="field-value">{children || value || '—'}</span>
    </div>
  )
}

export default function App() {
  const [ccnInput, setCcnInput] = useState('')
  const [ccn, setCcn] = useState('')
  const [cmsData, setCmsData] = useState(null)
  const [manual, setManual] = useState(INITIAL_MANUAL)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [qmLoading, setQmLoading] = useState(false)

  async function handleLookup() {
    const trimmed = ccnInput.trim()
    if (!trimmed) return
    setError('')
    setCmsData(null)
    setManual(INITIAL_MANUAL)
    setLoading(true)
    try {
      const data = await fetchProviderInfo(trimmed)
      setCcn(trimmed)
      setCmsData(data)

      // Load quality measures in background (bonus feature)
      setQmLoading(true)
      fetchQualityMeasures(trimmed, data.state)
        .then(qm => setCmsData(prev => prev ? { ...prev, qualityMeasures: qm } : prev))
        .catch(() => {})
        .finally(() => setQmLoading(false))
    } catch (err) {
      setError(err.message || 'Failed to fetch facility data. Check the CCN and try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleManualChange(field, value) {
    setManual(prev => ({ ...prev, [field]: value }))
  }

  function handlePDF() {
    if (!cmsData) return
    generatePDF(cmsData, manual, ccn)
  }

  async function handleDocx() {
    if (!cmsData) return
    await generateDocx(cmsData, manual, ccn)
  }

  const facilityName = manual.customName?.trim() || cmsData?.name || ''

  return (
    <div className="app">
      {/* ── Global header ─────────────────────────────────────────────────── */}
      <header className="app-header">
        <div className="header-brand">INFINITE — Managed by MEDELITE</div>
        <div className="header-subtitle">FACILITY ASSESSMENT REPORT GENERATOR</div>
      </header>

      <main className="app-main">
        {/* ── CCN lookup ────────────────────────────────────────────────────── */}
        <section className="card lookup-card">
          <h2>Facility Lookup</h2>
          <p className="hint">Enter the CMS Certification Number (CCN) to fetch public facility data.</p>
          <div className="lookup-row">
            <input
              className="ccn-input"
              type="text"
              placeholder="e.g. 686123"
              value={ccnInput}
              onChange={e => setCcnInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLookup()}
              maxLength={10}
            />
            <button className="btn btn-primary" onClick={handleLookup} disabled={loading}>
              {loading ? 'Looking up…' : 'Lookup Facility'}
            </button>
          </div>
          {error && <div className="error-msg">{error}</div>}
        </section>

        {cmsData && (
          <>
            {/* ── CMS data preview ──────────────────────────────────────────── */}
            <section className="card">
              <div className="section-header-bar">FACILITY ASSESSMENT SNAPSHOT — {cmsData.state}</div>

              <div className="subsection-label">Facility Information</div>
              <Field label="Name of Facility">{facilityName || '—'}</Field>
              <Field label="Location" value={cmsData.address} />
              <Field label="Census Capacity" value={cmsData.beds} />

              <div className="subsection-label">Star Ratings</div>
              <Field label="Overall Star Rating"><StarDisplay value={cmsData.overallRating} /></Field>
              <Field label="Health Inspection"><StarDisplay value={cmsData.healthInspectionRating} /></Field>
              <Field label="Staffing"><StarDisplay value={cmsData.staffingRating} /></Field>
              <Field label="Quality of Resident Care"><StarDisplay value={cmsData.qualityRating} /></Field>

              {cmsData.qualityMeasures && (
                <>
                  <div className="subsection-label">
                    Hospitalization &amp; ED Metrics
                    {qmLoading && <span className="loading-pill">Loading…</span>}
                  </div>
                  <Field label="Short Term Hospitalization"      value={cmsData.qualityMeasures.strHosp} />
                  <Field label="STR National Avg. Hospitalization" value={cmsData.qualityMeasures.strHospNat} />
                  <Field label="STR State Avg. Hospitalization"   value={cmsData.qualityMeasures.strHospState} />
                  <Field label="STR ED Visit"                    value={cmsData.qualityMeasures.strED} />
                  <Field label="STR ED Visits National Avg."     value={cmsData.qualityMeasures.strEDNat} />
                  <Field label="STR ED Visits State Avg."        value={cmsData.qualityMeasures.strEDState} />
                  <Field label="LT Hospitalization"              value={cmsData.qualityMeasures.ltHosp} />
                  <Field label="LT National Avg. Hospitalization" value={cmsData.qualityMeasures.ltHospNat} />
                  <Field label="LT State Avg. Hospitalization"   value={cmsData.qualityMeasures.ltHospState} />
                  <Field label="ED Visit (Long-Stay)"            value={cmsData.qualityMeasures.ltED} />
                  <Field label="LT ED Visits National Avg."      value={cmsData.qualityMeasures.ltEDNat} />
                  <Field label="LT ED Visits State Avg."         value={cmsData.qualityMeasures.ltEDState} />
                </>
              )}

              <div className="medicare-link-row">
                <span>Medicare Care Compare: </span>
                <a
                  href={`https://www.medicare.gov/care-compare/details/nursing-home/${ccn}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  View profile for CCN {ccn}
                </a>
              </div>
            </section>

            {/* ── Manual inputs ─────────────────────────────────────────────── */}
            <section className="card">
              <div className="section-header-bar">MANUAL OPERATIONAL INPUTS</div>

              <div className="form-grid">
                <div className="form-group">
                  <label>Facility Name Override <span className="opt">(optional)</span></label>
                  <input
                    type="text"
                    placeholder={cmsData.name}
                    value={manual.customName}
                    onChange={e => handleManualChange('customName', e.target.value)}
                  />
                  <small>Leave blank to use the official CMS name on the report.</small>
                </div>

                <div className="form-group">
                  <label>EMR</label>
                  <input
                    type="text"
                    placeholder="e.g. PCC, MatrixCare"
                    value={manual.emr}
                    onChange={e => handleManualChange('emr', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Current Census</label>
                  <input
                    type="number"
                    placeholder="e.g. 112"
                    value={manual.currentCensus}
                    onChange={e => handleManualChange('currentCensus', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Type of Patient</label>
                  <input
                    type="text"
                    placeholder="e.g. Long-term &amp; Short-term"
                    value={manual.patientType}
                    onChange={e => handleManualChange('patientType', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Previous Coverage from Medelite</label>
                  <select
                    value={manual.prevCoverage}
                    onChange={e => handleManualChange('prevCoverage', e.target.value)}
                  >
                    <option value="">— Select —</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Previous Provider Performance from Medelite</label>
                  <input
                    type="text"
                    placeholder="e.g. About 30 patients/day"
                    value={manual.prevPerformance}
                    onChange={e => handleManualChange('prevPerformance', e.target.value)}
                  />
                </div>

                <div className="form-group full-width">
                  <label>Medical Coverage</label>
                  <input
                    type="text"
                    placeholder="e.g. Optometry, PCP, Podiatry"
                    value={manual.medicalCoverage}
                    onChange={e => handleManualChange('medicalCoverage', e.target.value)}
                  />
                </div>
              </div>
            </section>

            {/* ── Export buttons ────────────────────────────────────────────── */}
            <section className="card export-card">
              <div className="section-header-bar">EXPORT REPORT</div>
              <div className="export-row">
                <button className="btn btn-primary btn-export" onClick={handlePDF}>
                  ⬇ Download PDF
                </button>
                <button className="btn btn-secondary btn-export" onClick={handleDocx}>
                  ⬇ Download Word (.docx)
                </button>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="app-footer">
        INFINITE — Managed by MEDELITE &nbsp;|&nbsp; Confidential
      </footer>
    </div>
  )
}
