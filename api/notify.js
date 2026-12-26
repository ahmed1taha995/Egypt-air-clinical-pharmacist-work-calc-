const webpush = require('web-push');

module.exports = async (req, res) => {
  try {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subRaw = process.env.PUSH_SUBSCRIPTION;

    if (!publicKey || !privateKey || !subRaw) {
      return res.status(500).json({ ok: false, error: 'Missing env vars' });
    }

    webpush.setVapidDetails('mailto:admin@egyptair-shifts.app', publicKey, privateKey);
    const subscription = JSON.parse(subRaw);

    const type = (req.query && req.query.type) || (req.query && req.query.test === '1' ? 'test' : 'cycle');
    const customTitle = req.query && req.query.title;
    const customBody = req.query && req.query.body;
    const day = new Date().getDate();

    const templates = {
      test: {
        title: 'تجربة الإشعارات الخارجية نجحت 🔔',
        body: 'سيرفر الإشعارات شغال 100% وهيوصلك التذكير حتى والتطبيق مقفول.',
        url: './?action=log'
      },
      fingerprint: {
        title: 'تذكير البصمة التنشيطية 👆',
        body: 'الساعة 12:00 ص — ميعاد البصمة التنشيطية لشفت النايت، متنساش تبصم!',
        url: './'
      },
      shift_end: {
        title: 'نهاية الشفت ⏰',
        body: 'شفتك خلص! متنساش بصمة الانصراف وتأكد من تسجيل الشفت.',
        url: './?action=log'
      },
      makeup_6h: {
        title: 'كملت الـ 6 ساعات تعويض ✅',
        body: 'عدّت الـ 6 ساعات بنجاح وضمنت أجر الصباحي الكامل — تقدر تبصم انصراف دلوقتي.',
        url: './'
      },
      cycle: {
        title: day === 25 ? 'اليوم 25 — آخر يوم قبل قفل الدورة! 🔔' : 'غداً يوم 25 — راجع شفتاتك قبل القفل 📋',
        body: 'ادخل راجع أيامك وساعاتك المسجلة وتأكد إن مفيش يوم ناقص قبل تقفيل الكشف.',
        url: './?action=log'
      }
    };

    const chosen = templates[type] || templates.cycle;
    const payload = JSON.stringify({
      title: customTitle || chosen.title,
      body: customBody || chosen.body,
      url: chosen.url
    });

    await webpush.sendNotification(subscription, payload);
    return res.status(200).json({ ok: true, sent: true, type });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
};
