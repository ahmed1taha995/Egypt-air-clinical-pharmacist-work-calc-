export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const apiKey = process.env.CRONJOB_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'Missing CRONJOB_API_KEY' });

  const minutes = parseInt(req.query.minutes || '360', 10); // الافتراضي 6 ساعات
  const cancel = req.query.cancel === '1';

  try {
    // 1. البحث عن مهمة تعويض 6 ساعات أوتوماتيك
    const listRes = await fetch('https://api.cron-job.org/jobs', {
      headers: { Authorization: `Bearer ${apiKey}` }
    });
    const { jobs } = await listRes.json();
    const target = (jobs || []).find(j => j.url && j.url.includes('makeup_6h'));
    if (!target) return res.status(404).json({ error: 'Makeup job not found' });

    // 2. حساب الميعاد بتوقيت القاهرة
    const targetDate = new Date(Date.now() + minutes * 60 * 1000);
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Cairo',
      month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(targetDate);

    const get = (t) => parseInt(parts.find(p => p.type === t).value, 10);
    const hour = get('hour') === 24 ? 0 : get('hour');

    // 3. تفعيل وتحديث ميعاد المهمة
    const body = cancel
      ? { job: { enabled: false } }
      : {
          job: {
            enabled: true,
            schedule: {
              timezone: 'Africa/Cairo',
              months: [get('month')],
              mdays: [get('day')],
              hours: [hour],
              minutes: [get('minute')],
              wdays: [-1]
            }
          }
        };

    const patchRes = await fetch(`https://api.cron-job.org/jobs/${target.jobId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!patchRes.ok) return res.status(patchRes.status).json({ error: 'Failed to update job' });

    return res.status(200).json({
      ok: true,
      canceled: cancel,
      scheduledFor: `${get('day')}/${get('month')} ${hour}:${String(get('minute')).padStart(2, '0')} Cairo`
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
