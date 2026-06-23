// Vercel serverless function — proxies CMS API requests to avoid browser CORS issues
// Used automatically in production (Vercel). Dev mode uses direct browser calls.

const CMS_BASE = 'https://data.cms.gov/provider-data/api/1'

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()

  const { path } = req.query
  if (!path) return res.status(400).json({ error: 'Missing path parameter' })

  try {
    const upstream = `${CMS_BASE}/${path}`
    const fetchOpts = {
      method: req.method,
      headers: { 'Content-Type': 'application/json' },
    }
    if (req.method === 'POST' && req.body) {
      fetchOpts.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
    }

    const upRes = await fetch(upstream, fetchOpts)
    const data = await upRes.json()
    return res.status(upRes.status).json(data)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
