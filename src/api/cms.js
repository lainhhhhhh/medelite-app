// Proxied through Vite in dev and Vercel rewrites in production — avoids CORS
const CMS_BASE = '/api/cms'

// Verified CMS Provider Data Catalog dataset IDs for nursing homes
const DS_PROVIDER_INFO   = '4pq5-n9py'   // NH Provider Information
const DS_CLAIMS_QM       = 'ijh5-nb2v'   // Medicare Claims Quality Measures (hospitalization/ED)
const DS_STATE_AVERAGES  = 'xcdc-v8bm'   // State & National averages

// State-averages column names (truncated by DKAN to 63 chars)
const COL_STR_HOSP  = 'percentage_of_short_stay_residents_who_were_rehospitalized__1d02'
const COL_STR_ED    = 'percentage_of_short_stay_residents_who_had_an_outpatient_em_d911'
const COL_LT_HOSP   = 'number_of_hospitalizations_per_1000_longstay_resident_days'
const COL_LT_ED     = 'number_of_outpatient_emergency_department_visits_per_1000_l_de9d'

async function postQuery(datasetId, conditions, limit = 1) {
  const res = await fetch(`${CMS_BASE}/datastore/query/${datasetId}/0`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conditions, limit, results: true }),
  })
  if (!res.ok) throw new Error(`CMS API HTTP ${res.status}`)
  const data = await res.json()
  if (data.message) throw new Error(`CMS: ${data.message}`)
  return data.results || []
}

function fmt(value, decimals = 2) {
  const n = parseFloat(value)
  return isNaN(n) ? '' : n.toFixed(decimals)
}

// ── Provider info + star ratings ──────────────────────────────────────────
export async function fetchProviderInfo(ccn) {
  const rows = await postQuery(DS_PROVIDER_INFO, [
    { property: 'cms_certification_number_ccn', value: ccn, operator: '=' },
  ])

  if (!rows.length) {
    throw new Error(`No facility found for CCN "${ccn}". Verify it is a valid 6-digit nursing home CCN.`)
  }

  const f = rows[0]
  const addressParts = [f.provider_address, f.citytown, f.state, f.zip_code].filter(Boolean)

  return {
    name:                   f.provider_name || '',
    address:                addressParts.join(', '),
    state:                  f.state || '',
    beds:                   f.number_of_certified_beds ?? '',
    overallRating:          f.overall_rating ?? '',
    healthInspectionRating: f.health_inspection_rating ?? '',
    staffingRating:         f.staffing_rating ?? '',
    qualityRating:          f.qm_rating ?? '',
    qualityMeasures:        {},
  }
}

// ── 12 hospitalization / ED metrics (bonus) ───────────────────────────────
export async function fetchQualityMeasures(ccn, state) {
  try {
    // Fetch facility claims-based measure scores (4 rows, one per measure code)
    const facilityRows = await postQuery(DS_CLAIMS_QM, [
      { property: 'cms_certification_number_ccn', value: ccn, operator: '=' },
    ], 10)

    // Key: measure_code → observed_score
    const scoreByCode = {}
    for (const row of facilityRows) {
      scoreByCode[row.measure_code] = row.observed_score
    }

    // Fetch state averages
    const [stateRows, natRows] = await Promise.all([
      state
        ? postQuery(DS_STATE_AVERAGES, [{ property: 'state_or_nation', value: state, operator: '=' }])
        : Promise.resolve([]),
      postQuery(DS_STATE_AVERAGES, [{ property: 'state_or_nation', value: 'NATION', operator: '=' }]),
    ])

    const st  = stateRows[0]  || {}
    const nat = natRows[0]    || {}

    return {
      // Short-Stay (STR) Hospitalization — measure code 521
      strHosp:      fmt(scoreByCode['521']) ? fmt(scoreByCode['521']) + '%' : '',
      strHospNat:   fmt(nat[COL_STR_HOSP]) ? fmt(nat[COL_STR_HOSP]) + '%' : '',
      strHospState: fmt(st[COL_STR_HOSP])  ? fmt(st[COL_STR_HOSP])  + '%' : '',

      // Short-Stay ED Visit — measure code 522
      strED:        fmt(scoreByCode['522']) ? fmt(scoreByCode['522']) + '%' : '',
      strEDNat:     fmt(nat[COL_STR_ED])   ? fmt(nat[COL_STR_ED])   + '%' : '',
      strEDState:   fmt(st[COL_STR_ED])    ? fmt(st[COL_STR_ED])    + '%' : '',

      // Long-Stay (LT) Hospitalization — measure code 551
      ltHosp:       fmt(scoreByCode['551']) || '',
      ltHospNat:    fmt(nat[COL_LT_HOSP])  || '',
      ltHospState:  fmt(st[COL_LT_HOSP])   || '',

      // Long-Stay ED Visit — measure code 552
      ltED:         fmt(scoreByCode['552']) || '',
      ltEDNat:      fmt(nat[COL_LT_ED])    || '',
      ltEDState:    fmt(st[COL_LT_ED])     || '',
    }
  } catch (err) {
    console.warn('Quality measures fetch:', err.message)
    return {}
  }
}
