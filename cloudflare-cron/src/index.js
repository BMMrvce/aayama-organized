export default {
  async scheduled(event, env, ctx) {
    const res = await fetch(env.TARGET_URL, {
      headers: { authorization: `Bearer ${env.CRON_SECRET}` },
    })
    if (!res.ok) {
      console.error(`daily-work-update returned ${res.status}: ${await res.text()}`)
    }
  },
}
