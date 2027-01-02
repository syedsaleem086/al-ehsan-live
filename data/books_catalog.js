/*!
 * Al-Ehsan - Hazrath Maulana Peer Zulfiqar Ahmad Naqshbandi (DB) Books Catalog
 * Exposes: window.AE_BOOKS_CATALOG
 * Launching with 4 Published Books + 3 Staged Ready-to-Publish Books (Admin can
 * publish, add more books, attach PDF/read URLs, and control Most Popular order).
 */
(function (global) {
  'use strict';

  var AUTHOR_EN = 'Hazrath Maulana Peer Zulfiqar Ahmad Naqshbandi (DB)';
  var AUTHOR_UR = 'حضرت مولانا پیر ذوالفقار احمد نقشبندی دامت برکاتہم';

  var BOOKS = [
    // =========================================================================
    // 1. LAUNCHED BOOK #1 (Published · Default Most Popular #1)
    // =========================================================================
    {
      id: 'ishq-e-ilahi',
      titleEn: 'Ishq-e-Ilahi (Love for Allah)',
      titleUr: 'عشقِ الٰہی',
      subtitleEn: 'Awakening True Divine Love Through Qur\'an, Sunnah & Zikr',
      subtitleUr: 'قرآن، سنت اور ذکر کی روشنی میں محبتِ الٰہی کا حصول',
      authorEn: AUTHOR_EN,
      authorUr: AUTHOR_UR,
      category: 'tasawwuf',
      languages: ['en', 'ur'],
      status: 'published',
      isPopular: true,
      popularOrder: 1,
      popularTagEn: 'Most Popular',
      popularTagUr: 'مقبول ترین',
      sortOrder: 1,
      pagesApprox: 248,
      readMins: 35,
      coverStyle: 'emerald-gold',
      coverTitleAr: 'عِشْقِ اِلٰہِیْ',
      summaryEn: 'A celebrated foundational treatise exploring how a believer cultivates deep, sincere love for Allah Most High through obedience, heartfelt Zikr, repentance, and detachment from heedlessness.',
      summaryUr: 'محبتِ الٰہی پر حضرت دامت برکاتہم کی شہرۂ آفاق تصنیف، جس میں قرآن و سنت اور اسلاف کے واقعات کی روشنی میں دل میں اللہ تعالیٰ کی سچی محبت پیدا کرنے کے عملی طریقے بیان کیے گئے ہیں۔',
      colophonEn: 'Read peacefully in White or Sepia paper mode, switch between English, Urdu, or stacked Bilingual reading, and bookmark chapters for daily contemplation.',
      colophonUr: 'اس کتاب کو سفید یا سیپیا صفحے پر سکون کے ساتھ مطالعہ کریں، اردو، انگریزی یا دو لسانی انداز منتخب کریں اور اہم ابواب پر نشانی محفوظ کریں۔',
      keyTakeawaysEn: [
        'True love for Allah manifests through joyful obedience to the Sunnah, not mere claims.',
        'Constant Zikr polishes the mirror of the heart until heedlessness fades away.',
        'Gratitude in blessings and patience in trials are the twin wings of the lover of Allah.',
        'Keeping the company of the righteous kindles longing for the Hereafter.'
      ],
      keyTakeawaysUr: [
        'محبتِ الٰہی کی سچی علامت اتباعِ سنت اور احکامِ شریعت کی خوش دلی سے پابندی ہے۔',
        'کثرتِ ذکر دل کے آئینے کو صاف کرتی ہے اور غفلت کے پردے دور کرتی ہے۔',
        'نعمت پر شکر اور آزمائش پر صبر محبتِ الٰہی کے دو مضبوط بازو ہیں۔',
        'اہلِ اللہ کی صحبت دل میں آخرت کی تڑپ اور اللہ کا قرب پیدا کرتی ہے۔'
      ],
      pdfUrlEn: '',
      pdfUrlUr: '',
      externalUrl: 'https://www.tasawwuf.co/',
      chapters: [
        {
          id: 'ch-1',
          num: 1,
          titleEn: 'The Reality & Rank of Divine Love',
          titleUr: 'محبتِ الٰہی کی حقیقت اور مقام',
          summaryEn: 'Why love for Allah stands at the summit of every spiritual station in Islam.',
          summaryUr: 'اسلام میں محبتِ الٰہی تمام روحانی مقامات کی روح اور ایمان کا کمال کیوں ہے۔',
          quoteAr: 'وَالَّذِیْنَ اٰمَنُوْۤا اَشَدُّ حُبًّا لِّلّٰهِ',
          quoteRefEn: 'Surah Al-Baqarah 2:165 - "And those who believe are stronger in love for Allah."',
          quoteRefUr: 'سورۃ البقرہ ۲:۱۶۵ - اور جو لوگ ایمان لائے وہ اللہ سے سب سے زیادہ محبت رکھتے ہیں۔',
          bodyEn: [
            'The human heart was created as a sanctuary for the love and recognition (Ma\'rifah) of its Creator. When worldly attachments crowd the heart, restlessness and anxiety inevitably follow, regardless of outward wealth or status.',
            'Hazrath Maulana Peer Zulfiqar Ahmad Naqshbandi (DB) explains that Ishq-e-Ilahi is not an abstract emotion detached from daily life. Rather, it is a living force that transforms every prayer into an intimate conversation with the Beloved and turns lawful work into worship.',
            'When a servant genuinely tastes the sweetness of faith, avoiding sins becomes effortless and fulfilling the commands of Allah becomes the greatest joy of the heart.'
          ],
          bodyUr: [
            'انسان کا دل اپنے خالق کی معرفت اور محبت کا گھر بنایا گیا ہے۔ جب دل میں دنیاوی خواہشات اور غیر اللہ کی محبت بھر جاتی ہے تو ظاہری اسباب و دولت کے باوجود انسان کو حقیقی سکون نصیب نہیں ہوتا۔',
            'حضرت مولانا پیر ذوالفقار احمد نقشبندی دامت برکاتہم بیان فرماتے ہیں کہ عشقِ الٰہی محض خیالی جذبات کا نام نہیں بلکہ ایک زندہ قوت ہے جو ہر نماز کو مناجات اور ہر جائز عمل کو عبادت بنا دیتی ہے۔',
            'جب بندے کو ایمان کی حلاوت نصیب ہو جاتی ہے تو گناہوں سے بچنا آسان اور اللہ کے احکام پر عمل کرنا دل کا سب سے بڑا سرور بن جاتا ہے۔'
          ]
        },
        {
          id: 'ch-2',
          num: 2,
          titleEn: 'Pathways That Kindle Love in the Heart',
          titleUr: 'دل میں محبتِ الٰہی پیدا کرنے کے اسباب',
          summaryEn: 'Practical daily causes: pondering Allah\'s favors, Qur\'an recitation, Tahajjud, and Zikr.',
          summaryUr: 'نعمتوں پر غور، تلاوتِ قرآن، تہجد اور کثرتِ ذکر جیسے عملی اسباب۔',
          quoteAr: 'فَاذْكُرُوْنِيْۤ اَذْكُرْكُمْ وَاشْكُرُوْا لِيْ وَلَا تَكْفُرُوْنِ',
          quoteRefEn: 'Surah Al-Baqarah 2:152 - "So remember Me; I will remember you. And be grateful to Me."',
          quoteRefUr: 'سورۃ البقرہ ۲:۱۵۲ - پس تم مجھے یاد کرو میں تمہیں یاد کروں گا اور میرا شکر ادا کرو۔',
          bodyEn: [
            'The first doorway to loving Allah is reflecting daily upon His countless seen and unseen blessings: every breath, sight, guidance to Islam, and protection from harm. Hearts naturally incline toward the One who continually bestows kindness.',
            'The second doorway is reading the Noble Qur\'an with reverence and presence of heart, knowing that it is the direct Speech of the Beloved addressed to us. Even a brief portion recited calmly each morning nourishes the soul.',
            'The third doorway is quiet remembrance in solitude, especially in the peaceful moments before Fajr (Tahajjud) and during daily Naqshbandi Muraqabah, when the noise of the world settles and the heart whispers Allah\'s Name.'
          ],
          bodyUr: [
            'محبتِ الٰہی کا پہلا دروازہ اللہ کی بے شمار ظاہری و باطنی نعمتوں پر غور کرنا ہے۔ ہر سانس، آنکھوں کی بینائی، ایمان کی دولت اور ہر لمحہ حفاظت پر غور کرنے سے دل خود بخود محسنِ حقیقی کی طرف کھنچتا ہے۔',
            'دوسرا دروازہ قرآنِ کریم کی ادب اور توجہ کے ساتھ روزانہ تلاوت ہے، اس احساس کے ساتھ کہ یہ ہمارے محبوبِ حقیقی کا کلام ہے جو ہم سے مخاطب ہے۔',
            'تیسرا دروازہ تنہائی کا ذکر اور تہجد کی مناجات ہے، خصوصاً فجر سے پہلے کے پرسکون لمحات اور روزانہ مراقبہ جب دنیا کا شور تھم جاتا ہے اور دل اسمِ ذات کے ذکر میں مشغول ہوتا ہے۔'
          ]
        },
        {
          id: 'ch-3',
          num: 3,
          titleEn: 'Signs of a Heart Alive With Love',
          titleUr: 'محبتِ الٰہی سے زندہ دل کی علامات',
          summaryEn: 'How the Sahabah and Awliya recognized genuine love through humility, longing, and Sunnah.',
          summaryUr: 'صحابہ کرام اور اولیاء اللہ کے نزدیک سچی محبت کی پہچان: اتباعِ سنت، عاجزی اور شوقِ ملاقات۔',
          quoteAr: 'قُلْ اِنْ كُنْتُمْ تُحِبُّوْنَ اللّٰهَ فَاتَّبِعُوْنِيْ يُحْبِبْكُمُ اللّٰهُ',
          quoteRefEn: 'Surah Aal-e-Imran 3:31 - "Say: If you love Allah, then follow me; Allah will love you."',
          quoteRefUr: 'سورۃ آل عمران ۳:۳۱ - کہہ دیجیے اگر تم اللہ سے محبت رکھتے ہو تو میری پیروی کرو، اللہ تم سے محبت کرے گا۔',
          bodyEn: [
            'The Qur\'an establishes one unmistakable criterion for Divine love: following the blessed Sunnah of Prophet Muhammad (peace be upon him). Every Sunnah adopted with love becomes a bridge to Allah\'s pleasure.',
            'A lover of Allah guards the gaze, softens speech, forgives people easily, and feels deep remorse if even a small slip occurs. Such a heart prefers pleasing Allah over the praise or disapproval of creation.',
            'Another clear sign is loving the people of Allah, honoring scholars, serving the creation with compassion, and finding comfort in quiet gatherings of Zikr.'
          ],
          bodyUr: [
            'قرآنِ کریم نے محبتِ الٰہی کی سب سے واضح کسوٹی حضور اکرم صلی اللہ علیہ وسلم کی اتباعِ سنت کو قرار دیا ہے۔ محبت کے ساتھ اپنائی گئی ہر سنت اللہ کی رضا تک پہنچنے کا زینہ بن جاتی ہے۔',
            'اللہ سے محبت رکھنے والا بندہ اپنی نگاہ کی حفاظت کرتا ہے، گفتگو میں نرمی رکھتا ہے، لوگوں کو معاف کر دیتا ہے اور چھوٹی سی لغزش پر بھی فوراً توبہ کرتا ہے۔',
            'اس کی ایک روشن علامت اہلِ اللہ سے محبت، علماء کا ادب، مخلوقِ خدا کی خیر خواہی اور ذکر کی مجالس میں دلی سکون پانا ہے۔'
          ]
        },
        {
          id: 'ch-4',
          num: 4,
          titleEn: 'Preserving Divine Love in Modern Life',
          titleUr: 'جدید دور میں محبتِ الٰہی کی حفاظت',
          summaryEn: 'Protecting the heart from distractions, unlawful glances, and spiritual laziness.',
          summaryUr: 'موبائل، بدنظری اور غفلت کے ماحول میں دل کے نور کو باقی رکھنے کے عملی اصول۔',
          quoteAr: 'اَلَا بِذِكْرِ اللّٰهِ تَطْمَىِٕنُّ الْقُلُوْبُ',
          quoteRefEn: 'Surah Ar-Ra\'d 13:28 - "Verily, in the remembrance of Allah do hearts find tranquility."',
          quoteRefUr: 'سورۃ الرعد ۱۳:۲۸ - خبردار، اللہ کے ذکر ہی سے دلوں کو اطمینان نصیب ہوتا ہے۔',
          bodyEn: [
            'Just as a lamp requires protection from strong winds, the flame of Divine love needs daily protection in an age of constant screens and noise. Guarding one\'s eyes, ears, and tongue preserves spiritual clarity.',
            'Maintain five steady anchors every day: punctual congregational or timely Salah, daily Qur\'an Tilawat, morning and evening Azkar, a few quiet minutes of Muraqabah, and nightly self-accounting (Muhasabah) with sincere Istighfar.',
            'Never despair if your spiritual state fluctuates; return immediately to Allah with humility, for the door of His mercy and love remains open until the final breath.'
          ],
          bodyUr: [
            'جس طرح چراغ کو تیز ہوا سے بچانا ضروری ہوتا ہے، اسی طرح موجودہ دور کی مصروفیات اور اسکرینوں کے شور میں محبتِ الٰہی کے نور کی روزانہ حفاظت لازم ہے۔ نگاہ، کان اور زبان کی حفاظت دل کو روشن رکھتی ہے۔',
            'روزانہ پانچ معمولات کو مضبوطی سے تھام لیں: پابندی سے نماز، روزانہ تلاوتِ قرآن، صبح و شام کے اذکار، چند منٹ کا خاموش مراقبہ اور سونے سے پہلے محاسبہ و استغفار۔',
            'اگر کبھی روحانی کیفیت میں کمی محسوس ہو تو مایوس نہ ہوں بلکہ عاجزی کے ساتھ فوراً اللہ کی طرف رجوع کریں، کیونکہ اس کی رحمت کا دروازہ آخری سانس تک کھلا ہے۔'
          ]
        }
      ]
    },

    // =========================================================================
    // 2. LAUNCHED BOOK #2 (Published · Default Most Popular #2)
    // =========================================================================
    {
      id: 'ishq-e-rasool',
      titleEn: 'Ishq-e-Rasool (Love for the Prophet)',
      titleUr: 'عشقِ رسول ﷺ',
      subtitleEn: 'Devotion, Reverence & Living the Blessed Sunnah Every Day',
      subtitleUr: 'محبتِ نبوی ﷺ، ادب اور ہر لمحہ اتباعِ سنت کا عملی نمونہ',
      authorEn: AUTHOR_EN,
      authorUr: AUTHOR_UR,
      category: 'seerah',
      languages: ['en', 'ur'],
      status: 'published',
      isPopular: true,
      popularOrder: 2,
      popularTagEn: 'Most Popular',
      popularTagUr: 'مقبول ترین',
      sortOrder: 2,
      pagesApprox: 264,
      readMins: 38,
      coverStyle: 'royal-navy',
      coverTitleAr: 'عِشْقِ رَسُوْلْ ﷺ',
      summaryEn: 'An inspiring journey through the devotion of the Sahabah and pious elders toward Prophet Muhammad (peace be upon him), illuminating how abundant Durood and living the Sunnah perfect our Iman.',
      summaryUr: 'صحابہ کرام اور اکابر امت کے عشقِ رسول ﷺ کے ایمان افروز واقعات، کثرتِ درود شریف کی برکات اور روزمرہ زندگی میں سنتِ نبوی ﷺ کو زندہ کرنے کی دل نشین رہنمائی۔',
      colophonEn: 'Designed for calm daily study. Read in White or Sepia paper mode, increase text size comfortably, and bookmark passages to revisit with family.',
      colophonUr: 'پرسکون روزانہ مطالعے کے لیے ترتیب دی گئی۔ سفید یا سیپیا صفحہ منتخب کریں، خط کا سائز اپنی سہولت سے بڑھائیں اور پسندیدہ ابواب محفوظ کریں۔',
      keyTakeawaysEn: [
        'Perfection of faith requires loving the Messenger of Allah (peace be upon him) above all creation.',
        'Abundant Durood Sharif softens the heart, removes grief, and draws Prophetic closeness.',
        'Reverence (Adab) when hearing his blessed name and Hadith brings lasting barakah.',
        'Bringing Sunnah manners into home, speech, and worship turns routine life into devotion.'
      ],
      keyTakeawaysUr: [
        'کمالِ ایمان کے لیے ضروری ہے کہ حضور اکرم صلی اللہ علیہ وسلم کی محبت تمام مخلوق سے بڑھ کر ہو۔',
        'کثرتِ درود شریف دل کو نرم کرتی ہے، غم دور کرتی ہے اور قربِ نبوی کا ذریعہ بنتی ہے۔',
        'نامِ نامی اور حدیثِ پاک سن کر ادب بجا لانا دائمی برکت کا سبب ہے۔',
        'گھر، گفتگو اور عبادت میں سنت کے آداب لانے سے عام زندگی بھی عبادت بن جاتی ہے۔'
      ],
      pdfUrlEn: '',
      pdfUrlUr: '',
      externalUrl: 'https://www.tasawwuf.co/',
      chapters: [
        {
          id: 'ch-1',
          num: 1,
          titleEn: 'Love of the Prophet: The Foundation of Iman',
          titleUr: 'محبتِ رسول ﷺ: ایمان کی بنیاد',
          summaryEn: 'Understanding the prophetic standard of faith and the longing of the noble Companions.',
          summaryUr: 'حدیثِ پاک کی روشنی میں معیارِ ایمان اور صحابہ کرام کی بے مثال محبت۔',
          quoteAr: 'لَقَدْ كَانَ لَكُمْ فِيْ رَسُوْلِ اللّٰهِ اُسْوَةٌ حَسَنَةٌ',
          quoteRefEn: 'Surah Al-Ahzab 33:21 - "Indeed, in the Messenger of Allah you have an excellent example."',
          quoteRefUr: 'سورۃ الاحزاب ۳۳:۲۱ - بے شک تمہارے لیے اللہ کے رسول میں بہترین نمونہ ہے۔',
          bodyEn: [
            'Faith reaches its true beauty when love for Prophet Muhammad (peace be upon him) rises above wealth, children, and every worldly tie. The Companions understood that every blessing of guidance reached humanity through his mercy and sacrifice.',
            'Hazrath DB recounts how Sayyiduna Abu Bakr, Sayyiduna Umar, Sayyiduna Bilal, and the mothers of the believers treasured every gesture and instruction of the Prophet (peace be upon him). Their love was vibrant, respectful, and deeply practical.',
            'To nurture this love today, study the Seerah regularly, reflect upon his compassion for his Ummah, and keep his blessed character as the mirror for our own conduct.'
          ],
          bodyUr: [
            'ایمان اپنے اصل حسن کو اس وقت پہنچتا ہے جب حضور نبی کریم صلی اللہ علیہ وسلم کی محبت اولاد، مال اور تمام دنیاوی رشتوں سے بڑھ کر ہو۔ صحابہ کرام جانتے تھے کہ ہدایت کی ہر نعمت ہمیں آپ ہی کی رحمت اور قربانی سے ملی ہے۔',
            'حضرت دامت برکاتہم بیان فرماتے ہیں کہ حضرت ابوبکر صدیق، حضرت عمر فاروق، حضرت بلال اور امہات المومنین رضی اللہ عنہم آپ کی ایک ایک ادا اور حکم کو جان سے عزیز رکھتے تھے۔',
            'آج اپنے دل میں یہ محبت بیدار کرنے کے لیے سیرتِ طیبہ کا مطالعہ معمول بنائیں، امت کے لیے آپ کی شفقت کو یاد کریں اور اپنے اخلاق کو سیرتِ نبوی کے آئینے میں سنواریں۔'
          ]
        },
        {
          id: 'ch-2',
          num: 2,
          titleEn: 'The Radiance & Blessings of Durood Sharif',
          titleUr: 'درود شریف کا نور اور برکات',
          summaryEn: 'Why sending Salawat is a direct Divine command and a remedy for worldly and spiritual anxieties.',
          summaryUr: 'درود شریف کا حکمِ الٰہی اور روحانی و دنیوی پریشانیوں کا یقینی علاج۔',
          quoteAr: 'اِنَّ اللّٰهَ وَمَلٰٓىِٕكَتَهُ يُصَلُّوْنَ عَلَى النَّبِيِّ يٰۤاَيُّهَا الَّذِيْنَ اٰمَنُوْا صَلُّوْا عَلَيْهِ وَسَلِّمُوْا تَسْلِيْمًا',
          quoteRefEn: 'Surah Al-Ahzab 33:56 - "Indeed, Allah and His angels send blessings upon the Prophet. O believers, send blessings and peace upon him."',
          quoteRefUr: 'سورۃ الاحزاب ۳۳:۵۶ - بے شک اللہ اور اس کے فرشتے نبی پر درود بھیجتے ہیں، اے ایمان والو تم بھی ان پر درود و سلام بھیجو۔',
          bodyEn: [
            'Among all acts of worship, sending Durood and Salam upon the Prophet (peace be upon him) holds a uniquely honored rank: Allah Himself and His angels initiate it before commanding the believers to join.',
            'Every single Salawat brings ten mercies from Allah, elevates ten ranks, and erases ten shortcomings. In the Naqshbandi daily Ma\'mulat, reciting at least 100 Durood Sharif daily with love keeps the heart fragrant and connected to Madinah Munawwarah.',
            'Make Friday especially abundant in Durood, recite it calmly with presence of heart, and teach children to say Sallallahu Alayhi Wasallam whenever the blessed name is mentioned.'
          ],
          bodyUr: [
            'تمام عبادات میں درود و سلام کا مقام نہایت منفرد اور بلند ہے کہ اس کی ابتدا خود اللہ تعالیٰ اور اس کے فرشتوں سے ہوتی ہے اور پھر اہلِ ایمان کو اس کا حکم دیا جاتا ہے۔',
            'ایک مرتبہ درود شریف پڑھنے پر اللہ کی طرف سے دس رحمتیں نازل ہوتی ہیں، دس درجات بلند ہوتے ہیں اور دس خطائیں معاف کی جاتی ہیں۔ نقشبندی معمولات میں روزانہ کم از کم سو مرتبہ درود شریف پڑھنا دل کو معطر رکھتا ہے۔',
            'خصوصاً جمعہ کے دن کثرت سے درود شریف پڑھیں، پورے ادب و حضور کے ساتھ ورد کریں اور بچوں کو بھی نامِ نبوی سن کر درود پڑھنے کی عادت ڈالیں۔'
          ]
        },
        {
          id: 'ch-3',
          num: 3,
          titleEn: 'Reviving the Sunnah in Home & Character',
          titleUr: 'گھر اور اخلاق میں سنتِ نبوی ﷺ کا احیا',
          summaryEn: 'Turning daily habits (eating, greeting, family kindness, patience) into acts of Prophetic love.',
          summaryUr: 'کھانے پینے، سلام، اہلِ خانہ سے حسنِ سلوک اور صبر کے ذریعے روزمرہ زندگی کو سنت کے سانچے میں ڈھالنا۔',
          quoteAr: 'وَاِنَّكَ لَعَلٰى خُلُقٍ عَظِيْمٍ',
          quoteRefEn: 'Surah Al-Qalam 68:4 - "And indeed, you are of a great moral character."',
          quoteRefUr: 'سورۃ القلم ۶۸:۴ - اور بے شک آپ اخلاق کے عظیم مرتبے پر فائز ہیں۔',
          bodyEn: [
            'Love shows itself in imitation. When a believer begins with Bismillah, greets family with Salam, smiles gently, speaks truthfully, and treats spouse, parents, and children with mercy, every ordinary hour becomes rewarded worship.',
            'Hazrath DB stresses that Sunnah is not restricted to outward appearances alone; it shines most brightly in inner character: humility, honesty in trade, patience during anger, and pardoning others.',
            'Choose one neglected Sunnah each week, practice it consistently until it becomes second nature, and share its beauty lovingly inside the household.'
          ],
          bodyUr: [
            'سچی محبت اتباع اور مشابہت سے پہچانی جاتی ہے۔ جب مومن ہر کام بسم اللہ سے شروع کرے، گھر میں سلام کو عام کرے، مسکرا کر ملے، سچ بولے اور والدین، شریکِ حیات اور بچوں سے نرمی برتے تو عام اوقات بھی عبادت بن جاتے ہیں۔',
            'حضرت دامت برکاتہم اس بات پر زور دیتے ہیں کہ سنت صرف ظاہری صورت تک محدود نہیں بلکہ اس کا اصل حسن اخلاق میں نمایاں ہوتا ہے: عاجزی، تجارت میں دیانت، غصے میں ضبط اور درگزر۔',
            'ہر ہفتے کسی ایک چھوٹی ہوئی سنت کو منتخب کریں، اس پر پابندی سے عمل کریں اور گھر کے ماحول میں محبت کے ساتھ سنت کی بہار لائیں۔'
          ]
        },
        {
          id: 'ch-4',
          num: 4,
          titleEn: 'Adab & Longing for Madinah Munawwarah',
          titleUr: 'ادبِ نبوی ﷺ اور شوقِ مدینہ منورہ',
          summaryEn: 'Preserving awe and etiquette in speech, gatherings, and visiting the blessed Rawdah.',
          summaryUr: 'گفتگو، مجالس اور زیارتِ روضۂ اطہر کے آداب و کیفیات۔',
          quoteAr: 'يٰۤاَيُّهَا الَّذِيْنَ اٰمَنُوْا لَا تَرْفَعُوْۤا اَصْوَاتَكُمْ فَوْقَ صَوْتِ النَّبِيِّ',
          quoteRefEn: 'Surah Al-Hujurat 49:2 - "O believers, do not raise your voices above the voice of the Prophet."',
          quoteRefUr: 'سورۃ الحجرات ۴۹:۲ - اے ایمان والو اپنی آوازیں نبی کی آواز سے بلند نہ کرو۔',
          bodyEn: [
            'The scholars of the Ummah taught that reverence for the Prophet (peace be upon him) after his passing is just as binding as in his blessed lifetime. Lowering the voice when Hadith is recited, keeping clean attire, and honoring Madinah Munawwarah draw immense spiritual light.',
            'Even from afar, a believer sends greetings of love, knowing that angels convey our Salam directly to the Noble Messenger (peace be upon him).',
            'Ask Allah daily for sincere devotion, steadfastness upon the Sunnah, a blessed visit to the Haramayn, and the Prophet\'s intercession on the Day of Judgment.'
          ],
          bodyUr: [
            'اکابر علماء نے تعلیم دی ہے کہ حضور اکرم صلی اللہ علیہ وسلم کے وصال کے بعد بھی آپ کا ادب اسی طرح لازم ہے جیسے حیاتِ طیبہ میں تھا۔ حدیثِ پاک کے وقت آواز پست رکھنا اور مدینہ منورہ کا احترام دل میں نور پیدا کرتا ہے۔',
            'دور بیٹھ کر بھی عاشقِ رسول درود و سلام بھیجتا ہے اور یہ یقین رکھتا ہے کہ فرشتے اس کا سلام بارگاہِ رسالت میں پیش کرتے ہیں۔',
            'روزانہ اللہ سے سچے عشقِ رسول، سنت پر استقامت، حرمین شریفین کی باادب حاضری اور قیامت کے دن شفاعت کی دعا مانگیں۔'
          ]
        }
      ]
    },

    // =========================================================================
    // 3. LAUNCHED BOOK #3 (Published · Default Most Popular #3)
    // =========================================================================
    {
      id: 'tasawwuf-o-sulook',
      titleEn: 'Tasawwuf & Sulook',
      titleUr: 'تصوف و سلوک',
      subtitleEn: 'The Authentic Science of Purification of the Heart (Tazkiyah & Ihsan)',
      subtitleUr: 'تزکیۂ نفس، احسان اور اصلاحِ باطن کا مستند علمی و عملی نصاب',
      authorEn: AUTHOR_EN,
      authorUr: AUTHOR_UR,
      category: 'sulook',
      languages: ['en', 'ur'],
      status: 'published',
      isPopular: true,
      popularOrder: 3,
      popularTagEn: 'Popular',
      popularTagUr: 'مقبول',
      sortOrder: 3,
      pagesApprox: 312,
      readMins: 42,
      coverStyle: 'burgundy-gold',
      coverTitleAr: 'تَصَوُّفْ وَ سُلُوْکْ',
      summaryEn: 'A clear, authoritative introduction to classical Islamic spirituality grounded strictly in Shariah, explaining Tazkiyah, the station of Ihsan, spiritual diseases, and the Naqshbandi Mujaddidi path.',
      summaryUr: 'قرآن و سنت اور شریعت کے دائرے میں مستند تصوف و سلوک کا جامع تعارف، جس میں تزکیۂ نفس، مقامِ احسان، باطنی امراض کا علاج اور سلسلہ نقشبندیہ مجددیہ کے اصول بیان کیے گئے ہیں۔',
      colophonEn: 'Essential reading for seekers on the Naqshbandi path. Use the Table of Contents, White/Sepia paper modes, and in-book search to study every principle clearly.',
      colophonUr: 'سلسلہ نقشبندیہ کے سالکین کے لیے بنیادی کتاب۔ فہرستِ ابواب، سفید یا سیپیا صفحہ اور تلاش کی سہولت کے ساتھ ہر اصول کا گہرائی سے مطالعہ کریں۔',
      keyTakeawaysEn: [
        'Authentic Tasawwuf is simply the Qur\'anic science of Tazkiyah and the Prophetic station of Ihsan.',
        'Shariah and Tariqah are inseparable; any practice opposing Shariah is rejected.',
        'Curing pride, envy, anger, and love of fame opens the heart to Divine presence.',
        'Steady daily Ma\'mulat and Rabt with a qualified Shaykh guide the seeker safely.'
      ],
      keyTakeawaysUr: [
        'مستند تصوف دراصل قرآن کا تزکیۂ نفس اور حدیث کا مقامِ احسان ہے۔',
        'شریعت اور طریقت لازم و ملزوم ہیں؛ شریعت کے خلاف کوئی طریقہ قابلِ قبول نہیں۔',
        'تکبر، حسد، غصہ اور حبِ جاہ کے علاج سے دل میں حضوریِ قلب پیدا ہوتی ہے۔',
        'پابندیِ معمولات اور شیخِ کامل سے ربط سالک کو محفوظ راستے پر آگے بڑھاتا ہے۔'
      ],
      pdfUrlEn: '',
      pdfUrlUr: '',
      externalUrl: 'https://www.tasawwuf.co/',
      chapters: [
        {
          id: 'ch-1',
          num: 1,
          titleEn: 'What Is Authentic Tasawwuf (Ihsan)?',
          titleUr: 'مستند تصوف اور مقامِ احسان کی تعریف',
          summaryEn: 'Grounding Tasawwuf directly in the Qur\'an, Hadith Jibril, and the prophetic mission of Tazkiyah.',
          summaryUr: 'قرآنِ کریم، حدیثِ جبریل اور فرائضِ نبوت میں تزکیۂ نفس کی اصل بنیاد۔',
          quoteAr: 'قَدْ اَفْلَحَ مَنْ زَكّٰىهَا',
          quoteRefEn: 'Surah Ash-Shams 91:9 - "He has succeeded who purifies the soul."',
          quoteRefUr: 'سورۃ الشمس ۹۱:۹ - یقیناً وہ کامیاب ہو گیا جس نے اپنے نفس کو پاک کر لیا۔',
          bodyEn: [
            'In the famous Hadith of Jibril, our religion is summarized in three harmonious dimensions: Iman (belief), Islam (outward worship and Shariah), and Ihsan (spiritual excellence, worshipping Allah as though you see Him).',
            'Just as Fiqh preserves the outward acts of Islam and Aqeedah preserves Iman, authentic Tasawwuf (Tazkiyah) cultivates Ihsan: purifying the heart from arrogance, envy, ostentation, and greed while adorning it with sincerity, humility, and tawakkul.',
            'Hazrath DB clarifies that Tasawwuf is never about abandoning family responsibilities or inventing rituals. It is about bringing complete sincerity and presence of Allah into every obligation.'
          ],
          bodyUr: [
            'مشہور حدیثِ جبریل میں دین کے تین جامع شعبے بیان کیے گئے ہیں: ایمان، اسلام (ظاہری شریعت و عبادات) اور احسان یعنی اللہ کی عبادت اس کیفیت سے کرنا گویا تم اسے دیکھ رہے ہو۔',
            'جس طرح علمِ فقہ ظاہری اعمال کی حفاظت کرتا ہے اور علمِ عقائد ایمان کو درست رکھتا ہے، اسی طرح مستند تصوف و تزکیہ مقامِ احسان پیدا کرتا ہے یعنی دل کو تکبر، حسد اور ریاکاری سے پاک کر کے اخلاص، تواضع اور توکل سے آراستہ کرتا ہے۔',
            'حضرت دامت برکاتہم واضح فرماتے ہیں کہ تصوف ترکِ دنیا یا نئی رسوم کا نام نہیں بلکہ ہر شرعی فرض کو پورے اخلاص اور اللہ کی یاد کے ساتھ ادا کرنے کا نام ہے۔'
          ]
        },
        {
          id: 'ch-2',
          num: 2,
          titleEn: 'The Harmony of Shariah & Tariqah',
          titleUr: 'شریعت اور طریقت کا باہمی ربط',
          summaryEn: 'Why strict adherence to Hanafi Fiqh and Sunnah is the non-negotiable foundation of Sulook.',
          summaryUr: 'سلوک میں اتباعِ شریعت اور سنتِ نبوی کی بنیادی حیثیت۔',
          quoteAr: 'اِنَّ اَكْرَمَكُمْ عِنْدَ اللّٰهِ اَتْقٰىكُمْ',
          quoteRefEn: 'Surah Al-Hujurat 49:13 - "Indeed, the most noble of you in the sight of Allah is the most righteous (Taqwa)."',
          quoteRefUr: 'سورۃ الحجرات ۴۹:۱۳ - بے شک اللہ کے نزدیک تم میں سب سے زیادہ معزز وہ ہے جو سب سے زیادہ متقی ہے۔',
          bodyEn: [
            'Imam Rabbani Mujaddid Alf-e-Thani (RA) and the great masters of the Naqshbandi order emphasized a timeless golden rule: Tariqah is the servant of Shariah. Spiritual illumination is measured by Taqwa and obedience, never by unusual visions or claims.',
            'Halal livelihood, fulfilling the rights of parents and spouses, safeguarding prayers in their proper times, and speaking the truth are the very soil in which spiritual progress grows.',
            'When outward Shariah and inward sincerity unite, the believer attains calm dignity, clarity of judgment, and deep steadfastness (Istiqamah).'
          ],
          bodyUr: [
            'امام ربانی مجدد الف ثانی رحمۃ اللہ علیہ اور اکابر نقشبند کا سنہری اصول ہے کہ طریقت شریعت کی خادم ہے۔ روحانی ترقی کا معیار تقویٰ اور اطاعت ہے، نہ کہ کشف و کرامات کے دعوے۔',
            'رزقِ حلال، والدین اور اہلِ خانہ کے حقوق کی ادائیگی، اوقاتِ نماز کی پابندی اور سچائی وہ زرخیز زمین ہے جس پر روحانی ترقی کا پودا پروان چڑھتا ہے۔',
            'جب ظاہری شریعت اور باطنی اخلاص جمع ہو جاتے ہیں تو بندے کو وقار، بصیرت اور حقیقی استقامت نصیب ہوتی ہے۔'
          ]
        },
        {
          id: 'ch-3',
          num: 3,
          titleEn: 'Diagnosing & Curing Diseases of the Heart',
          titleUr: 'باطنی امراض کی پہچان اور علاج',
          summaryEn: 'Recognizing pride (Kibr), envy (Hasad), anger (Ghadab), and ostentation (Riya), and applying their cures.',
          summaryUr: 'تکبر، حسد، غصہ اور ریاکاری کی علامات اور ان کا عملی روحانی علاج۔',
          quoteAr: 'وَلَا تَمْشِ فِي الْاَرْضِ مَرَحًا',
          quoteRefEn: 'Surah Al-Isra 17:37 - "And do not walk upon the earth exultantly."',
          quoteRefUr: 'سورۃ الاسراء ۱۷:۳۷ - اور زمین پر اکڑ کر مت چلو۔',
          bodyEn: [
            'Just as physical illness weakens the body, unseen ailments of the heart silently erode the light of worship. Pride blinds a person to their own faults, envy consumes peace of mind, and ostentation empties good deeds of sincerity.',
            'The cure begins with honest self-inspection (Muhasabah) and humility: attributing every virtue to Allah\'s grace alone, praying sincerely for the success of those we might envy, and pausing in silence when anger rises.',
            'Consistent guidance from an experienced spiritual mentor helps a seeker spot subtle traps of the ego (Nafs) that are hard to diagnose alone.'
          ],
          bodyUr: [
            'جس طرح جسمانی بیماریاں بدن کو کمزور کر دیتی ہیں، اسی طرح دل کے پوشیدہ امراض عبادت کے نور کو ختم کر دیتے ہیں۔ تکبر انسان کو اپنے عیوب سے اندھا کر دیتا ہے، حسد دل کا چین چھین لیتا ہے اور ریاکاری نیک اعمال کے اخلاص کو ضائع کر دیتی ہے۔',
            'ان کا علاج سچے محاسبے اور عاجزی سے شروع ہوتا ہے: ہر خوبی کو محض اللہ کا فضل سمجھنا، جس سے حسد کا خطرہ ہو اس کے لیے دل سے دعا کرنا اور غصہ آنے پر خاموشی اختیار کرنا۔',
            'کسی ماہر شیخِ کامل کی رہنمائی سالک کو نفس کے ان باریک دھوکوں سے آگاہ کر دیتی ہے جنہیں اکیلے پہچاننا مشکل ہوتا ہے۔'
          ]
        },
        {
          id: 'ch-4',
          num: 4,
          titleEn: 'The Noble Naqshbandi Mujaddidi Path',
          titleUr: 'سلسلہ عالیہ نقشبندیہ مجددیہ کی خصوصیات',
          summaryEn: 'Silent Zikr-e-Qalbi, Wuquf-e-Qalbi, Suhbah, and balanced living in the world with the heart turned to Allah.',
          summaryUr: 'ذکرِ خفی، وقوفِ قلبی، صحبتِ شیخ اور خلوت در انجمن کا پاکیزہ نظام۔',
          quoteAr: 'وَاذْكُرْ رَّبَّكَ فِيْ نَفْسِكَ تَضَرُّعًا وَّخِيْفَةً',
          quoteRefEn: 'Surah Al-A\'raf 7:205 - "And remember your Lord within yourself in humility and awe."',
          quoteRefUr: 'سورۃ الاعراف ۷:۲۰۵ - اور اپنے رب کو اپنے دل میں عاجزی اور خوف کے ساتھ یاد کرو۔',
          bodyEn: [
            'The Naqshbandi Mujaddidi path is renowned for quiet, heartfelt remembrance (Zikr-e-Khafi), gentle constancy, and "Khalwat dar Anjuman" (solitude within society): your hands are engaged in lawful duty while your heart remains quietly aware of Allah.',
            'Through structured Lataif practice (Muraqabah), daily Tasbihat, Tilawat, Wuquf-e-Qalbi, and respectful Rabt-e-Shaikh, even busy professionals and homemakers can travel steadily toward spiritual maturity.',
            'Small, consistent daily practice accompanied by sincere Dua accomplishes far more than intense bursts followed by neglect.'
          ],
          bodyUr: [
            'سلسلہ عالیہ نقشبندیہ مجددیہ کی نمایاں پہچان ذکرِ خفی، اعتدال اور "خلوت در انجمن" ہے یعنی ہاتھ جائز کاموں میں مصروف ہوں اور دل ہر وقت اللہ کی یاد میں حاضر رہے۔',
            'لطائف کے منظم اسباق (مراقبہ)، روزانہ تسبیحات، تلاوتِ قرآن، وقوفِ قلبی اور ربطِ شیخ کے ذریعے مصروف کاروباری، ملازمت پیشہ اور گھریلو افراد بھی آسانی سے سلوک کی منزلیں طے کر سکتے ہیں۔',
            'اخلاص اور دعا کے ساتھ تھوڑا لیکن مستقل روزانہ عمل وقتی جوش سے کہیں زیادہ نفع بخش ہوتا ہے۔'
          ]
        }
      ]
    },

    // =========================================================================
    // 4. LAUNCHED BOOK #4 (Published · Not in default Popular - Admin can promote anytime!)
    // =========================================================================
    {
      id: 'haya-aur-pakdamni',
      titleEn: 'Haya aur Pakdamni (Modesty & Chastity)',
      titleUr: 'حیا اور پاکدامنی',
      subtitleEn: 'Guarding Dignity, the Gaze & Spiritual Purity in a Challenging Era',
      subtitleUr: 'پرفتن دور میں عفت، حیا، حفاظتِ نگاہ اور پاکیزہ کردار کا تحفظ',
      authorEn: AUTHOR_EN,
      authorUr: AUTHOR_UR,
      category: 'islah',
      languages: ['en', 'ur'],
      status: 'published',
      isPopular: false,
      popularOrder: 4,
      popularTagEn: 'Essential Read',
      popularTagUr: 'لازمی مطالعہ',
      sortOrder: 4,
      pagesApprox: 216,
      readMins: 32,
      coverStyle: 'teal-bronze',
      coverTitleAr: 'حَیَا اَوْر پَاکْدَامَنِیْ',
      summaryEn: 'A compassionate, deeply practical guide to reviving Prophetic modesty (Haya), safeguarding the gaze and digital habits, and building pure, honorable hearts and families.',
      summaryUr: 'حیا کو ایمان کا لازمی جز قرار دیتے ہوئے جدید دور کے فتنوں سے نگاہ، دل اور خاندانی پاکیزگی کی حفاظت کے لیے نہایت مؤثر، مشفقانہ اور عملی رہنمائی۔',
      colophonEn: 'A vital companion for youth, parents, and seekers. Switch comfortably between Urdu, English, or Bilingual mode and bookmark key daily safeguards.',
      colophonUr: 'نوجوانوں، والدین اور سالکین کے لیے نہایت مفید کتاب۔ اردو، انگریزی یا دو لسانی انداز میں مطالعہ کریں اور اہم حفاظتی اصول محفوظ کریں۔',
      keyTakeawaysEn: [
        'Haya (modesty) is an essential branch of Iman and the natural shield of a believer\'s honor.',
        'Guarding the gaze produces immediate sweetness of faith and light inside the heart.',
        'Digital discipline and purposeful daily routines protect youth from modern temptations.',
        'Sincere Tawbah completely restores dignity and opens a fresh chapter of purity.'
      ],
      keyTakeawaysUr: [
        'حیا ایمان کی بنیادی شاخ اور مومن کی عزت و شرافت کی سب سے مضبوط ڈھال ہے۔',
        'حفاظتِ نگاہ سے دل میں فوراً ایمان کی حلاوت اور روحانی نور پیدا ہوتا ہے۔',
        'موبائل اور انٹرنیٹ میں احتیاط اور بامقصد مصروفیت نوجوانوں کو فتنوں سے بچاتی ہے۔',
        'سچی توبہ گزشتہ لغزشوں کو مٹا کر پاکیزہ زندگی کا نیا باب کھول دیتی ہے۔'
      ],
      pdfUrlEn: '',
      pdfUrlUr: '',
      externalUrl: 'https://www.tasawwuf.co/',
      chapters: [
        {
          id: 'ch-1',
          num: 1,
          titleEn: 'Haya: The Distinguishing Character of Islam',
          titleUr: 'حیا: اسلام کا امتیازی خلق',
          summaryEn: 'Why the Prophet (peace be upon him) named Haya the defining character of the entire Deen.',
          summaryUr: 'حضور اکرم صلی اللہ علیہ وسلم نے حیا کو اسلام کا خاص خلق کیوں قرار دیا۔',
          quoteAr: 'اِنَّ اللّٰهَ كَانَ عَلَيْكُمْ رَقِيْبًا',
          quoteRefEn: 'Surah An-Nisa 4:1 - "Indeed, Allah is ever, over you, an Observer."',
          quoteRefUr: 'سورۃ النساء ۴:۱ - بے شک اللہ تعالیٰ ہر وقت تم پر نگہبان ہے۔',
          bodyEn: [
            'Prophet Muhammad (peace be upon him) taught that every religion has a defining character, and the defining character of Islam is Haya (modesty and dignified shyness before Allah). True Haya brings only goodness.',
            'Hazrath DB explains that Haya is not weakness or timidity; it is the noble inner strength that stops a believer from dishonoring themselves in private or in public because they are mindful that Allah is watching.',
            'When Haya lives in the heart, speech becomes graceful, dress reflects dignity, interactions remain respectful, and peace settles over the home.'
          ],
          bodyUr: [
            'حضور نبی کریم صلی اللہ علیہ وسلم نے ارشاد فرمایا کہ ہر دین کا ایک خاص خلق ہوتا ہے اور اسلام کا خاص خلق حیا ہے، اور حیا سراپا خیر ہی خیر لاتی ہے۔',
            'حضرت دامت برکاتہم بیان فرماتے ہیں کہ حیا کمزوری یا جھجک کا نام نہیں بلکہ وہ عظیم باطنی قوت ہے جو بندے کو خلوت اور جلوت دونوں میں اللہ کے خوف سے گناہ اور بے وقاری سے روکتی ہے۔',
            'جب دل میں حیا زندہ ہو تو گفتگو شائستہ، لباس باوقار، معاملات پاکیزہ اور گھر کا ماحول پرسکون ہو جاتا ہے۔'
          ]
        },
        {
          id: 'ch-2',
          num: 2,
          titleEn: 'Guarding the Gaze & Sweetness of Iman',
          titleUr: 'حفاظتِ نگاہ اور ایمان کی حلاوت',
          summaryEn: 'The Qur\'anic command of lowering the gaze and the spiritual reward promised immediately.',
          summaryUr: 'غضِ بصر کا قرآنی حکم اور بدنظری سے بچنے پر دل میں پیدا ہونے والی حلاوت۔',
          quoteAr: 'قُلْ لِّلْمُؤْمِنِيْنَ يَغُضُّوْا مِنْ اَبْصَارِهِمْ وَيَحْفَظُوْا فُرُوْجَهُمْ ذٰلِكَ اَزْكٰى لَهُمْ',
          quoteRefEn: 'Surah An-Nur 24:30 - "Tell the believing men to lower their gaze and guard their chastity. That is purer for them."',
          quoteRefUr: 'سورۃ النور ۲۴:۳۰ - مؤمن مردوں سے کہہ دیجیے کہ اپنی نگاہیں نیچی رکھیں اور اپنی شرمگاہوں کی حفاظت کریں، یہی ان کے لیے زیادہ پاکیزگی ہے۔',
          bodyEn: [
            'The eye is the primary gateway to the heart. An unchecked glance plants restless images that disturb concentration in Salah and steal peace from marriage and study.',
            'In contrast, whenever a believer turns their gaze away purely out of awe of Allah, Allah replaces that fleeting temptation with a lasting sweetness and serenity inside the heart that no worldly pleasure can match.',
            'Practice the habit of walking with calm downward gaze, reciting Istighfar immediately if an accidental glance occurs, and never letting a second glance follow the first.'
          ],
          bodyUr: [
            'آنکھ دل کا سب سے بڑا دروازہ ہے۔ بے قابو نگاہ دل میں بے چینی کے بیج بوتی ہے، نماز کا خشوع چھین لیتی ہے اور گھریلو و علمی سکون کو متاثر کرتی ہے۔',
            'اس کے برعکس جب بندہ محض اللہ کے خوف سے اپنی نگاہ پھیر لیتا ہے تو اللہ تعالیٰ اس کے بدلے دل میں ایمان کی ایسی حلاوت اور سکون عطا فرماتے ہیں جس کا کوئی دنیاوی لذت مقابلہ نہیں کر سکتی۔',
            'راہ چلتے ہوئے نگاہ نیچی رکھنے کی عادت ڈالیں، غیر ارادی نظر پڑ جائے تو فوراً استغفار پڑھیں اور دوسری نظر ہرگز نہ ڈالیں۔'
          ]
        },
        {
          id: 'ch-3',
          num: 3,
          titleEn: 'Chastity & Wisdom in the Digital Age',
          titleUr: 'موبائل اور انٹرنیٹ کے دور میں پاکدامنی',
          summaryEn: 'Practical boundaries for phones, solitude, healthy company, and noble purpose.',
          summaryUr: 'تنہائی میں موبائل کے استعمال کے اصول، اچھی صحبت اور پاکیزہ مصروفیت۔',
          quoteAr: 'اِنَّ السَّمْعَ وَالْبَصَرَ وَالْفُؤَادَ كُلُّ اُولٰٓىِٕكَ كَانَ عَنْهُ مَسْـُٔوْلًا',
          quoteRefEn: 'Surah Al-Isra 17:36 - "Indeed, the hearing, the sight and the heart - about all those one will be questioned."',
          quoteRefUr: 'سورۃ الاسراء ۱۷:۳۶ - بے شک کان، آنکھ اور دل ان سب کے بارے میں باز پرس ہوگی۔',
          bodyEn: [
            'Today, tests of modesty do not wait outside the home; they arrive directly in our palms. Wisdom means not relying on willpower alone, but removing unnecessary triggers before weakness strikes.',
            'Keep devices outside the bedroom late at night, avoid idle endless scrolling, unfollow anything that weakens Haya, and replace empty solitude with beneficial reading, audio Bayanaat, family conversation, and physical exercise.',
            'Remember that true courage is protecting your honor when no human being can see you, solely because Allah Most High sees everything.'
          ],
          bodyUr: [
            'آج حیا کا امتحان گھر سے باہر نہیں بلکہ ہاتھ میں موجود فون پر آ گیا ہے۔ دانشمندی یہ ہے کہ صرف نفس کی طاقت پر بھروسہ کرنے کے بجائے پہلے سے ہی فتنہ خیز اسباب سے دوری اختیار کی جائے۔',
            'رات دیر تک تنہائی میں فون استعمال کرنے سے بچیں، بے مقصد اسکرولنگ ترک کریں، حیا کے خلاف ہر مواد سے دور رہیں اور فارغ وقت کو مفید مطالعے، بیانات، اہلِ خانہ کی صحبت اور صحت مند مشاغل میں لگائیں۔',
            'یاد رکھیں کہ اصل بہادری یہ ہے کہ جب کوئی انسان نہ دیکھ رہا ہو تب بھی محض اللہ کے علم و نگاہ کی حیا سے خود کو پاک رکھا جائے۔'
          ]
        },
        {
          id: 'ch-4',
          num: 4,
          titleEn: 'The Door of Mercy & Fresh Beginnings',
          titleUr: 'توبہ کا دروازہ اور پاکیزہ نئی شروعات',
          summaryEn: 'Overcoming guilt without despair through sincere Tawbah, Salah, and steadfast hope.',
          summaryUr: 'مایوسی کے بجائے سچی توبہ، نماز اور نیک صحبت کے ذریعے پاکیزہ زندگی کی طرف واپسی۔',
          quoteAr: 'قُلْ يٰعِبَادِيَ الَّذِيْنَ اَسْرَفُوْا عَلٰۤى اَنْفُسِهِمْ لَا تَقْنَطُوْا مِنْ رَّحْمَةِ اللّٰهِ',
          quoteRefEn: 'Surah Az-Zumar 39:53 - "Say: O My servants who have transgressed against themselves, do not despair of the mercy of Allah."',
          quoteRefUr: 'سورۃ الزمر ۳۹:۵۳ - کہہ دیجیے اے میرے بندو جنہوں نے اپنی جانوں پر زیادتی کی ہے، اللہ کی رحمت سے مایوس نہ ہو۔',
          bodyEn: [
            'Shaytan uses two traps: first he makes sin look small, and afterward he whispers that you can never be forgiven. Never listen to despair. Sincere repentance (Tawbah) washes the slate completely clean.',
            'Whenever a slip occurs, perform Wudu, pray two rakats of Salat-ut-Tawbah, shed tears of sincere regret before Allah, give a small Sadaqa, and immediately renew your resolve.',
            'With regular Salah, good companions, and continuous Dua for purity of heart ("Allahumma inni as\'alukal-huda wat-tuqa wal-\'afafa wal-ghina"), Allah grants lasting honor and inner serenity.'
          ],
          bodyUr: [
            'شیطان دو جال بچھاتا ہے: پہلے گناہ کو معمولی دکھاتا ہے اور گناہ کے بعد مایوسی ڈالتا ہے کہ اب معافی نہیں مل سکتی۔ کبھی مایوس نہ ہوں، کیونکہ سچی توبہ دل کے صفحے کو بالکل اجلا کر دیتی ہے۔',
            'جب بھی کوئی لغزش ہو جائے تو فوراً وضو کریں، دو رکعت صلوٰۃ التوبہ پڑھیں، اللہ کے حضور ندامت کے آنسو بہائیں، تھوڑا صدقہ دیں اور نئے عزم کے ساتھ پاکیزہ راستے پر چل پڑیں۔',
            'نماز کی پابندی، نیک صحبت اور پاکدامنی کی مسنون دعا کے تسلسل سے اللہ تعالیٰ دل کو دائمی سکون اور عزت عطا فرما دیتے ہیں۔'
          ]
        }
      ]
    },

    // =========================================================================
    // 5. STAGED BOOK #5 (Coming Soon - Ready for 1-Click Publish by Admin!)
    // =========================================================================
    {
      id: 'qalb-e-saleem',
      titleEn: 'Qalb-e-Saleem (The Sound Heart)',
      titleUr: 'قلبِ سلیم',
      subtitleEn: 'Healing Spiritual Ailments & Attaining a Pure, Tranquil Heart',
      subtitleUr: 'دل کے امراض کا علاج اور پاکیزہ و مطمئن قلبِ سلیم کا حصول',
      authorEn: AUTHOR_EN,
      authorUr: AUTHOR_UR,
      category: 'islah',
      languages: ['en', 'ur'],
      status: 'coming_soon',
      isPopular: false,
      popularOrder: 5,
      popularTagEn: 'Reader Favorite',
      popularTagUr: 'پسندیدہ',
      sortOrder: 5,
      pagesApprox: 196,
      readMins: 30,
      coverStyle: 'indigo-gold',
      coverTitleAr: 'قَلْبِ سَلِیْمْ',
      summaryEn: 'Centered on the Qur\'anic verse that only a "Sound Heart" (Qalb-e-Saleem) will avail on the Day of Judgment, offering practical spiritual medicine to cleanse malice, anxiety, and attachment to sin.',
      summaryUr: 'قرآنِ کریم میں کامیابی کی شرط قرار دیے گئے "قلبِ سلیم" کی تشریح، دل کو کینہ، اضطراب اور غفلت سے پاک کرنے کے آسان اور مؤثر روحانی نسخے۔',
      colophonEn: 'Prepared with bilingual chapters and reader support. Admin can publish this volume anytime from the Admin Books Manager.',
      colophonUr: 'مکمل دو لسانی ابواب کے ساتھ تیار۔ ایڈمن کسی بھی وقت ایڈمن پینل سے اس کتاب کو شائع کر سکتے ہیں۔',
      keyTakeawaysEn: [
        'On the Day of Judgment, nothing benefits except coming to Allah with a Sound Heart (Qalb-e-Saleem).',
        'Forgiving others before sleep keeps the heart free from bitterness and rancor.',
        'Contentment (Qana\'ah) and Tawakkul cure chronic worldly anxiety.',
        'Protecting the heart is the lifelong work of every mindful believer.'
      ],
      keyTakeawaysUr: [
        'قیامت کے دن مال و اولاد نہیں بلکہ صرف قلبِ سلیم یعنی سلامتی والا دل کام آئے گا۔',
        'سونے سے پہلے دوسروں کو معاف کر دینا دل کو کینے اور کدورت سے پاک رکھتا ہے۔',
        'قناعت اور توکل دنیاوی بے چینی اور اضطراب کا بہترین علاج ہیں۔',
        'دل کی حفاظت ہر بیدار مومن کا مستقل روزانہ مشن ہے۔'
      ],
      pdfUrlEn: '',
      pdfUrlUr: '',
      externalUrl: 'https://www.tasawwuf.co/',
      chapters: [
        {
          id: 'ch-1',
          num: 1,
          titleEn: 'The Ultimate Treasure: A Sound Heart',
          titleUr: 'قیامت کا سب سے بڑا سرمایہ: قلبِ سلیم',
          summaryEn: 'Understanding the Qur\'anic meaning of Qalb-e-Saleem in Surah Ash-Shu\'ara.',
          summaryUr: 'سورۃ الشعراء کی روشنی میں قلبِ سلیم کی حقیقت اور اہمیت۔',
          quoteAr: 'يَوْمَ لَا يَنْفَعُ مَالٌ وَّلَا بَنُوْنَ اِلَّا مَنْ اَتَى اللّٰهَ بِقَلْبٍ سَلِيْمٍ',
          quoteRefEn: 'Surah Ash-Shu\'ara 26:88-89 - "The Day when neither wealth nor children will benefit, except one who comes to Allah with a sound heart."',
          quoteRefUr: 'سورۃ الشعراء ۲۶:۸۸-۸۹ - جس دن نہ مال کام آئے گا نہ اولاد، مگر جو اللہ کے حضور قلبِ سلیم لے کر آیا۔',
          bodyEn: [
            'People invest decades perfecting their homes, careers, and outer appearances, yet rarely inspect the state of the one organ Allah looks at directly: the heart.',
            'A Qalb-e-Saleem is a heart sound in faith, free from shirk, hypocrisy, arrogance, envy, and grudges, and filled with humility, mercy, and surrender to the decree of Allah.',
            'Every act of worship is meant to heal and soften this heart so that it meets its Creator in peace.'
          ],
          bodyUr: [
            'انسان اپنی زندگی کے کئی عشرے مکان، کاروبار اور ظاہری آرائش پر صرف کر دیتا ہے، لیکن اس دل کی خبر بہت کم لیتا ہے جسے اللہ تعالیٰ براہِ راست دیکھتے ہیں۔',
            'قلبِ سلیم وہ دل ہے جو شرک، نفاق، تکبر، حسد اور کینے سے پاک ہو اور عاجزی، رحمت اور رضا بالقضا سے معمور ہو۔',
            'تمام عبادات کا اصل مقصد اسی دل کو شفا دینا اور نرم بنانا ہے تاکہ یہ اپنے خالق سے اطمینان کے ساتھ ملاقات کرے۔'
          ]
        },
        {
          id: 'ch-2',
          num: 2,
          titleEn: 'Cleansing Rancor & Sleeping With a Pure Heart',
          titleUr: 'کینہ سے پاکی اور صاف دل کے ساتھ نیند',
          summaryEn: 'The prophetic lesson of pardoning fellow believers every night.',
          summaryUr: 'ہر رات مسلمانوں کو معاف کر کے سونے کی نبوی فضیلت اور برکت۔',
          quoteAr: 'وَلْيَعْفُوْا وَلْيَصْفَحُوْا اَلَا تُحِبُّوْنَ اَنْ يَّغْفِرَ اللّٰهُ لَكُمْ',
          quoteRefEn: 'Surah An-Nur 24:22 - "Let them pardon and overlook. Would you not like that Allah should forgive you?"',
          quoteRefUr: 'سورۃ النور ۲۴:۲۲ - چاہیے کہ وہ معاف کریں اور درگزر کریں، کیا تم پسند نہیں کرتے کہ اللہ تمہیں بخش دے؟',
          bodyEn: [
            'Holding grudges harms the one carrying the grudge far more than anyone else. Bitterness steals sleep, clouds worship, and narrows the heart.',
            'Make it a nightly habit before sleeping to say softly: "O Allah, I forgive every servant of Yours who has wronged or spoken ill of me for Your sake; forgive me too and grant me a sound heart."',
            'This single Sunnah transforms relationships and unlocks immense peace and answered prayers.'
          ],
          bodyUr: [
            'دل میں کینہ اور ناراضگی رکھنا کسی اور سے زیادہ خود اپنے آپ کو نقصان پہنچانا ہے۔ کدورت نیند خراب کرتی ہے، عبادت کی لذت چھین لیتی ہے اور دل کو تنگ کر دیتی ہے۔',
            'رات سونے سے پہلے معمول بنا لیں کہ دل سے کہیں: اے اللہ میں تیری رضا کے لیے تیرے ہر اس بندے کو معاف کرتا ہوں جس نے میرا دل دکھایا ہو، تو بھی مجھے معاف فرما اور قلبِ سلیم عطا فرما۔',
            'یہ ایک عظیم سنت رشتوں میں محبت، دل میں سکون اور دعاؤں کی قبولیت کا دروازہ کھول دیتی ہے۔'
          ]
        },
        {
          id: 'ch-3',
          num: 3,
          titleEn: 'Tawakkul: Medicine for Anxiety & Fear',
          titleUr: 'توکل: اضطراب اور خوف کا روحانی علاج',
          summaryEn: 'Resting the heart in Allah\'s wisdom while taking lawful, balanced effort.',
          summaryUr: 'جائز اسباب اختیار کرتے ہوئے نتائج کو اللہ کے سپرد کرنے کا سکون۔',
          quoteAr: 'وَمَنْ يَّتَوَكَّلْ عَلَى اللّٰهِ فَهُوَ حَسْبُهُ',
          quoteRefEn: 'Surah At-Talaq 65:3 - "And whoever relies upon Allah, then He is sufficient for him."',
          quoteRefUr: 'سورۃ الطلاق ۶۵:۳ - اور جو اللہ پر بھروسہ کرے تو اللہ اس کے لیے کافی ہے۔',
          bodyEn: [
            'Modern anxiety often stems from trying to control outcomes that belong solely to Allah. Islam teaches balanced effort with complete trust in Allah\'s decree.',
            'Do your honest part with excellence, pray Istikharah for major decisions, and leave the outcome peacefully to the Most Merciful. A heart anchored in Tawakkul remains calm even amid storms.'
          ],
          bodyUr: [
            'موجودہ دور کی ذہنی بے چینی کی بڑی وجہ ان نتائج پر قابو پانے کی کوشش ہے جو صرف اللہ کے اختیار میں ہیں۔ اسلام ہمیں جائز کوشش کے ساتھ اللہ کے فیصلے پر مکمل بھروسے کی تعلیم دیتا ہے۔',
            'اپنا فرض دیانت داری سے ادا کریں، اہم فیصلوں میں استخارہ کریں اور نتیجہ ارحم الراحمین کے سپرد کر دیں۔ توکل سے جڑا ہوا دل طوفانوں میں بھی مطمئن رہتا ہے۔'
          ]
        }
      ]
    },

    // =========================================================================
    // 6. STAGED BOOK #6 (Coming Soon - Ready for 1-Click Publish by Admin!)
    // =========================================================================
    {
      id: 'ba-adab-ba-naseeb',
      titleEn: 'Ba-Adab Ba-Naseeb (Etiquette & Fortune)',
      titleUr: 'با ادب با نصیب',
      subtitleEn: 'How Respect Toward Allah, Parents, Teachers & Elders Brings Barakah',
      subtitleUr: 'اللہ، رسول ﷺ، والدین، اساتذہ اور بڑوں کے ادب سے کامیابی و برکت کے راز',
      authorEn: AUTHOR_EN,
      authorUr: AUTHOR_UR,
      category: 'adaab',
      languages: ['en', 'ur'],
      status: 'coming_soon',
      isPopular: false,
      popularOrder: 6,
      popularTagEn: 'Family Classic',
      popularTagUr: 'خاندانی نصاب',
      sortOrder: 6,
      pagesApprox: 204,
      readMins: 28,
      coverStyle: 'amber-ink',
      coverTitleAr: 'بَا اَدَبْ بَا نَصِیْبْ',
      summaryEn: 'A beloved book illustrating through unforgettable real stories how Adab (reverence and good manners) toward Allah, the Qur\'an, parents, teachers, and elders is the secret behind every lasting success.',
      summaryUr: 'ایمان افروز واقعات کی روشنی میں ایک مقبول کتاب، جو بتاتی ہے کہ اللہ، قرآن، والدین، اساتذہ اور اکابر کا ادب ہی دینی و دنیوی کامیابی اور برکت کی اصل کنجی ہے۔',
      colophonEn: 'Ideal for students, families, and seekers. Admin can publish this volume anytime from the Admin Books Manager.',
      colophonUr: 'طلبہ، خاندانوں اور سالکین کے لیے بہترین مطالعہ۔ ایڈمن کسی بھی وقت ایڈمن پینل سے اسے شائع کر سکتے ہیں۔',
      keyTakeawaysEn: [
        'Respect (Adab) unlocks benefit from knowledge, worship, and righteous company.',
        'Serving parents with warmth and gentleness brings extraordinary barakah in life.',
        'Honoring teachers and scholars preserves the spiritual chain of knowledge.',
        'Good manners (Husn-ul-Khuluq) are among the heaviest deeds on the Scale.'
      ],
      keyTakeawaysUr: [
        'ادب کے بغیر علم، عبادت اور صحبت کا پورا نفع حاصل نہیں ہوتا۔',
        'والدین کی محبت اور نرمی سے خدمت زندگی میں بے پناہ برکت لاتی ہے۔',
        'اساتذہ اور علماء کا احترام علم کے فیض کو جاری رکھتا ہے۔',
        'حسنِ اخلاق قیامت کے دن میزان میں سب سے بھاری عمل ہوگا۔'
      ],
      pdfUrlEn: '',
      pdfUrlUr: '',
      externalUrl: 'https://www.tasawwuf.co/',
      chapters: [
        {
          id: 'ch-1',
          num: 1,
          titleEn: 'Why Adab Comes Before Everything',
          titleUr: 'ادب ہر چیز پر مقدم کیوں ہے',
          summaryEn: 'The classical maxim: the one who has Adab receives fortune and barakah.',
          summaryUr: 'بزرگوں کا آزمودہ اصول: با ادب با نصیب، بے ادب بے نصیب۔',
          quoteAr: 'وَقُوْلُوْا لِلنَّاسِ حُسْنًا',
          quoteRefEn: 'Surah Al-Baqarah 2:83 - "And speak to people good words."',
          quoteRefUr: 'سورۃ البقرہ ۲:۸۳ - اور لوگوں سے اچھی اور شائستہ بات کہو۔',
          bodyEn: [
            'The pious predecessors used to spend years learning Adab before advancing in subtle sciences, because knowledge without etiquette feeds the ego rather than illuminating the heart.',
            'Adab begins with honoring the symbols of Allah: the Noble Qur\'an, the Masjid, the call to prayer, and sacred knowledge, and flows naturally into gentle conduct with every human being.'
          ],
          bodyUr: [
            'ہمارے اسلاف علم حاصل کرنے سے پہلے برسوں ادب سیکھتے تھے، کیونکہ ادب کے بغیر علم دل کو روشن کرنے کے بجائے نفس میں تکبر پیدا کر دیتا ہے۔',
            'ادب کی ابتدا شعائرِ اللہ یعنی قرآنِ کریم، مسجد، اذان اور علمِ دین کے احترام سے ہوتی ہے اور پھر ہر انسان کے ساتھ شائستہ رویے کی صورت میں ظاہر ہوتی ہے۔'
          ]
        },
        {
          id: 'ch-2',
          num: 2,
          titleEn: 'Honoring Parents: The Door to Paradise',
          titleUr: 'والدین کا ادب اور خدمت: جنت کا دروازہ',
          summaryEn: 'Lowering the wing of humility and speaking with warmth to mother and father.',
          summaryUr: 'والدین کے سامنے عاجزی، نرم گفتگو اور دعاؤں کا خزانہ۔',
          quoteAr: 'وَقُلْ رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيٰنِيْ صَغِيْرًا',
          quoteRefEn: 'Surah Al-Isra 17:24 - "And say: My Lord, have mercy upon them as they brought me up when I was small."',
          quoteRefUr: 'سورۃ الاسراء ۱۷:۲۴ - اور دعا کرو: اے میرے رب ان دونوں پر رحم فرما جیسا کہ انہوں نے بچپن میں میری پرورش کی۔',
          bodyEn: [
            'After worshipping Allah alone, the Qur\'an immediately commands excellence toward parents. Speaking softly, listening patiently, never expressing irritation, and praying for them daily draw immense Divine favor.',
            'Many great scholars and saints attributed all their spiritual openings to a single heartfelt prayer made by their mother or father.'
          ],
          bodyUr: [
            'قرآنِ کریم نے اللہ کی عبادت کے فوراً بعد والدین کے ساتھ حسنِ سلوک کا حکم دیا ہے۔ ان سے نرمی سے بولنا، صبر سے ان کی بات سننا، اف تک نہ کہنا اور روزانہ ان کے لیے دعا کرنا عظیم سعادت ہے۔',
            'بے شمار اکابر علماء اور اولیاء اللہ نے اپنی تمام روحانی فتوحات کو اپنے والدین کی ایک سچی دعا کا ثمر قرار دیا ہے۔'
          ]
        },
        {
          id: 'ch-3',
          num: 3,
          titleEn: 'Etiquette Toward Teachers, Elders & Guests',
          titleUr: 'اساتذہ، اکابر اور مہمانوں کا ادب',
          summaryEn: 'How humble service and respectful listening attract enduring spiritual benefit.',
          summaryUr: 'تواضع، خاموش توجہ اور حسنِ استقبال سے فیض اور برکت کا حصول۔',
          quoteAr: 'وَعِبَادُ الرَّحْمٰنِ الَّذِيْنَ يَمْشُوْنَ عَلَى الْاَرْضِ هَوْنًا',
          quoteRefEn: 'Surah Al-Furqan 25:63 - "And the servants of the Most Merciful are those who walk upon the earth humbly."',
          quoteRefUr: 'سورۃ الفرقان ۲۵:۶۳ - اور رحمٰن کے بندے وہ ہیں جو زمین پر عاجزی کے ساتھ چلتے ہیں۔',
          bodyEn: [
            'True learners never argue harshly with their teachers or elders. Listening attentively, expressing gratitude, honoring guests cheerfully, and showing kindness to juniors reflect the prophetic nobility of Islam.',
            'Make Adab a hallmark of your home so children absorb respect naturally by seeing it practiced every day.'
          ],
          bodyUr: [
            'سچا طالبِ علم اپنے اساتذہ اور بڑوں سے سخت لہجے میں بحث نہیں کرتا۔ توجہ سے سننا، شکر گزاری، مہمان کی خوش دلی سے تکریم اور چھوٹوں پر شفقت اسلامی شرافت کی علامت ہے۔',
            'اپنے گھر میں ادب کا ایسا ماحول بنائیں کہ بچے روزانہ دیکھ کر فطری طور پر احترام اور شائستگی سیکھ لیں۔'
          ]
        }
      ]
    },

    // =========================================================================
    // 7. STAGED BOOK #7 (Coming Soon - Ready for 1-Click Publish by Admin!)
    // =========================================================================
    {
      id: 'mamulaat-e-naqshbandiyyah',
      titleEn: "Ma'mulat-e-Naqshbandiyyah",
      titleUr: 'معمولاتِ نقشبندیہ',
      subtitleEn: 'Daily Practices, Muraqabah, Lataif & Structured Routine of a Saalik',
      subtitleUr: 'سالکینِ نقشبندیہ کے روزانہ معمولات، مراقبہ، لطائف اور منظم روحانی جدول',
      authorEn: AUTHOR_EN,
      authorUr: AUTHOR_UR,
      category: 'sulook',
      languages: ['en', 'ur'],
      status: 'coming_soon',
      isPopular: false,
      popularOrder: 7,
      popularTagEn: 'Saalik Guide',
      popularTagUr: 'رہنمائے سالک',
      sortOrder: 7,
      pagesApprox: 180,
      readMins: 26,
      coverStyle: 'forest-sage',
      coverTitleAr: 'مَعْمُوْلَاتِ نَقْشْبَنْدِیَّہ',
      summaryEn: 'A practical handbook detailing the daily Naqshbandi Mujaddidi Ma\'mulat: Muraqabah, daily Tasbihat, Qur\'an Tilawat, Wuquf-e-Qalbi, and Rabt-e-Shaikh for steady lifelong consistency.',
      summaryUr: 'سلسلہ عالیہ نقشبندیہ مجددیہ کے روزانہ معمولات یعنی مراقبہ، تسبیحات، تلاوتِ قرآن، وقوفِ قلبی اور ربطِ شیخ پر جامع اور آسان عملی رہنما کتاب۔',
      colophonEn: 'Pairs directly with the 5 Naqshbandi Ma\'mulat section inside Al-Ehsan. Admin can publish this volume anytime from the Admin Books Manager.',
      colophonUr: 'الاحسان ایپ کے ۵ نقشبندی معمولات کے حصے کے ساتھ براہِ راست مربوط۔ ایڈمن کسی بھی وقت اسے شائع کر سکتے ہیں۔',
      keyTakeawaysEn: [
        'Consistency in a manageable daily routine outperforms irregular bursts of effort.',
        'The 5 core Naqshbandi pillars keep heart, tongue, and daily life aligned with Allah.',
        'Muraqabah trains silent presence and awareness of Allah\'s constant nearness.',
        'Regular Rabt-e-Shaikh and Digital Parchi reflection sustain steady growth.'
      ],
      keyTakeawaysUr: [
        'معتدل روزانہ معمولات پر مستقل مزاجی بے ترتیب زیادہ محنت سے بہتر ہے۔',
        'پانچ بنیادی نقشبندی معمولات دل، زبان اور روزمرہ زندگی کو اللہ سے جوڑے رکھتے ہیں۔',
        'مراقبہ خاموش حضوری اور اللہ کے قرب کا احساس بیدار کرتا ہے۔',
        'باقاعدہ ربطِ شیخ اور روزانہ پرچی کا محاسبہ روحانی ترقی کو مستحکم رکھتا ہے۔'
      ],
      pdfUrlEn: '',
      pdfUrlUr: '',
      externalUrl: 'https://www.tasawwuf.co/',
      chapters: [
        {
          id: 'ch-1',
          num: 1,
          titleEn: 'The Five Pillars of Daily Naqshbandi Ma\'mulat',
          titleUr: 'روزانہ نقشبندی معمولات کے پانچ ستون',
          summaryEn: 'Overview of Muraqabah, Tasbihat, Tilawat, Wuquf-e-Qalbi, and Rabt-e-Shaikh.',
          summaryUr: 'مراقبہ، تسبیحات، تلاوت، وقوفِ قلبی اور ربطِ شیخ کا جامع تعارف۔',
          quoteAr: 'يٰۤاَيُّهَا الَّذِيْنَ اٰمَنُوا اذْكُرُوا اللّٰهَ ذِكْرًا كَثِيْرًا',
          quoteRefEn: 'Surah Al-Ahzab 33:41 - "O believers, remember Allah with abundant remembrance."',
          quoteRefUr: 'سورۃ الاحزاب ۳۳:۴۱ - اے ایمان والو اللہ کا کثرت سے ذکر کرو۔',
          bodyEn: [
            'The Naqshbandi daily schedule is crafted with prophetic mercy so that students, workers, homemakers, and elders can all maintain it without strain.',
            'Its five pillars work in harmony: quiet Muraqabah illuminates the heart, daily Tasbihat (100x Istighfar, 100x Durood, 100x Kalima) purify the tongue and soul, daily Qur\'an Tilawat anchors guidance, Wuquf-e-Qalbi preserves awareness throughout work, and Rabt-e-Shaikh provides steady mentorship.'
          ],
          bodyUr: [
            'نقشبندی معمولات کا نظام ایسی شفقت اور اعتدال سے ترتیب دیا گیا ہے کہ طلبہ، ملازمت پیشہ افراد، خواتین اور بزرگ سب آسانی سے اس کی پابندی کر سکتے ہیں۔',
            'اس کے پانچ ستون مل کر کام کرتے ہیں: مراقبہ دل کو منور کرتا ہے، روزانہ تسبیحات (استغفار، درود اور کلمہ سو سو بار) روح کو پاکیزہ بناتی ہیں، تلاوتِ قرآن ہدایت کو تازہ رکھتی ہے، وقوفِ قلبی کاروبار میں بھی یادِ الٰہی قائم رکھتا ہے اور ربطِ شیخ محفوظ رہنمائی فراہم کرتا ہے۔'
          ]
        },
        {
          id: 'ch-2',
          num: 2,
          titleEn: 'Etiquette of Muraqabah & Silent Zikr',
          titleUr: 'مراقبہ اور ذکرِ قلبی کے آداب',
          summaryEn: 'Preparing with Wudu, calm posture, Qiblah direction, and gentle focus without force.',
          summaryUr: 'وضو، قبلہ رخ نشست، سکون اور بغیر تکلف کے دل کو اللہ کی طرف متوجہ کرنا۔',
          quoteAr: 'وَهُوَ مَعَكُمْ اَيْنَ مَا كُنْتُمْ',
          quoteRefEn: 'Surah Al-Hadid 57:4 - "And He is with you wherever you are."',
          quoteRefUr: 'سورۃ الحدید ۵۷:۴ - اور تم جہاں کہیں بھی ہو وہ تمہارے ساتھ ہے۔',
          bodyEn: [
            'Sit peacefully in a quiet place with Wudu if possible, facing Qiblah, eyes gently closed, and release worldly worries for a few dedicated minutes.',
            'Do not fight stray thoughts aggressively; simply ignore them and softly turn your heart back toward Allah. Over weeks of calm regularity, the heart grows noticeably still and luminous.'
          ],
          bodyUr: [
            'ممکن ہو تو باوضو، قبلہ رخ کسی پرسکون جگہ پر اطمینان سے بیٹھ جائیں، آنکھیں نرمی سے بند کر لیں اور چند منٹ کے لیے دنیاوی فکروں کو ایک طرف رکھ دیں۔',
            'غیر ضروری خیالات سے زبردستی نہ لڑیں بلکہ ان کی طرف توجہ نہ دیں اور نرمی سے دل کو اللہ کی طرف متوجہ رکھیں۔ چند ہفتوں کی مستقل مزاجی سے دل میں نمایاں سکون اور نور پیدا ہونے لگتا ہے۔'
          ]
        },
        {
          id: 'ch-3',
          num: 3,
          titleEn: 'Keeping Consistency During Travel & Busy Days',
          titleUr: 'سفر اور مصروف ایام میں معمولات کی پابندی',
          summaryEn: 'How to protect your core routine even on hectic days without burnout.',
          summaryUr: 'مصروفیت اور سفر میں بھی بنیادی معمولات کو جاری رکھنے کے آسان طریقے۔',
          quoteAr: 'فَاسْتَقِمْ كَمَاۤ اُمِرْتَ',
          quoteRefEn: 'Surah Hud 11:112 - "So remain on a right course as you have been commanded."',
          quoteRefUr: 'سورۃ ہود ۱۱:۱۱۲ - پس آپ استقامت اختیار کیجیے جیسا کہ آپ کو حکم دیا گیا ہے۔',
          bodyEn: [
            'The deeds most beloved to Allah are those done consistently, even if small. When traveling or facing illness, fulfill your core Awrad gently without abandoning the connection altogether.',
            'Review your weekly Digital Parchi calmly, thank Allah for every day of Tawfiq, and renew your intention each morning.'
          ],
          bodyUr: [
            'اللہ کے نزدیک سب سے محبوب عمل وہ ہے جو مستقل کیا جائے چاہے تھوڑا ہی ہو۔ سفر یا بیماری کے ایام میں نرمی کے ساتھ بنیادی اوراد جاری رکھیں اور سلسلہ بالکل منقطع نہ ہونے دیں۔',
            'ہفتے میں ایک بار اپنی ڈیجیٹل پرچی کا جائزہ لیں، توفیق پر اللہ کا شکر ادا کریں اور ہر صبح نئے اخلاص کے ساتھ نیت تازہ کریں۔'
          ]
        }
      ]
    }
  ];

  global.AE_BOOKS_CATALOG = {
    version: 1,
    authorEn: AUTHOR_EN,
    authorUr: AUTHOR_UR,
    totalLibraryNoteEn: '4 launched books available now, with many more works of Hazrath Peer Zulfiqar Ahmad Naqshbandi (DB) prepared and added by administration.',
    totalLibraryNoteUr: 'فی الحال ۴ کتب شائع کی گئی ہیں، جبکہ حضرت پیر ذوالفقار احمد نقشبندی دامت برکاتہم کی مزید متعدد کتب ترتیب دی جا رہی ہیں اور انتظامیہ کے ذریعے شامل کی جائیں گی۔',
    books: BOOKS
  };
})(typeof window !== 'undefined' ? window : globalThis);
