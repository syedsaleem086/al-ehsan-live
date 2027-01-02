/*!
 * Al-Ehsan - Sulooq Guidance Module
 * Implements:
 *   - Feedback #6: "Ask a Question (Sulooq Only)" with scope guardrail,
 *     family member attribution, smart FAQ deflection, and private log/WhatsApp Rabta
 *   - Feedback #7: Comprehensive Bilingual (EN + UR) Saalik FAQs covering
 *     standard questions Saaliks regularly ask Hazrat DB
 *   - Reusable Active Household Profile Switcher bar (Feedback #4)
 * Registers views: 'sulooq-ask', 'sulooq-faqs'
 */
(function (global) {
  'use strict';

  var AE = global.AE;
  if (!AE || typeof AE.registerView !== 'function') return;

  function getF() {
    return global.AEFeatures || null;
  }
  function isFeatVis(id) {
    var F = getF();
    if (!F || typeof F.isVisible !== 'function') return true;
    return Boolean(F.isVisible(id));
  }

  function isUr() {
    return typeof AE.isUr === 'function' ? AE.isUr() : false;
  }
  function t(en, ur) {
    return isUr() && ur ? ur : en;
  }
  function esc(s) {
    if (typeof AE.esc === 'function') return AE.esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normSearchText(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ىيیئ]/g, 'ی')
      .replace(/[كک]/g, 'ک')
      .replace(/[ةهہھ]/g, 'ہ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var DRAFT_STORAGE_PREFIX = 'ae_sulooq_draft_v1_';
  function draftStorageKey(memberId) {
    return DRAFT_STORAGE_PREFIX + String(memberId || 'self');
  }
  function loadSavedDraft(memberId) {
    try {
      var raw = global.sessionStorage && global.sessionStorage.getItem(draftStorageKey(memberId));
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          topic: typeof parsed.topic === 'string' ? parsed.topic : '',
          text: typeof parsed.text === 'string' ? parsed.text : ''
        };
      }
    } catch (_) {}
    return null;
  }
  function persistDraft(memberId, topic, text) {
    try {
      if (!global.sessionStorage) return;
      if (!String(text || '').trim()) {
        global.sessionStorage.removeItem(draftStorageKey(memberId));
      } else {
        global.sessionStorage.setItem(draftStorageKey(memberId), JSON.stringify({
          topic: String(topic || 'muraqaba'),
          text: String(text || ''),
          updatedAt: Date.now()
        }));
      }
    } catch (_) {}
  }
  function clearSavedDraft(memberId) {
    try {
      if (global.sessionStorage) global.sessionStorage.removeItem(draftStorageKey(memberId));
    } catch (_) {}
  }
  function urCls() {
    return isUr() ? ' ae-ur' : '';
  }

  var SULOOQ_CATS = [
    { id: 'all',                              en: 'All Topics',                ur: 'تمام موضوعات' },
    { id: 'start',    fid: 'sfaq_cat_start',    en: 'Starting & Sabaq',          ur: 'آغاز اور سبق' },
    { id: 'muraqaba', fid: 'sfaq_cat_muraqaba', en: 'Muraqaba & Lataif',         ur: 'مراقبہ اور لطائف' },
    { id: 'thoughts', fid: 'sfaq_cat_thoughts', en: 'Thoughts & Distractions',   ur: 'خیالات اور وساوس' },
    { id: 'ashghaal', fid: 'sfaq_cat_ashghaal', en: 'Pas-e-Anfas & Ashghaal',    ur: 'پاسِ انفاس اور اشغال' },
    { id: 'routine',  fid: 'sfaq_cat_routine',  en: 'Travel, Illness & Routine', ur: 'سفر، بیماری اور معمولات' },
    { id: 'rabta',    fid: 'sfaq_cat_rabta',    en: 'Rabta & Digital Parchi',    ur: 'ربط اور ڈیجیٹل پرچی' }
  ];

  var SAALIK_FAQS = [
    {
      id: 'faq-start-01',
      cat: 'start',
      kw: 'start begin bayah sabaq first lesson qalb how to begin شروعات بیعت پہلا سبق',
      qEn: 'How should a new Saalik begin Muraqaba and daily Ma\'mulat?',
      qUr: 'نیا سالک مراقبہ اور روزانہ معمولات کا آغاز کیسے کرے؟',
      aEn: 'Begin strictly with the first Sabaq assigned by Hazrat DB (usually Latifah-e-Qalb) and the core daily Ma\'mulat (100 Istighfar, 100 Durood Sharif, daily Qur\'an Tilawat, and short Muraqaba). Consistency (Istiqamah) with a modest daily routine is far more beneficial than doing too much for a few days and stopping.',
      aUr: 'اپنے شیخ حضرت دامت برکاتہم کے عطا کردہ پہلے سبق (عموماً لطیفۂ قلب) اور بنیادی روزانہ معمولات (100 استغفار، 100 درود شریف، تلاوتِ قرآن اور مختصر مراقبہ) سے آغاز کریں۔ تھوڑا مگر مستقل عمل (استقامت) بہت زیادہ مگر وقتی عمل سے کہیں بہتر ہے۔'
    },
    {
      id: 'faq-start-02',
      cat: 'start',
      kw: 'next sabaq move ahead rooh sirr khafi ijazah permission اگلا سبق اجازت روح سر خفی',
      qEn: 'Can I move to the next Sabaq (Rooh, Sirr, etc.) on my own?',
      qUr: 'کیا میں اپنی مرضی سے اگلے سبق (روح، سرّ وغیرہ) پر جا سکتا ہوں؟',
      aEn: 'No. In the Naqshbandi Silsilah, a Saalik should stay strictly on the Sabaq assigned by Hazrat DB until he personally permits advancing to the next Latifah after reviewing your Rabta report. Treat Sulooq like spiritual medicine prescribed by a physician.',
      aUr: 'جی نہیں۔ سلسلہ عالیہ نقشبندیہ میں سالک کو صرف اسی سبق پر قائم رہنا چاہیے جو حضرت دامت برکاتہم نے عطا فرمایا ہو۔ جب تک رپورٹ کے بعد حضرت خود اگلے لطیفے کی اجازت نہ فرمائیں، اپنی مرضی سے آگے نہ بڑھیں۔'
    },
    {
      id: 'faq-start-03',
      cat: 'start',
      kw: 'wudu required muraqaba zikr without wudu وضو ضروری مراقبہ ذکر',
      qEn: 'Is Wudu strictly required for Muraqaba and daily Tasbiyat?',
      qUr: 'کیا مراقبہ اور روزانہ تسبیحات کے لیے باوضو ہونا ضروری ہے؟',
      aEn: 'Sitting with Wudu facing the Qiblah is best and brings greater Adab and Noor. However, if Wudu breaks or is difficult due to illness or travel, silent Zikr, Durood, Istighfar, and Muraqaba remain completely permissible without Wudu.',
      aUr: 'باوضو اور قبلہ رخ بیٹھنا سب سے بہتر اور باعثِ نور و ادب ہے۔ البتہ اگر وضو ٹوٹ جائے یا سفر و بیماری کی وجہ سے دشواری ہو تو بغیر وضو بھی خاموش ذکر، درود، استغفار اور مراقبہ بالکل جائز ہے۔'
    },
    {
      id: 'faq-mq-01',
      cat: 'muraqaba',
      kw: 'how to sit posture chair elderly back pain eyes tongue palate بیٹھنے کا طریقہ کرسی بزرگ زبان تالو',
      qEn: 'How should I sit for Muraqaba? Can elderly or unwell Saaliks sit on a chair?',
      qUr: 'مراقبہ میں بیٹھنے کا طریقہ کیا ہے؟ کیا بزرگ یا بیمار کرسی پر بیٹھ سکتے ہیں؟',
      aEn: 'Sit calmly facing the Qiblah (in Tashahhud or cross-legged posture if comfortable), close your eyes gently, keep your tongue resting quietly against the upper palate, and direct silent heart-attention to your assigned Latifah. Elderly or unwell Saaliks may sit comfortably on a chair or with back support without any hesitation.',
      aUr: 'قبلہ رخ پُرسکون ہو کر (التحیات یا آلتی پالتی جس میں آسانی ہو) بیٹھیں، آنکھیں نرمی سے بند کریں، زبان تالو سے لگا کر خاموش رہیں اور دھیان اپنے مقررہ لطیفے پر رکھیں۔ بزرگ یا بیمار حضرات بلا جھجک کرسی پر یا ٹیک لگا کر بیٹھ سکتے ہیں۔'
    },
    {
      id: 'faq-mq-02',
      cat: 'muraqaba',
      kw: 'best time muraqaba fajr maghrib isha tahajjud وقت فجر مغرب عشاء تہجد',
      qEn: 'What is the best time of day to sit for Muraqaba?',
      qUr: 'مراقبہ کے لیے دن کا سب سے بہترین وقت کون سا ہے؟',
      aEn: 'After Fajr, after Maghrib, after Isha, or during Tahajjud are the most peaceful and blessed times. If work or family duties prevent those times, sit at any quiet time of day you can maintain consistently.',
      aUr: 'بعد نمازِ فجر، بعد مغرب، بعد عشاء یا وقتِ تہجد سب سے پُرسکون اور بابرکت اوقات ہیں۔ اگر ملازمت یا گھریلو مصروفیات کی وجہ سے ان اوقات میں مشکل ہو تو دن کے کسی بھی خاموش وقت میں مستقل پابندی سے بیٹھ جائیں۔'
    },
    {
      id: 'faq-mq-03',
      cat: 'muraqaba',
      kw: 'location qalb rooh sirr khafi akhfa nafs qalbia where exact spot مقام قلب روح سر خفی اخفی نفس',
      qEn: 'How do I know the exact spot of my assigned Latifah?',
      qUr: 'مجھے اپنے مقررہ لطیفے کا درست مقام کیسے معلوم ہو؟',
      aEn: 'Open Ma\'mulat -> Muraqaba and select ONLY your assigned Sabaq. Tap the enlarged location image (or tap Enlarge) to see the single glowing point clearly. Do not strain physically trying to pinpoint a millimeter; resting calm awareness in that general area is sufficient.',
      aUr: 'معمولات ← مراقبہ کھول کر صرف اپنا مقررہ سبق منتخب کریں اور بڑے نقشے (یا فل اسکرین زوم) میں روشن نقطہ دیکھ لیں۔ بالکل باریک نقطہ ڈھونڈنے میں جسمانی تکلف نہ کریں؛ اس حصے کی طرف پُرسکون دھیان رکھنا کافی ہے۔'
    },
    {
      id: 'faq-mq-04',
      cat: 'muraqaba',
      kw: 'tongue move lips silent zikr qalbi زبان ہلانا ہونٹ خاموش ذکر',
      qEn: 'Should my tongue or lips move during Muraqaba?',
      qUr: 'کیا مراقبہ کے دوران زبان یا ہونٹ ہلانے چاہئیں؟',
      aEn: 'No. In Naqshbandi silent Zikr and Muraqaba, the lips remain gently closed and the tongue rests still against the palate. Only the heart (Qalb) turns toward Allah silently with love and humility.',
      aUr: 'جی نہیں۔ نقشبندی ذکرِ خفی اور مراقبہ میں ہونٹ بند اور زبان تالو سے لگی خاموش رہتی ہے۔ صرف دل محبت اور عاجزی کے ساتھ خاموشی سے اللہ کی طرف متوجہ رہتا ہے۔'
    },
    {
      id: 'faq-th-01',
      cat: 'thoughts',
      kw: 'worldly thoughts distractions waswasa mind wandering خیالات وساوس دھیان بھٹکنا',
      qEn: 'Worldly thoughts and distractions keep coming during Muraqaba. Is my Muraqaba wasted?',
      qUr: 'مراقبہ کے دوران دنیاوی خیالات اور وساوس آتے رہتے ہیں۔ کیا میرا مراقبہ ضائع ہو گیا؟',
      aEn: 'Not at all! Passing thoughts are completely normal, especially in the beginning. Do not get angry or try to forcefully push thoughts away (fighting them makes them stronger). Simply ignore them gently and calmly bring your attention back to your Latifah whenever you notice your mind wandered. Sitting patiently for Allah is itself accepted.',
      aUr: 'ہرگز نہیں! خیالات کا آنا بالکل فطری ہے، خصوصاً ابتدا میں۔ خیالات سے لڑیں نہیں اور نہ مایوس ہوں (لڑنے سے خیال مزید پختہ ہوتا ہے)۔ بس نرمی سے توجہ ہٹا کر دوبارہ اپنے لطیفے کی طرف متوجہ ہو جائیں۔ اللہ کے لیے ادب سے بیٹھنا ہی مقبول ہے۔'
    },
    {
      id: 'faq-th-02',
      cat: 'thoughts',
      kw: 'feel nothing no light no heat kaifiyat feeling کیفیت نور حرارت کچھ محسوس نہ ہونا',
      qEn: 'I do not feel any light, heat, or special spiritual state (Kaifiyat). Am I doing something wrong?',
      qUr: 'مجھے کوئی نور، حرارت یا خاص کیفیت محسوس نہیں ہوتی۔ کیا مجھ سے کوئی غلطی ہو رہی ہے؟',
      aEn: 'No. Spiritual progress is NOT measured by seeing lights or dramatic feelings. The true goal of Sulooq is obedience to Shariah, love of Sunnah, humility, better character with family, and guarding against sins. Keep sitting sincerely without chasing sensations.',
      aUr: 'جی نہیں۔ روحانی ترقی کا معیار انوار یا خاص کیفیات محسوس ہونا نہیں ہے۔ سلوک کا اصل مقصد شریعت کی پابندی، اتباعِ سنت، عاجزی، حسنِ اخلاق اور گناہوں سے بچنا ہے۔ کیفیات کے پیچھے پڑے بغیر اخلاص سے معمول جاری رکھیں۔'
    },
    {
      id: 'faq-th-03',
      cat: 'thoughts',
      kw: 'sleepy drowsy nodding off tired نیند اونگھ تھکان',
      qEn: 'What should I do if I feel sleepy or drowsy during Muraqaba?',
      qUr: 'اگر مراقبہ کے دوران نیند یا اونگھ آنے لگے تو کیا کروں؟',
      aEn: 'Perform fresh Wudu with cool water, sit upright without leaning on a soft pillow, or shorten your sitting slightly (for example 10-15 minutes of alert focus) and choose a fresher time of day. Do not abandon Muraqaba out of discouragement.',
      aUr: 'تازہ ٹھنڈے پانی سے وضو کریں، سیدھے بیٹھیں، نرم تکیے سے ٹیک نہ لگائیں، یا دورانیہ تھوڑا مختصر (مثلاً 10-15 منٹ بیدار توجہ کے ساتھ) کر کے زیادہ چاق و چوبند وقت منتخب کریں۔ ہمت نہ ہاریں۔'
    },
    {
      id: 'faq-ash-01',
      cat: 'ashghaal',
      kw: 'pas-e-anfas pas e anfas breath hosh dar dam what is muraqaba difference پاس انفاس سانس کیا ہے',
      qEn: 'What is Pas-e-Anfas, and how is it different from Muraqaba?',
      qUr: 'پاسِ انفاس کیا ہے اور یہ مراقبہ سے کیسے مختلف ہے؟',
      aEn: 'Pas-e-Anfas (also called Hosh dar Dam, "guarding the breath") is a Naqshbandi Ashghaal practice of keeping every inhaled and exhaled breath aware of Allah so no breath passes in heedlessness (Ghaflah). It is a separate Shughl/practice from the 7 Lataif Muraqaba Sabaqs and is therefore kept cleanly in its own Ashghaal Guide tab. Practice it only as instructed by Hazrat DB.',
      aUr: 'پاسِ انفاس (ہوش در دم، یعنی سانس کی حفاظت) سلسلہ نقشبندیہ کا ایک شغل ہے جس میں اندر جانے اور باہر نکلنے والے ہر سانس کے ساتھ اللہ کی یاد کا دھیان رکھا جاتا ہے تاکہ کوئی سانس غفلت میں نہ گزرے۔ یہ سات لطائف کے مراقبہ اسباق سے الگ شغل ہے، اسی لیے اسے علیحدہ "اشغال رہنمائی" ٹیب میں رکھا گیا ہے۔ اسے صرف حضرت کی ہدایت کے مطابق کریں۔'
    },
    {
      id: 'faq-ash-02',
      cat: 'ashghaal',
      kw: 'wuquf e qalbi busy work office driving وقوف قلبی دفتری کام ڈرائیونگ',
      qEn: 'How can I practice Wuquf-e-Qalbi while working, cooking, or driving?',
      qUr: 'دفتر، گھریلو کام یا سفر کے دوران وقوفِ قلبی کیسے قائم رکھوں؟',
      aEn: 'Wuquf-e-Qalbi means pausing briefly throughout the day (even for 5-10 seconds every hour) to remind your heart: "Allah is with me and watching over me." Keep your hands engaged in lawful work while your heart turns back toward Allah periodically.',
      aUr: 'وقوفِ قلبی یہ ہے کہ دن بھر میں وقفے وقفے سے (چاہے ہر گھنٹے چند سیکنڈ کے لیے) دل کو یہ یاد دہانی کرائیں کہ "اللہ میرے ساتھ ہے اور مجھے دیکھ رہا ہے"۔ ہاتھ جائز کام میں مصروف رہیں اور دل بار بار اللہ کی طرف متوجہ ہوتا رہے۔'
    },
    {
      id: 'faq-ash-03',
      cat: 'ashghaal',
      kw: 'nafi isbat breath holding asthma bp نفی اثبات سانس روکنا دمہ بلڈ پریشر',
      qEn: 'Is breath-holding mandatory in Nafi-o-Isbat if I have asthma or high blood pressure?',
      qUr: 'اگر دمہ یا بلڈ پریشر ہو تو کیا نفی و اثبات میں سانس روکنا ضروری ہے؟',
      aEn: 'Never strain your health! First, practice Nafi-o-Isbat only after Hazrat DB specifically assigns it. Second, elderly Saaliks or anyone with asthma, heart, or blood-pressure issues should never hold the breath forcefully - keep breathing naturally and gently, and inform Hazrat DB in your Rabta report.',
      aUr: 'اپنی صحت پر ہرگز جبر نہ کریں! اول تو نفی و اثبات صرف حضرت کی خاص اجازت سے کریں؛ دوم بزرگ یا دمہ، دل و بلڈ پریشر کے مریض سانس ہرگز زور سے نہ روکیں بلکہ فطری نرمی سے سانس لیتے رہیں اور رپورٹ میں حضرت کو مطلع فرما دیں۔'
    },
    {
      id: 'faq-rt-01',
      cat: 'routine',
      kw: 'missed day qaza mamulat catch up چھوٹ جانا قضا معمولات',
      qEn: 'What if I miss my Ma\'mulat or Muraqaba on a busy day?',
      qUr: 'اگر کسی مصروف دن معمولات یا مراقبہ چھوٹ جائے تو کیا کروں؟',
      aEn: 'Do not panic or give up! If time allows before sleeping, complete whatever short portion you can (even 5 minutes of Muraqaba or Istighfar/Durood). If the day passed completely, make fresh Tawbah/resolve and resume calmly the next day. Never let Shaytan convince you to quit because of one missed day.',
      aUr: 'پریشان ہو کر معمول ہرگز نہ چھوڑیں! سونے سے پہلے جتنا ممکن ہو (خواہ 5 منٹ مراقبہ یا مختصر استغفار و درود) ادا کر لیں۔ اگر پورا دن گزر جائے تو نئے عزم سے اگلے دن دوبارہ شروع کریں۔ ایک دن کے ناغے پر شیطان کے وسوسے سے مایوس نہ ہوں۔'
    },
    {
      id: 'faq-rt-02',
      cat: 'routine',
      kw: 'travel sick illness rest pause سفر بیماری آرام وقفہ',
      qEn: 'What should I do during travel or illness?',
      qUr: 'سفر یا بیماری کی حالت میں معمولات کیسے انجام دوں؟',
      aEn: 'Turn on the "Rest / Travel Pause" toggle in Naqshbandi Ma\'mulat so you feel zero stress. Do only what is easy without hardship (such as silent Durood, Istighfar, or brief heart remembrance while resting), and resume full sittings once Allah grants ease and recovery.',
      aUr: 'معمولات میں "سفر / آرام وقفہ" آن کر دیں تاکہ ذہنی دباؤ نہ رہے۔ بغیر مشقت کے جتنا آسانی سے ہو سکے (مثلاً لیٹے لیٹے خاموش درود، استغفار یا دل کی توجہ) کر لیں اور صحت و سہولت ملنے پر مکمل معمول بحال کریں۔'
    },
    {
      id: 'faq-rt-03',
      cat: 'routine',
      kw: 'masturaat women uzr e shari menses zikr muraqaba مستورات خواتین عذر شرعی',
      qEn: 'Can sisters (Masturaat) continue Zikr, Durood, and Muraqaba during Uzr-e-Shari?',
      qUr: 'کیا مستورات عذرِ شرعی کے ایام میں ذکر، درود اور مراقبہ جاری رکھ سکتی ہیں؟',
      aEn: 'Yes. While Salah and Qur\'an Tilawat are paused during Uzr-e-Shari according to Hanafi Fiqh, silent Zikr, Istighfar, Durood Sharif, Masnoon Duas (with intention of dua), and silent Muraqaba remain completely permissible and spiritually rewarding. You may also turn on Rest/Pause gently in your profile.',
      aUr: 'جی ہاں۔ حنفی فقہ کے مطابق عذرِ شرعی کے ایام میں نماز اور تلاوتِ قرآن موقوف رہتی ہے، لیکن خاموش ذکرِ قلبی، استغفار، درود شریف، مسنون دعائیں (دعا کی نیت سے) اور خاموش مراقبہ بالکل جائز اور باعثِ برکت ہیں۔'
    },
    {
      id: 'faq-rb-01',
      cat: 'rabta',
      kw: 'rabta how often weekly fortnightly monthly report hazrat db ربط کتنے دن رپورٹ حضرت',
      qEn: 'How often should I send my Rabta / Ma\'mulat report to Hazrat DB, and what should I write?',
      qUr: 'حضرت دامت برکاتہم کو ربط اور معمولات کی رپورٹ کتنے دن بعد بھیجنی چاہیے اور اس میں کیا لکھیں؟',
      aEn: 'Send a brief, respectful report every 15 days to 1 month (or as advised by Hazrat DB). Keep it concise and clear: (1) Your Name / Code and current Sabaq, (2) Consistency summary of your Ma\'mulat & Muraqaba, and (3) 2-3 short lines on any genuine spiritual struggle or question. Avoid long, unstructured messages.',
      aUr: 'ہر پندرہ دن یا مہینے میں ایک مرتبہ (یا حضرت کی ہدایت کے مطابق) مختصر اور مؤدبانہ رپورٹ ارسال کریں۔ رپورٹ میں: (1) نام / کوڈ اور موجودہ سبق، (2) معمولات و مراقبہ کی پابندی کا خلاصہ، اور (3) 2-3 مختصر سطروں میں کوئی حقیقی دشواری یا سوال درج کریں۔ طویل پیغامات سے گریز کریں۔'
    },
    {
      id: 'faq-rb-02',
      cat: 'rabta',
      kw: 'digital parchi rabta privacy personal account report separate questions ڈیجیٹل پرچی ربط ذاتی اکاؤنٹ رپورٹ',
      qEn: 'How do I share my Digital Parchi / Ma\'mulat report, and are Sulooq questions kept separate?',
      qUr: 'میں اپنی ڈیجیٹل پرچی / معمولات کی رپورٹ کیسے بھیجوں، اور کیا سلوک کے سوالات الگ محفوظ رہتے ہیں؟',
      aEn: 'Each Saalik maintains their own private Al-Ehsan account for Ma\'mulat, Personal Diary, and Digital Parchi. Open Ma\'mulat -> Rabt-e-Shaikh or My Report to share your structured Digital Parchi with Hazrat DB. Practical doubts written in "Ask a Question" stay privately inside your own Sulooq Questions log and are never mixed into your 1-year Rabt-e-Shaikh history.',
      aUr: 'ہر سالک اپنے ذاتی الاحسان اکاؤنٹ میں اپنے معمولات، ذاتی ڈائری اور ڈیجیٹل پرچی کو نجی طور پر محفوظ رکھتا ہے۔ معمولات ← ربطِ شیخ یا میری رپورٹ سے اپنی منظم ڈیجیٹل پرچی حضرت دامت برکاتہم کو بھیجیں۔ "سوال پوچھیں" میں لکھے گئے سوالات آپ کی ذاتی فہرست میں الگ محفوظ رہتے ہیں اور ربطِ شیخ کے ایک سالہ ریکارڈ میں شامل نہیں ہوتے۔'
    }
  ];

  var ASK_TOPICS = [
    { id: 'muraqaba', en: 'Muraqaba & Lataif',             ur: 'مراقبہ اور لطائف' },
    { id: 'ashghaal', en: 'Pas-e-Anfas & Ashghaal',        ur: 'پاسِ انفاس اور اشغال' },
    { id: 'routine',  en: 'Daily Ma\'mulat / Routine',     ur: 'روزانہ معمولات' },
    { id: 'thoughts', en: 'Thoughts / Distractions',       ur: 'خیالات اور وساوس' },
    { id: 'start',    en: 'Sabaq & Progression',           ur: 'سبق اور پیش رفت' },
    { id: 'rabta',    en: 'Rabta / Adab / Digital Parchi', ur: 'ربط، ادب اور ڈیجیٹل پرچی' }
  ];

  var _faqGateAck = false;

  function injectSulooqStyles() {
    if (document.getElementById('ae-sulooq-styles')) return;
    var css = [
      '.ae-sq-wrap{width:100%;max-width:780px;margin:0 auto;padding:2px 0 28px;box-sizing:border-box;}',
      '.ae-sq-hero{background:linear-gradient(135deg,#093f30 0%,#0f5a44 62%,#6e4808 100%);color:#fffdf6;border-radius:18px;padding:14px 16px 13px;margin-bottom:10px;border:1px solid rgba(229,184,99,0.38);box-shadow:0 10px 26px rgba(9,42,32,0.2);}',
      '.ae-sq-hero h1{margin:0 0 4px;font-size:1.14rem;color:#fffdf6;line-height:1.28;}',
      '.ae-sq-hero h1.ae-ur{font-size:1.42rem;line-height:1.95;font-weight:400;}',
      '.ae-sq-hero p{margin:0;font-size:0.83rem;color:rgba(255,248,232,0.9);line-height:1.44;}',
      '.ae-sq-hero p.ae-ur{font-size:1.02rem;line-height:1.95;font-weight:400;}',
      '.ae-sq-guard{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(217,119,6,0.11);border:1.5px solid rgba(217,119,6,0.42);border-left:4px solid #d97706;border-inline-start:4px solid #d97706;margin-bottom:10px;color:var(--text,#1c1914);}',
      '[data-theme="dark-luxury"] .ae-sq-guard{background:rgba(245,158,11,0.16);border-color:rgba(251,191,36,0.4);}',
      '.ae-sq-card{background:var(--surface,#fffdf8);border:1px solid var(--border,rgba(112,73,4,0.22));border-radius:16px;padding:13px 14px;margin-bottom:10px;box-shadow:var(--shadow-sm,0 2px 8px rgba(48,32,6,0.06));}',
      '.ae-sq-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px;}',
      '.ae-sq-faq-chips::-webkit-scrollbar{display:none;}',
      '.ae-sq-chip{flex:0 0 auto;min-height:44px;padding:6px 12px;border-radius:999px;border:1px solid var(--border);background:var(--surface-alt,#f3ecdc);color:var(--text);font-size:0.79rem;font-weight:600;line-height:1.25;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;}',
      '.ae-sq-chip.ae-ur{font-size:0.95rem;line-height:1.9;font-weight:400;padding:4px 12px;}',
      '.ae-sq-chip.active{background:var(--accent-emerald,#0c4a38);color:#fff;border-color:var(--accent-emerald,#0c4a38);}',
      '[data-theme="dark-luxury"] .ae-sq-chip.active{background:#e5b863;color:#071012;border-color:#e5b863;}',
      '.ae-sq-faq-item{background:var(--surface,#fffdf8);border:1px solid var(--border);border-radius:15px;margin-bottom:9px;overflow:hidden;box-shadow:var(--shadow-sm);}',
      '.ae-sq-faq-item summary{list-style:none;cursor:pointer;padding:12px 14px;font-weight:700;font-size:0.92rem;color:var(--text);display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:46px;}',
      '.ae-sq-faq-item summary::-webkit-details-marker{display:none;}',
      '.ae-sq-faq-item summary.ae-ur{font-size:1.14rem;line-height:1.95;font-weight:400;}',
      '.ae-sq-faq-toggle{color:var(--accent);font-weight:800;font-size:1.1rem;flex:0 0 auto;line-height:1;}',
      '.ae-sq-faq-toggle::after{content:"+";}',
      'details.ae-sq-faq-item[open] .ae-sq-faq-toggle::after{content:"\\2212";}',
      '.ae-sq-faq-body{padding:0 14px 13px;border-top:1px solid var(--border);padding-top:10px;font-size:0.89rem;color:var(--text);line-height:1.62;}',
      '.ae-sq-faq-body.ae-ur{font-size:1.12rem;line-height:2.05;font-weight:400;}',
      '.ae-sq-deflect{background:var(--emerald-soft,rgba(12,74,56,0.09));border:1px solid var(--accent-emerald,#0c4a38);border-radius:14px;padding:11px 12px;margin:9px 0 10px;}',
      '.ae-fam-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px;border-radius:13px;background:var(--surface,#fffdf8);border:1.5px solid var(--accent,#704904);margin-bottom:8px;box-shadow:var(--shadow-sm);}',
      '.ae-fam-pill{display:inline-flex;align-items:center;gap:8px;min-width:0;flex:1 1 160px;}',
      '.ae-fam-avatar{width:29px;height:29px;border-radius:50%;background:var(--accent-emerald,#0c4a38);color:#fce3a0;font-weight:800;font-size:0.78rem;display:inline-flex;align-items:center;justify-content:center;flex:0 0 29px;}',
      '.ae-fam-meta{min-width:0;overflow:hidden;}',
      '.ae-fam-lbl{font-size:0.66rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.03em;line-height:1.15;}',
      '.ae-fam-lbl.ae-ur{font-size:0.8rem;font-weight:400;text-transform:none;letter-spacing:0;line-height:1.9;}',
      '.ae-fam-name{font-weight:700;font-size:0.86rem;color:var(--text);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.ae-fam-name.ae-ur{font-size:0.98rem;font-weight:400;line-height:1.9;overflow:visible;white-space:normal;}',
      '.ae-fam-actions{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;flex:0 0 auto;}',
      '.ae-sq-btn{min-height:44px;padding:8px 14px;border-radius:13px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text);font-size:0.87rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;}',
      '.ae-sq-btn.ae-ur{line-height:1.9;font-weight:400;}',
      '.ae-sq-btn-primary{background:var(--accent-emerald,#0c4a38);color:#fff;border-color:var(--accent-emerald,#0c4a38);}',
      '.ae-sq-btn-gold{background:var(--accent,#704904);color:#fff;border-color:var(--accent,#704904);}',
      '.ae-sq-btn-sm{min-height:44px;padding:6px 12px;font-size:0.78rem;border-radius:10px;white-space:nowrap;}',
      '.ae-sq-del-btn{border:none;background:transparent;color:var(--danger,#9f1239);font-weight:700;cursor:pointer;min-height:44px;min-width:44px;padding:4px 8px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;}',
      '.ae-sq-ur-copy{font-weight:400;line-height:1.95;}',
      '.ae-sq-input,.ae-sq-textarea{width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text);font-size:0.92rem;font-family:inherit;box-sizing:border-box;}',
      '.ae-sq-textarea{min-height:92px;resize:vertical;line-height:1.5;}',
      '.ae-sq-status-live{font-size:0.78rem;color:var(--text-muted);margin:0 0 8px;}',
      '.ae-sq-status-live.ae-ur{font-size:0.92rem;line-height:1.9;font-weight:400;}',
      '@supports not (gap: 1px){',
      '  .ae-sq-chips{margin-left:-3px;margin-right:-3px;}',
      '  .ae-sq-chips > *{margin:3px;}',
      '  .ae-fam-actions > * + *{margin-left:6px;}',
      '}',
      '@media (max-width:600px){',
      '  .ae-sq-hero{padding:9px 12px;margin-bottom:6px;border-radius:14px;}',
      '  .ae-sq-hero h1{font-size:1.02rem;margin-bottom:2px;}',
      '  .ae-sq-hero h1.ae-ur{font-size:1.24rem;line-height:1.9;font-weight:400;}',
      '  .ae-sq-hero p{font-size:0.76rem;line-height:1.34;}',
      '  .ae-sq-hero p.ae-ur{font-size:0.92rem;line-height:1.9;font-weight:400;}',
      '  .ae-sq-guard{padding:7px 10px;gap:8px;margin-bottom:6px;border-radius:12px;}',
      '  .ae-sq-card{padding:10px 11px;margin-bottom:8px;border-radius:14px;}',
      '  .ae-sq-chips{flex-wrap:wrap;gap:6px;margin:4px 0 8px;}',
      '  .ae-sq-faq-chips{flex-wrap:wrap;padding:0 2px 4px;margin:6px -2px 9px;}',
      '  .ae-sq-chip{min-height:44px;padding:5px 10px;font-size:0.76rem;}',
      '  .ae-sq-textarea{min-height:84px;}',
      '  .ae-sq-faq-item summary{padding:11px 12px;min-height:44px;font-size:0.89rem;}',
      '}',
      'html.senior-mode .ae-fam-bar,html[data-senior="on"] .ae-fam-bar{flex-wrap:wrap;}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'ae-sulooq-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function getActiveMemberMeta() {
    var authUser = (global.AEAuth && typeof global.AEAuth.getUser === 'function') ? global.AEAuth.getUser() : null;
    var nm = (authUser && authUser.name) || (AE.state && AE.state.profile && AE.state.profile.name) || '';
    return {
      id: 'self',
      name: nm || t('Saalik', 'سالک'),
      relation: 'self',
      sabaq: (AE.state && AE.state.mamulat && AE.state.mamulat.muraqabaLatifa) || 'qalb'
    };
  }

  function renderMemberSwitcherBar() {
    return '';
  }

  function bindMemberSwitcherBar() {}

  function matchesFaqSmart(faq, queryRaw) {
    var q = String(queryRaw || '').trim();
    if (!q) return true;
    var hayRaw = faq.qEn + ' ' + faq.qUr + ' ' + faq.aEn + ' ' + faq.aUr + ' ' + faq.kw;
    if (global.AESearchEngine && typeof global.AESearchEngine.matchesSmartOffline === 'function') {
      try {
        if (global.AESearchEngine.matchesSmartOffline(hayRaw, q)) return true;
      } catch (_) {}
    }
    var nq = normSearchText(q);
    var nh = normSearchText(hayRaw);
    return !nq || nh.indexOf(nq) !== -1;
  }

  function findDeflectionMatches(topicId, text) {
    var raw = String(text || '').trim();
    var q = normSearchText(raw);
    var words = q ? q.split(/\s+/).filter(function (w) {
      return /[\u0600-\u06FF]/.test(w) ? w.length >= 2 : w.length >= 3;
    }) : [];
    var scored = [];
    for (var i = 0; i < SAALIK_FAQS.length; i++) {
      var item = SAALIK_FAQS[i];
      var score = 0;
      if (topicId && item.cat === topicId) score += 2;
      if (words.length) {
        var hayRaw = item.qEn + ' ' + item.qUr + ' ' + item.aEn + ' ' + item.aUr + ' ' + item.kw;
        var hay = normSearchText(hayRaw);
        if (global.AESearchEngine && typeof global.AESearchEngine.matchesSmartOffline === 'function') {
          try {
            if (global.AESearchEngine.matchesSmartOffline(hayRaw, raw)) score += 5;
          } catch (_) {}
        }
        for (var j = 0; j < words.length; j++) {
          if (hay.indexOf(words[j]) !== -1) score += 3;
        }
      }
      if (score > 0) scored.push({ item: item, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, 3).map(function (x) { return x.item; });
  }

  function resolveTopicLabel(topicId, fallback) {
    for (var i = 0; i < ASK_TOPICS.length; i++) {
      if (ASK_TOPICS[i].id === topicId) return t(ASK_TOPICS[i].en, ASK_TOPICS[i].ur);
    }
    return fallback || t(ASK_TOPICS[0].en, ASK_TOPICS[0].ur);
  }

  function ensureQuestionsArray() {
    if (!AE.state.mamulat || typeof AE.state.mamulat !== 'object' || Array.isArray(AE.state.mamulat)) {
      AE.state.mamulat = {};
    }
    if (!Array.isArray(AE.state.mamulat.sulooqQuestions)) {
      AE.state.mamulat.sulooqQuestions = [];
    }
    var clean = [];
    for (var i = 0; i < AE.state.mamulat.sulooqQuestions.length; i++) {
      var q = AE.state.mamulat.sulooqQuestions[i];
      if (!q || typeof q !== 'object' || Array.isArray(q)) continue;
      var txt = typeof q.text === 'string' ? q.text.trim() : '';
      if (!txt) continue;
      clean.push({
        id: typeof q.id === 'string' && q.id ? q.id : ('sq_san_' + i + '_' + Date.now()),
        date: typeof q.date === 'string' && q.date ? q.date : '',
        topic: typeof q.topic === 'string' && q.topic ? q.topic : 'muraqaba',
        topicLabel: typeof q.topicLabel === 'string' ? q.topicLabel : '',
        memberId: typeof q.memberId === 'string' && q.memberId ? q.memberId : 'self',
        memberName: typeof q.memberName === 'string' && q.memberName ? q.memberName : t('Primary Saaliq', 'بنیادی سالک'),
        relation: typeof q.relation === 'string' ? q.relation : '',
        sabaq: typeof q.sabaq === 'string' ? q.sabaq : 'qalb',
        text: txt
      });
    }
    AE.state.mamulat.sulooqQuestions = clean;
    return clean;
  }

  // =========================================================================
  // VIEW 1: ASK A QUESTION (SULOOQ ONLY) -> 'sulooq-ask'
  // =========================================================================
  function renderSulooqAsk(root, params) {
    injectSulooqStyles();
    AE.setTopbar({
      title: t('Ask a Question (Sulooq)', 'سوال پوچھیں (صرف سلوک)'),
      productKey: 'mamulat',
      showSearch: false
    });

    var initActive = getActiveMemberMeta();
    var restoredDraft = loadSavedDraft(initActive.id);
    var selectedTopic = (params && params.topic) || (restoredDraft && restoredDraft.topic) || 'muraqaba';
    var draftText = (restoredDraft && restoredDraft.text) || '';
    var currentMemberId = initActive.id;
    var draftSaveTimer = null;
    var gateSearchQ = '';
    if (params && params.fromFaqs === true) {
      _faqGateAck = true;
    }

    function flushDraftNow() {
      if (draftSaveTimer) {
        clearTimeout(draftSaveTimer);
        draftSaveTimer = null;
      }
      persistDraft(currentMemberId, selectedTopic, draftText);
    }
    function onPageHideOrHidden() {
      flushDraftNow();
    }
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('pagehide', onPageHideOrHidden);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onPageHideOrHidden);
    }

    function buildGateFaqItemsHtml(q) {
      var trimmed = String(q || '').trim();
      var hits = trimmed
        ? SAALIK_FAQS.filter(function (f) { return matchesFaqSmart(f, trimmed); })
        : SAALIK_FAQS.slice(0, 4);
      if (!hits.length) {
        return '<div class="ae-sq-status-live' + urCls() + '" style="padding:8px 4px;">' +
          esc(t('No matching FAQ found for "' + trimmed + '". You may browse all Sulook FAQs or proceed below to ask your question.', '"' + trimmed + '" کے لیے کوئی عام سوال نہیں ملا۔ آپ تمام سوالات دیکھ سکتے ہیں یا نیچے سوال پوچھنے کے لیے آگے بڑھیں۔')) +
        '</div>';
      }
      return hits.map(function (m) {
        return '<details class="ae-sq-faq-item" style="margin-bottom:7px;">' +
          '<summary class="' + urCls().trim() + '">' +
            '<span>' + esc(t(m.qEn, m.qUr)) + '</span>' +
            '<span class="ae-sq-faq-toggle" aria-hidden="true"></span>' +
          '</summary>' +
          '<div class="ae-sq-faq-body' + urCls() + '">' + esc(t(m.aEn, m.aUr)) + '</div>' +
        '</details>';
      }).join('');
    }

    function paint() {
      var active = getActiveMemberMeta();
      var curSabaq = (AE.state.mamulat && AE.state.mamulat.muraqabaLatifa) || 'qalb';
      var savedQs = ensureQuestionsArray();
      var F = getF();
      var showOpenFaqs = isFeatVis('sulooq_faqs');

      // Mandatory Pre-Ask FAQ Targeeb Gate (Slides 8 & 15)
      if (!_faqGateAck) {
        var gateInitialHits = gateSearchQ.trim()
          ? SAALIK_FAQS.filter(function (f) { return matchesFaqSmart(f, gateSearchQ); })
          : SAALIK_FAQS.slice(0, 4);
        root.innerHTML =
          '<div class="ae-sq-wrap">' +
            '<section class="ae-sq-hero">' +
              '<h1 class="' + urCls().trim() + '">' + esc(t('Before Asking - Check Sulook FAQs First', 'سوال پوچھنے سے پہلے - سلوک کے عام سوالات دیکھ لیں')) + '</h1>' +
              '<p class="' + urCls().trim() + '">' + esc(t(
                'Most questions on Muraqaba, Lataif, Pas-e-Anfas, stray thoughts, travel, illness, and daily Ma\'mulat are already answered clearly in the Sulook FAQs. Checking them first respects Hazrath DB\'s precious time and gives you immediate guidance.',
                'مراقبہ، لطائف، پاسِ انفاس، خیالات، سفر، بیماری اور روزانہ معمولات کے اکثر عام سوالات کے واضح جوابات پہلے سے سلوک کے عام سوالات (FAQs) میں موجود ہیں۔ پہلے یہاں تلاش کر لینا حضرت دامت برکاتہم کے قیمتی وقت کا ادب ہے اور آپ کو فوری رہنمائی مل جاتی ہے۔'
              )) + '</p>' +
            '</section>' +

            '<section class="ae-sq-card">' +
              '<label for="ae-sq-gate-search" style="display:block;font-size:0.9rem;margin-bottom:6px;' + (isUr() ? 'font-weight:400;line-height:1.9;' : 'font-weight:700;') + '" class="' + urCls().trim() + '">' +
                esc(t('Search All Sulook FAQs (' + SAALIK_FAQS.length + ' Answered Questions)', 'تمام سلوک سوالات تلاش کریں (' + SAALIK_FAQS.length + ' جوابات)')) +
              '</label>' +
              '<input id="ae-sq-gate-search" type="search" class="ae-sq-input" value="' + esc(gateSearchQ) + '" placeholder="' + esc(t(
                'Type a keyword (e.g. thoughts, Pas-e-Anfas, sleep, travel, Wudu, chair)...',
                'کوئی لفظ لکھیں (مثلاً خیالات، پاسِ انفاس، نیند، سفر، وضو، کرسی)...'
              )) + '" style="margin-bottom:8px;">' +
              '<div id="ae-sq-gate-status" class="ae-sq-status-live' + urCls() + '" role="status" aria-live="polite">' +
                esc(gateSearchQ.trim()
                  ? t(gateInitialHits.length + ' matching FAQ' + (gateInitialHits.length === 1 ? '' : 's'), gateInitialHits.length + ' متعلقہ سوالات')
                  : t('Common questions Saaliks ask Hazrath DB:', 'عام سوالات جو سالکین حضرت دامت برکاتہم سے پوچھتے ہیں:')) +
              '</div>' +
              '<div id="ae-sq-gate-results">' + buildGateFaqItemsHtml(gateSearchQ) + '</div>' +
            '</section>' +

            '<section class="ae-sq-card" style="display:flex;flex-direction:column;gap:10px;">' +
              (showOpenFaqs
                ? '<button type="button" class="ae-sq-btn ae-sq-btn-primary' + urCls() + '" id="ae-sq-gate-browse" style="width:100%;min-height:48px;">' +
                    esc(t('Browse All Sulook FAQs', 'تمام سلوک سوالات دیکھیں')) +
                  '</button>'
                : '') +
              '<button type="button" class="ae-sq-btn ae-sq-btn-gold' + urCls() + '" id="ae-sq-gate-proceed" style="width:100%;min-height:48px;">' +
                esc(t('I Checked the FAQs - Proceed to Ask a Question', 'میں نے عام سوالات دیکھ لیے ہیں - سوال پوچھنے کے لیے آگے بڑھیں')) +
              '</button>' +
            '</section>' +
          '</div>';

        var gInp = root.querySelector('#ae-sq-gate-search');
        var gRes = root.querySelector('#ae-sq-gate-results');
        var gStatus = root.querySelector('#ae-sq-gate-status');
        if (gInp && gRes) {
          gInp.addEventListener('input', function () {
            gateSearchQ = gInp.value;
            var trimmed = gateSearchQ.trim();
            var hits = trimmed
              ? SAALIK_FAQS.filter(function (f) { return matchesFaqSmart(f, trimmed); })
              : SAALIK_FAQS.slice(0, 4);
            gRes.innerHTML = buildGateFaqItemsHtml(gateSearchQ);
            if (gStatus) {
              gStatus.textContent = trimmed
                ? t(hits.length + ' matching FAQ' + (hits.length === 1 ? '' : 's'), hits.length + ' متعلقہ سوالات')
                : t('Common questions Saaliks ask Hazrath DB:', 'عام سوالات جو سالکین حضرت دامت برکاتہم سے پوچھتے ہیں:');
            }
          });
        }
        var browseBtn = root.querySelector('#ae-sq-gate-browse');
        if (browseBtn) {
          browseBtn.addEventListener('click', function () {
            AE.navigate('sulooq-faqs');
          });
        }
        var proceedBtn = root.querySelector('#ae-sq-gate-proceed');
        if (proceedBtn) {
          proceedBtn.addEventListener('click', function () {
            _faqGateAck = true;
            paint();
          });
        }
        return;
      }

      var matches = findDeflectionMatches(selectedTopic, draftText);
      var showTopics = isFeatVis('sq_ask_topics');
      var showWaSend = isFeatVis('sq_ask_wa_send');
      var showSavedList = isFeatVis('sq_ask_saved_list');
      var waBtnLabel = (F && typeof F.getTitle === 'function')
        ? F.getTitle('sq_ask_wa_send', 'Save & Share via WhatsApp (Rabta)', 'محفوظ کریں اور واٹس ایپ پر بھیجیں')
        : t('Save & Share via WhatsApp (Rabta)', 'محفوظ کریں اور واٹس ایپ پر بھیجیں');

      root.innerHTML =
        '<div class="ae-sq-wrap">' +
          '<section class="ae-sq-hero">' +
            '<h1 class="' + urCls().trim() + '">' + esc(t('Ask a Question (Sulooq Only)', 'سوال پوچھیں (صرف سلوک و اصلاح)')) + '</h1>' +
            '<p class="' + urCls().trim() + '">' + esc(t(
              'Ask practical how-to doubts regarding Muraqaba, Lataif, Ma\'mulat, Pas-e-Anfas, and spiritual Tarbiyah.',
              'مراقبہ، لطائف، معمولات، پاسِ انفاس اور روحانی تربیت سے متعلق اپنے سوالات یہاں تحریر کریں۔'
            )) + '</p>' +
          '</section>' +

          '<aside class="ae-sq-guard" role="note">' +
            '<div style="font-size:1.25rem;line-height:1;" aria-hidden="true">!</div>' +
            '<div style="min-width:0;flex:1;">' +
              '<div style="font-size:0.86rem;margin-bottom:3px;' + (isUr() ? 'font-weight:400;line-height:1.9;' : 'font-weight:800;') + '" class="' + urCls().trim() + '">' +
                esc(t('Strictly for Sulooq & Ma\'mulat Questions Only', 'صرف سلوک اور معمولات کے سوالات کے لیے')) +
              '</div>' +
              '<div style="font-size:0.83rem;color:var(--text-muted);' + (isUr() ? 'line-height:1.95;font-weight:400;' : 'line-height:1.52;') + '" class="' + urCls().trim() + '">' +
                esc(t(
                  'Please do not send general Fiqh/Fatwa questions (Talaq, inheritance, business rulings) or app bug reports here. Use Sulook FAQs below for common how-tos, or Report Issue in the menu for app bugs.',
                  'براہِ کرم یہاں عمومی فقہی فتاویٰ (طلاق، وراثت، کاروباری مسائل) یا ایپ کی تکنیکی شکایات نہ بھیجیں۔ عام سوالات کے لیے نیچے سلوک کے سوالات (FAQs) دیکھیں۔'
                )) +
              '</div>' +
            '</div>' +
          '</aside>' +

          '<section class="ae-sq-card">' +
            (showTopics
              ? '<div style="font-size:0.9rem;margin-bottom:4px;' + (isUr() ? 'font-weight:400;line-height:1.9;' : 'font-weight:700;') + '" class="' + urCls().trim() + '">' +
                  esc(t('1. Select Sulooq Topic', '1۔ سلوک کا موضوع منتخب کریں')) +
                '</div>' +
                '<div class="ae-sq-chips" role="group" aria-label="' + esc(t('Sulooq Topics', 'سلوک کے موضوعات')) + '">' +
                  ASK_TOPICS.map(function (tp) {
                    return '<button type="button" class="ae-sq-chip' + (tp.id === selectedTopic ? ' active' : '') + urCls() + '" data-sq-topic="' + tp.id + '" aria-pressed="' + (tp.id === selectedTopic ? 'true' : 'false') + '">' +
                      esc(t(tp.en, tp.ur)) +
                    '</button>';
                  }).join('') +
                '</div>'
              : '') +

            '<label for="ae-sq-input" style="display:block;font-size:0.9rem;margin-bottom:6px;' + (isUr() ? 'font-weight:400;line-height:1.9;' : 'font-weight:700;') + '" class="' + urCls().trim() + '">' +
              esc(showTopics
                ? t('2. Write Your Sulooq Question (Keep Brief & Clear)', '2۔ اپنا سلوک سے متعلق سوال مختصر اور واضح لکھیں')
                : t('Write Your Sulooq Question (Keep Brief & Clear)', 'اپنا سلوک سے متعلق سوال مختصر اور واضح لکھیں')) +
            '</label>' +
            '<textarea id="ae-sq-input" class="ae-sq-textarea" maxlength="800" placeholder="' + esc(t(
              'Example: During Muraqaba on Latifah-e-Qalb, worldly thoughts keep interrupting. How should I handle this?',
              'مثال: لطیفۂ قلب پر مراقبہ کے دوران دنیاوی خیالات آتے رہتے ہیں، اس میں کیا طریقہ اختیار کروں؟'
            )) + '"></textarea>' +

            '<div id="ae-sq-deflect-slot" aria-live="polite">' + buildDeflectHtml(matches) + '</div>' +

            '<div style="font-size:0.78rem;color:var(--text-muted);margin:8px 0 12px;' + (isUr() ? 'line-height:1.9;font-weight:400;' : '') + '" class="' + urCls().trim() + '">' +
              esc(t(
                'Asking as: ' + active.name + ' · Current Sabaq: ' + curSabaq.toUpperCase() + ' · Saved separately from Rabt-e-Shaikh history',
                'سائل: ' + active.name + ' · موجودہ سبق: ' + curSabaq.toUpperCase() + ' · ربطِ شیخ کی تاریخ سے الگ محفوظ'
              )) +
            '</div>' +

            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              (showWaSend
                ? '<button type="button" class="ae-sq-btn ae-sq-btn-primary' + urCls() + '" id="ae-sq-send-wa" style="flex:1 1 200px;">' +
                    esc(waBtnLabel) +
                  '</button>'
                : '') +
              '<button type="button" class="ae-sq-btn ae-sq-btn-gold' + urCls() + '" id="ae-sq-copy">' +
                esc(t('Save & Copy', 'محفوظ اور کاپی')) +
              '</button>' +
              (showOpenFaqs
                ? '<button type="button" class="ae-sq-btn' + urCls() + '" id="ae-sq-open-faqs">' +
                    esc(t('Browse All Sulook FAQs', 'تمام سلوک سوالات دیکھیں')) +
                  '</button>'
                : '') +
            '</div>' +
          '</section>' +

          (showSavedList && savedQs.length
            ? '<section class="ae-sq-card">' +
                '<div style="font-size:0.94rem;margin-bottom:8px;' + (isUr() ? 'font-weight:400;line-height:1.9;' : 'font-weight:700;') + '" class="' + urCls().trim() + '">' +
                  esc(t('My Saved Sulooq Questions (' + savedQs.length + ')', 'میرے محفوظ کردہ سلوک سوالات (' + savedQs.length + ')')) +
                '</div>' +
                savedQs.slice(0, 15).map(function (q) {
                  var dynTopic = resolveTopicLabel(q.topic, q.topicLabel);
                  return '<div style="padding:10px 12px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);margin-bottom:8px;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:0.75rem;color:var(--text-muted);margin-bottom:4px;">' +
                      '<span>' + esc((q.date ? (q.date + ' · ') : '') + dynTopic) + '</span>' +
                      '<button type="button" class="ae-sq-del-btn" data-sq-del="' + esc(q.id) + '" aria-label="' + esc(t('Delete saved question', 'محفوظ سوال حذف کریں')) + '">' + esc(t('Delete', 'حذف')) + '</button>' +
                    '</div>' +
                    '<div style="font-size:0.9rem;white-space:pre-wrap;line-height:1.5;">' + esc(q.text) + '</div>' +
                  '</div>';
                }).join('') +
              '</section>'
            : '') +
        '</div>';

      root.querySelectorAll('[data-sq-topic]').forEach(function (b) {
        b.addEventListener('click', function () {
          selectedTopic = b.getAttribute('data-sq-topic') || 'muraqaba';
          persistDraft(currentMemberId, selectedTopic, draftText);
          paint();
        });
      });

      var ta = root.querySelector('#ae-sq-input');
      var defSlot = root.querySelector('#ae-sq-deflect-slot');
      if (ta) {
        ta.value = draftText;
        ta.addEventListener('input', function () {
          draftText = ta.value;
          if (draftSaveTimer) clearTimeout(draftSaveTimer);
          draftSaveTimer = setTimeout(function () {
            persistDraft(currentMemberId, selectedTopic, draftText);
          }, 250);
          if (defSlot) defSlot.innerHTML = buildDeflectHtml(findDeflectionMatches(selectedTopic, draftText));
        });
      }

      function saveAndFormatQuestion() {
        var txt = (ta ? ta.value : draftText).trim();
        if (!txt) {
          AE.toast(t('Please write your Sulooq question first.', 'براہِ کرم پہلے اپنا سوال تحریر کریں۔'));
          return null;
        }
        var tpObj = ASK_TOPICS.filter(function (x) { return x.id === selectedTopic; })[0] || ASK_TOPICS[0];
        var rec = {
          id: 'sq_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          date: typeof AE.todayIso === 'function' ? AE.todayIso() : new Date().toISOString().slice(0, 10),
          topic: selectedTopic,
          topicLabel: t(tpObj.en, tpObj.ur),
          memberId: 'self',
          memberName: active.name,
          relation: 'self',
          sabaq: curSabaq,
          text: txt
        };
        var lines = [
          'Assalamu Alaikum Hazrat DB - Sulooq Question',
          'Saalik: ' + active.name,
          'Current Sabaq: ' + curSabaq.toUpperCase(),
          'Topic: ' + tpObj.en,
          'Question:',
          txt
        ];
        var formatted = lines.join('\n');

        // Keep sulooqQuestions strictly separate from mamulat.rabtaHistory
        var arr = ensureQuestionsArray();
        var prevSnapshot = arr.slice();
        arr.unshift(rec);
        if (arr.length > 100) arr.length = 100;
        var savedOk = true;
        try {
          if (AE.save() === false) savedOk = false;
        } catch (_) {
          savedOk = false;
        }
        if (!savedOk) {
          AE.state.mamulat.sulooqQuestions = prevSnapshot;
          if (typeof AE.copyText === 'function') AE.copyText(formatted, t('Sulooq Question', 'سلوک سوال'));
          AE.toast(t('Device storage is full; copied question to clipboard instead.', 'ڈیوائس اسٹوریج بھر گیا ہے؛ سوال کلپ بورڈ پر کاپی کر دیا گیا ہے۔'));
          return { formatted: formatted, saved: false };
        }
        draftText = '';
        clearSavedDraft(active.id);
        return { formatted: formatted, saved: true };
      }

      var waBtn = root.querySelector('#ae-sq-send-wa');
      if (waBtn) {
        waBtn.addEventListener('click', function () {
          var res = saveAndFormatQuestion();
          if (!res) return;
          if (res.saved) paint();
          var waUrl = 'https://wa.me/?text=' + encodeURIComponent(res.formatted);
          try {
            global.open(waUrl, '_blank', 'noopener');
          } catch (_) {
            if (typeof AE.copyText === 'function') AE.copyText(res.formatted, 'Sulooq Question');
          }
          if (res.saved) {
            AE.toast(t('Question saved and ready to send via WhatsApp.', 'سوال محفوظ ہو گیا اور واٹس ایپ کے لیے تیار ہے۔'));
          }
        });
      }

      var cpBtn = root.querySelector('#ae-sq-copy');
      if (cpBtn) {
        cpBtn.addEventListener('click', function () {
          var res = saveAndFormatQuestion();
          if (!res) return;
          if (res.saved) {
            if (typeof AE.copyText === 'function') {
              AE.copyText(res.formatted, t('Sulooq Question', 'سلوک سوال'));
            }
            paint();
          }
        });
      }

      var faqBtn = root.querySelector('#ae-sq-open-faqs');
      if (faqBtn) {
        faqBtn.addEventListener('click', function () {
          AE.navigate('sulooq-faqs');
        });
      }

      root.querySelectorAll('[data-sq-del]').forEach(function (db) {
        db.addEventListener('click', function () {
          var id = db.getAttribute('data-sq-del');
          var arr = ensureQuestionsArray();
          var prevSnapshot = arr.slice();
          AE.state.mamulat.sulooqQuestions = arr.filter(function (x) {
            return x.id !== id;
          });
          var ok = true;
          try {
            if (AE.save() === false) ok = false;
          } catch (_) {
            ok = false;
          }
          if (!ok) {
            AE.state.mamulat.sulooqQuestions = prevSnapshot;
            AE.toast(t('Could not update storage.', 'اسٹوریج اپ ڈیٹ نہیں ہو سکی۔'));
            return;
          }
          paint();
        });
      });
    }

    function buildDeflectHtml(matches) {
      if (!matches || !matches.length) return '';
      return '<div class="ae-sq-deflect">' +
        '<div style="font-size:0.78rem;color:var(--accent-emerald,#0c4a38);margin-bottom:6px;' + (isUr() ? 'font-weight:400;line-height:1.9;' : 'font-weight:800;') + '" class="' + urCls().trim() + '">' +
          esc(t('Quick Check - Related Saalik FAQs (' + matches.length + '):', 'فوری رہنمائی - متعلقہ عام سوالات (' + matches.length + '):')) +
        '</div>' +
        matches.map(function (m) {
          return '<details style="margin-bottom:6px;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:7px 10px;">' +
            '<summary style="cursor:pointer;font-size:0.84rem;min-height:36px;' + (isUr() ? 'font-weight:400;line-height:1.9;' : 'font-weight:700;') + '" class="' + urCls().trim() + '">' + esc(t(m.qEn, m.qUr)) + '</summary>' +
            '<div style="margin-top:6px;font-size:0.83rem;color:var(--text-muted);' + (isUr() ? 'line-height:1.95;font-weight:400;' : 'line-height:1.55;') + '" class="' + urCls().trim() + '">' + esc(t(m.aEn, m.aUr)) + '</div>' +
          '</details>';
        }).join('') +
      '</div>';
    }

    paint();
    return function cleanupSulooqAsk() {
      flushDraftNow();
      if (typeof global.removeEventListener === 'function') {
        global.removeEventListener('pagehide', onPageHideOrHidden);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onPageHideOrHidden);
      }
    };
  }

  // =========================================================================
  // VIEW 2: SAALIK FAQS (SULOOQ GUIDE) -> 'sulooq-faqs'
  // =========================================================================
  function renderSulooqFaqs(root, params) {
    injectSulooqStyles();
    AE.setTopbar({
      title: t('Saalik FAQs', 'سالکین کے سوالات'),
      productKey: 'mamulat',
      showSearch: false
    });

    var activeCat = (params && params.cat) || 'all';
    var searchQ = '';

    function getVisibleCatState() {
      var F = getF();
      var allCat = SULOOQ_CATS[0];
      var subCats = SULOOQ_CATS.slice(1);
      if (F && typeof F.applyList === 'function') {
        subCats = F.applyList(subCats, 'fid');
      }
      var visMap = Object.create(null);
      for (var i = 0; i < subCats.length; i++) {
        visMap[subCats[i].id] = true;
      }
      return {
        F: F,
        visMap: visMap,
        chips: [allCat].concat(subCats)
      };
    }

    function filterFaqList(query, visMap) {
      return SAALIK_FAQS.filter(function (f) {
        if (visMap && !visMap[f.cat]) return false;
        if (activeCat !== 'all' && f.cat !== activeCat) return false;
        return matchesFaqSmart(f, query);
      });
    }

    function paint() {
      var catState = getVisibleCatState();
      var F = catState.F;
      var visMap = catState.visMap;
      if (activeCat !== 'all' && !visMap[activeCat]) {
        activeCat = 'all';
      }
      var list = filterFaqList(searchQ, visMap);
      var showGotoAsk = isFeatVis('sulooq_ask');

      root.innerHTML =
        '<div class="ae-sq-wrap">' +
          '<section class="ae-sq-hero">' +
            '<h1 class="' + urCls().trim() + '">' + esc(t('Saalik FAQs · Sulooq & Ma\'mulat Guide', 'سالکین کے عام سوالات · سلوک رہنمائی')) + '</h1>' +
            '<p class="' + urCls().trim() + '">' + esc(t(
              'Clear answers to the most common questions Saaliks regularly ask Hazrat DB. Always follow Hazrat DB\'s personal instruction for your own Sabaq.',
              'وہ عام سوالات اور ان کے جوابات جو سالکین عموماً حضرت دامت برکاتہم سے پوچھتے ہیں۔ اپنے ذاتی سبق کے معاملے میں ہمیشہ حضرت کی خاص ہدایت پر عمل کریں۔'
            )) + '</p>' +
          '</section>' +

          '<div style="margin-bottom:10px;">' +
            '<input id="ae-sfaq-search" type="search" class="ae-sq-input" aria-label="' + esc(t('Search Sulook FAQs', 'سلوک کے سوالات تلاش کریں')) + '" value="' + esc(searchQ) + '" placeholder="' + esc(t(
              'Search FAQs (e.g. Pas-e-Anfas, chair, Digital Parchi)',
              'سوالات تلاش کریں (مثلاً پاسِ انفاس، کرسی، ڈیجیٹل پرچی)'
            )) + '">' +
          '</div>' +

          '<div class="ae-sq-chips ae-sq-faq-chips" role="group" aria-label="' + esc(t('FAQ Categories', 'سوالات کے زمروں کا انتخاب')) + '">' +
            catState.chips.map(function (c) {
              var lbl = (c.fid && F && typeof F.getTitle === 'function')
                ? F.getTitle(c.fid, c.en, c.ur)
                : t(c.en, c.ur);
              return '<button type="button" class="ae-sq-chip' + (c.id === activeCat ? ' active' : '') + urCls() + '" data-sfaq-cat="' + c.id + '" aria-pressed="' + (c.id === activeCat ? 'true' : 'false') + '">' +
                esc(lbl) +
              '</button>';
            }).join('') +
          '</div>' +

          '<div id="ae-sfaq-status" class="ae-sq-status-live' + urCls() + '" role="status" aria-live="polite">' +
            esc(t(list.length + ' FAQ' + (list.length === 1 ? '' : 's') + ' shown', list.length + ' سوالات دستیاب')) +
          '</div>' +

          '<div id="ae-sfaq-list">' + buildFaqListHtml(list) + '</div>' +

          (showGotoAsk
            ? '<section class="ae-sq-card" style="text-align:center;">' +
                '<div style="font-size:0.95rem;margin-bottom:6px;' + (isUr() ? 'font-weight:400;line-height:1.9;' : 'font-weight:700;') + '" class="' + urCls().trim() + '">' +
                  esc(t('Still have a personal Sulooq doubt?', 'کیا آپ کا سلوک سے متعلق کوئی اور سوال ہے؟')) +
                '</div>' +
                '<button type="button" class="ae-sq-btn ae-sq-btn-primary' + urCls() + '" id="ae-sfaq-goto-ask">' +
                  esc(t('Ask a Question (Sulooq Only)', 'سلوک کا سوال پوچھیں')) +
                '</button>' +
              '</section>'
            : '') +
        '</div>';

      root.querySelectorAll('[data-sfaq-cat]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeCat = b.getAttribute('data-sfaq-cat') || 'all';
          paint();
        });
      });

      var sInp = root.querySelector('#ae-sfaq-search');
      var listEl = root.querySelector('#ae-sfaq-list');
      var statusEl = root.querySelector('#ae-sfaq-status');
      if (sInp && listEl) {
        sInp.addEventListener('input', function () {
          searchQ = sInp.value;
          var filtered = filterFaqList(searchQ, visMap);
          listEl.innerHTML = buildFaqListHtml(filtered);
          if (statusEl) {
            statusEl.textContent = filtered.length
              ? t(filtered.length + ' FAQ' + (filtered.length === 1 ? '' : 's') + ' shown', filtered.length + ' سوالات دستیاب')
              : t('No matching FAQ found', 'کوئی مطابق سوال نہیں ملا');
          }
        });
      }

      var askBtn = root.querySelector('#ae-sfaq-goto-ask');
      if (askBtn) {
        askBtn.addEventListener('click', function () {
          AE.navigate('sulooq-ask', { fromFaqs: true });
        });
      }
    }

    function buildFaqListHtml(list) {
      if (!list.length) {
        return '<div class="ae-sq-card" style="text-align:center;color:var(--text-muted);">' +
          esc(t('No matching FAQ found. Try another keyword or tap "Ask a Question" below.', 'کوئی مطابق سوال نہیں ملا۔ نیچے "سوال پوچھیں" پر ٹیپ کریں۔')) +
        '</div>';
      }
      return list.map(function (f, idx) {
        return '<details class="ae-sq-faq-item"' + (idx === 0 ? ' open' : '') + '>' +
          '<summary class="' + urCls().trim() + '">' +
            '<span>' + esc(t(f.qEn, f.qUr)) + '</span>' +
            '<span class="ae-sq-faq-toggle" aria-hidden="true"></span>' +
          '</summary>' +
          '<div class="ae-sq-faq-body' + urCls() + '">' + esc(t(f.aEn, f.aUr)) + '</div>' +
        '</details>';
      }).join('');
    }

    paint();
  }

  AE.registerView('sulooq-ask', renderSulooqAsk);
  AE.registerView('sulooq-faqs', renderSulooqFaqs);

  AE.Sulooq = {
    FAQS: SAALIK_FAQS,
    renderMemberSwitcherBar: renderMemberSwitcherBar,
    bindMemberSwitcherBar: bindMemberSwitcherBar
  };
})(window);
