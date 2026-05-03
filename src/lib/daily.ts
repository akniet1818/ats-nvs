export async function createDailyRoom(interviewId: string): Promise<{ url: string; name: string }> {
  const name = `nvs-interview-${interviewId.slice(0, 8)}`
  const exp = Math.floor(Date.now() / 1000) + 2 * 60 * 60

  const res = await fetch('https://api.daily.co/v1/rooms', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.DAILY_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      properties: {
        max_participants: 2,
        exp,
        enable_recording: true,
        enable_prejoin_ui: true,
      },
    }),
  })

  if (!res.ok) {
    throw new Error(`Daily.co error ${res.status}: ${await res.text()}`)
  }

  const data = await res.json() as { url: string; name: string }
  return { url: data.url, name: data.name }
}
