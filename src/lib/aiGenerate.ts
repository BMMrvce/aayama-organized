// Client-side helper for every AI automation (Meeting Minutes, Daily Work
// Update, Weekly/Monthly Reports). Calls the centralized server-side route
// (api/generate.ts) which holds the single Claude API key. If that route
// isn't configured yet (no ANTHROPIC_API_KEY on this deployment, or running
// purely static), it falls back to a deterministic local template so the
// feature is still usable end-to-end — the output is clearly labeled
// "Simulated" in that case so it's never mistaken for a real AI result.

export interface GenerateResult {
  text: string
  simulated: boolean
}

export async function generateWithClaude(prompt: string): Promise<GenerateResult> {
  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt }),
    })
    if (res.ok) {
      const data = await res.json()
      return { text: data.text, simulated: false }
    }
  } catch {
    // fall through to local simulation (e.g. no network / not deployed on Vercel)
  }
  return { text: localSimulate(prompt), simulated: true }
}

function localSimulate(prompt: string): string {
  return `[Simulated Claude output — connect a Claude API key in Settings → AI Automation for real generation]\n\n${prompt.slice(0, 600)}`
}
