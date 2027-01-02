/*!
 * Al-Ehsan - Rahmat Group Official Announcements Seed & Payment Channel Config
 * Strictly 7-day (1-week) auto-expiry policy.
 * Includes an intentionally expired test item (daysAgo: 9) to prove filtering.
 */
(function (global) {
  'use strict';

  var SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

  global.AE_ANNOUNCEMENTS_TTL_MS = SEVEN_DAYS_MS;

  // Supported TTL options (in days; 0 = until manually removed) for 'important' announcements
  global.AE_ANNOUNCEMENTS_IMPORTANT_TTL_OPTIONS = [7, 14, 30, 0];

  // Clean example/template structure compatible with the 'important' category
  // (Kept outside AE_ANNOUNCEMENTS_SEED so seed counts remain 3 active + 1 expired.)
  global.AE_ANNOUNCEMENTS_IMPORTANT_EXAMPLE = {
    id: 'ann-important-template',
    category: 'important',
    pinned: true,
    ttlDays: 14,
    noExpiry: false,
    arabicOpening: 'إِنَّا لِلّٰهِ وَإِنَّاۤ إِلَيْهِ رَاجِعُوْنَ',
    titleEn: 'Urgent Dua / Notice (Important Template)',
    titleUr: 'ہنگامی دعا / اہم اطلاع (نمونہ)',
    bodyEn: 'Use the Important / Critical category for urgent death announcements, collective Dua requests, or Do Not Disturb notices from the Khanqah.',
    bodyUr: 'اہم و ہنگامی زمرہ وفات کی اطلاع، خصوصی دعا کی درخواست یا خانقاہ کی جانب سے عدمِ مداخلت کے اعلانات کے لیے استعمال کریں۔',
    senderEn: 'Khanqah Office',
    senderUr: 'دفترِ خانقاہ',
    sourceLabelEn: 'Critical Notice · Admin',
    sourceLabelUr: 'ہنگامی اعلان · انتظامیہ',
    paymentEnabled: false
  };

  // Configurable Online Contribution Channel Settings
  global.AE_RG_PAYMENT_CONFIG = {
    orgNameEn: 'Khanqah Darul Ehsan Official',
    orgNameUr: 'خانقاہ دارالاحسان آفیشل',
    khankahNameEn: 'Khanqah Darul Ehsan & Madrasa Trust',
    khankahNameUr: 'خانقاہ دارالاحسان و مدرسہ ٹرسٹ',
    upiId: 'rahmatgroup@upi',
    upiPayeeName: 'Khanqah Darul Ehsan',
    upiConfigurableNoteEn: 'Official UPI ID',
    upiConfigurableNoteUr: 'آفیشل یو پی آئی',
    bankName: 'Khanqah Darul Ehsan Welfare & Treasury',
    accountName: 'Khanqah Darul Ehsan',
    accountNumber: 'RG-TRUST-0048-9210',
    ifscOrBsb: 'RGIF0001086 / PayID: donations@rahmatgroup.org',
    bankConfigurableNoteEn: 'Bank / PayID Details',
    bankConfigurableNoteUr: 'بینک / پے آئی ڈی تفصیلات',
    receiptPrefix: 'AE',
    supportEmail: 'receipts@al-ehsan.org',
    gatewayLabelEn: 'Online Payment',
    gatewayLabelUr: 'آن لائن ادائیگی'
  };

  // Verified local notices anchored via daysAgo (strictly 7-day auto-expiry).
  // Note: Demo placeholder Madrasa Taleem-ul-Quran seed and misleading WhatsApp labels removed.
  global.AE_ANNOUNCEMENTS_SEED = [
    {
      id: 'ann-majlis-weekly',
      daysAgo: 0.4,
      category: 'majlis',
      pinned: true,
      arabicOpening: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',
      titleEn: 'Weekly Islahi Majlis & Muraqabah Gathering',
      titleUr: 'ہفتہ وار اصلاحی مجلس اور حلقۂ مراقبہ',
      bodyEn: 'The weekly Islahi Majlis, Zikr-e-Qalbi, and Muraqabah will be held this Thursday after Maghrib, InshaAllah. All brothers and families joining from home are encouraged to sit with Wudu, keep a notebook for Mamulat points, and participate in the collective Dua.',
      bodyUr: 'ان شاء اللہ اس جمعرات بعد نمازِ مغرب ہفتہ وار اصلاحی مجلس، ذکرِ قلبی اور حلقۂ مراقبہ منعقد ہوگا۔ گھر سے شریک ہونے والے احباب اور مستورات باوضو ہو کر شریک ہوں، معمولات کے نکات نوٹ فرمائیں اور اجتماعی دعا میں شرکت کریں۔',
      senderEn: 'Khanqah Office',
      senderUr: 'دفترِ خانقاہ',
      sourceLabelEn: 'Official Notice · Admin',
      sourceLabelUr: 'دفتری اعلان · انتظامیہ',
      paymentEnabled: false
    },
    {
      id: 'ann-khankah-langar',
      daysAgo: 1.2,
      category: 'khankah',
      pinned: true,
      arabicOpening: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      titleEn: 'Khanqah Darul Ehsan Monthly Maintenance & Langar Contribution',
      titleUr: 'خانقاہ دارالاحسان ماہانہ اخراجات اور لنگر میں شرکت',
      bodyEn: 'Alhamdulillah, guests, seekers, and attendees of the weekly Majalis are served daily meals and hospitality at Khanqah Darul Ehsan. Ahbab wishing to contribute toward monthly Khanqah utilities, upkeep, and Langar (Ahdiya or Sadaqa) may contribute directly below and receive an instant digital receipt.',
      bodyUr: 'الحمد للہ خانقاہ دارالاحسان میں مہمانوں، سالکین اور مجالس میں شریک ہونے والے احباب کے لیے روزانہ لنگر اور مہمان نوازی کا سلسلہ جاری ہے۔ جو احباب خانقاہ کے ماہانہ اخراجات اور لنگر میں اہدیہ یا صدقہ کے ذریعے شرکت فرمانا چاہیں، وہ نیچے دیے گئے مستند آن لائن چینل سے براہِ راست ادائیگی کر کے فوری ڈیجیٹل رسید حاصل کر سکتے ہیں۔',
      senderEn: 'Khanqah Intizamia',
      senderUr: 'انتظامیہ خانقاہ',
      sourceLabelEn: 'Official Notice · Admin',
      sourceLabelUr: 'دفتری اعلان · انتظامیہ',
      paymentEnabled: true,
      paymentFund: 'khankah',
      defaultCurrency: 'INR',
      suggestedAmounts: [100, 500, 1000, 2500]
    },
    {
      id: 'ann-safar-timing',
      daysAgo: 4.1,
      category: 'safar',
      pinned: false,
      arabicOpening: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',
      titleEn: 'Hazrat DB Safar & Online Majlis Timing Update',
      titleUr: 'حضرت دامت برکاتہم کا اصلاحی سفر اور آن لائن مجلس کے اوقات',
      bodyEn: 'During Hazrat DB\'s blessed Islahi Safar this week, the evening live Bayan and Dua will begin 15 minutes after Isha (local Masjid time, approx. 9:00 PM IST). Please open the Bayanaat section in Al-Ehsan to watch live or listen to the recorded Majlis afterward. Kindly remember Hazrat DB and the Ummah in your Tahajjud Duas.',
      bodyUr: 'اس ہفتے حضرت دامت برکاتہم کے مبارک اصلاحی سفر کے دوران شام کا براہِ راست بیان اور دعا نمازِ عشاء کے پندرہ منٹ بعد (تقریباً رات 9 بجے) شروع ہوں گے۔ براہِ کرم الاحسان ایپ کے بیانات سیکشن سے براہِ راست شرکت فرمائیں اور حضرت دامت برکاتہم و امتِ مسلمہ کو تہجد کی دعاؤں میں یاد رکھیں۔',
      senderEn: 'Safar Desk',
      senderUr: 'شعبۂ سفر',
      sourceLabelEn: 'Official Notice · Admin',
      sourceLabelUr: 'دفتری اعلان · انتظامیہ',
      paymentEnabled: false
    },
    {
      id: 'ann-expired-test',
      daysAgo: 9,
      category: 'safar',
      pinned: false,
      arabicOpening: '',
      titleEn: 'Archived Notice (9 Days Old - Auto-Expired Verification Item)',
      titleUr: 'پرانا اعلان (9 دن پرانا - خودکار اخراج ٹیسٹ)',
      bodyEn: 'This 9-day-old announcement exists solely to verify that the strict 7-day auto-expiry filter removes expired notices on both frontend and backend.',
      bodyUr: 'یہ نو دن پرانا اعلان صرف اس بات کی تصدیق کے لیے رکھا گیا ہے کہ سات دن سے پرانے اعلانات خود بخود ہٹا دیے جاتے ہیں۔',
      senderEn: 'Announcements System',
      senderUr: 'اعلانات سسٹم',
      sourceLabelEn: 'Official Notice · Admin',
      sourceLabelUr: 'دفتری اعلان · انتظامیہ',
      paymentEnabled: false
    }
  ];
})(window);
