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

  function isUr() {
    return typeof AE.isUr === 'function' ? AE.isUr() : false;
  }
  function t(en, ur) {
    return isUr() && ur ? ur : en;
  }
  function esc(s) {
    return typeof AE.esc === 'function' ? AE.esc(s) : String(s == null ? '' : s);
  }
  function urCls() {
    return isUr() ? ' ae-ur' : '';
  }

  var SULOOQ_CATS = [
    { id: 'all',      en: 'All Topics',                ur: 'تمام موضوعات' },
    { id: 'start',    en: 'Starting & Sabaq',          ur: 'آغاز اور سبق' },
    { id: 'muraqaba', en: 'Muraqaba & Lataif',         ur: 'مراقبہ اور لطائف' },
    { id: 'thoughts', en: 'Thoughts & Distractions',   ur: 'خیالات اور وساوس' },
    { id: 'ashghaal', en: 'Pas-e-Anfas & Ashghaal',    ur: 'پاسِ انفاس اور اشغال' },
    { id: 'routine',  en: 'Travel, Illness & Routine', ur: 'سفر، بیماری اور معمولات' },
    { id: 'rabta',    en: 'Rabta & Family Reports',    ur: 'ربط اور گھریلو رپورٹ' }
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
      kw: 'family wife daughter mahram separate profile report خاندان اہلیہ بیٹی محرم الگ پروفائل',
      qEn: 'How can my wife, daughter, or family members maintain their own records and send Rabta through my phone?',
      qUr: 'میری اہلیہ، بیٹی یا گھر کے دیگر افراد میرے فون سے اپنا الگ ریکارڈ اور ربط رپورٹ کیسے بھیجیں؟',
      aEn: 'Open Profile -> Family Members (or tap the Active Profile bar at the top of Ma\'mulat) and tap "+ Add Family Member". Each member (Wife / Ahliya, Daughter, Mother, etc.) gets her own separate Ma\'mulat, Muraqaba Sabaq, Reflections, and optional 4-digit PIN inside your main profile. Before sending any report to Hazrat DB, switch to that member\'s profile so the report clearly shows their name/alias, Sabaq, and household reference.',
      aUr: 'پروفائل ← خاندان کے افراد (یا معمولات کے اوپر پروفائل بار) کھول کر "+ فرد شامل کریں" دبائیں۔ گھر کے ہر فرد (اہلیہ، بیٹی، والدہ وغیرہ) کا الگ سبق، مراقبہ، معمولات، تاثرات اور اختیاری 4 ہندسوں کا پن محفوظ رہے گا۔ حضرت کو رپورٹ بھیجنے سے پہلے متعلقہ فرد کی پروفائل منتخب کر لیں تاکہ رپورٹ واضح طور پر ان کے نام اور سبق کے ساتھ جائے۔'
    }
  ];

  var ASK_TOPICS = [
    { id: 'muraqaba', en: 'Muraqaba & Lataif',         ur: 'مراقبہ اور لطائف' },
    { id: 'ashghaal', en: 'Pas-e-Anfas & Ashghaal',    ur: 'پاسِ انفاس اور اشغال' },
    { id: 'routine',  en: 'Daily Ma\'mulat / Routine', ur: 'روزانہ معمولات' },
    { id: 'thoughts', en: 'Thoughts / Distractions',   ur: 'خیالات اور وساوس' },
    { id: 'start',    en: 'Sabaq & Progression',       ur: 'سبق اور پیش رفت' },
    { id: 'rabta',    en: 'Rabta / Adab / Family',     ur: 'ربط، ادب اور خاندان' }
  ];

  function injectSulooqStyles() {
    if (document.getElementById('ae-sulooq-styles')) return;
    var css = [
      '.ae-sq-wrap{width:100%;max-width:780px;margin:0 auto;padding:2px 0 28px;box-sizing:border-box;}',
      '.ae-sq-hero{background:linear-gradient(135deg,#093f30 0%,#0f5a44 62%,#6e4808 100%);color:#fffdf6;border-radius:18px;padding:14px 16px 13px;margin-bottom:10px;border:1px solid rgba(229,184,99,0.38);box-shadow:0 10px 26px rgba(9,42,32,0.2);}',
      '.ae-sq-hero h1{margin:0 0 4px;font-size:1.14rem;color:#fffdf6;line-height:1.28;}',
      '.ae-sq-hero h1.ae-ur{font-size:1.42rem;line-height:1.68;font-weight:400;}',
      '.ae-sq-hero p{margin:0;font-size:0.83rem;color:rgba(255,248,232,0.9);line-height:1.44;}',
      '.ae-sq-hero p.ae-ur{font-size:1.02rem;line-height:1.85;}',
      '.ae-sq-guard{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(217,119,6,0.11);border:1.5px solid rgba(217,119,6,0.42);border-inline-start:4px solid #d97706;margin-bottom:10px;color:var(--text,#1c1914);}',
      '[data-theme="dark-luxury"] .ae-sq-guard{background:rgba(245,158,11,0.16);border-color:rgba(251,191,36,0.4);}',
      '.ae-sq-card{background:var(--surface,#fffdf8);border:1px solid var(--border,rgba(112,73,4,0.22));border-radius:16px;padding:13px 14px;margin-bottom:10px;box-shadow:var(--shadow-sm,0 2px 8px rgba(48,32,6,0.06));}',
      '.ae-sq-chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px;}',
      '.ae-sq-faq-chips::-webkit-scrollbar{display:none;}',
      '.ae-sq-chip{flex:0 0 auto;min-height:34px;padding:5px 11px;border-radius:999px;border:1px solid var(--border);background:var(--surface-alt,#f3ecdc);color:var(--text);font-size:0.79rem;font-weight:600;line-height:1.25;white-space:nowrap;cursor:pointer;}',
      '.ae-sq-chip.ae-ur{font-size:0.94rem;line-height:1.5;font-weight:400;padding:3px 11px;}',
      '.ae-sq-chip.active{background:var(--accent-emerald,#0c4a38);color:#fff;border-color:var(--accent-emerald,#0c4a38);}',
      '[data-theme="dark-luxury"] .ae-sq-chip.active{background:#e5b863;color:#071012;border-color:#e5b863;}',
      '.ae-sq-faq-item{background:var(--surface,#fffdf8);border:1px solid var(--border);border-radius:15px;margin-bottom:9px;overflow:hidden;box-shadow:var(--shadow-sm);}',
      '.ae-sq-faq-item summary{list-style:none;cursor:pointer;padding:12px 14px;font-weight:700;font-size:0.92rem;color:var(--text);display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:46px;}',
      '.ae-sq-faq-item summary::-webkit-details-marker{display:none;}',
      '.ae-sq-faq-item summary.ae-ur{font-size:1.14rem;line-height:1.78;font-weight:400;}',
      '.ae-sq-faq-toggle{color:var(--accent);font-weight:800;font-size:1.1rem;flex:0 0 auto;line-height:1;}',
      '.ae-sq-faq-toggle::after{content:"+";}',
      'details.ae-sq-faq-item[open] .ae-sq-faq-toggle::after{content:"\\2212";}',
      '.ae-sq-faq-body{padding:0 14px 13px;border-top:1px solid var(--border);padding-top:10px;font-size:0.89rem;color:var(--text);line-height:1.62;}',
      '.ae-sq-faq-body.ae-ur{font-size:1.12rem;line-height:2.05;}',
      '.ae-sq-deflect{background:var(--emerald-soft,rgba(12,74,56,0.09));border:1px solid var(--accent-emerald,#0c4a38);border-radius:14px;padding:11px 12px;margin:9px 0 10px;}',
      '.ae-fam-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:nowrap;padding:7px 10px;border-radius:13px;background:var(--surface,#fffdf8);border:1.5px solid var(--accent,#704904);margin-bottom:8px;box-shadow:var(--shadow-sm);}',
      '.ae-fam-pill{display:inline-flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;}',
      '.ae-fam-avatar{width:29px;height:29px;border-radius:50%;background:var(--accent-emerald,#0c4a38);color:#fce3a0;font-weight:800;font-size:0.78rem;display:inline-flex;align-items:center;justify-content:center;flex:0 0 29px;}',
      '.ae-fam-meta{min-width:0;overflow:hidden;}',
      '.ae-fam-lbl{font-size:0.66rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.03em;line-height:1.15;}',
      '.ae-fam-lbl.ae-ur{font-size:0.8rem;font-weight:400;text-transform:none;letter-spacing:0;}',
      '.ae-fam-name{font-weight:700;font-size:0.86rem;color:var(--text);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.ae-fam-name.ae-ur{font-size:0.98rem;font-weight:400;line-height:1.45;}',
      '.ae-fam-actions{display:inline-flex;align-items:center;gap:5px;flex-wrap:nowrap;flex:0 0 auto;}',
      '.ae-sq-btn{min-height:44px;padding:8px 14px;border-radius:13px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text);font-size:0.87rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;}',
      '.ae-sq-btn-primary{background:var(--accent-emerald,#0c4a38);color:#fff;border-color:var(--accent-emerald,#0c4a38);}',
      '.ae-sq-btn-gold{background:var(--accent,#704904);color:#fff;border-color:var(--accent,#704904);}',
      '.ae-sq-btn-sm{min-height:32px;padding:4px 10px;font-size:0.76rem;border-radius:9px;white-space:nowrap;}',
      '.ae-sq-input,.ae-sq-textarea{width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text);font-size:0.92rem;font-family:inherit;box-sizing:border-box;}',
      '.ae-sq-textarea{min-height:92px;resize:vertical;line-height:1.5;}',
      '@media (max-width:600px){',
      '  .ae-sq-hero{padding:11px 13px;margin-bottom:8px;border-radius:15px;}',
      '  .ae-sq-hero h1{font-size:1.05rem;margin-bottom:2px;}',
      '  .ae-sq-hero h1.ae-ur{font-size:1.28rem;line-height:1.55;}',
      '  .ae-sq-hero p{font-size:0.77rem;line-height:1.36;}',
      '  .ae-sq-hero p.ae-ur{font-size:0.92rem;line-height:1.65;}',
      '  .ae-sq-guard{padding:8px 10px;gap:8px;margin-bottom:8px;border-radius:12px;}',
      '  .ae-sq-card{padding:11px 12px;margin-bottom:9px;border-radius:14px;}',
      '  .ae-sq-faq-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding-bottom:4px;margin:6px -2px 9px;padding-inline:2px;}',
      '  .ae-sq-chip{min-height:32px;padding:4px 10px;font-size:0.77rem;}',
      '  .ae-sq-textarea{min-height:84px;}',
      '  .ae-sq-faq-item summary{padding:11px 12px;min-height:42px;font-size:0.89rem;}',
      '}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'ae-sulooq-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function getActiveMemberMeta() {
    if (AE.Family && typeof AE.Family.getActiveMember === 'function') {
      return AE.Family.getActiveMember();
    }
    var nm = (AE.state && AE.state.profile && AE.state.profile.name) || '';
    return {
      id: 'self',
      name: nm || t('Primary Saaliq', 'بنیادی سالک'),
      relation: 'self',
      sabaq: (AE.state && AE.state.mamulat && AE.state.mamulat.muraqabaLatifa) || 'qalb'
    };
  }

  function renderMemberSwitcherBar(opts) {
    injectSulooqStyles();
    if (!AE.Family || typeof AE.Family.listMembers !== 'function') return '';
    var members = AE.Family.listMembers();
    var active = AE.Family.getActiveMember();
    var relLabel = AE.Family.getRelationLabel(active.relation);
    var initial = (active.name || 'S').trim().charAt(0).toUpperCase() || 'S';
    var showManage = !(opts && opts.hideManage);
    return (
      '<div class="ae-fam-bar" data-ae-fam-bar="1">' +
        '<div class="ae-fam-pill">' +
          '<span class="ae-fam-avatar" aria-hidden="true">' + esc(initial) + '</span>' +
          '<div class="ae-fam-meta">' +
            '<div class="ae-fam-lbl' + urCls() + '">' +
              esc(t('Active Profile', 'موجودہ پروفائل')) + (members.length > 1 ? (' (' + members.length + ')') : '') +
            '</div>' +
            '<div class="ae-fam-name' + urCls() + '">' +
              esc(active.name || t('Primary Saaliq', 'بنیادی سالک')) +
              ' <span style="font-size:0.75rem;font-weight:600;color:var(--accent);">· ' + esc(relLabel) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ae-fam-actions">' +
          (members.length > 1
            ? '<button type="button" class="ae-sq-btn ae-sq-btn-sm ae-sq-btn-primary' + urCls() + '" data-ae-open-fam-picker="1">' +
                esc(t('Switch Member', 'فرد بدلیں')) +
              '</button>'
            : '') +
          (showManage
            ? '<button type="button" class="ae-sq-btn ae-sq-btn-sm' + urCls() + '" data-ae-manage-fam="1">' +
                esc(members.length > 1 ? t('Family', 'خاندان') : t('+ Add Family Member', '+ فرد شامل کریں')) +
              '</button>'
            : '') +
        '</div>' +
      '</div>'
    );
  }

  function bindMemberSwitcherBar(root, onSwitched) {
    if (!root || !AE.Family) return;
    var swBtn = root.querySelector('[data-ae-open-fam-picker]');
    if (swBtn) {
      swBtn.addEventListener('click', function () {
        AE.Family.openQuickSwitchSheet(function () {
          if (typeof onSwitched === 'function') onSwitched();
          else AE.rerender(true);
        });
      });
    }
    var mgBtn = root.querySelector('[data-ae-manage-fam]');
    if (mgBtn) {
      mgBtn.addEventListener('click', function () {
        AE.navigate('profile', { focusFamily: true });
      });
    }
  }

  function findDeflectionMatches(topicId, text) {
    var q = String(text || '').trim().toLowerCase();
    var words = q.split(/\s+/).filter(function (w) { return w.length >= 3; });
    var scored = [];
    for (var i = 0; i < SAALIK_FAQS.length; i++) {
      var item = SAALIK_FAQS[i];
      var score = 0;
      if (topicId && item.cat === topicId) score += 2;
      if (words.length) {
        var hay = (item.qEn + ' ' + item.qUr + ' ' + item.aEn + ' ' + item.kw).toLowerCase();
        for (var j = 0; j < words.length; j++) {
          if (hay.indexOf(words[j]) !== -1) score += 3;
        }
      }
      if (score > 0) scored.push({ item: item, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, 3).map(function (x) { return x.item; });
  }

  function ensureQuestionsArray() {
    if (!AE.state.mamulat || typeof AE.state.mamulat !== 'object') AE.state.mamulat = {};
    if (!Array.isArray(AE.state.mamulat.sulooqQuestions)) {
      AE.state.mamulat.sulooqQuestions = [];
    }
    return AE.state.mamulat.sulooqQuestions;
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

    var selectedTopic = (params && params.topic) || 'muraqaba';
    var draftText = '';

    function paint() {
      var active = getActiveMemberMeta();
      var primary = (AE.Family && typeof AE.Family.getPrimaryMember === 'function') ? AE.Family.getPrimaryMember() : active;
      var relLabel = (AE.Family && typeof AE.Family.getRelationLabel === 'function') ? AE.Family.getRelationLabel(active.relation) : t('Self', 'خود');
      var curSabaq = (AE.state.mamulat && AE.state.mamulat.muraqabaLatifa) || 'qalb';
      var savedQs = ensureQuestionsArray();
      var matches = findDeflectionMatches(selectedTopic, draftText);

      root.innerHTML =
        '<div class="ae-sq-wrap">' +
          renderMemberSwitcherBar() +
          '<section class="ae-sq-hero">' +
            '<h1 class="' + urCls().trim() + '">' + esc(t('Ask a Question (Sulooq Only)', 'سوال پوچھیں (صرف سلوک و اصلاح)')) + '</h1>' +
            '<p class="' + urCls().trim() + '">' + esc(t(
              'Ask practical how-to doubts regarding Muraqaba, Lataif, Ma\'mulat, Pas-e-Anfas, and spiritual Tarbiyah.',
              'مراقبہ، لطائف، معمولات، پاسِ انفاس اور روحانی تربیت سے متعلق اپنے سوالات یہاں تحریر کریں۔'
            )) + '</p>' +
          '</section>' +

          '<aside class="ae-sq-guard" role="note">' +
            '<div style="font-size:1.25rem;line-height:1;">!</div>' +
            '<div style="min-width:0;flex:1;">' +
              '<div style="font-weight:800;font-size:0.86rem;margin-bottom:3px;" class="' + urCls().trim() + '">' +
                esc(t('Strictly for Sulooq & Ma\'mulat Questions Only', 'صرف سلوک اور معمولات کے سوالات کے لیے')) +
              '</div>' +
              '<div style="font-size:0.83rem;line-height:1.52;color:var(--text-muted);" class="' + urCls().trim() + '">' +
                esc(t(
                  'Please do not send general Fiqh/Fatwa questions (Talaq, inheritance, business rulings) or app bug reports here. Use Saalik FAQs below for common how-tos, or Report Issue in the menu for app bugs.',
                  'براہِ کرم یہاں عمومی فقہی فتاویٰ (طلاق، وراثت، کاروباری مسائل) یا ایپ کی تکنیکی شکایات نہ بھیجیں۔ عام سوالات کے لیے نیچے سالکین کے سوالات (FAQs) دیکھیں۔'
                )) +
              '</div>' +
            '</div>' +
          '</aside>' +

          '<section class="ae-sq-card">' +
            '<div style="font-weight:700;font-size:0.9rem;margin-bottom:4px;" class="' + urCls().trim() + '">' +
              esc(t('1. Select Sulooq Topic', '1۔ سلوک کا موضوع منتخب کریں')) +
            '</div>' +
            '<div class="ae-sq-chips">' +
              ASK_TOPICS.map(function (tp) {
                return '<button type="button" class="ae-sq-chip' + (tp.id === selectedTopic ? ' active' : '') + urCls() + '" data-sq-topic="' + tp.id + '">' +
                  esc(t(tp.en, tp.ur)) +
                '</button>';
              }).join('') +
            '</div>' +

            '<div style="font-weight:700;font-size:0.9rem;margin-bottom:6px;" class="' + urCls().trim() + '">' +
              esc(t('2. Write Your Sulooq Question (Keep Brief & Clear)', '2۔ اپنا سلوک سے متعلق سوال مختصر اور واضح لکھیں')) +
            '</div>' +
            '<textarea id="ae-sq-input" class="ae-sq-textarea" maxlength="800" placeholder="' + esc(t(
              'Example: During Muraqaba on Latifah-e-Qalb, worldly thoughts keep interrupting. How should I handle this?',
              'مثال: لطیفۂ قلب پر مراقبہ کے دوران دنیاوی خیالات آتے رہتے ہیں، اس میں کیا طریقہ اختیار کروں؟'
            )) + '">' + esc(draftText) + '</textarea>' +

            '<div id="ae-sq-deflect-slot">' + buildDeflectHtml(matches) + '</div>' +

            '<div style="font-size:0.78rem;color:var(--text-muted);margin:8px 0 12px;" class="' + urCls().trim() + '">' +
              esc(t(
                'Asking as: ' + active.name + ' (' + relLabel + ') · Current Sabaq: ' + curSabaq.toUpperCase() + (active.id !== 'self' ? (' · Via ' + primary.name) : ''),
                'سائل: ' + active.name + ' (' + relLabel + ') · موجودہ سبق: ' + curSabaq.toUpperCase()
              )) +
            '</div>' +

            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<button type="button" class="ae-sq-btn ae-sq-btn-primary' + urCls() + '" id="ae-sq-send-wa" style="flex:1 1 200px;">' +
                esc(t('Save & Share via WhatsApp (Rabta)', 'محفوظ کریں اور واٹس ایپ پر بھیجیں')) +
              '</button>' +
              '<button type="button" class="ae-sq-btn ae-sq-btn-gold' + urCls() + '" id="ae-sq-copy">' +
                esc(t('Save & Copy', 'محفوظ اور کاپی')) +
              '</button>' +
              '<button type="button" class="ae-sq-btn' + urCls() + '" id="ae-sq-open-faqs">' +
                esc(t('Browse All Saalik FAQs', 'تمام سالک سوالات دیکھیں')) +
              '</button>' +
            '</div>' +
          '</section>' +

          (savedQs.length
            ? '<section class="ae-sq-card">' +
                '<div style="font-weight:700;font-size:0.94rem;margin-bottom:8px;" class="' + urCls().trim() + '">' +
                  esc(t('My Saved Sulooq Questions (' + savedQs.length + ')', 'میرے محفوظ کردہ سلوک سوالات (' + savedQs.length + ')')) +
                '</div>' +
                savedQs.slice(0, 15).map(function (q) {
                  return '<div style="padding:10px 12px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);margin-bottom:8px;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:0.75rem;color:var(--text-muted);margin-bottom:4px;">' +
                      '<span>' + esc(q.date + ' · ' + q.topicLabel + ' · ' + q.memberName) + '</span>' +
                      '<button type="button" data-sq-del="' + esc(q.id) + '" style="border:none;background:transparent;color:var(--danger,#9f1239);font-weight:700;cursor:pointer;">' + esc(t('Delete', 'حذف')) + '</button>' +
                    '</div>' +
                    '<div style="font-size:0.9rem;white-space:pre-wrap;line-height:1.5;">' + esc(q.text) + '</div>' +
                  '</div>';
                }).join('') +
              '</section>'
            : '') +
        '</div>';

      bindMemberSwitcherBar(root, paint);

      root.querySelectorAll('[data-sq-topic]').forEach(function (b) {
        b.addEventListener('click', function () {
          selectedTopic = b.getAttribute('data-sq-topic') || 'muraqaba';
          paint();
        });
      });

      var ta = root.querySelector('#ae-sq-input');
      var defSlot = root.querySelector('#ae-sq-deflect-slot');
      if (ta) {
        ta.addEventListener('input', function () {
          draftText = ta.value;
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
          id: 'sq_' + Date.now(),
          date: typeof AE.todayIso === 'function' ? AE.todayIso() : new Date().toISOString().slice(0, 10),
          topic: selectedTopic,
          topicLabel: t(tpObj.en, tpObj.ur),
          memberId: active.id,
          memberName: active.name,
          relation: relLabel,
          sabaq: curSabaq,
          text: txt
        };
        var arr = ensureQuestionsArray();
        arr.unshift(rec);
        if (arr.length > 100) arr.length = 100;
        AE.save();
        draftText = '';

        var lines = [
          'Assalamu Alaikum Hazrat DB - Sulooq Question',
          'Profile: ' + active.name + ' (' + relLabel + ')' + (active.id !== 'self' ? (' | Via: ' + primary.name) : ''),
          'Current Sabaq: ' + curSabaq.toUpperCase(),
          'Topic: ' + tpObj.en,
          'Question:',
          txt
        ];
        return lines.join('\n');
      }

      var waBtn = root.querySelector('#ae-sq-send-wa');
      if (waBtn) {
        waBtn.addEventListener('click', function () {
          var formatted = saveAndFormatQuestion();
          if (!formatted) return;
          paint();
          var waUrl = 'https://wa.me/?text=' + encodeURIComponent(formatted);
          try {
            global.open(waUrl, '_blank', 'noopener');
          } catch (_) {
            if (typeof AE.copyText === 'function') AE.copyText(formatted, 'Sulooq Question');
          }
          AE.toast(t('Question saved and ready to send via WhatsApp.', 'سوال محفوظ ہو گیا اور واٹس ایپ کے لیے تیار ہے۔'));
        });
      }

      var cpBtn = root.querySelector('#ae-sq-copy');
      if (cpBtn) {
        cpBtn.addEventListener('click', function () {
          var formatted = saveAndFormatQuestion();
          if (!formatted) return;
          if (typeof AE.copyText === 'function') {
            AE.copyText(formatted, t('Sulooq Question', 'سلوک سوال'));
          }
          paint();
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
          AE.state.mamulat.sulooqQuestions = arr.filter(function (x) { return x.id !== id; });
          AE.save();
          paint();
        });
      });
    }

    function buildDeflectHtml(matches) {
      if (!matches || !matches.length) return '';
      return '<div class="ae-sq-deflect">' +
        '<div style="font-size:0.78rem;font-weight:800;color:var(--accent-emerald,#0c4a38);margin-bottom:6px;" class="' + urCls().trim() + '">' +
          esc(t('Quick Check - Related Saalik FAQs:', 'فوری رہنمائی - متعلقہ عام سوالات:')) +
        '</div>' +
        matches.map(function (m) {
          return '<details style="margin-bottom:6px;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:7px 10px;">' +
            '<summary style="cursor:pointer;font-weight:700;font-size:0.84rem;" class="' + urCls().trim() + '">' + esc(t(m.qEn, m.qUr)) + '</summary>' +
            '<div style="margin-top:6px;font-size:0.83rem;line-height:1.55;color:var(--text-muted);" class="' + urCls().trim() + '">' + esc(t(m.aEn, m.aUr)) + '</div>' +
          '</details>';
        }).join('') +
      '</div>';
    }

    paint();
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

    function paint() {
      var q = searchQ.trim().toLowerCase();
      var list = SAALIK_FAQS.filter(function (f) {
        if (activeCat !== 'all' && f.cat !== activeCat) return false;
        if (!q) return true;
        return (f.qEn + ' ' + f.qUr + ' ' + f.aEn + ' ' + f.aUr + ' ' + f.kw).toLowerCase().indexOf(q) !== -1;
      });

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
            '<input id="ae-sfaq-search" type="search" class="ae-sq-input" value="' + esc(searchQ) + '" placeholder="' + esc(t(
              'Search FAQs (e.g. Pas-e-Anfas, chair, family)',
              'سوالات تلاش کریں (مثلاً پاسِ انفاس، کرسی، خاندان)'
            )) + '">' +
          '</div>' +

          '<div class="ae-sq-chips ae-sq-faq-chips">' +
            SULOOQ_CATS.map(function (c) {
              return '<button type="button" class="ae-sq-chip' + (c.id === activeCat ? ' active' : '') + urCls() + '" data-sfaq-cat="' + c.id + '">' +
                esc(t(c.en, c.ur)) +
              '</button>';
            }).join('') +
          '</div>' +

          '<div id="ae-sfaq-list">' + buildFaqListHtml(list) + '</div>' +

          '<section class="ae-sq-card" style="text-align:center;">' +
            '<div style="font-weight:700;font-size:0.95rem;margin-bottom:6px;" class="' + urCls().trim() + '">' +
              esc(t('Still have a personal Sulooq doubt?', 'کیا آپ کا سلوک سے متعلق کوئی اور سوال ہے؟')) +
            '</div>' +
            '<button type="button" class="ae-sq-btn ae-sq-btn-primary' + urCls() + '" id="ae-sfaq-goto-ask">' +
              esc(t('Ask a Question (Sulooq Only)', 'سلوک کا سوال پوچھیں')) +
            '</button>' +
          '</section>' +
        '</div>';

      root.querySelectorAll('[data-sfaq-cat]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeCat = b.getAttribute('data-sfaq-cat') || 'all';
          paint();
        });
      });

      var sInp = root.querySelector('#ae-sfaq-search');
      var listEl = root.querySelector('#ae-sfaq-list');
      if (sInp && listEl) {
        sInp.addEventListener('input', function () {
          searchQ = sInp.value;
          var qq = searchQ.trim().toLowerCase();
          var filtered = SAALIK_FAQS.filter(function (f) {
            if (activeCat !== 'all' && f.cat !== activeCat) return false;
            if (!qq) return true;
            return (f.qEn + ' ' + f.qUr + ' ' + f.aEn + ' ' + f.aUr + ' ' + f.kw).toLowerCase().indexOf(qq) !== -1;
          });
          listEl.innerHTML = buildFaqListHtml(filtered);
        });
      }

      var askBtn = root.querySelector('#ae-sfaq-goto-ask');
      if (askBtn) {
        askBtn.addEventListener('click', function () {
          AE.navigate('sulooq-ask');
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
