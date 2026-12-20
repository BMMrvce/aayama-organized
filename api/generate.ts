// Vercel serverless function — the single, server-side Claude API integration
// point referenced throughout the spec (Meeting Minutes, Daily Work Update,
// Weekly/Monthly Reports). The API key never reaches the browser: it is read
// from the ANTHROPIC_API_KEY environment variable configured in the Vercel
// project (or a local .env for `vercel dev`), not from client input.
import type { VercelRequest, VercelResponse } from '@vercel/node'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    res.status(501).json({ error: 'ANTHROPIC_API_KEY is not configured on this deployment.' })
    return
  }

  const { prompt, maxTokens = 1024 } = req.body as { prompt?: string; maxTokens?: number }
  if (!prompt) {
    res.status(400).json({ error: 'Missing "prompt" in request body.' })
    return
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5',
        max_tokens: maxTokens,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!response.ok) {
      const detail = await response.text()
      res.status(502).json({ error: `Claude API error: ${detail}` })
      return
    }

    const data = await response.json()
    const text = data.content?.map((b: { text?: string }) => b.text ?? '').join('') ?? ''
    res.status(200).json({ text })
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' })
  }
}
