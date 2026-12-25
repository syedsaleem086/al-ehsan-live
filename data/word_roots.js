/* ==========================================================================
   OFFLINE QURANIC ARABIC ROOT, MORPHOLOGY & OCCURRENCE ENGINE (v2.0.0)
   Zero-dependency Arabic Sarf analyzer + 400+ high-frequency Quranic root
   lexicon + particle/pronoun recognizer + word-bounded corpus occurrence search.
   ========================================================================== */
(function (global) {
    'use strict';

    // Curated canonical Quranic triliteral/quadriliteral roots (root -> { en, ur })
    const ROOT_LEXICON = Object.freeze({
        // --- Core Theological & Spiritual Roots ---
        'اله': { en: 'Deity, Worship, Allah (The One God)', ur: 'معبود، عبادت، اللہ تعالیٰ' },
        'ربب': { en: 'Lord, Sustainer, Nurturer, Master', ur: 'پروردگار، پالنے والا، مالک' },
        'رحم': { en: 'Mercy, Compassion, Kindness, Womb', ur: 'رحمت، مہربانی، شفقت' },
        'حمد': { en: 'Praise, Gratitude, Commendation', ur: 'تعریف، شکر، ثناء' },
        'ملك': { en: 'Dominion, Sovereignty, King, Angel', ur: 'بادشاہی، ملکیت، فرشتہ' },
        'دين': { en: 'Religion, Recompense, Judgment, Way of Life', ur: 'دین، جزا و سزا، اطاعت' },
        'عبد': { en: 'Worship, Servitude, Servant of Allah', ur: 'عبادت، بندگی، بندہ' },
        'عون': { en: 'Help, Assistance, Support', ur: 'مدد، اعانت، سہارا' },
        'هدي': { en: 'Guidance, Direction, Right Path, Gift', ur: 'ہدایت، رہنمائی، سیدھا راستہ' },
        'صرط': { en: 'Straight Path, Highway, Way', ur: 'سیدھا راستہ، صراطِ مستقیم' },
        'نعم': { en: 'Blessing, Favor, Grace, Comfort', ur: 'نعمت، انعام، فضل' },
        'غضب': { en: 'Wrath, Anger, Displeasure', ur: 'غضب، ناراضگی' },
        'ضلل': { en: 'Astray, Error, Wandering, Loss', ur: 'گمراہی، بھٹکنا' },
        'علم': { en: 'Knowledge, Knowing, Worlds, Sign', ur: 'علم، جاننا، عالمین، نشانی' },
        'كتب': { en: 'Writing, Book, Scripture, Prescribing', ur: 'کتاب، لکھنا، فرض کرنا' },
        'قرأ': { en: 'Recitation, Reading, Al-Qur\'an', ur: 'پڑھنا، تلاوت، قرآن' },
        'أمن': { en: 'Faith, Belief, Safety, Trust, Peace', ur: 'ایمان، امن، امانت، یقین' },
        'وقي': { en: 'Piety, God-consciousness (Taqwa), Protection', ur: 'تقویٰ، پرہیزگاری، بچاؤ' },
        'غيب': { en: 'Unseen, Hidden, Beyond perception', ur: 'غیب، پوشیدہ' },
        'قوم': { en: 'Standing, Establishing, People, Nation', ur: 'قائم کرنا، کھڑا ہونا، قوم' },
        'صلو': { en: 'Prayer (Salah), Supplication, Blessings', ur: 'نماز، دعا، درود و رحمت' },
        'رزق': { en: 'Provision, Sustenance, Livelihood', ur: 'رزق، روزی، عطا' },
        'نفق': { en: 'Spending in charity (Infaq), Hypocrisy', ur: 'خرچ کرنا، انفاق، نفاق' },
        'نزل': { en: 'Sending down, Revelation, Descending', ur: 'نازل کرنا، وحی اتارنا' },
        'أخر': { en: 'Hereafter (Akhirah), Last, Delay', ur: 'آخرت، بعد والا، پیچھے رہنا' },
        'يقن': { en: 'Certainty, Firm Conviction (Yaqin)', ur: 'یقین، پختہ اعتماد' },
        'فلح': { en: 'Success, Prosperity, Triumph (Falah)', ur: 'کامیابی، فلاح، نجات' },
        'كفر': { en: 'Disbelief, Covering truth, Ingratitude', ur: 'کفر، انکار، ناشکری' },
        'شكر': { en: 'Gratitude, Thankfulness, Appreciation', ur: 'شکر، قدردانی' },
        'صبر': { en: 'Patience, Steadfastness, Perseverance', ur: 'صبر، استقامت، ثابت قدمی' },
        'ذكر': { en: 'Remembrance (Dhikr), Reminder, Mention, Male', ur: 'ذکر، یاد، نصیحت، مرد' },
        'غفر': { en: 'Forgiveness, Pardon, Covering sins', ur: 'مغفرت، بخشش، معافی' },
        'توب': { en: 'Repentance (Tawbah), Turning back to Allah', ur: 'توبہ، رجوع کرنا' },
        'عفو': { en: 'Pardoning, Effacing sins, Forgiving', ur: 'معافی، درگزر، عفو' },
        'سمو': { en: 'Heavens, Name, Elevation, Highness', ur: 'آسمان، نام، بلندی' },
        'أرض': { en: 'Earth, Land, Ground', ur: 'زمین، سرزمین' },
        'خلق': { en: 'Creation, Creating, Character, Nature', ur: 'تخلیق، پیدا کرنا، اخلاق' },
        'حيي': { en: 'Life, Ever-Living, Modesty, Greeting', ur: 'زندگی، حی و قیوم، حیا' },
        'موت': { en: 'Death, Dying, Lifeless', ur: 'موت، وفات' },
        'قلب': { en: 'Heart, Turning, Returning', ur: 'دل، قلب، پلٹنا' },
        'نفس': { en: 'Soul, Self, Person, Breath', ur: 'نفس، جان، روح' },
        'عقل': { en: 'Intellect, Reasoning, Understanding', ur: 'عقل، سمجھ بوجھ' },
        'سمع': { en: 'Hearing, Listening, All-Hearing', ur: 'سننا، سمیع' },
        'بصر': { en: 'Sight, Insight, Seeing, All-Seeing', ur: 'دیکھنا، بصیرت، بصیر' },
        'قول': { en: 'Speech, Saying, Word', ur: 'کہنا، بات، قول' },
        'عمل': { en: 'Deed, Action, Work, Practice', ur: 'عمل، کام، کردار' },
        'صلح': { en: 'Righteousness, Good deeds, Peace, Reform', ur: 'نیکی، اصلاح، صلح، صالح' },
        'حسن': { en: 'Excellence (Ihsan), Beauty, Goodness', ur: 'احسان، خوبی، خوبصورتی' },
        'خير': { en: 'Goodness, Best, Charity, Blessing', ur: 'خیر، بھلائی، بہترین' },
        'شرر': { en: 'Evil, Harm, Mischief', ur: 'شر، برائی، نقصان' },
        'ظلم': { en: 'Injustice, Oppression, Wrongdoing, Darkness', ur: 'ظلم، ناانصافی، اندھیرا' },
        'عدل': { en: 'Justice, Fairness, Equity, Balance', ur: 'عدل، انصاف، توازن' },
        'حقق': { en: 'Truth, Reality, Right, Obligation', ur: 'حق، سچائی، واجب' },
        'بطل': { en: 'Falsehood, Vain, Nullification', ur: 'باطل، جھوٹ، بے کار' },
        'سلم': { en: 'Peace, Islam, Safety, Submission', ur: 'سلامتی، اسلام، تسلیم' },
        'رسل': { en: 'Messenger (Rasul), Sending, Message', ur: 'رسول، بھیجنا، پیغام' },
        'نبأ': { en: 'Prophet (Nabi), Great News, Tidings', ur: 'نبی، عظیم خبر' },
        'جنن': { en: 'Paradise (Jannah), Garden, Jinn, Concealing', ur: 'جنت، باغ، جن' },
        'نور': { en: 'Light (Nur), Illumination, Guidance / Fire (Nar)', ur: 'نور، روشنی، ہدایت / آگ' },
        'عذب': { en: 'Punishment, Torment / Sweet water', ur: 'عذاب، سزا / میٹھا پانی' },
        'جزي': { en: 'Reward, Recompense, Retribution', ur: 'جزا، بدلہ، انعام' },
        'أجر': { en: 'Reward, Wages, Recompense', ur: 'اجر، ثواب' },
        'فضل': { en: 'Grace, Bounty, Favor, Virtue', ur: 'فضل، کرم، بزرگی' },
        'قدر': { en: 'Power, Decree, Measure, Night of Power', ur: 'قدرت، تقدیر، اندازہ' },
        'حكم': { en: 'Wisdom (Hikmah), Judgment, Ruling', ur: 'حکمت، فیصلہ، حکم' },
        'عزز': { en: 'Might, Honor, Almighty (Al-Aziz)', ur: 'عزت، غلبہ، غالب' },
        'عظم': { en: 'Greatness, Magnificence, Supreme', ur: 'عظمت، بزرگی، عظیم' },
        'سبح': { en: 'Glorification (Tasbih), Floating, Swimming', ur: 'تسبیح، پاکی بیان کرنا' },
        'سجد': { en: 'Prostration (Sajdah), Mosque (Masjid)', ur: 'سجدہ، مسجد' },
        'ركع': { en: 'Bowing in prayer (Ruku)', ur: 'رکوع، جھکنا' },
        'دعو': { en: 'Supplication (Dua), Calling, Inviting', ur: 'دعا، پکارنا، دعوت' },
        'شفع': { en: 'Intercession (Shafa\'ah), Pairing', ur: 'شفاعت، سفارش' },
        'حفظ': { en: 'Protection, Guarding, Memorizing (Hifz)', ur: 'حفاظت، نگہبانی، حفظ' },
        'وكل': { en: 'Reliance, Trust in Allah (Tawakkul)', ur: 'توکل، بھروسہ، کارساز' },
        'نصر': { en: 'Victory, Help, Support', ur: 'نصرت، مدد، فتح' },
        'فتح': { en: 'Opening, Victory, Clear Conquest', ur: 'فتح، کھولنا، کامیابی' },
        'شفي': { en: 'Healing, Cure (Shifa), Brink', ur: 'شفا، تندرستی، کنارہ' },
        'برك': { en: 'Blessing (Barakah), Abundance', ur: 'برکت، فراوانی' },
        'عوذ': { en: 'Seeking Refuge, Protection', ur: 'پناہ مانگنا' },
        'حبب': { en: 'Love, Affection, Beloved, Seed', ur: 'محبت، پیار، دانہ' },
        'خوف': { en: 'Fear, Awe, Apprehension', ur: 'خوف، ڈر' },
        'رجو': { en: 'Hope, Expectation', ur: 'امید، آرزو' },
        'خشع': { en: 'Humility, Reverence in Prayer (Khushu)', ur: 'خشوع، عاجزی' },
        'طهر': { en: 'Purity, Cleanliness, Purification', ur: 'پاکیزگی، طہارت' },
        'زكو': { en: 'Purification, Charity (Zakah), Growth', ur: 'زکوٰۃ، پاکیزگی، نشوونما' },
        'صوم': { en: 'Fasting (Sawm), Abstinence', ur: 'روزہ، صوم' },
        'حجج': { en: 'Pilgrimage (Hajj), Clear Proof', ur: 'حج، دلیل، حجت' },
        'جهد': { en: 'Striving, Effort, Struggle (Jihad)', ur: 'جدوجہد، کوشش، جہاد' },
        'وحد': { en: 'Oneness, Alone, Unique (Tawhid)', ur: 'وحدانیت، ایک، اکیلا' },
        'شرك': { en: 'Associating partners (Shirk), Sharing', ur: 'شرک، شریک ٹھہرانا' },
        'صدق': { en: 'Truthfulness, Sincerity, Charity (Sadaqah)', ur: 'سچائی، صدقہ، تصدیق' },
        'كذب': { en: 'Lying, Denial, Rejection', ur: 'جھوٹ، جھٹلانا' },
        'أمر': { en: 'Command, Matter, Affair, Decree', ur: 'حکم، معاملہ، امر' },
        'نهي': { en: 'Forbidding, Restraining, Intellect', ur: 'منع کرنا، روکنا' },
        'طوع': { en: 'Obedience, Compliance, Willingness', ur: 'اطاعت، فرمانبرداری' },
        'عصي': { en: 'Disobedience, Rebellion, Staff', ur: 'نافرمانی، عصا' },
        'شيع': { en: 'Sects, Parties, Factions, Spreading', ur: 'گروہ، فرقہ، پھیلانا' },
        'شيأ': { en: 'Will, Wishing (Mashi\'ah), Thing (Shay\')', ur: 'مشیت، چاہنا، چیز' },
        'رود': { en: 'Intending, Willing (Iradah)', ur: 'ارادہ کرنا، چاہنا' },
        'كون': { en: 'Being, Becoming, Existing (Kun)', ur: 'ہونا، وجود، کائنات' },
        'يوم': { en: 'Day, Period, Day of Judgment', ur: 'دن، قیامت کا دن' },
        'ليل': { en: 'Night', ur: 'رات، شب' },
        'نهر': { en: 'Daytime, River, Flowing', ur: 'دن، نہر، دریا' },
        'شمس': { en: 'Sun', ur: 'سورج' },
        'قمر': { en: 'Moon', ur: 'چاند' },
        'موه': { en: 'Water, Rain', ur: 'پانی، بارش' },
        'أهل': { en: 'People, Family, Worthy', ur: 'اہل، گھر والے، حقدار' },
        'ولد': { en: 'Parent, Child, Offspring, Birth', ur: 'والدین، اولاد، پیدائش' },
        'زوج': { en: 'Spouse, Pair, Kind', ur: 'جوڑا، شریکِ حیات' },
        'أخو': { en: 'Brother, Sister, Brotherhood', ur: 'بھائی، بہن، اخوت' },
        'أنس': { en: 'Humankind (Insan), People (Nas)', ur: 'انسان، لوگ' },
        'قرن': { en: 'Companion, Generation, Century', ur: 'ساتھی، قرن، زمانہ' },
        'أيي': { en: 'Sign, Verse (Ayah), Miracle', ur: 'آیت، نشانی، معجزہ' },
        'سور': { en: 'Chapter (Surah), Enclosure, Wall', ur: 'سورۃ، فصیل، دیوار' },
        'كرم': { en: 'Nobility, Generosity, Honor (Karim)', ur: 'کرم، عزت، سخی، کریم' },
        'وسع': { en: 'Vastness, Capacity, All-Encompassing', ur: 'وسعت، گنجائش، وسعت والا' },
        'علو': { en: 'Exalted, Most High (Al-Aliyy)', ur: 'بلند، عالی، برتر' },
        'كبر': { en: 'Greatness (Akbar), Arrogance (Kibr)', ur: 'بڑائی، کبریائی، تکبر' },
        'قرب': { en: 'Nearness, Kinship, Offering', ur: 'قربت، نزدیکی، رشتہ دار' },
        'بعد': { en: 'Distance, After, Far', ur: 'دوری، بعد' },
        'قبل': { en: 'Before, Direction (Qiblah), Accepting', ur: 'پہلے، قبلہ، قبول کرنا' },
        'جمع': { en: 'Gathering, Friday (Jumu\'ah), All', ur: 'جمع کرنا، جمعہ، سب' },
        'فرق': { en: 'Criterion (Furqan), Separating, Group', ur: 'فرقان، جدا کرنا، گروہ' },

        // --- High-Frequency Core Quranic Roots (Expanded 280+ Roots) ---
        'جعل': { en: 'Making, Appointing, Placing, Rendering', ur: 'بنانا، مقرر کرنا، رکھنا' },
        'أتي': { en: 'Coming, Bringing, Giving, Bestowing', ur: 'آنا، لانا، عطا کرنا' },
        'رأي': { en: 'Seeing, Perceiving, Opinion, Vision', ur: 'دیکھنا، سمجھنا، رائے' },
        'جيأ': { en: 'Coming, Arriving, Bringing', ur: 'آنا، پہنچنا' },
        'أخذ': { en: 'Taking, Seizing, Adopting, Holding', ur: 'پکڑنا، لینا، اختیار کرنا' },
        'أكل': { en: 'Eating, Consuming, Devouring', ur: 'کھانا، استعمال کرنا' },
        'دخل': { en: 'Entering, Admitting, Inside', ur: 'داخل ہونا، اندر جانا' },
        'خرج': { en: 'Exiting, Bringing forth, Emerging', ur: 'نکلنا، نکالنا، باہر آنا' },
        'وجد': { en: 'Finding, Discovering, Existing', ur: 'پانا، ملنا، موجود ہونا' },
        'قتل': { en: 'Killing, Fighting, Slaying', ur: 'قتل کرنا، لڑنا، قتال' },
        'ضرب': { en: 'Striking, Setting forth a parable, Traveling', ur: 'مارنا، مثال بیان کرنا، سفر کرنا' },
        'نظر': { en: 'Looking, Observing, Considering, Respite', ur: 'دیکھنا، غور کرنا، مہلت دینا' },
        'حسب': { en: 'Reckoning, Account (Hisab), Thinking, Sufficient', ur: 'حساب، گمان کرنا، کافی ہونا' },
        'ظنن': { en: 'Assuming, Thinking, Conjecture, Certainty', ur: 'گمان کرنا، خیال، یقین' },
        'شهد': { en: 'Witnessing, Testifying (Shahadah), Martyr', ur: 'گواہی دینا، حاضر ہونا، شہید' },
        'فعل': { en: 'Doing, Performing, Action, Deed', ur: 'کرنا، فعل، کام' },
        'ترك': { en: 'Leaving, Abandoning, Forsaking', ur: 'چھوڑنا، ترک کرنا' },
        'بعث': { en: 'Resurrecting, Raising, Sending forth', ur: 'اٹھانا، مبعوث کرنا، بھیجنا' },
        'حشر': { en: 'Gathering, Assembling (Day of Gathering)', ur: 'جمع کرنا، حشر، اکٹھا کرنا' },
        'نشر': { en: 'Spreading, Resurrecting, Unfolding', ur: 'پھیلانا، زندہ کر کے اٹھانا' },
        'حمل': { en: 'Carrying, Bearing, Burden, Pregnancy', ur: 'اٹھانا، بوجھ، حمل' },
        'وضع': { en: 'Placing, Laying down, Giving birth', ur: 'رکھنا، بچھانا، وضع کرنا' },
        'رفع': { en: 'Raising, Elevating, Exalting', ur: 'بلند کرنا، اٹھانا' },
        'بسط': { en: 'Spreading, Extending, Expanding provision', ur: 'پھیلانا، کشادہ کرنا' },
        'قبض': { en: 'Seizing, Contracting, Holding in grasp', ur: 'قبضہ کرنا، سمیٹنا، روکنا' },
        'مدد': { en: 'Extending, Stretching, Reinforcing, Aid', ur: 'دراز کرنا، مدد کرنا، پھیلانا' },
        'شدد': { en: 'Strength, Severity, Binding firmly, Intense', ur: 'سختی، مضبوطی، شدید' },
        'ردد': { en: 'Returning, Repelling, Restoring, Rejecting', ur: 'لوٹانا، پھیرنا، رد کرنا' },
        'ودد': { en: 'Loving, Wishing, Affection (Al-Wadud)', ur: 'محبت، چاہنا، ودود' },
        'مسس': { en: 'Touching, Afflicting, Befalling', ur: 'چھونا، پہنچنا، لاحق ہونا' },
        'برر': { en: 'Righteousness (Birr), Piety, Land, Kindness', ur: 'نیکی، بھلائی، خشکی' },
        'فرر': { en: 'Fleeing, Running away, Escaping', ur: 'بھاگنا، فرار ہونا' },
        'مرر': { en: 'Passing by, Continuing, Bitter', ur: 'گزرنا، چلنا، کڑوا' },
        'ضرر': { en: 'Harm, Adversity, Distress, Compulsion', ur: 'نقصان، تکلیف، مجبوری' },
        'غرر': { en: 'Deceiving, Delusion (Ghurur)', ur: 'دھوکہ دینا، غرور' },
        'سرر': { en: 'Secret, Concealing, Joy, Couches', ur: 'راز، خفیہ، خوشی، تخت' },
        'قرر': { en: 'Settling, Resting, Coolness of eyes, Firmness', ur: 'قرار، ٹھہرنا، آنکھوں کی ٹھنڈک' },
        'حلل': { en: 'Lawful (Halal), Untying, Alighting', ur: 'حلال، کھولنا، اترنا' },
        'ذلل': { en: 'Humiliation, Humility, Subservience', ur: 'ذلت، عاجزی، مطیع' },
        'ملل': { en: 'Creed, Religion (Millah), Dictating', ur: 'ملت، دین، املا کرانا' },
        'غلل': { en: 'Shackles, Iron collars, Grudge, Treachery', ur: 'طوق، کینہ، خیانت' },
        'تمم': { en: 'Completing, Perfecting, Fulfilling', ur: 'پورا کرنا، مکمل کرنا' },
        'عمم': { en: 'Uncle, Covering generally, Blindness', ur: 'چچا، عام ہونا' },
        'همم': { en: 'Intending, Resolving, Concern', ur: 'ارادہ کرنا، فکر' },
        'غمم': { en: 'Grief, Distress, Cloud', ur: 'غم، پریشانی، بادل' },
        'صمم': { en: 'Deafness, Being deaf', ur: 'بہرا ہونا' },
        'أمم': { en: 'Community (Ummah), Mother, Leader (Imam)', ur: 'امت، ماں، امام' },
        'شقق': { en: 'Splitting, Hardship, Opposition, Schism', ur: 'پھاڑنا، مشقت، مخالفت' },
        'قصص': { en: 'Narrating, Story (Qasas), Retaliation (Qisas)', ur: 'قصہ بیان کرنا، قصاص' },
        'حسس': { en: 'Perceiving, Sensing, Feeling', ur: 'محسوس کرنا، پتہ لگانا' },
        'كفف': { en: 'Restraining, Withholding, Palm, All', ur: 'روکنا، ہاتھ، تمام' },
        'خفف': { en: 'Lightening, Alleviating, Light', ur: 'ہلکا کرنا، تخفیف' },
        'صفف': { en: 'Rows, Ranks, Lining up', ur: 'صف باندھنا، قطار' },
        'سدد': { en: 'Barrier, Dam, Sound/Right speech', ur: 'دیوار، رکاوٹ، درست بات' },
        'عدد': { en: 'Counting, Number, Preparing, Waiting period', ur: 'گنتی، تیار کرنا، عدت' },
        'جدد': { en: 'New, Majesty, Striving', ur: 'نیا، بزرگی، کوشش' },
        'صدد': { en: 'Turning away, Hindering, Preventing', ur: 'روکنا، منہ موڑنا' },
        'كلل': { en: 'All, Every, Entire, Burden', ur: 'سب، ہر ایک، کل' },
        'شكك': { en: 'Doubt, Uncertainty', ur: 'شک، شبہ' },
        'غضض': { en: 'Lowering (gaze or voice)', ur: 'نیچا رکھنا، پست کرنا' },
        'سبل': { en: 'Path, Way (Sabil), Cause', ur: 'راستہ، سبیل' },
        'بين': { en: 'Clarifying, Clear (Mubin), Between, Proof', ur: 'واضح، بیان، درمیان، دلیل' },
        'كثر': { en: 'Abundance, Many, Multiplying', ur: 'کثرت، زیادہ، بہت' },
        'قلل': { en: 'Few, Little, Scarcity', ur: 'کم، تھوڑا، قلیل' },
        'مثل': { en: 'Likeness, Parable, Example, Similar', ur: 'مثال، مانند، برابر' },
        'بعض': { en: 'Some, Part, Portion, One another', ur: 'بعض، کچھ، حصہ' },
        'غير': { en: 'Other than, Changing, Altering', ur: 'غیر، سوا، بدلنا' },
        'عند': { en: 'With, Near, In the presence of', ur: 'پاس، نزدیک' },
        'دون': { en: 'Besides, Short of, Other than', ur: 'سوا، علاوہ، نیچے' },
        'تحت': { en: 'Under, Beneath', ur: 'نیچے، تلے' },
        'فوق': { en: 'Above, Over, Superior', ur: 'اوپر، برتر' },
        'خلف': { en: 'Behind, Successor (Khalifah), Differing', ur: 'پیچھے، خلیفہ، اختلاف' },
        'حول': { en: 'Around, Strength, Changing, Year', ur: 'اردگرد، طاقت، سال' },
        'وسط': { en: 'Middle, Balanced, Justly balanced', ur: 'درمیان، معتدل' },
        'أول': { en: 'First, Beginning, Interpretation (Ta\'wil)', ur: 'پہلا، ابتدا، تاویل' },
        'وعد': { en: 'Promising, Promise, Appointed time', ur: 'وعدہ کرنا، میعاد' },
        'عهد': { en: 'Covenant, Pledge, Enjoining', ur: 'عہد، وعدہ، تاکید' },
        'وثق': { en: 'Firm covenant (Mithaq), Binding firmly', ur: 'پختہ عہد، میثاق، مضبوط' },
        'وقت': { en: 'Appointed time, Term', ur: 'وقت، مقررہ میعاد' },
        'وزن': { en: 'Weighing, Scale, Balance (Mizan)', ur: 'تولنا، میزان، وزن' },
        'ورث': { en: 'Inheriting, Heir (Warith), Inheritance', ur: 'وارث ہونا، میراث' },
        'وصف': { en: 'Describing, Attributing', ur: 'بیان کرنا، صفت' },
        'وهب': { en: 'Bestowing, Granting freely (Al-Wahhab)', ur: 'عطا فرمانا، ہبہ کرنا' },
        'وصل': { en: 'Joining, Reaching, Maintaining ties', ur: 'جوڑنا، پہنچنا' },
        'وقع': { en: 'Falling, Occurring, Coming to pass', ur: 'واقع ہونا، گرنا' },
        'وقف': { en: 'Stopping, Standing, Halting', ur: 'رکنا، ٹھہرنا، کھڑا ہونا' },
        'وحي': { en: 'Revelation (Wahy), Inspiration', ur: 'وحی، الہام، اشارہ' },
        'وفي': { en: 'Fulfilling, Paying in full, Taking souls', ur: 'پورا کرنا، وفات دینا' },
        'ولي': { en: 'Guardian (Wali), Ally, Turning away', ur: 'دوست، کارساز، منہ پھیرنا' },
        'وجه': { en: 'Face, Direction, Countenance, Honor', ur: 'چہرہ، رخ، ذات' },
        'وزر': { en: 'Burden, Load of sin, Helper (Wazir)', ur: 'بوجھ، گناہ کا بوجھ، وزیر' },
        'وصي': { en: 'Enjoining, Bequeathing (Wasiyyah)', ur: 'وصیت کرنا، تاکید کرنا' },
        'وعظ': { en: 'Admonishing, Preaching, Counsel', ur: 'نصیحت کرنا، وعظ' },
        'وقد': { en: 'Kindling, Fuel', ur: 'جلانا، ایندھن' },
        'دنو': { en: 'Nearness, Worldly life (Dunya), Lower', ur: 'دنیا، قریب، ادنیٰ' },
        'ألم': { en: 'Pain, Painful, Suffering (Alim)', ur: 'درد، دردناک، تکلیف' },
        'صحب': { en: 'Companionship, Companion (Sahib), People of', ur: 'ساتھی، اصحاب، صحبت' },
        'شطن': { en: 'Satan (Shaytan), Rebellious, Remote', ur: 'شیطان، سرکش' },
        'خلد': { en: 'Eternity, Abiding forever', ur: 'ہمیشگی، ہمیشہ رہنا' },
        'جري': { en: 'Flowing, Running, Sailing', ur: 'بہنا، دوڑنا، چلنا' },
        'تبع': { en: 'Following, Obeying, Pursuing', ur: 'پیروی کرنا، پیچھے چلنا' },
        'بغي': { en: 'Seeking, Transgressing, Oppression', ur: 'تلاش کرنا، بغاوت، زیادتی' },
        'بقي': { en: 'Remaining, Enduring, Lasting', ur: 'باقی رہنا، پائیدار' },
        'بني': { en: 'Building, Son, Children (Bani), Structure', ur: 'بنانا، بیٹا، اولاد، عمارت' },
        'تلو': { en: 'Reciting (Tilawah), Following closely', ur: 'تلاوت کرنا، پڑھنا' },
        'خزي': { en: 'Disgrace, Shame, Humiliation', ur: 'رسوائی، ذلت، شرمندگی' },
        'خشي': { en: 'Awe, Reverent Fear (Khashyah)', ur: 'ڈرنا، خشیت، خوف' },
        'خلو': { en: 'Passing away, Being alone, Empty', ur: 'گزر جانا، تنہا ہونا، خالی' },
        'دري': { en: 'Knowing, Comprehending', ur: 'جاننا، خبر ہونا' },
        'رضي': { en: 'Pleasure, Contentment (Rida), Well-pleased', ur: 'راضی ہونا، خوشنودی، رضا' },
        'رمي': { en: 'Throwing, Casting, Accusing', ur: 'پھینکنا، تیر چلانا، تہمت لگانا' },
        'سعي': { en: 'Striving, Running, Effort (Sa\'y)', ur: 'کوشش کرنا، دوڑنا، سعی' },
        'سقي': { en: 'Giving drink, Watering', ur: 'پانی پلانا، سیراب کرنا' },
        'شري': { en: 'Buying, Selling, Bartering', ur: 'خریدنا، بیچنا، سودا کرنا' },
        'شقي': { en: 'Wretched, Miserable, Unhappy', ur: 'بدبخت، شقی، تکلیف میں پڑنا' },
        'صلي': { en: 'Burning, Entering Fire', ur: 'آگ میں جلنا، داخل ہونا' },
        'طغي': { en: 'Transgressing bounds, Tyranny (Taghut)', ur: 'سرکشی، حد سے گزرنا، طاغوت' },
        'عدو': { en: 'Enemy, Hostility, Transgressing', ur: 'دشمن، دشمنی، زیادتی' },
        'غشي': { en: 'Covering, Enveloping, Overwhelming', ur: 'ڈھانپ لینا، چھا جانا' },
        'غني': { en: 'Free of need (Al-Ghani), Wealth, Availing', ur: 'بے نیاز، غنی، کام آنا' },
        'فدي': { en: 'Ransom, Redeeming (Fidyah)', ur: 'فدیہ، بدلہ دے کر چھڑانا' },
        'فري': { en: 'Fabricating, Inventing lies', ur: 'جھوٹ گھڑنا، افترا' },
        'قضي': { en: 'Decreeing, Judging, Fulfilling, Completing', ur: 'فیصلہ کرنا، پورا کرنا، قضا' },
        'قوي': { en: 'Strength, Power, Mighty (Al-Qawiyy)', ur: 'قوت، طاقت، مضبوط' },
        'كفي': { en: 'Sufficing, Sufficient', ur: 'کافی ہونا' },
        'لقي': { en: 'Meeting, Encountering, Casting', ur: 'ملنا، ملاقات، ڈالنا' },
        'لهو': { en: 'Amusement, Diversion, Distraction', ur: 'کھیل کود، غفلت، لہو' },
        'مشي': { en: 'Walking, Going, Proceeding', ur: 'چلنا، قدم رکھنا' },
        'مضي': { en: 'Passing, Proceeding, Preceding', ur: 'گزر جانا، آگے بڑھنا' },
        'مني': { en: 'Wishing, Desiring, Drop of fluid', ur: 'تمنا کرنا، آرزو، نطفہ' },
        'نجو': { en: 'Deliverance, Rescue (Najat), Secret counsel', ur: 'نجات، بچانا، سرگوشی' },
        'ندو': { en: 'Calling out, Proclaiming, Assembly', ur: 'پکارنا، آواز دینا، مجلس' },
        'نسي': { en: 'Forgetting, Neglecting', ur: 'بھولنا، فراموش کرنا' },
        'نشأ': { en: 'Producing, Originating, Raising up', ur: 'پیدا کرنا، اٹھانا، نشوونما' },
        'هوي': { en: 'Desire, Whim (Hawa), Falling down', ur: 'خواہشِ نفس، گرنا' },
        'نذر': { en: 'Warning (Nadhir), Vow', ur: 'ڈارانا، خبردار کرنا، نذر' },
        'بشر': { en: 'Glad tidings (Bushra), Human being (Bashar)', ur: 'خوشخبری، انسان، بشر' },
        'غفل': { en: 'Heedlessness, Neglect (Ghaflah)', ur: 'غفلت، بے خبری' },
        'خنس': { en: 'Retreating, Withdrawing, Sneaking whisperer', ur: 'پیچھے ہٹنے والا، خناس' },
        'صدر': { en: 'Chest, Breast, Heart, Proceeding', ur: 'سینہ، دل، لوٹنا' },
        'وسوس': { en: 'Whispering evil suggestions (Waswasah)', ur: 'وسوسہ ڈالنا' },
        'زلزل': { en: 'Quaking, Shaking violently (Zilzal)', ur: 'زلزلہ، ہلا دینا' },
        'طمأن': { en: 'Tranquility, Reassurance, Peace of heart', ur: 'اطمینان، سکون' },
        'ختم': { en: 'Sealing, Closing, Final Seal (Khatam)', ur: 'مہر لگانا، ختم کرنا، خاتم' },
        'خدع': { en: 'Deceiving, Trying to outwit', ur: 'دھوکہ دینا، فریب' },
        'شعر': { en: 'Perceiving, Realizing, Poetry, Sacred rites', ur: 'احساس ہونا، شعور، شعائر' },
        'مرض': { en: 'Disease, Illness, Sickness', ur: 'بیماری، مرض، روگ' },
        'زيد': { en: 'Increasing, Adding, Exceeding', ur: 'بڑھانا، اضافہ کرنا، زیادہ' },
        'سير': { en: 'Traveling, Journeying, Moving', ur: 'چلنا، سفر کرنا، سیر' },
        'طير': { en: 'Bird, Flying, Omen', ur: 'پرندہ، اڑنا، شگون' },
        'كيل': { en: 'Measure, Measuring', ur: 'ناپ، پیمانہ، ناپنا' },
        'ميل': { en: 'Inclining, Leaning, Turning aside', ur: 'جھکنا، مائل ہونا' },
        'بيع': { en: 'Trade, Selling, Pledge of allegiance (Bay\'ah)', ur: 'تجارت، خرید و فروخت، بیعت' },
        'ضيع': { en: 'Losing, Wasting, Neglecting', ur: 'ضائع کرنا، کھو دینا' },
        'فوز': { en: 'Great Success, Triumph, Attainment', ur: 'کامیابی، فوز، مراد پانا' },
        'ذوق': { en: 'Tasting, Experiencing', ur: 'چکھنا، مزہ لینا' },
        'روح': { en: 'Spirit (Ruh), Wind, Mercy, Comfort', ur: 'روح، ہوا، راحت، رحمت' },
        'زول': { en: 'Ceasing, Removing, Departing', ur: 'ٹلنا، زائل ہونا، ہٹنا' },
        'سوأ': { en: 'Evil, Bad, Harm, Wickedness', ur: 'برائی، بدی، نقصان' },
        'صوب': { en: 'Befalling, Striking, Correctness', ur: 'پہنچنا، مصیبت آنا، درست' },
        'طول': { en: 'Length, Extending, Means, Wealth', ur: 'لمبائی، طویل، استطاعت' },
        'عود': { en: 'Returning, Repeating, Restoring', ur: 'لوٹنا، دوبارہ کرنا' },
        'قود': { en: 'Leading, Guiding', ur: 'لے جانا، قیادت' },
        'كيد': { en: 'Plot, Scheme, Plan, Stratagem', ur: 'چال، تدبیر، مکر' },
        'لوم': { en: 'Blame, Reproach, Censure', ur: 'ملامت کرنا، الزام دینا' },
        'نوم': { en: 'Sleep, Slumber', ur: 'نیند، سونا' },
        'هون': { en: 'Humiliation, Disgrace, Ease, Gently', ur: 'ذلت، رسوائی، نرمی، آسان' },
        'حين': { en: 'Time, Period, While', ur: 'وقت، مدت، زمانہ' },
        'ريب': { en: 'Doubt, Suspicion, Uncertainty', ur: 'شک، شبہ، تردد' },
        'زين': { en: 'Adorning, Beautifying, Ornament', ur: 'سجانا، زینت، خوبصورت بنانا' },
        'صيح': { en: 'Blast, Cry, Shout (Sayhah)', ur: 'چنگھاڑ، سخت آواز' },
        'ضيق': { en: 'Straitness, Distress, Narrow', ur: 'تنگی، گھٹن، پریشانی' },
        'طيب': { en: 'Good, Pure, Pleasant, Wholesome (Tayyib)', ur: 'پاکیزہ، عمدہ، طیب' },
        'عيش': { en: 'Life, Living, Livelihood', ur: 'زندگی، معیشت، گزر بسر' },
        'عين': { en: 'Eye, Spring of water, Essence', ur: 'آنکھ، چشمہ' },
        'غيظ': { en: 'Rage, Fury, Anger', ur: 'غصہ، طیش، غضب' },
        'يأس': { en: 'Despair, Hopelessness', ur: 'مایوسی، ناامیدی' },
        'أبو': { en: 'Father, Forefathers, Parents', ur: 'باپ، آباؤ اجداد' },
        'أذن': { en: 'Permission, Ear, Proclaiming (Adhan)', ur: 'اجازت، کان، اعلان کرنا' },
        'أثر': { en: 'Trace, Footstep, Preferring, Impact', ur: 'نشانات، اثر، ترجیح دینا' },
        'أثم': { en: 'Sin, Guilt, Crime (Ithm)', ur: 'گناہ، جرم، اثم' },
        'أبي': { en: 'Refusing, Disdaining', ur: 'انکار کرنا، ابا کرنا' },
        'أذي': { en: 'Harm, Annoyance, Abuse, Hurting', ur: 'تکلیف، ایذا، نقصان' },
        'أسر': { en: 'Captive, Prisoner, Binding', ur: 'قیدی، اسیر' },
        'أفك': { en: 'Falsehood, Slander, Turning away', ur: 'جھوٹ، بہتان، پھر جانا' },
        'أوي': { en: 'Refuge, Shelter, Abode (Ma\'wa)', ur: 'ٹھکانا، پناہ گاہ' },
        'بدأ': { en: 'Beginning, Originating, Creating first', ur: 'شروع کرنا، پہلی بار پیدا کرنا' },
        'برأ': { en: 'Free of guilt, Innocent, Creating (Al-Bari)', ur: 'بری، بیزار، پیدا کرنے والا' },
        'خطأ': { en: 'Mistake, Error, Sin (Khata\')', ur: 'غلطی، خطا، گناہ' },
        'ذرأ': { en: 'Creating, Multiplying, Progeny', ur: 'پیدا کرنا، پھیلانا، نسل' },
        'سأل': { en: 'Asking, Questioning, Begging', ur: 'پوچھنا، سوال کرنا، مانگنا' },
        'ملأ': { en: 'Filling, Chiefs, Council, Assembly', ur: 'بھرنا، سردار، جماعت' },
        'هزأ': { en: 'Mocking, Ridiculing, Derision', ur: 'مذاق اڑانا، استہزا' },
        'بدل': { en: 'Changing, Exchanging, Substituting', ur: 'بدلنا، تبدیل کرنا، عوض' },
        'بطن': { en: 'Belly, Interior, Hidden (Al-Batin)', ur: 'پیٹ، پوشیدہ، باطن' },
        'بلغ': { en: 'Reaching, Conveying, Delivering message', ur: 'پہنچنا، پیغام پہنچانا، بالغ' },
        'بلو': { en: 'Testing, Trial, Affliction', ur: 'آزمائش، امتحان، بلا' },
        'بيت': { en: 'House, Home, Spending the night', ur: 'گھر، بیت، رات گزارنا' },
        'تجر': { en: 'Trade, Commerce, Merchandise', ur: 'تجارت، سوداگری' },
        'ثبت': { en: 'Firmness, Steadfastness, Establishing', ur: 'ثابت قدمی، مضبوط کرنا' },
        'ثقل': { en: 'Heavy, Weight, Burden', ur: 'بھاری، بوجھ، وزن' },
        'ثمر': { en: 'Fruit, Produce, Result', ur: 'پھل، میوہ، ثمر' },
        'ثوب': { en: 'Reward (Thawab), Garment, Returning', ur: 'ثواب، بدلہ، کپڑا' },
        'جبل': { en: 'Mountain, Natural disposition', ur: 'پہاڑ، جبل' },
        'جحد': { en: 'Denying knowingly, Rejecting', ur: 'انکار کرنا، جھٹلانا' },
        'جدل': { en: 'Disputing, Arguing, Debating', ur: 'جھگڑنا، بحث کرنا، مجادلہ' },
        'جرم': { en: 'Crime, Sin, Guilty, Criminal (Mujrim)', ur: 'جرم، گناہ، مجرم' },
        'جلد': { en: 'Skin, Flogging, Endurance', ur: 'کھال، کوڑے مارنا' },
        'جمل': { en: 'Beauty, Grace (Jamil), Camel, Total', ur: 'خوبصورتی، جمیل، اونٹ، جملہ' },
        'جنب': { en: 'Side, Avoiding, Impurity', ur: 'پہلو، بچنا، اجتناب' },
        'جنح': { en: 'Blame, Sin, Wing, Inclining', ur: 'گناہ، پر، جھکنا' },
        'جند': { en: 'Army, Host, Soldiers, Forces', ur: 'لشکر، فوج، سپاہی' },
        'جهل': { en: 'Ignorance, Foolishness (Jahiliyyah)', ur: 'جہالت، نادانی' },
        'جوب': { en: 'Answering, Responding, Carving rock', ur: 'جواب دینا، قبول کرنا، تراشنا' },
        'حبط': { en: 'Becoming worthless, Nullified deeds', ur: 'ضائع ہونا، اکارت جانا' },
        'حبل': { en: 'Rope, Cord, Bond', ur: 'رسی، عہد، تعلق' },
        'حجب': { en: 'Veil, Barrier, Partition (Hijab)', ur: 'پردہ، آڑ، حجاب' },
        'حجر': { en: 'Stone, Rock, Mind, Forbidden', ur: 'پتھر، عقل، روک' },
        'حدث': { en: 'Discourse, Narration (Hadith), New event', ur: 'بات، حدیث، نیا واقعہ' },
        'حدد': { en: 'Limits, Boundaries (Hudud), Iron, Sharp', ur: 'حدود، لوہا، تیز' },
        'حذر': { en: 'Caution, Guarding against, Fear', ur: 'بچنا، احتیاط، ڈرنا' },
        'حرب': { en: 'War, Battle, Sanctuary (Mihrab)', ur: 'جنگ، لڑائی، محراب' },
        'حرث': { en: 'Tillage, Crop, Field, Cultivating', ur: 'کھیتی، فصل، کمائی' },
        'حرج': { en: 'Difficulty, Discomfort, Blame', ur: 'تنگی، حرج، گناہ' },
        'حرر': { en: 'Free person, Heat, Liberation', ur: 'آزاد، گرمی' },
        'حرص': { en: 'Eagerness, Greed, Keen concern', ur: 'حرص، لالچ، شدید خواہش' },
        'حرف': { en: 'Distorting, Edge, Margin', ur: 'تحریف کرنا، کنارہ' },
        'حرق': { en: 'Burning, Fire', ur: 'جلانا، آگ' },
        'حرم': { en: 'Sacred, Forbidden (Haram), Sanctuary', ur: 'حرام، محترم، حرم' },
        'حزب': { en: 'Party, Faction, Group, Confederates', ur: 'گروہ، جماعت، لشکر' },
        'حزن': { en: 'Grief, Sorrow, Sadness', ur: 'غم، رنج، حزن' },
        'حسد': { en: 'Envy, Jealousy', ur: 'حسد، جلن' },
        'حسر': { en: 'Regret, Sorrow, Grief (Hasrah)', ur: 'حسرت، پچھتاوا، افسوس' },
        'حصن': { en: 'Fortress, Chastity, Protection', ur: 'قلعہ، پاکدامنی، حفاظت' },
        'حصر': { en: 'Confining, Besieging, Restraining', ur: 'گھیرنا، محاصرہ، روکنا' },
        'حضر': { en: 'Being present, Attending, Approaching', ur: 'حاضر ہونا، موجود ہونا' },
        'حلف': { en: 'Swearing an oath', ur: 'قسم کھانا' },
        'حلم': { en: 'Forbearance (Al-Halim), Dream, Puberty', ur: 'بردباری، حلیم، خواب' },
        'حلي': { en: 'Ornaments, Jewelry, Adorning', ur: 'زیور، گہنا' },
        'حمر': { en: 'Donkey, Red', ur: 'گدھا، سرخ' },
        'حمم': { en: 'Boiling water (Hamim), Close friend', ur: 'کھولتا پانی، گہرا دوست' },
        'حنف': { en: 'Pure monotheist (Hanif), Inclining to truth', ur: 'حنیف، یکسو، سیدھے دین والا' },
        'حوط': { en: 'Encompassing, Surrounding (Al-Muhit)', ur: 'گھیرنا، احاطہ کرنا' },
        'خبث': { en: 'Impure, Foul, Wicked, Evil', ur: 'ناپاک، گندا، خبیث' },
        'خبر': { en: 'All-Aware (Al-Khabir), News, Information', ur: 'باخبر، خبر، علم' },
        'خذل': { en: 'Forsaking, Abandoning, Leaving helpless', ur: 'بے یارومددگار چھوڑنا، رسوا کرنا' },
        'خرر': { en: 'Falling down in prostration or ruin', ur: 'گر پڑنا، سجدے میں گرنا' },
        'خزن': { en: 'Treasuries, Storehouses, Keepers', ur: 'خزانے، نگہبان' },
        'خسر': { en: 'Loss, Losing, Ruin (Khusran)', ur: 'نقصان، گھاٹا، خسارہ' },
        'خسف': { en: 'Swallowing up by the earth, Eclipse', ur: 'زمین میں دھنسانا، گرہن' },
        'خضر': { en: 'Green, Verdant, Fresh', ur: 'سبز، ہرا بھرا' },
        'خضع': { en: 'Submissive, Humble, Soft', ur: 'جھکنا، عاجزی کرنا' },
        'خطب': { en: 'Addressing, Matter, Affair, Proposal', ur: 'خطاب، معاملہ، نکاح کا پیغام' },
        'خطف': { en: 'Snatching away swiftly', ur: 'اچک لینا، جھپٹ لینا' },
        'خطو': { en: 'Footsteps, Steps', ur: 'قدم، نقشِ قدم' },
        'خفي': { en: 'Hidden, Concealed, Secret', ur: 'چھپا ہوا، خفیہ، پوشیدہ' },
        'خمر': { en: 'Intoxicant, Wine, Head-covering', ur: 'شراب، اوڑھنی' },
        'خوض': { en: 'Plunging into idle talk, Wading', ur: 'فضول بحث میں پڑنا، ڈوبنا' },
        'خون': { en: 'Betrayal, Treachery (Khiyanah)', ur: 'خیانت، دھوکہ دہی' },
        'خيل': { en: 'Horses, Imagining, Arrogance', ur: 'گھوڑے، خیال آنا، تکبر' },
        'دبر': { en: 'Reflecting (Tadabbur), Back, Managing, Root', ur: 'غور و فکر، پیٹھ، تدبیر' },
        'درج': { en: 'Ranks, Degrees, Steps', ur: 'درجے، مراتب' },
        'درك': { en: 'Overtaking, Grasping, Lowest depth', ur: 'پہنچنا، پکڑ لینا، نچلا درجہ' },
        'درس': { en: 'Studying, Reading scripture', ur: 'پڑھنا، درس لینا' },
        'دفع': { en: 'Repelling, Defending, Pushing, Delivering', ur: 'دفع کرنا، روکنا، حوالے کرنا' },
        'دلل': { en: 'Guiding, Pointing, Proof (Dalil)', ur: 'رہنمائی کرنا، دلیل، پتہ دینا' },
        'دمر': { en: 'Destroying utterly, Devastating', ur: 'تباہ و برباد کرنا' },
        'دمي': { en: 'Blood', ur: 'خون' },
        'دوم': { en: 'Continuing, Lasting, Perpetual', ur: 'ہمیشہ رہنا، دوام' },
        'ذبح': { en: 'Slaughtering, Sacrificing', ur: 'ذبح کرنا، قربانی کرنا' },
        'ذري': { en: 'Offspring, Descendants (Dhurriyyah), Scattering', ur: 'اولاد، نسل، بکھیرنا' },
        'ذقن': { en: 'Chin', ur: 'ٹھوڑی' },
        'ذهب': { en: 'Going away, Removing, Gold', ur: 'جانا، لے جانا، سونا' },
        'رأس': { en: 'Head, Capital, Summit', ur: 'سر، اصل مال' },
        'رأف': { en: 'Compassion, Kindness, Pity (Al-Ra\'uf)', ur: 'شفقت، نرمی، رؤف' },
        'ربص': { en: 'Waiting, Watching expectantly', ur: 'انتظار کرنا، تاک میں رہنا' },
        'ربط': { en: 'Binding, Strengthening hearts, Guarding', ur: 'مضبوط کرنا، باندھنا' },
        'ربو': { en: 'Growing, Increasing, Usury (Riba), Hill', ur: 'بڑھنا، سود، بلند زمین' },
        'رجز': { en: 'Punishment, Filth, Plague', ur: 'عذاب، گندگی' },
        'رجس': { en: 'Impurity, Abomination, Filth', ur: 'ناپاکی، گندگی، رجس' },
        'رجع': { en: 'Returning, Coming back', ur: 'لوٹنا، واپس آنا، رجوع' },
        'رجف': { en: 'Quaking, Trembling violently', ur: 'کانپنا، زلزلہ' },
        'رجل': { en: 'Man (Rajul), Foot (Rijl), Infantry', ur: 'مرد، پاؤں، پیادہ' },
        'رجم': { en: 'Stoning, Accursed (Rajim), Conjecture', ur: 'سنگسار کرنا، مردود، اٹکل' },
        'رسخ': { en: 'Firmly grounded, Deep-rooted', ur: 'مضبوط، راسخ، پختہ' },
        'رشد': { en: 'Right guidance, Maturity, Sound judgment', ur: 'ہدایت، رشد، سمجھداری' },
        'رصد': { en: 'Lying in wait, Observing, Ambush', ur: 'تاک لگانا، گھات، نگرانی' },
        'رعب': { en: 'Terror, Awe, Dread', ur: 'رعب، دہشت، خوف' },
        'رعي': { en: 'Tending, Pasturing, Observing, Guarding', ur: 'نگہبانی کرنا، چرانا، خیال رکھنا' },
        'رغب': { en: 'Desiring, Hoping, Turning away', ur: 'رغبت، خواہش، منہ موڑنا' },
        'رقب': { en: 'Neck, Slave, Watching, Guarding (Al-Raqib)', ur: 'گردن، غلام، نگہبان' },
        'ركب': { en: 'Riding, Embarking, Composing', ur: 'سوار ہونا، ترتیب دینا' },
        'ركن': { en: 'Inclining toward, Support, Corner', ur: 'جھکنا، سہارا، رکن' },
        'رهب': { en: 'Awe, Fear, Monasticism', ur: 'ڈر، خوف، رہبانیت' },
        'رهن': { en: 'Pledge, Mortgage, Held in pledge', ur: 'گروی، رہن، گرفتار' },
        'ريح': { en: 'Wind, Fragrance, Strength', ur: 'ہوا، خوشبو، طاقت' },
        'زبر': { en: 'Scriptures (Zabur), Psalms, Pieces', ur: 'زبور، صحیفے، ٹکڑے' },
        'زجر': { en: 'Rebuke, Deterrent, Driving away', ur: 'ڈانٹ، تنبیہ، جھڑکنا' },
        'زرع': { en: 'Sowing, Crops, Plants', ur: 'کھیتی، بونا، فصل' },
        'زعم': { en: 'Claiming, Asserting falsely', ur: 'دعویٰ کرنا، گمان کرنا' },
        'زلف': { en: 'Nearness, Approach, Watches of night', ur: 'قربت، نزدیک کرنا' },
        'زلل': { en: 'Slipping, Stumbling, Causing to err', ur: 'پھسلنا، لغزش، ڈگمگانا' },
        'زهق': { en: 'Vanishing, Perishing', ur: 'مٹ جانا، باطل کا زائل ہونا' },
        'زيغ': { en: 'Deviating, Swerving from truth', ur: 'ٹیڑھ، کجی، بھٹکنا' },
        'سبت': { en: 'Sabbath, Rest', ur: 'سبت، ہفتہ، آرام' },
        'سبق': { en: 'Preceding, Outstripping, Racing ahead', ur: 'آگے بڑھنا، سبقت لے جانا' },
        'سجن': { en: 'Prison, Imprisoning', ur: 'قید خانہ، جیل' },
        'سحب': { en: 'Clouds, Dragging', ur: 'بادل، گھسیٹنا' },
        'سحر': { en: 'Magic, Sorcery, Pre-dawn (Sahar)', ur: 'جادو، سحری کا وقت' },
        'سخر': { en: 'Subjecting, Subjugating / Mocking', ur: 'مسخر کرنا / مذاق اڑانا' },
        'سخط': { en: 'Anger, Displeasure, Wrath', ur: 'ناراضگی، غصہ' },
        'سرع': { en: 'Hastening, Racing, Swift (Sari\')', ur: 'جلدی کرنا، تیز، دوڑنا' },
        'سرف': { en: 'Extravagance, Excess, Transgressing', ur: 'اسراف، حد سے بڑھنا، فضول خرچی' },
        'سرق': { en: 'Stealing, Theft', ur: 'چوری کرنا' },
        'سطر': { en: 'Writing, Lines, Legends (Asatir)', ur: 'لکھنا، سطریں، افسانے' },
        'سعد': { en: 'Blessed, Fortunate, Happy', ur: 'خوش بخت، سعادت مند' },
        'سعر': { en: 'Blazing Fire (Sa\'ir), Kindling', ur: 'بھڑکتی آگ، دوزخ' },
        'سفر': { en: 'Journey, Traveling, Scribes, Unveiling', ur: 'سفر، کاتب، روشن ہونا' },
        'سفل': { en: 'Low, Lowest, Beneath', ur: 'نیچا، پست، ادنیٰ' },
        'سفه': { en: 'Foolishness, Stupidity, Ignorance', ur: 'بیوقوفی، نادانی، سفاہت' },
        'سقط': { en: 'Falling, Dropping', ur: 'گرنا، ساقط ہونا' },
        'سكر': { en: 'Intoxication, Agony of death', ur: 'نشہ، مدہوشی، سکرات' },
        'سكن': { en: 'Dwelling, Tranquility (Sakinah), Poor (Miskin)', ur: 'رہنا، سکون، مسکین' },
        'سلط': { en: 'Authority (Sultan), Power, Giving mastery', ur: 'دلیل، غلبہ، مسلط کرنا' },
        'سلف': { en: 'Past, Preceding, Sending ahead', ur: 'گزرا ہوا، پہلے، سلف' },
        'سلك': { en: 'Treading, Causing to enter, Threading', ur: 'چلنا، داخل کرنا، پرونا' },
        'سنن': { en: 'Way, Practice, Law (Sunnah), Tooth', ur: 'طریقہ، سنت، دانت' },
        'سنو': { en: 'Year (Sanah), Flash', ur: 'سال، برس' },
        'سود': { en: 'Black, Master, Chief', ur: 'سیاہ، کالا، سردار' },
        'سوق': { en: 'Driving, Leg, Shin, Market', ur: 'ہانکنا، پنڈلی، بازار' },
        'سوم': { en: 'Afflicting, Inflicting, Mark', ur: 'چکھانا، مسلط کرنا، نشانی' },
        'سوي': { en: 'Equal, Level, Fashioning evenly, Straight', ur: 'برابر، درست کرنا، یکساں' },
        'شبه': { en: 'Resembling, Allegorical (Mutashabih)', ur: 'مشابہ، ملتا جلتا، متشابہ' },
        'شتت': { en: 'Scattered, Diverse, Separate', ur: 'بکھرے ہوئے، متفرق، الگ الگ' },
        'شجر': { en: 'Tree, Disputing', ur: 'درخت، جھگڑا کرنا' },
        'شرب': { en: 'Drinking, Beverage', ur: 'پینا، مشروب' },
        'شرح': { en: 'Expanding, Opening (the chest)', ur: 'کھولنا، شرحِ صدر' },
        'شرع': { en: 'Legislation, Divine Law (Shari\'ah)', ur: 'شریعت، قانون، راستہ' },
        'شرق': { en: 'East, Rising of sun, Shining', ur: 'مشرق، طلوع ہونا، چمکنا' },
        'شفق': { en: 'Fearing, Apprehensive, Twilight', ur: 'ڈرنا، شفقت، شفق' },
        'شكو': { en: 'Complaining, Grief', ur: 'شکایت کرنا، فریاد' },
        'شمل': { en: 'Left side, Containing, North', ur: 'بایاں، شامل ہونا' },
        'شهر': { en: 'Month, Renown', ur: 'مہینہ' },
        'شهو': { en: 'Desire, Lust, Craving (Shahwah)', ur: 'خواہش، شہوت' },
        'شور': { en: 'Consultation (Shura), Pointing', ur: 'مشورہ، شوریٰ، اشارہ' },
        'شيخ': { en: 'Old man, Elder', ur: 'بوڑھا، بزرگ' },
        'صبح': { en: 'Morning, Becoming, Lamp', ur: 'صبح، ہو جانا، چراغ' },
        'صحف': { en: 'Scriptures, Scrolls, Pages (Suhuf)', ur: 'صحیفے، کتابیں' },
        'صرف': { en: 'Turning away, Diversifying, Averting', ur: 'پھیرنا، بیان کرنا، بچانا' },
        'صعد': { en: 'Ascending, Rising, Soil', ur: 'چڑھنا، بلند ہونا، مٹی' },
        'صغر': { en: 'Small, Young, Humiliated', ur: 'چھوٹا، ذلیل، کم تر' },
        'صفح': { en: 'Pardoning, Turning away graciously', ur: 'درگزر کرنا، معاف کرنا' },
        'صنع': { en: 'Making, Crafting, Constructing', ur: 'بنانا، کاریگری، عمل' },
        'صوت': { en: 'Voice, Sound', ur: 'آواز، صدا' },
        'صور': { en: 'Forming, Shaping, Trumpet (Sur)', ur: 'صورت بنانا، صور' },
        'صير': { en: 'Destination, Returning, Becoming (Masir)', ur: 'ٹھکانا، لوٹ کر جانا' },
        'ضحك': { en: 'Laughing', ur: 'ہنسنا' },
        'ضحي': { en: 'Forenoon (Duha), Sun\'s heat', ur: 'چاشت کا وقت، دھوپ' },
        'ضرع': { en: 'Humility, Imploring humbly', ur: 'عاجزی، گڑگڑانا' },
        'ضعف': { en: 'Weakness / Multiplying, Double', ur: 'کمزوری / دگنا کرنا' },
        'ضوأ': { en: 'Light, Radiance, Illumination', ur: 'روشنی، اجالا' },
        'طبع': { en: 'Sealing, Imprinting', ur: 'مہر لگانا، ثبت کرنا' },
        'طبق': { en: 'Layers, Stages, One above another', ur: 'تہہ در تہہ، طبقات' },
        'طرف': { en: 'Glance, Edge, Extremity, Side', ur: 'کنارہ، پلک جھپکنا، طرف' },
        'طرق': { en: 'Path, Way (Tariqah), Night-comer', ur: 'راستہ، طریقہ، طارق' },
        'طعم': { en: 'Food, Feeding, Tasting', ur: 'کھانا، کھلانا، ذائقہ' },
        'طعن': { en: 'Defaming, Attacking, Stabbing', ur: 'طعنہ دینا، عیب لگانا' },
        'طفأ': { en: 'Extinguishing, Putting out', ur: 'بجھانا' },
        'طفل': { en: 'Child, Infant', ur: 'بچہ، طفل' },
        'طلب': { en: 'Seeking, Requesting, Pursuing', ur: 'تلاش کرنا، مانگنا، طلب' },
        'طلع': { en: 'Rising, Looking upon, Knowing', ur: 'طلوع ہونا، جھانکنا، مطلع ہونا' },
        'طلق': { en: 'Divorce (Talaq), Setting free, Departing', ur: 'طلاق، آزاد کرنا، چل پڑنا' },
        'طمع': { en: 'Desire, Hope, Greed', ur: 'امید، لالچ، طمع' },
        'طوف': { en: 'Circling (Tawaf), Going around, Flood', ur: 'طواف کرنا، چکر لگانا، طوفان' },
        'طوق': { en: 'Ability, Endurance, Neck-collar', ur: 'طاقت، استطاعت، طوق' },
        'طين': { en: 'Clay, Mud', ur: 'مٹی، گارا' },
        'ظلل': { en: 'Shade, Shadow, Continuing', ur: 'سایہ، رہنا، بادل' },
        'ظهر': { en: 'Appearing, Manifest (Al-Zahir), Back, Noon', ur: 'ظاہر ہونا، پیٹھ، دوپہر' },
        'عبر': { en: 'Lesson (Ibrah), Crossing, Interpreting', ur: 'عبرت، پار کرنا، تعبیر' },
        'عتد': { en: 'Preparing, Ready', ur: 'تیار کرنا، مہیا' },
        'عتو': { en: 'Insolence, Rebelling arrogantly', ur: 'سرکشی، تکبر' },
        'عجب': { en: 'Wonder, Marvel, Amazement', ur: 'تعجب، حیرت، عجیب' },
        'عجز': { en: 'Inability, Failing to escape, Old woman', ur: 'عاجز کرنا، کمزور، بڑھیا' },
        'عجل': { en: 'Haste, Hurrying, Calf', ur: 'جلدی کرنا، بچھڑا' },
        'عدن': { en: 'Perpetual residence, Gardens of Eden (Adn)', ur: 'ہمیشگی، جنتِ عدن' },
        'عرج': { en: 'Ascending, Lame, Stairways', ur: 'چڑھنا، معراج، لنگڑا' },
        'عرش': { en: 'Throne (Arsh), Trellis, Constructing', ur: 'عرش، تخت، چھت' },
        'عرض': { en: 'Turning away, Presenting, Width, Worldly goods', ur: 'منہ موڑنا، پیش کرنا، چوڑائی' },
        'عرف': { en: 'Recognizing, Knowing, Good (Ma\'ruf)', ur: 'پہچاننا، معروف، بھلائی' },
        'عزم': { en: 'Resolve, Determination', ur: 'عزم، پختہ ارادہ' },
        'عسر': { en: 'Hardship, Difficulty', ur: 'مشکل، تنگی، عسر' },
        'عشي': { en: 'Evening, Blindness, Turning away', ur: 'شام، اندھا ہونا' },
        'عصم': { en: 'Protecting, Holding fast', ur: 'بچانا، مضبوطی سے تھامنا' },
        'عطو': { en: 'Giving, Bestowing, Taking', ur: 'عطا کرنا، دینا' },
        'عقب': { en: 'End, Outcome (Aqibah), Punishment, Heels', ur: 'انجام، سزا، ایڑی، پیچھے' },
        'عقد': { en: 'Knotting, Binding, Contract', ur: 'گرہ، معاہدہ، نکاح' },
        'عقر': { en: 'Hamstringing, Barren', ur: 'کونچیں کاٹنا، بانجھ' },
        'عكف': { en: 'Devoting oneself (I\'tikaf), Remaining', ur: 'اعتکاف، جمے رہنا' },
        'علق': { en: 'Clinging clot (Alaq), Suspended', ur: 'جما ہوا خون، لٹکا ہوا' },
        'عمد': { en: 'Pillar, Intentionally, Purposefully', ur: 'ستون، جان بوجھ کر' },
        'عمر': { en: 'Life, Lifespan, Inhabiting, Umrah', ur: 'عمر، آباد کرنا، عمرہ' },
        'عمي': { en: 'Blindness, Blind', ur: 'اندھا ہونا، نابینا' },
        'عنق': { en: 'Neck', ur: 'گردن' },
        'عوج': { en: 'Crookedness, Deviation', ur: 'ٹیڑھ، کجی' },
        'غرب': { en: 'West, Setting of sun, Raven', ur: 'مغرب، غروب ہونا، کوا' },
        'غرق': { en: 'Drowning, Plunging', ur: 'غرق ہونا، ڈوبنا' },
        'غرم': { en: 'Debt, Fine, Persistent penalty', ur: 'تاوان، قرض، چمٹ جانے والا' },
        'غلب': { en: 'Overcoming, Prevailing, Victory', ur: 'غالب آنا، فتح پانا' },
        'غلظ': { en: 'Harshness, Sternness, Thickness', ur: 'سختی، درشتی' },
        'غلم': { en: 'Boy, Youth, Son (Ghulam)', ur: 'لڑکا، غلام، بیٹا' },
        'غنم': { en: 'Booty, Spoils (Ghanimah), Sheep', ur: 'مالِ غنیمت، بکریاں' },
        'غوي': { en: 'Erring, Misleading, Deviating', ur: 'گمراہ ہونا، بہکانا' },
        'غيث': { en: 'Rain, Relief, Aid', ur: 'بارش، مدد، فریاد رسی' },
        'فأد': { en: 'Heart, Inner mind (Fu\'ad)', ur: 'دل، فواد' },
        'فتن': { en: 'Trial, Temptation, Persecution (Fitnah)', ur: 'فتنہ، آزمائش، عذاب' },
        'فجر': { en: 'Dawn (Fajr), Gushing forth, Wickedness (Fujur)', ur: 'فجر، پھوٹ نکلنا، نافرمانی' },
        'فحش': { en: 'Immorality, Indecency (Fahsha\')', ur: 'بے حیائی، فحاشی' },
        'فخر': { en: 'Boasting, Pride, Arrogance', ur: 'فخر کرنا، گھمنڈ' },
        'فرج': { en: 'Chastity, Guarding private parts, Splitting', ur: 'شرمگاہ، شگاف' },
        'فرح': { en: 'Rejoicing, Exulting, Joy', ur: 'خوش ہونا، اترانا' },
        'فرد': { en: 'Alone, Single, Individual', ur: 'اکیلا، تنہا، فرد' },
        'فرش': { en: 'Spreading out, Bed, Carpet', ur: 'بچھونا، فرش' },
        'فرض': { en: 'Ordaining, Prescribing (Fard), Portion', ur: 'فرض کرنا، مقرر کرنا' },
        'فرط': { en: 'Excess, Neglecting, Falling short', ur: 'کوتاہی، حد سے بڑھنا' },
        'فسد': { en: 'Corruption, Mischief (Fasad)', ur: 'فساد، خرابی، بگاڑ' },
        'فسق': { en: 'Defiance, Disobedience, Wickedness (Fisq)', ur: 'نافرمانی، فسق، بدکاری' },
        'فصل': { en: 'Deciding, Separating, Explaining in detail', ur: 'فیصلہ، تفصیل، جدا کرنا' },
        'فطر': { en: 'Creating, Originating (Fatir), Innate nature (Fitrah)', ur: 'پیدا کرنا، فطرت، پھٹنا' },
        'فقر': { en: 'Poverty, Need (Faqir)', ur: 'فقیری، محتاجی، غریب' },
        'فقه': { en: 'Deep understanding, Comprehension (Fiqh)', ur: 'سمجھ، فہم، فقہ' },
        'فكر': { en: 'Reflecting, Thinking, Pondering (Tafakkur)', ur: 'غور و فکر کرنا، سوچنا' },
        'فكه': { en: 'Fruit, Delight, Enjoying', ur: 'میوہ، پھل، خوش ہونا' },
        'فلق': { en: 'Daybreak (Falaq), Splitting open', ur: 'صبح، پھاڑنا' },
        'فلك': { en: 'Ship (Fulk), Orbit', ur: 'کشتی، مدار، فلک' },
        'فهم': { en: 'Understanding, Comprehension', ur: 'سمجھنا، فہم' },
        'فوج': { en: 'Crowd, Multitude, Troop', ur: 'گروہ، فوج، جوق در جوق' },
        'قبر': { en: 'Grave, Tomb, Burial', ur: 'قبر، دفن کرنا' },
        'قدس': { en: 'Holiness, Purity (Al-Quddus)', ur: 'پاکیزگی، مقدس، قدوس' },
        'قدم': { en: 'Foot, Sending ahead, Advancing, Ancient', ur: 'قدم، آگے بھیجنا، قدیم' },
        'قذف': { en: 'Casting, Hurling, Accusing', ur: 'ڈالنا، پھینکنا، تہمت' },
        'قرض': { en: 'Loan, Lending', ur: 'قرض دینا' },
        'قري': { en: 'Town, City, Village (Qaryah)', ur: 'بستی، شہر' },
        'قسط': { en: 'Justice, Equity, Fair measure', ur: 'انصاف، عدل، قسط' },
        'قسم': { en: 'Dividing, Apportioning, Swearing oath', ur: 'تقسیم کرنا، حصہ، قسم' },
        'قسو': { en: 'Hardness (of heart), Harshness', ur: 'سختی، سنگ دلی' },
        'قصد': { en: 'Moderate, Right aim, Intent', ur: 'میانہ روی، سیدھا، ارادہ' },
        'قصر': { en: 'Shortening, Palace, Restraining', ur: 'کم کرنا، محل، قصر' },
        'قصو': { en: 'Farthest, Remote (Al-Aqsa)', ur: 'دور، اقصیٰ' },
        'قطع': { en: 'Cutting off, Severing, Dividing', ur: 'کاٹنا، توڑنا، ٹکڑے کرنا' },
        'قعد': { en: 'Sitting, Remaining behind, Foundation', ur: 'بیٹھنا، بنیاد، پیچھے رہنا' },
        'قنت': { en: 'Devout obedience (Qunut), Standing in prayer', ur: 'فرمانبرداری، قنوت' },
        'قنط': { en: 'Despairing, Losing hope', ur: 'مایوس ہونا، ناامید ہونا' },
        'قهر': { en: 'Subduing, Irresistible Supreme (Al-Qahhar)', ur: 'غالب، قہار، دباؤ' },
        'كتم': { en: 'Concealing, Hiding truth', ur: 'چھپانا، کتمان' },
        'كره': { en: 'Disliking, Compulsion, Reluctance', ur: 'ناپسند کرنا، زبردستی، کراہت' },
        'كسب': { en: 'Earning, Acquiring, Deeds earned', ur: 'کمانا، کسب کرنا' },
        'كسو': { en: 'Clothing, Garment, Covering', ur: 'لباس پہنانا، ڈھانپنا' },
        'كشف': { en: 'Removing, Uncovering, Revealing', ur: 'دور کرنا، کھولنا، ظاہر کرنا' },
        'كفل': { en: 'Guaranteeing, Taking charge, Portion', ur: 'کفالت، ذمہ داری، حصہ' },
        'كلف': { en: 'Burdening, Charging', ur: 'تکلیف دینا، ذمہ داری ڈالنا' },
        'كلم': { en: 'Word, Speech (Kalam), Speaking', ur: 'کلام، بات کرنا، کلمہ' },
        'كمل': { en: 'Perfecting, Completing', ur: 'مکمل کرنا، کامل' },
        'كنز': { en: 'Treasure, Hoarding', ur: 'خزانہ، جمع کرنا' },
        'كهف': { en: 'Cave', ur: 'غار، کہف' },
        'كوكب': { en: 'Star, Planet', ur: 'ستارہ، کوکب' },
        'لبث': { en: 'Tarrying, Remaining, Staying', ur: 'ٹھہرنا، رکنا' },
        'لبس': { en: 'Wearing, Garment (Libas), Confounding truth', ur: 'پہننا، لباس، خلط ملط کرنا' },
        'لحد': { en: 'Deviating, Distorting, Grave niche', ur: 'کج روی، الحاد' },
        'لحق': { en: 'Joining, Catching up, Following', ur: 'ملانا، جا ملنا' },
        'لحم': { en: 'Flesh, Meat', ur: 'گوشت' },
        'لعب': { en: 'Play, Sport, Amusement', ur: 'کھیل، تماشا' },
        'لعن': { en: 'Cursing, Banishing from mercy (La\'nah)', ur: 'لعنت، پھٹکار' },
        'لغو': { en: 'Idle talk, Vain speech, Unintentional', ur: 'لغو، بے ہودہ بات' },
        'لفت': { en: 'Turning away, Looking back', ur: 'پھرنا، مڑ کر دیکھنا' },
        'لزم': { en: 'Cleaving, Binding, Necessary', ur: 'لازم کرنا، چمٹا رہنا' },
        'لسن': { en: 'Tongue, Language (Lisan)', ur: 'زبان، لسان' },
        'لطف': { en: 'Subtle, Gentle, Kind (Al-Latif)', ur: 'لطیف، باریک بین، مہربان' },
        'لمس': { en: 'Touching, Seeking', ur: 'چھونا، ٹٹولنا' },
        'لوح': { en: 'Tablet (Lawh), Scorching', ur: 'لوح، تختی' },
        'لوي': { en: 'Twisting, Turning aside', ur: 'مروڑنا، منہ پھیرنا' },
        'متع': { en: 'Enjoyment, Provision, Goods (Mata\')', ur: 'فائدہ، سامان، متاع' },
        'متن': { en: 'Firm, Strong (Al-Matin)', ur: 'مضبوط، متین' },
        'مجد': { en: 'Glory, Majesty, Noble (Al-Majid)', ur: 'عظمت، بزرگی، مجید' },
        'محص': { en: 'Purifying, Testing, Cleansing', ur: 'پاک کرنا، نکھارنا' },
        'مدن': { en: 'City, Town (Madinah)', ur: 'شہر، مدینہ' },
        'مرأ': { en: 'Man, Person, Woman (Imra\'ah)', ur: 'مرد، عورت، شخص' },
        'مري': { en: 'Doubting, Disputing', ur: 'شک کرنا، جھگڑنا' },
        'مسح': { en: 'Wiping, Anointing, Messiah (Al-Masih)', ur: 'مسح کرنا، مسیح' },
        'مسك': { en: 'Holding fast, Retaining, Musk', ur: 'تھامنا، روکنا، مشک' },
        'مصر': { en: 'Egypt (Misr), City', ur: 'مصر، شہر' },
        'مطر': { en: 'Rain, Raining down', ur: 'بارش، برسانا' },
        'مقت': { en: 'Hatred, Abhorrence, Detestation', ur: 'سخت ناراضگی، نفرت' },
        'مكث': { en: 'Remaining, Tarrying, Staying', ur: 'ٹھہرنا، رکنا' },
        'مكر': { en: 'Planning, Plotting, Scheming', ur: 'تدبیر، چال، مکر' },
        'مكن': { en: 'Establishing firmly, Power, Place (Makan)', ur: 'جگہ، اقتدار دینا، مکین' },
        'منع': { en: 'Preventing, Withholding, Forbidding', ur: 'روکنا، منع کرنا' },
        'منن': { en: 'Favor, Grace, Manna, Reminding of charity', ur: 'احسان، فضل، من' },
        'مهد': { en: 'Cradle, Resting-place, Preparing smoothly', ur: 'گہوارہ، بچھونا، ہموار کرنا' },
        'مهل': { en: 'Respite, Delaying, Molten brass', ur: 'مہلت، پگھلا ہوا تانبا' },
        'مول': { en: 'Wealth, Property, Possessions (Mal)', ur: 'مال، دولت' },
        'ميز': { en: 'Distinguishing, Separating', ur: 'الگ کرنا، تمیز کرنا' },
        'نبت': { en: 'Growing, Sprouting, Plants', ur: 'اگانا، پودے، نباتات' },
        'نبذ': { en: 'Casting away, Throwing behind', ur: 'پھینک دینا، ڈال دینا' },
        'نجس': { en: 'Impure, Unclean', ur: 'ناپاک، نجس' },
        'نجم': { en: 'Star, Herbs', ur: 'ستارہ، بیل بوٹے' },
        'نحت': { en: 'Carving, Hewing out', ur: 'تراشنا' },
        'نخل': { en: 'Date-palm', ur: 'کھجور کا درخت' },
        'ندم': { en: 'Regret, Remorse', ur: 'پچھتانا، شرمندہ ہونا' },
        'نزع': { en: 'Plucking out, Pulling, Disputing', ur: 'کھینچ لینا، جھگڑنا' },
        'نزغ': { en: 'Incitement, Prompting of Satan', ur: 'اکسانا، وسوسہ' },
        'نسب': { en: 'Lineage, Kinship', ur: 'نسب، رشتہ داری' },
        'نسخ': { en: 'Abrogating, Transcribing', ur: 'منسوخ کرنا، نقل کرنا' },
        'نسف': { en: 'Scattering to dust, Blowing away', ur: 'اڑا دینا، ریزہ ریزہ کرنا' },
        'نسك': { en: 'Rites of worship, Sacrifice', ur: 'عبادت، قربانی، مناسک' },
        'نسل': { en: 'Progeny, Offspring, Rushing down', ur: 'نسل، اولاد، دوڑ کر آنا' },
        'نسو': { en: 'Women (Nisa\')', ur: 'عورتیں، نساء' },
        'نصب': { en: 'Fatigue, Setting up, Portion, Idols', ur: 'تھکن، نصب کرنا، حصہ' },
        'نصح': { en: 'Sincere advice, Counsel (Nasihah)', ur: 'نصیحت، خیرخواہی' },
        'نطف': { en: 'Drop of fluid (Nutfah)', ur: 'نطفہ، بوند' },
        'نطق': { en: 'Speaking, Speech, Articulation', ur: 'بولنا، گفتگو کرنا' },
        'نفخ': { en: 'Breathing into, Blowing (the Trumpet)', ur: 'پھونک مارنا، صور پھونکنا' },
        'نفد': { en: 'Being exhausted, Running out', ur: 'ختم ہو جانا' },
        'نفر': { en: 'Going forth, Fleeing, Group', ur: 'نکلنا، بھاگنا، گروہ' },
        'نفع': { en: 'Benefit, Profit, Availing', ur: 'نفع، فائدہ' },
        'نفل': { en: 'Spoils of war, Extra voluntary act', ur: 'مالِ غنیمت، نفل، زائد' },
        'نقذ': { en: 'Rescuing, Saving', ur: 'بچانا، نجات دینا' },
        'نقص': { en: 'Decreasing, Deficiency, Loss', ur: 'کمی، نقصان' },
        'نقض': { en: 'Breaking (covenant), Unraveling', ur: 'توڑنا، عہد شکنی' },
        'نقم': { en: 'Retribution, Resenting, Avenging', ur: 'انتقام، بدلہ، ناپسند کرنا' },
        'نكث': { en: 'Breaking oaths, Violating pledges', ur: 'عہد توڑنا' },
        'نكح': { en: 'Marriage (Nikah), Wedlock', ur: 'نکاح، شادی' },
        'نكر': { en: 'Denying, Evil, Unrecognized (Munkar)', ur: 'انکار، برائی، منکر' },
        'نكس': { en: 'Reversing, Hanging heads low', ur: 'الٹنا، سر جھکانا' },
        'نكص': { en: 'Turning back on heels, Retreating', ur: 'الٹے پاؤں پھرنا' },
        'نكل': { en: 'Exemplary punishment, Restraining', ur: 'عبرتناک سزا، بیڑیاں' },
        'هبط': { en: 'Going down, Descending', ur: 'اترنا، نیچے جانا' },
        'هجر': { en: 'Emigrating (Hijrah), Forsaking, Abandoning', ur: 'ہجرت کرنا، چھوڑنا' },
        'هدم': { en: 'Demolishing, Tearing down', ur: 'گرانا، منہدم کرنا' },
        'هزم': { en: 'Defeating, Routing', ur: 'شکست دینا' },
        'هلك': { en: 'Perishing, Destroying (Halak)', ur: 'ہلاک ہونا، تباہ کرنا' },
        'همز': { en: 'Slandering, Backbiting, Promptings', ur: 'طعنہ زنی، وسوسہ' },
        'هود': { en: 'Jews (Hud), Repenting, Prophet Hud', ur: 'یہود، رجوع کرنا، حضرت ہود' },
        'هيج': { en: 'Withering, Stirring up', ur: 'سوکھ جانا، ابھارنا' },
        'هيمن': { en: 'Guardian, Overseer (Al-Muhaymin)', ur: 'نگہبان، محافظ، مہیمن' },
        'يتم': { en: 'Orphan (Yatim)', ur: 'یتیم' },
        'يدي': { en: 'Hand (Yad), Power, Before', ur: 'ہاتھ، قدرت، سامنے' },
        'يسر': { en: 'Ease, Facility, Making easy, Gambling', ur: 'آسانی، سہولت، جوا' },
        'يمم': { en: 'Sea, Aiming toward, Dry ablution (Tayammum)', ur: 'سمندر، قصد کرنا، تیمم' },
        'يمن': { en: 'Right hand, Oath, Blessing', ur: 'دایاں، قسم، برکت' },
        'جهنم': { en: 'Hellfire (Jahannam)', ur: 'جہنم، دوزخ' },
        'موسي': { en: 'Prophet Musa (Moses)', ur: 'حضرت موسیٰ علیہ السلام' },
        'ابرهيم': { en: 'Prophet Ibrahim (Abraham)', ur: 'حضرت ابراہیم علیہ السلام' },
        'فرعون': { en: 'Pharaoh (Fir\'aun)', ur: 'فرعون' },
        'عيسي': { en: 'Prophet Isa (Jesus)', ur: 'حضرت عیسیٰ علیہ السلام' },
        'نوح': { en: 'Prophet Nuh (Noah)', ur: 'حضرت نوح علیہ السلام' },
        'لوط': { en: 'Prophet Lut (Lot)', ur: 'حضرت لوط علیہ السلام' },
        'يوسف': { en: 'Prophet Yusuf (Joseph)', ur: 'حضرت یوسف علیہ السلام' },
        'ادم': { en: 'Prophet Adam', ur: 'حضرت آدم علیہ السلام' },
        'اسريل': { en: 'Israel (Prophet Ya\'qub / Bani Israel)', ur: 'اسرائیل، بنی اسرائیل' },
        'مريم': { en: 'Maryam (Mary, mother of Isa)', ur: 'حضرت مریم علیہا السلام' },
        'داود': { en: 'Prophet Dawud (David)', ur: 'حضرت داؤد علیہ السلام' },
        'سليمن': { en: 'Prophet Sulayman (Solomon)', ur: 'حضرت سلیمان علیہ السلام' },
        'هرون': { en: 'Prophet Harun (Aaron)', ur: 'حضرت ہارون علیہ السلام' },
        'يعقوب': { en: 'Prophet Ya\'qub (Jacob)', ur: 'حضرت یعقوب علیہ السلام' },
        'اسحق': { en: 'Prophet Ishaq (Isaac)', ur: 'حضرت اسحاق علیہ السلام' },
        'اسمعيل': { en: 'Prophet Isma\'il (Ishmael)', ur: 'حضرت اسماعیل علیہ السلام' },
        'ثمود': { en: 'People of Thamud', ur: 'قومِ ثمود' },
        'شعيب': { en: 'Prophet Shu\'ayb', ur: 'حضرت شعیب علیہ السلام' },
        'ابليس': { en: 'Iblis (Satan)', ur: 'ابلیس' },
        'أحد': { en: 'One, Unique (Al-Ahad), Anyone', ur: 'ایک، اکیلا، کوئی ایک' },
        'بحر': { en: 'Sea, Ocean, Vast body of water', ur: 'سمندر، دریا' },
        'جحم': { en: 'Blazing Hellfire (Al-Jahim)', ur: 'بھڑکتی آگ، جہنم' },
        'أجل': { en: 'Appointed term (Ajal), Period, Cause', ur: 'مقررہ مدت، وقت، وجہ' },
        'لبب': { en: 'Core, Pure intellect, Understanding (Albab)', ur: 'عقل، سمجھ بوجھ، مغز' },
        'سبع': { en: 'Seven, Seventy', ur: 'سات، ستر' },
        'دبب': { en: 'Moving creature, Living being (Dabbah)', ur: 'جاندار، زمین پر چلنے والا' },
        'دور': { en: 'Home, Abode (Dar), Habitation, Turning', ur: 'گھر، ٹھکانا، دار' },
        'بغت': { en: 'Suddenly, Unexpectedly (Baghtah)', ur: 'اچانک، ناگہانی' },
        'وري': { en: 'Behind (Wara\'), Torah (Tawrah), Concealing', ur: 'پیچھے، تورات، چھپانا' },
        'ثلث': { en: 'Three, Third', ur: 'تین، تہائی' },
        'ثمن': { en: 'Price, Value / Eight', ur: 'قیمت، مول / آٹھ' },
        'ألف': { en: 'Thousand / Uniting hearts, Familiarity', ur: 'ہزار / الفت، دل جوڑنا' },
        'قمح': { en: 'Forcing heads upward in collars', ur: 'سر اوپر اٹھائے ہوئے' },
        'ألو': { en: 'Bounties, Favors, Blessings (Ala\')', ur: 'نعمتیں، احسانات' },
        'ويل': { en: 'Woe, Destruction, Valley of Hell (Wayl)', ur: 'ہلاکت، خرابی، تباہی' }
    });

    // Grammatical particles, pronouns, demonstratives, relatives & Huruf Muqatta'at
    const PARTICLE_MAP = Object.freeze({
        // Prepositions
        'في': ['حرف', 'Preposition (حرف جر)', 'In, inside, concerning', 'میں'],
        'من': ['حرف', 'Preposition / Relative Pronoun (حرف جر / موصول)', 'From, of, among / Whoever', 'سے، میں سے، جو شخص'],
        'علي': ['حرف', 'Preposition (حرف جر)', 'Upon, on, over, against', 'پر، اوپر'],
        'الي': ['حرف', 'Preposition (حرف جر)', 'To, toward, until', 'کی طرف، تک'],
        'عن': ['حرف', 'Preposition (حرف جر)', 'From, about, away from', 'سے، بارے میں'],
        'حتي': ['حرف', 'Preposition / Particle (حرف غاية)', 'Until, even, so that', 'یہاں تک کہ'],
        'مع': ['حرف', 'Preposition / Adverb (ظرف)', 'With, together with', 'ساتھ'],
        'لدي': ['حرف', 'Adverb / Preposition (ظرف)', 'At, with, in the presence of', 'پاس، نزدیک'],
        'لدن': ['حرف', 'Adverb / Preposition (ظرف)', 'From the presence of', 'پاس سے، طرف سے'],
        // Conjunctions, negation, emphasis, conditionals, interrogatives
        'ان': ['حرف', 'Emphatic / Conditional Particle (حرف توكيد / شرط)', 'Indeed, that / If', 'بیشک، کہ، اگر'],
        'انما': ['حرف', 'Restrictive Particle (أداة حصر)', 'Only, surely only', 'صرف، بس'],
        'لا': ['حرف', 'Negation / Prohibition Particle (حرف نفي / نهي)', 'No, not, do not', 'نہیں، نہ، مت'],
        'الا': ['حرف', 'Exception / Attention Particle (أداة استثناء)', 'Except, unless / Lo! Behold!', 'سوائے، مگر، خبردار'],
        'لم': ['حرف', 'Past Negation Particle (حرف جزم ونفي)', 'Did not', 'نہیں'],
        'لن': ['حرف', 'Future Negation Particle (حرف نفي ونصب)', 'Will never', 'ہرگز نہیں'],
        'لما': ['حرف', 'Time / Negation Particle (ظرف / جزم)', 'When, not yet, for what', 'جب، ابھی نہیں، اس لیے کہ'],
        'ما': ['موصول', 'Relative / Negative / Interrogative Particle', 'That which, what / Not', 'جو، کیا، نہیں'],
        'مما': ['حرف', 'Prep + Relative Pronoun (من + ما)', 'From that which, out of what', 'اس میں سے جو'],
        'بما': ['حرف', 'Prep + Relative Pronoun (ب + ما)', 'With / Because of what', 'اس کے بدلے / وجہ سے جو'],
        'عما': ['حرف', 'Prep + Relative Pronoun (عن + ما)', 'About / From that which', 'اس سے جو'],
        'فيما': ['حرف', 'Prep + Relative Pronoun (في + ما)', 'In that which, regarding what', 'اس میں جو'],
        'كما': ['حرف', 'Prep + Relative Pronoun (ك + ما)', 'As, just as', 'جیسا کہ'],
        'كلما': ['حرف', 'Conditional Particle (أداة شرط)', 'Whenever, every time that', 'جب کبھی'],
        'ايما': ['حرف', 'Conditional Particle (أداة شرط)', 'Whichever, whatever', 'جو بھی'],
        'اينما': ['حرف', 'Conditional Particle (أداة شرط)', 'Wherever', 'جہاں کہیں'],
        'مهما': ['حرف', 'Conditional Particle (أداة شرط)', 'Whatever', 'جو کچھ بھی'],
        'ثم': ['حرف', 'Conjunction (حرف عطف)', 'Then, thereafter, moreover', 'پھر'],
        'او': ['حرف', 'Conjunction (حرف عطف)', 'Or', 'یا'],
        'ام': ['حرف', 'Interrogative Conjunction (حرف عطف)', 'Or (in questions)', 'یا'],
        'بل': ['حرف', 'Retraction Particle (حرف إضراب)', 'Rather, nay, indeed', 'بلکہ'],
        'لكن': ['حرف', 'Adversative Particle (حرف استدراك)', 'But, however', 'لیکن، مگر'],
        'ولكن': ['حرف', 'Conj + Adversative Particle (و + لكن)', 'And but, however', 'اور لیکن'],
        'قد': ['حرف', 'Particle of Certainty (حرف تحقيق)', 'Indeed, already, certainly', 'تحقیق، یقیناً، بے شک'],
        'لقد': ['حرف', 'Oath + Certainty Particle (ل + قد)', 'Certainly, indeed', 'یقیناً، البتہ'],
        'لو': ['حرف', 'Conditional Particle (حرف شرط)', 'If, if only', 'اگر، کاش'],
        'لولا': ['حرف', 'Conditional / Exhortation Particle (حرف تحضيض)', 'Had it not been / Why not', 'اگر نہ ہوتا، کیوں نہ'],
        'اذ': ['حرف', 'Temporal Particle (ظرف لما مضى)', 'When, recall when', 'جب'],
        'اذا': ['حرف', 'Conditional / Temporal Particle (ظرف لما يستقبل)', 'When, if, behold', 'جب، تب، اچانک'],
        'اذن': ['حرف', 'Answer Particle (حرف جواب)', 'Then, in that case', 'تب، اس صورت میں'],
        'هل': ['حرف', 'Interrogative Particle (حرف استفهام)', 'Is? Are? Do? Have?', 'کیا'],
        'كيف': ['حرف', 'Interrogative Adverb (اسم استفهام)', 'How?', 'کیسے، کس طرح'],
        'اين': ['حرف', 'Interrogative Adverb (اسم استفهام)', 'Where?', 'کہاں'],
        'متي': ['حرف', 'Interrogative Adverb (اسم استفهام)', 'When?', 'کب'],
        'اني': ['حرف', 'Interrogative / Emphatic Particle', 'How / Where / Indeed I', 'کیسے، کہاں، بیشک میں'],
        'كم': ['حرف', 'Interrogative / Exclamatory Particle', 'How many, how much', 'کتنے، کتنا'],
        'اي': ['حرف', 'Interrogative / Conditional Noun (اسم استفهام)', 'Which? What?', 'کون سا'],
        'حيث': ['حرف', 'Adverb of Place (ظرف مكان)', 'Where, wherever', 'جہاں'],
        'سوف': ['حرف', 'Future Particle (حرف تسويف)', 'Soon, shall', 'عنقریب'],
        'كلا': ['حرف', 'Rebuke / Negation Particle (حرف ردع)', 'No! Never! By no means!', 'ہرگز نہیں'],
        'بلي': ['حرف', 'Affirmative Answer Particle (حرف جواب)', 'Yes indeed!', 'کیوں نہیں، بیشک'],
        'نعم': ['حرف', 'Affirmative Particle / Blessing', 'Yes indeed / Excellent', 'ہاں / بہترین'],
        'عسي': ['حرف', 'Verb of Hope (فعل رجاء)', 'Perhaps, it may be that', 'قریب ہے، امید ہے'],
        'ليس': ['حرف', 'Negative Verb (فعل ناقص للنفي)', 'Is not, are not', 'نہیں ہے'],
        'ليست': ['حرف', 'Negative Verb Fem. (فعل ناقص)', 'Is not (fem.)', 'نہیں ہے'],
        'ليسوا': ['حرف', 'Negative Verb Pl. (فعل ناقص)', 'They are not', 'وہ نہیں ہیں'],
        'لست': ['حرف', 'Negative Verb (فعل ناقص)', 'You are not / I am not', 'تو نہیں / میں نہیں'],
        'لستم': ['حرف', 'Negative Verb Pl. (فعل ناقص)', 'You (pl.) are not', 'تم نہیں ہو'],
        'لسنا': ['حرف', 'Negative Verb 1st Pl. (فعل ناقص)', 'We are not', 'ہم نہیں ہیں'],
        'بئس': ['حرف', 'Verb of Blame (فعل ذم)', 'Wretched / Evil is!', 'کتنا برا ہے'],
        'اما': ['حرف', 'Conditional / Detail Particle (حرف تفصيل)', 'As for / Either / Or', 'بہر حال، رہا یہ، یا'],
        'كي': ['حرف', 'Purpose Particle (حرف تعليل)', 'So that, in order that', 'تاکہ'],
        'لكي': ['حرف', 'Purpose Particle (ل + كي)', 'In order that', 'تاکہ'],
        'لكيلا': ['حرف', 'Negative Purpose Particle (لكي + لا)', 'So that not', 'تاکہ نہ'],
        'لئلا': ['حرف', 'Negative Purpose Particle (ل + أن + لا)', 'So that not', 'تاکہ نہ'],
        'ليلا': ['حرف', 'Negative Purpose / Night', 'So that not / By night', 'تاکہ نہ / رات کو'],
        'افلا': ['حرف', 'Interrogative + Conj + Neg (أ + ف + لا)', 'Then will they/you not?', 'تو کیا نہیں'],
        'اولم': ['حرف', 'Interrogative + Conj + Neg (أ + و + لم)', 'Have they/you not?', 'اور کیا نہیں'],
        'الم': ['حرف', 'Interrogative + Neg / Huruf Muqatta\'at', 'Have not? / Alif-Laam-Meem', 'کیا نہیں / الم (حروفِ مقطعات)'],
        'اولا': ['حرف', 'Interrogative + Conj + Neg (أ + و + لا)', 'Do they/you not?', 'کیا نہیں'],
        'لعل': ['حرف', 'Particle of Hope (حرف ترجي)', 'Perhaps, so that you may', 'شاید، تاکہ'],
        'ليت': ['حرف', 'Particle of Wish (حرف تمني)', 'Would that, if only', 'کاش'],
        'كانما': ['حرف', 'Comparison Particle (كأن + ما)', 'As if, as though', 'گویا کہ'],
        'يا': ['نداء', 'Vocative Particle (حرف نداء)', 'O!', 'اے'],
        'ايها': ['نداء', 'Vocative Address (أيها)', 'O you (masc.)!', 'اے لوگو'],
        'يايها': ['نداء', 'Vocative Address (يا + أيها)', 'O you!', 'اے'],
        'ايتها': ['نداء', 'Vocative Address Fem. (أيتها)', 'O you (fem.)!', 'اے'],
        'يايتها': ['نداء', 'Vocative Address Fem. (يا + أيتها)', 'O you (fem.)!', 'اے'],
        // Detached Pronouns
        'هو': ['ضمير', '3rd Sg. Masc. Pronoun (ضمير منفصل)', 'He, It', 'وہ (مذکر)'],
        'هي': ['ضمير', '3rd Sg. Fem. Pronoun (ضمير منفصل)', 'She, It', 'وہ (مؤنث)'],
        'هما': ['ضمير', '3rd Dual Pronoun (ضمير منفصل)', 'They two', 'وہ دونوں'],
        'هم': ['ضمير', '3rd Pl. Masc. Pronoun (ضمير منفصل)', 'They (masc.)', 'وہ سب'],
        'هن': ['ضمير', '3rd Pl. Fem. Pronoun (ضمير منفصل)', 'They (fem.)', 'وہ سب (عورتیں)'],
        'انت': ['ضمير', '2nd Sg. Pronoun (ضمير منفصل)', 'You (sg.)', 'تو، آپ'],
        'انتما': ['ضمير', '2nd Dual Pronoun (ضمير منفصل)', 'You two', 'تم دونوں'],
        'انتم': ['ضمير', '2nd Pl. Masc. Pronoun (ضمير منفصل)', 'You (pl.)', 'تم سب'],
        'انتن': ['ضمير', '2nd Pl. Fem. Pronoun (ضمير منفصل)', 'You (fem. pl.)', 'تم سب (عورتیں)'],
        'انا': ['ضمير', '1st Sg. Pronoun / Emphatic (أنا / إنّا)', 'I / Indeed We', 'میں / بیشک ہم'],
        'نحن': ['ضمير', '1st Pl. Pronoun (ضمير منفصل)', 'We', 'ہم'],
        'اياك': ['ضمير', 'Detached Object Pronoun (ضمير نصب منفصل)', 'You alone (direct object)', 'صرف تیری، صرف تجھ کو'],
        'اياه': ['ضمير', 'Detached Object Pronoun (ضمير نصب منفصل)', 'Him alone', 'صرف اس کو'],
        'اياهم': ['ضمير', 'Detached Object Pronoun (ضمير نصب منفصل)', 'Them alone', 'صرف ان کو'],
        'اياي': ['ضمير', 'Detached Object Pronoun (ضمير نصب منفصل)', 'Me alone', 'صرف مجھ سے'],
        'ايانا': ['ضمير', 'Detached Object Pronoun (ضمير نصب منفصل)', 'Us alone', 'صرف ہم کو'],
        'اياكم': ['ضمير', 'Detached Object Pronoun (ضمير نصب منفصل)', 'You (pl.) alone', 'صرف تم کو'],
        // Demonstratives
        'هذا': ['إشارة', 'Demonstrative Pronoun (اسم إشارة)', 'This (masc.)', 'یہ'],
        'هذه': ['إشارة', 'Demonstrative Pronoun Fem. (اسم إشارة)', 'This (fem.)', 'یہ'],
        'هذان': ['إشارة', 'Dual Demonstrative (اسم إشارة)', 'These two', 'یہ دونوں'],
        'هذين': ['إشارة', 'Dual Demonstrative (اسم إشارة)', 'These two', 'ان دونوں'],
        'هولاء': ['إشارة', 'Plural Demonstrative (اسم إشارة)', 'These', 'یہ سب'],
        'ذلك': ['إشارة', 'Demonstrative Pronoun (اسم إشارة)', 'That (masc.)', 'وہ'],
        'ذلكم': ['إشارة', 'Demonstrative Pronoun (اسم إشارة)', 'That (addressed to pl.)', 'وہ تمہارے لیے'],
        'ذلكن': ['إشارة', 'Demonstrative Pronoun (اسم إشارة)', 'That (addressed to fem. pl.)', 'وہ'],
        'تلك': ['إشارة', 'Demonstrative Pronoun Fem. (اسم إشارة)', 'That (fem.)', 'وہ'],
        'تلكم': ['إشارة', 'Demonstrative Pronoun (اسم إشارة)', 'That (fem., pl. addr.)', 'وہ'],
        'اوليك': ['إشارة', 'Plural Demonstrative Pronoun (اسم إشارة)', 'Those', 'وہی لوگ'],
        'اوليكم': ['إشارة', 'Plural Demonstrative Pronoun (اسم إشارة)', 'Those', 'وہ لوگ'],
        'هنا': ['إشارة', 'Adverb of Place (اسم إشارة)', 'Here', 'یہاں'],
        'هناك': ['إشارة', 'Adverb of Place (اسم إشارة)', 'There', 'وہاں'],
        'هنالك': ['إشارة', 'Adverb of Place (اسم إشارة)', 'There, at that place', 'وہاں، اس جگہ'],
        'ذو': ['إشارة', 'Possessive Noun (ذو - صاحب)', 'Possessor of, endowed with', 'والا، صاحب'],
        'ذي': ['إشارة', 'Possessive Noun (ذي - صاحب)', 'Possessor of', 'والا، صاحب'],
        'ذا': ['إشارة', 'Demonstrative / Possessive Noun', 'This / Possessor of', 'یہ / والا'],
        'ذات': ['إشارة', 'Possessive Noun Fem. (ذات)', 'Possessor of (fem.), essence', 'والی، ذات'],
        'ذوي': ['إشارة', 'Possessive Noun Pl. (ذوي)', 'Possessors of, kinsfolk', 'والے، رشتہ دار'],
        'اولو': ['إشارة', 'Possessive Noun Pl. (أولو)', 'Possessors of, people of', 'والے، اہل'],
        'اولي': ['إشارة', 'Possessive Noun Pl. (أولي)', 'Possessors of', 'والے'],
        'اولات': ['إشارة', 'Possessive Noun Fem. Pl. (أولات)', 'Possessors of (fem.)', 'والیاں'],
        // Relative Pronouns
        'الذي': ['موصول', 'Singular Relative Pronoun (اسم موصول)', 'He who, that which', 'وہ جو'],
        'التي': ['موصول', 'Feminine Relative Pronoun (اسم موصول)', 'She who, that which', 'وہ جو (مؤنث)'],
        'الذين': ['موصول', 'Plural Relative Pronoun (اسم موصول)', 'Those who', 'وہ لوگ جو'],
        'اللذان': ['موصول', 'Dual Relative Pronoun (اسم موصول)', 'The two who', 'وہ دونوں جو'],
        'اللذين': ['موصول', 'Dual Relative Pronoun (اسم موصول)', 'The two who', 'ان دونوں کو جو'],
        'اللاتي': ['موصول', 'Fem. Pl. Relative Pronoun (اسم موصول)', 'Those women who', 'وہ عورتیں جو'],
        'اللايي': ['موصول', 'Fem. Pl. Relative Pronoun (اسم موصول)', 'Those women who', 'وہ عورتیں جو'],
        'للذين': ['موصول', 'Prep + Plural Relative Pronoun (ل + الذين)', 'For those who', 'ان لوگوں کے لیے جو'],
        'للذي': ['موصول', 'Prep + Singular Relative Pronoun (ل + الذي)', 'For the one who', 'اس کے لیے جو'],
        'للتي': ['موصول', 'Prep + Fem. Relative Pronoun (ل + التي)', 'For that which', 'اس کے لیے جو'],
        'ممن': ['حرف', 'Prep + Relative Pronoun (من + من)', 'From / Than whoever', 'اس شخص سے جو'],
        'ماذا': ['حرف', 'Interrogative Compound (ما + ذا)', 'What is it that?', 'کیا، کیا چیز'],
        'لين': ['حرف', 'Oath + Conditional Particle (لئن)', 'If indeed, surely if', 'اگر واقعی، البتہ اگر'],
        'عنا': ['حرف', 'Prep + 1st Pl. Pronoun (عن + نا)', 'From us, away from us', 'ہم سے'],
        'منا': ['حرف', 'Prep + 1st Pl. Pronoun (من + نا)', 'From us, among us', 'ہم میں سے'],
        'اانتم': ['ضمير', 'Interrog + 2nd Pl. Pronoun (أأنتم)', 'Are you?', 'کیا تم'],
        'ءانتم': ['ضمير', 'Interrog + 2nd Pl. Pronoun (أأنتم)', 'Are you?', 'کیا تم'],
        'ءاذا': ['حرف', 'Interrog + Conditional (أإذا)', 'What! When?', 'کیا جب'],
        'ااذا': ['حرف', 'Interrog + Conditional (أإذا)', 'What! When?', 'کیا جب'],
        // Huruf Muqatta'at (Disjointed Opening Letters)
        'المص': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Alif-Laam-Meem-Saad (Disjointed Quranic letters)', 'حروفِ مقطعات (المص)'],
        'المر': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Alif-Laam-Meem-Raa (Disjointed Quranic letters)', 'حروفِ مقطعات (المر)'],
        'الر': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Alif-Laam-Raa (Disjointed Quranic letters)', 'حروفِ مقطعات (الر)'],
        'كهيعص': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Kaaf-Haa-Yaa-Ain-Saad (Disjointed Quranic letters)', 'حروفِ مقطعات (کہیعص)'],
        'طه': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Taa-Haa (Disjointed Quranic letters)', 'حروفِ مقطعات (طہ)'],
        'طسم': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Taa-Seen-Meem (Disjointed Quranic letters)', 'حروفِ مقطعات (طسم)'],
        'طس': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Taa-Seen (Disjointed Quranic letters)', 'حروفِ مقطعات (طس)'],
        'يس': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Yaa-Seen (Disjointed Quranic letters)', 'حروفِ مقطعات (یٰس)'],
        'حم': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Haa-Meem (Disjointed Quranic letters)', 'حروفِ مقطعات (حم)'],
        'عسق': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Ain-Seen-Qaaf (Disjointed Quranic letters)', 'حروفِ مقطعات (عسق)'],
        'ص': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Saad (Disjointed Quranic letter)', 'حروفِ مقطعات (ص)'],
        'ق': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Qaaf (Disjointed Quranic letter)', 'حروفِ مقطعات (ق)'],
        'ن': ['مقطعات', 'Huruf Muqatta\'at (حروف مقطعة)', 'Noon (Disjointed Quranic letter)', 'حروفِ مقطعات (ن)']
    });

    // High-frequency exact token -> [root, POS] lookup
    const DIRECT_MAP = Object.freeze({
        'الله': ['اله', 'Proper Noun (اسم الجلالة)'],
        'لله': ['اله', 'Prep + Proper Noun'],
        'بالله': ['اله', 'Prep + Proper Noun'],
        'تالله': ['اله', 'Oath + Proper Noun'],
        'والله': ['اله', 'Conj + Proper Noun'],
        'فلله': ['اله', 'Conj + Prep + Proper Noun'],
        'اللهم': ['اله', 'Vocative Proper Noun'],
        'اله': ['اله', 'Noun (اسم)'],
        'الها': ['اله', 'Noun (اسم)'],
        'الهكم': ['اله', 'Noun + Pronoun'],
        'الهنا': ['اله', 'Noun + Pronoun'],
        'الهه': ['اله', 'Noun (آلهة - gods)'],
        'بسم': ['سمو', 'Prep + Noun (اسم)'],
        'اسم': ['سمو', 'Noun (اسم)'],
        'اسمه': ['سمو', 'Noun + Pronoun'],
        'اسماء': ['سمو', 'Plural Noun (أسماء)'],
        'السماء': ['سمو', 'Noun (اسم)'],
        'السماوات': ['سمو', 'Plural Noun (جمع مؤنث سالم)'],
        'السموات': ['سمو', 'Plural Noun (جمع مؤنث سالم)'],
        'السموت': ['سمو', 'Plural Noun (جمع مؤنث سالم)'],
        'الرحمن': ['رحم', 'Divine Attribute (صفة مشبهة)'],
        'الرحيم': ['رحم', 'Divine Attribute (فعيل)'],
        'رحيم': ['رحم', 'Divine Attribute (فعيل)'],
        'رحمة': ['رحم', 'Noun (مصدر)'],
        'رحمه': ['رحم', 'Noun (مصدر)'],
        'الحمد': ['حمد', 'Noun (مصدر)'],
        'محمد': ['حمد', 'Proper Noun (اسم مفعول)'],
        'احمد': ['حمد', 'Proper Noun (أفعل)'],
        'رب': ['ربب', 'Noun (اسم)'],
        'ربي': ['ربب', 'Noun + 1st Sg. Pronoun'],
        'ربنا': ['ربب', 'Noun + 1st Pl. Pronoun'],
        'ربك': ['ربب', 'Noun + 2nd Sg. Pronoun'],
        'ربكم': ['ربب', 'Noun + 2nd Pl. Pronoun'],
        'ربه': ['ربب', 'Noun + 3rd Sg. Pronoun'],
        'ربهم': ['ربب', 'Noun + 3rd Pl. Pronoun'],
        'برب': ['ربب', 'Prep + Noun (جار ومجرور)'],
        'لرب': ['ربب', 'Prep + Noun (جار ومجرور)'],
        'ارباب': ['ربب', 'Plural Noun (جمع تكسير)'],
        'العالمين': ['علم', 'Plural Noun (جمع مذكر سالم)'],
        'العلمين': ['علم', 'Plural Noun (جمع مذكر سالم)'],
        'مالك': ['ملك', 'Active Participle (اسم فاعل)'],
        'ملك': ['ملك', 'Noun (اسم)'],
        'الملايكه': ['ملك', 'Plural Noun (ملائكة)'],
        'المليكه': ['ملك', 'Plural Noun (ملائكة)'],
        'يوم': ['يوم', 'Noun (ظرف زمان)'],
        'اليوم': ['يوم', 'Definite Noun (ظرف زمان)'],
        'يوميذ': ['يوم', 'Compound Time Adverb (يومئذ)'],
        'ايام': ['يوم', 'Plural Noun (أيام)'],
        'الدين': ['دين', 'Noun (اسم)'],
        'نعبد': ['عبد', 'Imperfect Verb 1st Pl. (فعل مضارع)'],
        'نستعين': ['عون', 'Form X Imperfect Verb (استفعال)'],
        'اهدنا': ['هدي', 'Imperative Verb + Pronoun (فعل أمر)'],
        'هدي': ['هدي', 'Noun (مصدر)'],
        'الهدي': ['هدي', 'Definite Noun (اسم)'],
        'يهدي': ['هدي', 'Imperfect Verb (فعل مضارع)'],
        'الصراط': ['صرط', 'Noun (اسم)'],
        'صرط': ['صرط', 'Noun (اسم)'],
        'صراط': ['صرط', 'Noun (اسم)'],
        'المستقيم': ['قوم', 'Form X Active Participle (مستقيم)'],
        'مستقيم': ['قوم', 'Form X Active Participle (مستقيم)'],
        'يقيمون': ['قوم', 'Form IV Imperfect Verb 3rd Pl.'],
        'القيامه': ['قوم', 'Verbal Noun (القيامة)'],
        'القيمه': ['قوم', 'Verbal Noun (القيامة)'],
        'القيوم': ['قوم', 'Divine Attribute (فيعول)'],
        'قوم': ['قوم', 'Noun (اسم)'],
        'القوم': ['قوم', 'Definite Noun (اسم)'],
        'انعمت': ['نعم', 'Form IV Perfect Verb (أفعل)'],
        'المغضوب': ['غضب', 'Passive Participle (اسم مفعول)'],
        'الضالين': ['ضلل', 'Active Participle Pl. (اسم فاعل)'],
        'الكتاب': ['كتب', 'Noun (اسم)'],
        'الكتب': ['كتب', 'Noun (الكتاب / الكتب)'],
        'كتاب': ['كتب', 'Noun (اسم)'],
        'المتقين': ['وقي', 'Form VIII Active Participle Pl. (متقين)'],
        'للمتقين': ['وقي', 'Prep + Form VIII Active Participle Pl.'],
        'متقين': ['وقي', 'Form VIII Active Participle Pl.'],
        'اتقوا': ['وقي', 'Form VIII Imperative Pl. (اتقوا)'],
        'يتقون': ['وقي', 'Form VIII Imperfect Verb 3rd Pl.'],
        'تتقون': ['وقي', 'Form VIII Imperfect Verb 2nd Pl.'],
        'تقوي': ['وقي', 'Verbal Noun (تقوى)'],
        'التقوي': ['وقي', 'Definite Verbal Noun (التقوى)'],
        'يؤمنون': ['أمن', 'Form IV Imperfect Verb 3rd Pl.'],
        'يومنون': ['أمن', 'Form IV Imperfect Verb 3rd Pl.'],
        'تومنون': ['أمن', 'Form IV Imperfect Verb 2nd Pl.'],
        'امنوا': ['أمن', 'Form IV Perfect Verb 3rd Pl.'],
        'امنا': ['أمن', 'Form IV Perfect Verb 1st Pl.'],
        'امن': ['أمن', 'Form IV Perfect Verb (آمن)'],
        'المومنون': ['أمن', 'Form IV Active Participle Pl.'],
        'المومنين': ['أمن', 'Form IV Active Participle Pl.'],
        'بمومنين': ['أمن', 'Prep + Form IV Active Participle Pl.'],
        'مومنين': ['أمن', 'Form IV Active Participle Pl.'],
        'مومن': ['أمن', 'Form IV Active Participle Sg.'],
        'ايمان': ['أمن', 'Form IV Verbal Noun (إيمان)'],
        'يوقنون': ['يقن', 'Form IV Imperfect Verb 3rd Pl.'],
        'توقنون': ['يقن', 'Form IV Imperfect Verb 2nd Pl.'],
        'موقنون': ['يقن', 'Form IV Active Participle Pl.'],
        'موقنين': ['يقن', 'Form IV Active Participle Pl.'],
        'الصلاة': ['صلو', 'Noun (اسم)'],
        'الصلوة': ['صلو', 'Noun (اسم)'],
        'الصلوه': ['صلو', 'Noun (اسم)'],
        'الصلاه': ['صلو', 'Noun (اسم)'],
        'الزكاة': ['زكو', 'Noun (اسم)'],
        'الزكوة': ['زكو', 'Noun (اسم)'],
        'الزكوه': ['زكو', 'Noun (اسم)'],
        'الزكاه': ['زكو', 'Noun (اسم)'],
        'القران': ['قرأ', 'Proper Noun (مصدر)'],
        'قران': ['قرأ', 'Proper Noun (مصدر)'],
        'قرانا': ['قرأ', 'Proper Noun Acc. (قرآنا)'],
        'الارض': ['أرض', 'Noun (اسم)'],
        'ارض': ['أرض', 'Noun (اسم)'],
        'الحي': ['حيي', 'Divine Attribute (صفة)'],
        'الحيوه': ['حيي', 'Noun (الحياة)'],
        'الحياه': ['حيي', 'Noun (الحياة)'],
        'يحيي': ['حيي', 'Form IV Imperfect Verb'],
        'احيا': ['حيي', 'Form IV Perfect Verb'],
        'العلي': ['علو', 'Divine Attribute (فعيل)'],
        'العظيم': ['عظم', 'Divine Attribute (فعيل)'],
        'عظيم': ['عظم', 'Adjective (فعيل)'],
        'الحكيم': ['حكم', 'Divine Attribute (فعيل)'],
        'حكيم': ['حكم', 'Divine Attribute (فعيل)'],
        'العليم': ['علم', 'Divine Attribute (فعيل)'],
        'عليم': ['علم', 'Divine Attribute (فعيل)'],
        'السميع': ['سمع', 'Divine Attribute (فعيل)'],
        'البصير': ['بصر', 'Divine Attribute (فعيل)'],
        'العزيز': ['عزز', 'Divine Attribute (فعيل)'],
        'عزيز': ['عزز', 'Divine Attribute (فعيل)'],
        'الغفور': ['غفر', 'Divine Attribute (فعول)'],
        'غفور': ['غفر', 'Divine Attribute (فعول)'],
        'القدير': ['قدر', 'Divine Attribute (فعيل)'],
        'قدير': ['قدر', 'Divine Attribute (فعيل)'],
        'الكريم': ['كرم', 'Divine Attribute (فعيل)'],
        'السلام': ['سلم', 'Noun / Divine Name'],
        'الناس': ['أنس', 'Collective Noun (اسم جمع)'],
        'ناس': ['أنس', 'Collective Noun (اسم جمع)'],
        'الانسان': ['أنس', 'Noun (اسم)'],
        'الانسن': ['أنس', 'Noun (اسم)'],
        'النبي': ['نبأ', 'Noun (اسم)'],
        'النبيين': ['نبأ', 'Plural Noun (النبيين)'],
        'النبيون': ['نبأ', 'Plural Noun (النبيون)'],
        'الرسول': ['رسل', 'Noun (فعيل)'],
        'رسول': ['رسل', 'Noun (فعيل)'],
        'رسوله': ['رسل', 'Noun + Pronoun'],
        'المرسلين': ['رسل', 'Form IV Passive Participle Pl.'],
        'سبحان': ['سبح', 'Verbal Noun (مصدر)'],
        'سبحانك': ['سبح', 'Verbal Noun + Pronoun'],
        'قل': ['قول', 'Imperative Verb (فعل أمر)'],
        'قال': ['قول', 'Perfect Verb (فعل ماض)'],
        'قالوا': ['قول', 'Perfect Verb 3rd Pl.'],
        'قالت': ['قول', 'Perfect Verb 3rd Fem.'],
        'قلنا': ['قول', 'Perfect Verb 1st Pl.'],
        'قيل': ['قول', 'Passive Perfect Verb'],
        'يقول': ['قول', 'Imperfect Verb 3rd Sg.'],
        'يقولون': ['قول', 'Imperfect Verb 3rd Pl.'],
        'كان': ['كون', 'Hollow Perfect Verb (فعل ناقص)'],
        'كانوا': ['كون', 'Hollow Perfect Verb 3rd Pl.'],
        'كانت': ['كون', 'Hollow Perfect Verb 3rd Fem.'],
        'كنا': ['كون', 'Hollow Perfect Verb 1st Pl.'],
        'كنت': ['كون', 'Hollow Perfect Verb 2nd/1st Sg.'],
        'كنتم': ['كون', 'Hollow Perfect Verb 2nd Pl.'],
        'كن': ['كون', 'Imperative Verb (فعل أمر)'],
        'يكون': ['كون', 'Imperfect Verb 3rd Sg.'],
        'يكن': ['كون', 'Jussive Verb 3rd Sg.'],
        'تكن': ['كون', 'Jussive Verb 2nd/3rd Sg.'],
        'نكن': ['كون', 'Jussive Verb 1st Pl.'],
        'شيء': ['شيأ', 'Noun (اسم)'],
        'شيا': ['شيأ', 'Noun Acc. (شيئا)'],
        'شاء': ['شيأ', 'Perfect Verb (فعل ماض)'],
        'يشاء': ['شيأ', 'Imperfect Verb (فعل مضارع)'],
        'تشاء': ['شيأ', 'Imperfect Verb (فعل مضارع)'],
        'نشاء': ['شيأ', 'Imperfect Verb (فعل مضارع)'],
        'اشياء': ['شيأ', 'Plural Noun (أشياء)'],
        'جاء': ['جيأ', 'Perfect Verb (فعل ماض)'],
        'جاءهم': ['جيأ', 'Perfect Verb + Pronoun'],
        'جاءكم': ['جيأ', 'Perfect Verb + Pronoun'],
        'جاءك': ['جيأ', 'Perfect Verb + Pronoun'],
        'جاءت': ['جيأ', 'Perfect Verb 3rd Fem.'],
        'جاءوا': ['جيأ', 'Perfect Verb 3rd Pl.'],
        'جئنا': ['جيأ', 'Perfect Verb 1st Pl.'],
        'الدنيا': ['دنو', 'Noun / Adjective (الدنيا)'],
        'الحق': ['حقق', 'Definite Noun (اسم)'],
        'حق': ['حقق', 'Noun / Perfect Verb (حق)'],
        'حقا': ['حقق', 'Adverbial Noun (حقا)'],
        'النار': ['نور', 'Definite Noun (اسم)'],
        'نار': ['نور', 'Noun (اسم)'],
        'نارا': ['نور', 'Noun Acc. (نارا)'],
        'الجنه': ['جنن', 'Definite Noun (الجنة)'],
        'جنه': ['جنن', 'Noun (جنة)'],
        'جنت': ['جنن', 'Plural Noun (جنات)'],
        'جنات': ['جنن', 'Plural Noun (جنات)'],
        'الجن': ['جنن', 'Collective Noun (الجن)'],
        'شر': ['شرر', 'Noun / Elative (شر)'],
        'الوسواس': ['وسوس', 'Quadriliteral Noun (الوسواس)'],
        'يوسوس': ['وسوس', 'Quadriliteral Imperfect Verb (يوسوس)'],
        'الخناس': ['خنس', 'Intensive Participle (فعال)'],
        'اليل': ['ليل', 'Definite Noun (الليل)'],
        'الليل': ['ليل', 'Definite Noun (الليل)'],
        'اليم': ['ألم', 'Adjective (أليم - painful)'],
        'اليما': ['ألم', 'Adjective Acc. (أليما)'],
        'الشيطن': ['شطن', 'Proper Noun (الشيطان)'],
        'الشيطان': ['شطن', 'Proper Noun (الشيطان)'],
        'الشياطين': ['شطن', 'Plural Noun (الشياطين)'],
        'الشيطين': ['شطن', 'Plural Noun (الشياطين)'],
        'ايه': ['أيي', 'Noun (آية - sign/verse)'],
        'ايت': ['أيي', 'Plural Noun (آيات)'],
        'ايات': ['أيي', 'Plural Noun (آيات)'],
        'ايتنا': ['أيي', 'Plural Noun + Pronoun (آياتنا)'],
        'بايتنا': ['أيي', 'Prep + Plural Noun + Pronoun'],
        'بايت': ['أيي', 'Prep + Plural Noun (بآيات)'],
        'ماء': ['موه', 'Noun (اسم)'],
        'اباء': ['أبو', 'Plural Noun (آباء)'],
        'اباوهم': ['أبو', 'Plural Noun + Pronoun (آباؤهم)'],
        'اباءهم': ['أبو', 'Plural Noun + Pronoun'],
        'اباءنا': ['أبو', 'Plural Noun + Pronoun'],
        'اباءكم': ['أبو', 'Plural Noun + Pronoun'],
        'ابوك': ['أبو', 'Noun + Pronoun'],
        'ابوه': ['أبو', 'Noun + Pronoun'],
        'ابي': ['أبو', 'Noun + Pronoun (أبي)'],
        'ايديهم': ['يدي', 'Plural Noun + Pronoun (أيديهم)'],
        'ايديكم': ['يدي', 'Plural Noun + Pronoun (أيديكم)'],
        'يديه': ['يدي', 'Dual Noun + Pronoun (يديه)'],
        'يد': ['يدي', 'Noun (يد)'],
        'مبين': ['بين', 'Form IV Active Participle (مبين)'],
        'مبينا': ['بين', 'Form IV Active Participle Acc.'],
        'المبين': ['بين', 'Form IV Active Participle Def.'],
        'سواء': ['سوي', 'Noun / Adjective (سواء)'],
        'مرض': ['مرض', 'Noun (اسم)'],
        'مرضا': ['مرض', 'Noun Acc. (مرضا)'],
        'فزادهم': ['زيد', 'Conj + Perfect Verb + Pronoun'],
        'زادهم': ['زيد', 'Perfect Verb + Pronoun'],
        'اغللا': ['غلل', 'Plural Noun Acc. (أغلالا)'],
        'الاذقان': ['ذقن', 'Plural Noun Def. (الأذقان)'],
        'مقمحون': ['قمح', 'Form IV Passive Participle Pl.'],
        'سدا': ['سدد', 'Noun Acc. (سدا)'],
        'فاغشينهم': ['غشي', 'Conj + Form IV Perfect Verb + Pronoun'],
        'ءانذرتهم': ['نذر', 'Interrog + Form IV Perfect Verb + Pronoun'],
        'انذرتهم': ['نذر', 'Form IV Perfect Verb + Pronoun'],
        'تنذرهم': ['نذر', 'Form IV Imperfect Verb + Pronoun'],
        'لتنذر': ['نذر', 'Prep + Form IV Imperfect Verb'],
        'انذر': ['نذر', 'Form IV Passive/Imperative Verb'],
        'انزل': ['نزل', 'Form IV Perfect/Passive Verb'],
        'تنزيل': ['نزل', 'Form II Verbal Noun (تفعيل)'],
        'اخر': ['أخر', 'Noun / Adjective (آخر)'],
        'الاخر': ['أخر', 'Definite Adjective (الآخر)'],
        'الاخره': ['أخر', 'Definite Noun (الآخرة)'],
        'الاخرين': ['أخر', 'Plural Noun (الآخرين)'],
        'اخري': ['أخر', 'Feminine Adjective (أخرى)'],
        'امه': ['أمم', 'Noun (أمة - community)'],
        'امم': ['أمم', 'Plural Noun (أمم)'],
        'ام': ['أمم', 'Noun (أم - mother) / Conjunction'],
        'اصحب': ['صحب', 'Plural Noun (أصحاب)'],
        'اصحاب': ['صحب', 'Plural Noun (أصحاب)'],
        'الصلحت': ['صلح', 'Plural Noun (الصالحات)'],
        'الصالحات': ['صلح', 'Plural Noun (الصالحات)'],
        'الظلمين': ['ظلم', 'Active Participle Pl. (الظالمين)'],
        'الكفرين': ['كفر', 'Active Participle Pl. (الكافرين)'],
        'الكفرون': ['كفر', 'Active Participle Pl. (الكافرون)'],
        'الانهر': ['نهر', 'Plural Noun (الأنهار)'],
        'الانهار': ['نهر', 'Plural Noun (الأنهار)'],
        'خلدين': ['خلد', 'Active Participle Pl. (خالدين)'],
        'خالدين': ['خلد', 'Active Participle Pl. (خالدين)'],
        'تجري': ['جري', 'Imperfect Verb 3rd Fem.'],
        'ارسلنا': ['رسل', 'Form IV Perfect Verb 1st Pl.'],
        'اتقوا': ['وقي', 'Form VIII Imperative Pl.'],
        'يحسب': ['حسب', 'Imperfect Verb'],
        'يحب': ['حبب', 'Form IV Imperfect Verb'],
        'احسن': ['حسن', 'Elative / Form IV Verb'],
        'اكثرهم': ['كثر', 'Elative Noun + Pronoun (أكثرهم)'],
        'اكثر': ['كثر', 'Elative Noun (أكثر)'],
        'اكبر': ['كبر', 'Elative Noun (أكبر)'],
        'اقرب': ['قرب', 'Elative Noun (أقرب)'],
        'اشد': ['شدد', 'Elative Noun (أشد)'],
        'احق': ['حقق', 'Elative Noun (أحق)'],
        'اضل': ['ضلل', 'Elative / Form IV Verb (أضل)'],
        'اعلم': ['علم', 'Elative / Imperfect Verb (أعلم)'],
        'موسي': ['موسي', 'Proper Noun (موسى)'],
        'عيسي': ['عيسي', 'Proper Noun (عيسى)'],
        'ابرهيم': ['ابرهيم', 'Proper Noun (إبراهيم)'],
        'ابراهيم': ['ابرهيم', 'Proper Noun (إبراهيم)'],
        'فرعون': ['فرعون', 'Proper Noun (فرعون)'],
        'جهنم': ['جهنم', 'Proper Noun (جهنم)'],
        'اسراءيل': ['اسريل', 'Proper Noun (إسرائيل)'],
        'اسرائيل': ['اسريل', 'Proper Noun (إسرائيل)'],
        'اسريل': ['اسريل', 'Proper Noun (إسرائيل)'],
        'نوح': ['نوح', 'Proper Noun (نوح)'],
        'لوط': ['لوط', 'Proper Noun (لوط)'],
        'يوسف': ['يوسف', 'Proper Noun (يوسف)'],
        'ادم': ['ادم', 'Proper Noun (آدم)'],
        'مريم': ['مريم', 'Proper Noun (مريم)'],
        'داود': ['داود', 'Proper Noun (داود)'],
        'سليمن': ['سليمن', 'Proper Noun (سليمان)'],
        'سليمان': ['سليمن', 'Proper Noun (سليمان)'],
        'هرون': ['هرون', 'Proper Noun (هارون)'],
        'هارون': ['هرون', 'Proper Noun (هارون)'],
        'يعقوب': ['يعقوب', 'Proper Noun (يعقوب)'],
        'اسحق': ['اسحق', 'Proper Noun (إسحاق)'],
        'اسحاق': ['اسحق', 'Proper Noun (إسحاق)'],
        'اسمعيل': ['اسمعيل', 'Proper Noun (إسماعيل)'],
        'اسماعيل': ['اسمعيل', 'Proper Noun (إسماعيل)'],
        'ثمود': ['ثمود', 'Proper Noun (ثمود)'],
        'شعيب': ['شعيب', 'Proper Noun (شعيب)'],
        'ابليس': ['ابليس', 'Proper Noun (إبليس)']
    });

    // Irregular / weak / geminate / hollow / Form-VIII / broken-plural stem -> canonical root
    const STEM_TO_ROOT = Object.freeze({
        // Geminates (2-char bare stems)
        'رب': 'ربب', 'حق': 'حقق', 'شر': 'شرر', 'جن': 'جنن', 'ضل': 'ضلل', 'حب': 'حبب',
        'حج': 'حجج', 'عز': 'عزز', 'كل': 'كلل', 'ظن': 'ظنن', 'مس': 'مسس', 'مد': 'مدد',
        'رد': 'ردد', 'شد': 'شدد', 'ود': 'ودد', 'تم': 'تمم', 'فر': 'فرر', 'مر': 'مرر',
        'ضر': 'ضرر', 'قر': 'قرر', 'حل': 'حلل', 'ذل': 'ذلل', 'عم': 'عمم', 'هم': 'همم',
        'غم': 'غمم', 'شق': 'شقق', 'قص': 'قصص', 'عد': 'عدد', 'سد': 'سدد', 'جد': 'جدد',
        'صد': 'صدد', 'بر': 'برر', 'سر': 'سرر', 'غر': 'غرر', 'كف': 'كفف', 'خف': 'خفف',
        'صف': 'صفف', 'شك': 'شكك', 'حس': 'حسس', 'غل': 'غلل', 'مل': 'ملل', 'غض': 'غضض',
        'صم': 'صمم', 'ظل': 'ظلل', 'حد': 'حدد', 'خر': 'خرر', 'قل': 'قول',
        // Hollows & contracted weak stems
        'قال': 'قول', 'قيل': 'قول', 'قائل': 'قول', 'قيل': 'قول', 'اقوال': 'قول',
        'كان': 'كون', 'كن': 'كون', 'تكن': 'كون', 'يكن': 'كون', 'نكن': 'كون', 'مكان': 'كون', 'مكانه': 'كون',
        'مات': 'موت', 'مت': 'موت', 'ميت': 'موت', 'اموات': 'موت', 'اموت': 'موت', 'يميت': 'موت',
        'نار': 'نور', 'منير': 'نور', 'انوار': 'نور',
        'قام': 'قوم', 'قم': 'قوم', 'قيم': 'قوم', 'قيمه': 'قوم', 'قيامه': 'قوم', 'مستقيم': 'قوم', 'يقيم': 'قوم', 'اقام': 'قوم', 'اقيم': 'قوم',
        'خاف': 'خوف', 'خف': 'خوف', 'يخاف': 'خوف', 'تخاف': 'خوف', 'خائف': 'خوف', 'خيفه': 'خوف',
        'تاب': 'توب', 'تب': 'توب', 'تواب': 'توب', 'تائب': 'توب',
        'صام': 'صوم', 'صم': 'صوم', 'صيام': 'صوم', 'صائم': 'صوم',
        'اراد': 'رود', 'يريد': 'رود', 'تريد': 'رود', 'نريد': 'رود', 'اريد': 'رود',
        'عان': 'عون', 'استعين': 'عون', 'معين': 'عون',
        'طاع': 'طوع', 'اطاع': 'طوع', 'يطيع': 'طوع', 'تطيع': 'طوع', 'مطيع': 'طوع',
        'عاذ': 'عوذ', 'عذ': 'عوذ', 'اعوذ': 'عوذ', 'معاذ': 'عوذ',
        'ذاق': 'ذوق', 'ذق': 'ذوق', 'يذوق': 'ذوق', 'تذوق': 'ذوق', 'ذائق': 'ذوق',
        'فاز': 'فوز', 'فز': 'فوز', 'يفوز': 'فوز', 'فائز': 'فوز',
        'عاد': 'عود', 'عد': 'عود', 'يعود': 'عود', 'معاد': 'عود',
        'زاد': 'زيد', 'زد': 'زيد', 'يزيد': 'زيد', 'تزيد': 'زيد', 'ازداد': 'زيد', 'مزيد': 'زيد',
        'سار': 'سير', 'سر': 'سير', 'يسير': 'سير',
        'باع': 'بيع', 'بع': 'بيع', 'يبيع': 'بيع', 'تبايع': 'بيع',
        'ضاع': 'ضيع', 'اضاع': 'ضيع', 'يضيع': 'ضيع',
        'طال': 'طول', 'طويل': 'طول',
        'ضاق': 'ضيق', 'ضيق': 'ضيق',
        'طاب': 'طيب', 'طيب': 'طيب',
        'عاش': 'عيش', 'معيشه': 'عيش',
        'شاء': 'شيأ', 'شيء': 'شيأ', 'شيا': 'شيأ', 'يشاء': 'شيأ', 'تشاء': 'شيأ', 'نشاء': 'شيأ', 'اشياء': 'شيأ',
        'جاء': 'جيأ', 'يجي': 'جيأ', 'جئ': 'جيأ',
        'ساء': 'سوأ', 'سوء': 'سوأ', 'سيئه': 'سوأ', 'سيات': 'سوأ', 'سيي': 'سوأ', 'اساء': 'سوأ',
        'بان': 'بين', 'مبين': 'بين', 'بينه': 'بين', 'بينت': 'بين', 'تبين': 'بين', 'تبيان': 'بين',
        'دان': 'دين', 'يدين': 'دين', 'مدين': 'دين',
        'غاب': 'غيب', 'غائب': 'غيب', 'غيوب': 'غيب',
        'خار': 'خير', 'اختار': 'خير', 'خيرات': 'خير', 'خيرت': 'خير',
        'شيع': 'شيع', 'شيعه': 'شيع', 'اشياع': 'شيع',
        // Assimilated / Initial-Weak / Form VIII
        'متق': 'وقي', 'متقي': 'وقي', 'اتق': 'وقي', 'تتق': 'وقي', 'يتق': 'وقي', 'نتق': 'وقي', 'تقو': 'وقي', 'تقي': 'وقي', 'وقي': 'وقي', 'واق': 'وقي',
        'اتخذ': 'أخذ', 'يتخذ': 'أخذ', 'تتخذ': 'أخذ', 'نتخذ': 'أخذ', 'متخذ': 'أخذ', 'تخذ': 'أخذ',
        'ميعاد': 'وعد', 'موعد': 'وعد', 'عده': 'وعد', 'يعد': 'وعد', 'تعد': 'وعد', 'نعد': 'وعد',
        'ميزان': 'وزن', 'موازين': 'وزن', 'موزين': 'وزن', 'يزن': 'وزن',
        'ميراث': 'ورث', 'يرث': 'ورث', 'ترث': 'ورث', 'نرث': 'ورث',
        'ميثاق': 'وثق', 'ميثق': 'وثق', 'وثاق': 'وثق',
        'ميقات': 'وقت', 'ميقث': 'وقت', 'مواقيت': 'وقت',
        'صفه': 'وصف', 'يصف': 'وصف', 'تصف': 'وصف',
        'هبه': 'وهب', 'يهب': 'وهب', 'تهب': 'وهب', 'هب': 'وهب',
        'سعه': 'وسع', 'يسع': 'وسع', 'تسع': 'وسع', 'واسع': 'وسع',
        'يجد': 'وجد', 'تجد': 'وجد', 'نجد': 'وجد', 'اجد': 'وجد',
        'يضع': 'وضع', 'تضع': 'وضع', 'نضع': 'وضع', 'موضع': 'وضع',
        'يقع': 'وقع', 'تقع': 'وقع', 'واقع': 'وقع', 'واقعه': 'وقع',
        'يصل': 'وصل', 'تصل': 'وصل', 'متصل': 'وصل',
        'يلد': 'ولد', 'تلد': 'ولد', 'مولود': 'ولد', 'والد': 'ولد', 'ولد': 'ولد', 'اولاد': 'ولد', 'اولد': 'ولد',
        'يرد': 'ورد', 'ترد': 'ورد', 'مورود': 'ورد',
        'يلج': 'ولج', 'يولج': 'ولج',
        // Final-Weak / Defective / Hamzated stems
        'سمو': 'سمو', 'سماء': 'سمو', 'سماو': 'سمو', 'سموت': 'سمو', 'سماوت': 'سمو', 'اسم': 'سمو', 'اسماء': 'سمو', 'سمي': 'سمو', 'تسمي': 'سمو', 'مسمي': 'سمو',
        'صلو': 'صلو', 'صلاه': 'صلو', 'صلوه': 'صلو', 'يصلي': 'صلو', 'تصلي': 'صلو', 'مصل': 'صلو', 'صل': 'صلو',
        'زكو': 'زكو', 'زكاه': 'زكو', 'زكوه': 'زكو', 'يزكي': 'زكو', 'تزكي': 'زكو', 'زكي': 'زكو', 'ازكي': 'زكو',
        'هدي': 'هدي', 'هدا': 'هدي', 'اهد': 'هدي', 'اهتد': 'هدي', 'مهتد': 'هدي', 'هاد': 'هدي', 'يهد': 'هدي', 'تهد': 'هدي',
        'دعو': 'دعو', 'دعا': 'دعو', 'دعاء': 'دعو', 'ادع': 'دعو', 'يدع': 'دعو', 'تدع': 'دعو', 'ندع': 'دعو', 'داع': 'دعو', 'دعوه': 'دعو',
        'اتي': 'أتي', 'اتا': 'أتي', 'اتو': 'أتي', 'يات': 'أتي', 'تات': 'أتي', 'نات': 'أتي', 'اوت': 'أتي', 'موتي': 'أتي', 'ات': 'أتي',
        'راي': 'رأي', 'را': 'رأي', 'تري': 'رأي', 'يري': 'رأي', 'نري': 'رأي', 'اري': 'رأي', 'تر': 'رأي', 'ير': 'رأي', 'رؤيا': 'رأي', 'رويا': 'رأي', 'مراء': 'رأي',
        'حيي': 'حيي', 'حي': 'حيي', 'حيوه': 'حيي', 'حياه': 'حيي', 'احيا': 'حيي', 'يحي': 'حيي', 'تحي': 'حيي', 'نحي': 'حيي', 'محيا': 'حيي', 'استحيا': 'حيي',
        'ايه': 'أيي', 'ايت': 'أيي', 'ايات': 'أيي', 'ايي': 'أيي',
        'جزي': 'جزي', 'جزا': 'جزي', 'جزاء': 'جزي', 'يجز': 'جزي', 'تجز': 'جزي', 'نجز': 'جزي', 'جاز': 'جزي',
        'شفي': 'شفي', 'شفا': 'شفي', 'شفاء': 'شفي', 'يشف': 'شفي',
        'نهي': 'نهي', 'نها': 'نهي', 'ينه': 'نهي', 'تنه': 'نهي', 'انته': 'نهي', 'منته': 'نهي',
        'عصي': 'عصي', 'عصا': 'عصي', 'يعص': 'عصي', 'تعص': 'عصي', 'معصيه': 'عصي', 'عصيان': 'عصي',
        'قضي': 'قضي', 'قضا': 'قضي', 'يقض': 'قضي', 'تقض': 'قضي', 'قاض': 'قضي',
        'لقي': 'لقي', 'لقا': 'لقي', 'لقاء': 'لقي', 'يلق': 'لقي', 'تلق': 'لقي', 'الق': 'لقي', 'ملاق': 'لقي', 'تلاقي': 'لقي',
        'تولي': 'ولي', 'ولي': 'ولي', 'اولياء': 'ولي', 'مولي': 'ولي', 'يتول': 'ولي', 'تتول': 'ولي', 'تول': 'ولي', 'ول': 'ولي',
        'نسي': 'نسي', 'نسا': 'نسي', 'ينس': 'نسي', 'تنس': 'نسي', 'نسيا': 'نسي',
        'رضي': 'رضي', 'رضا': 'رضي', 'رضوان': 'رضي', 'رضون': 'رضي', 'يرض': 'رضي', 'ترض': 'رضي', 'راض': 'رضي', 'مرضي': 'رضي',
        'خشي': 'خشي', 'خشا': 'خشي', 'يخش': 'خشي', 'تخش': 'خشي', 'خشيه': 'خشي',
        'بني': 'بني', 'بنا': 'بني', 'بناء': 'بني', 'بنيان': 'بني', 'ابن': 'بني', 'ابناء': 'بني', 'بنت': 'بني', 'بنات': 'بني', 'بنت': 'بني', 'بني': 'بني', 'بنون': 'بني', 'بنين': 'بني',
        'شري': 'شري', 'اشتري': 'شري', 'يشتري': 'شري', 'تشتري': 'شري', 'يشري': 'شري', 'شرا': 'شري',
        'نجو': 'نجو', 'نجا': 'نجو', 'نجاه': 'نجو', 'نجوه': 'نجو', 'انج': 'نجو', 'ينج': 'نجو', 'ننج': 'نجو', 'ناج': 'نجو', 'نجوي': 'نجو',
        'تلو': 'تلو', 'تلا': 'تلو', 'يتل': 'تلو', 'تتل': 'تلو', 'اتل': 'تلو', 'تلاوه': 'تلو',
        'عفو': 'عفو', 'عفا': 'عفو', 'يعف': 'عفو', 'تعف': 'عفو', 'اعف': 'عفو', 'عفو': 'عفو',
        'رجو': 'رجو', 'رجا': 'رجو', 'يرج': 'رجو', 'ترج': 'رجو', 'نرج': 'رجو',
        'علو': 'علو', 'علا': 'علو', 'اعلي': 'علو', 'تعالي': 'علو', 'متعال': 'علو', 'علي': 'علو', 'عالي': 'علو', 'علو': 'علو',
        'دنو': 'دنو', 'دنا': 'دنو', 'دنيا': 'دنو', 'ادني': 'دنو', 'دان': 'دنو',
        'بغي': 'بغي', 'بغا': 'بغي', 'ابتغ': 'بغي', 'يبتغ': 'بغي', 'تبتغ': 'بغي', 'ينبغ': 'بغي', 'يبغ': 'بغي', 'تبغ': 'بغي', 'باغ': 'بغي',
        'بقي': 'بقي', 'بقا': 'بقي', 'يبق': 'بقي', 'تبق': 'بقي', 'باق': 'بقي', 'بقيه': 'بقي',
        'جري': 'جري', 'جرا': 'جري', 'يجر': 'جري', 'تجر': 'جري', 'جار': 'جري', 'جوار': 'جري',
        'سعي': 'سعي', 'سعا': 'سعي', 'يسع': 'سعي', 'تسع': 'سعي', 'ساع': 'سعي',
        'كفي': 'كفي', 'كفا': 'كفي', 'يكف': 'كفي', 'تكف': 'كفي', 'كاف': 'كفي',
        'غشي': 'غشي', 'غشا': 'غشي', 'غشاوه': 'غشي', 'غاشيه': 'غشي', 'اغش': 'غشي', 'يغش': 'غشي',
        'غني': 'غني', 'غنا': 'غني', 'اغني': 'غني', 'يغن': 'غني', 'تغن': 'غني', 'استغن': 'غني', 'غني': 'غني', 'اغنياء': 'غني',
        'طغي': 'طغي', 'طغا': 'طغي', 'طاغوت': 'طغي', 'طغوت': 'طغي', 'طغيان': 'طغي', 'يطغ': 'طغي', 'تطغ': 'طغي',
        'عدو': 'عدو', 'عدا': 'عدو', 'عدوه': 'عدو', 'عداوه': 'عدو', 'اعتد': 'عدو', 'معتد': 'عدو', 'يعتد': 'عدو', 'تعتد': 'عدو', 'عدوان': 'عدو',
        'وحي': 'وحي', 'اوحي': 'وحي', 'يوح': 'وحي', 'نوح': 'وحي',
        'وفي': 'وفي', 'اوف': 'وفي', 'توف': 'وفي', 'يتوف': 'وفي', 'متوف': 'وفي', 'يوف': 'وفي', 'توف': 'وفي',
        'صلي': 'صلي', 'صلا': 'صلي', 'يصل': 'صلي', 'تصل': 'صلي', 'اصل': 'صلي', 'صال': 'صلي',
        'سوي': 'سوي', 'سوا': 'سوي', 'سواء': 'سوي', 'استوي': 'سوي', 'يستوي': 'سوي', 'سوي': 'سوي',
        'هوي': 'هوي', 'هوا': 'هوي', 'اهواء': 'هوي', 'هاويه': 'هوي', 'يهو': 'هوي', 'تهو': 'هوي',
        'مشي': 'مشي', 'مشا': 'مشي', 'يمش': 'مشي', 'تمش': 'مشي',
        'سقي': 'سقي', 'سقا': 'سقي', 'يسق': 'سقي', 'اسق': 'سقي', 'سقايه': 'سقي',
        'فدي': 'فدي', 'فدا': 'فدي', 'فداء': 'فدي', 'فديه': 'فدي', 'افتد': 'فدي',
        'فري': 'فري', 'افتري': 'فري', 'يفتر': 'فري', 'تفتر': 'فري', 'مفتر': 'فري',
        'شقي': 'شقي', 'شقا': 'شقي', 'اشقي': 'شقي', 'شقي': 'شقي', 'تشق': 'شقي',
        'خزي': 'خزي', 'خزا': 'خزي', 'اخز': 'خزي', 'يخز': 'خزي', 'تخز': 'خزي',
        'خلو': 'خلو', 'خلا': 'خلو', 'خلت': 'خلو', 'خلوا': 'خلو', 'تخل': 'خلو',
        'دري': 'دري', 'ادر': 'دري', 'يدر': 'دري', 'تدر': 'دري',
        'ندو': 'ندو', 'نادي': 'ندو', 'يناد': 'ندو', 'تناد': 'ندو', 'نداء': 'ندو', 'مناد': 'ندو',
        'رمي': 'رمي', 'رما': 'رمي', 'يرم': 'رمي', 'ترم': 'رمي',
        // Nouns with irregular/defective/hamzated stems
        'ناس': 'أنس', 'انسان': 'أنس', 'انسن': 'أنس', 'اناس': 'أنس', 'انس': 'أنس',
        'مومن': 'أمن', 'ايمان': 'أمن', 'امان': 'أمن', 'امانه': 'أمن', 'امنت': 'أمن', 'يومن': 'أمن', 'تومن': 'أمن', 'نومن': 'أمن', 'امن': 'أمن',
        'قران': 'قرأ', 'قرا': 'قرأ', 'يقرا': 'قرأ', 'تقرا': 'قرأ', 'اقرا': 'قرأ',
        'نبي': 'نبأ', 'انبياء': 'نبأ', 'نبا': 'نبأ', 'انباء': 'نبأ', 'ينب': 'نبأ', 'تنب': 'نبأ', 'نبئ': 'نبأ', 'انب': 'نبأ',
        'نفس': 'نفس', 'انفس': 'نفس', 'نفوس': 'نفس',
        'قلب': 'قلب', 'قلوب': 'قلب', 'انقلب': 'قلب', 'ينقلب': 'قلب', 'منقلب': 'قلب',
        'ابو': 'أبو', 'ابي': 'أبو', 'ابا': 'أبو', 'اباء': 'أبو', 'اباو': 'أبو', 'ابو': 'أبو',
        'اخو': 'أخو', 'اخي': 'أخو', 'اخا': 'أخو', 'اخ': 'أخو', 'اخت': 'أخو', 'اخوان': 'أخو', 'اخون': 'أخو', 'اخوه': 'أخو', 'اخوات': 'أخو',
        'يد': 'يدي', 'يدي': 'يدي', 'ايدي': 'يدي', 'ايد': 'يدي',
        'ماء': 'موه', 'امواه': 'موه',
        'مال': 'مول', 'اموال': 'مول', 'امول': 'مول',
        'يل': 'ليل', 'ليل': 'ليل', 'ليال': 'ليل', 'ليالي': 'ليل',
        'ايام': 'يوم', 'يوم': 'يوم',
        'اليم': 'ألم', 'الم': 'ألم',
        'سنه': 'سنو', 'سنين': 'سنو', 'سنون': 'سنو', 'سنوات': 'سنو',
        'امه': 'أمم', 'امم': 'أمم', 'امام': 'أمم', 'ائمه': 'أمم',
        'مليكه': 'ملك', 'ملايكه': 'ملك', 'ملائكه': 'ملك', 'ملكوت': 'ملك',
        'شيطن': 'شطن', 'شيطان': 'شطن', 'شياطين': 'شطن', 'شيطين': 'شطن',
        'مراءه': 'مرأ', 'امراه': 'مرأ', 'امرات': 'مرأ', 'امر': 'أمر', 'امور': 'أمر',
        'نساء': 'نسو', 'نسوه': 'نسو',
        'وسوس': 'وسوس', 'وسواس': 'وسوس',
        'زلزل': 'زلزل', 'زلزال': 'زلزل',
        'طمان': 'طمأن', 'مطمئن': 'طمأن', 'مطمين': 'طمأن', 'اطمان': 'طمأن', 'اطمين': 'طمأن',
        'هيمن': 'هيمن', 'مهيمن': 'هيمن',
        'كوكب': 'كوكب', 'كواكب': 'كوكب',
        'جهنم': 'جهنم', 'موسي': 'موسي', 'عيسي': 'عيسي', 'ابرهيم': 'ابرهيم', 'ابراهيم': 'ابرهيم',
        'فرعون': 'فرعون', 'نوح': 'نوح', 'لوط': 'لوط', 'يوسف': 'يوسف', 'ادم': 'ادم',
        'اسريل': 'اسريل', 'اسراءيل': 'اسريل', 'اسرائيل': 'اسريل', 'مريم': 'مريم',
        'داود': 'داود', 'سليمن': 'سليمن', 'سليمان': 'سليمن', 'هرون': 'هرون', 'هارون': 'هرون',
        'يعقوب': 'يعقوب', 'اسحق': 'اسحق', 'اسحاق': 'اسحق', 'اسمعيل': 'اسمعيل', 'اسماعيل': 'اسمعيل',
        'ثمود': 'ثمود', 'شعيب': 'شعيب', 'ابليس': 'ابليس',
        // Common Uthmani/IndoPak script spellings (omitted dagger alif)
        'سموت': 'سمو', 'صلحت': 'صلح', 'ظلمين': 'ظلم', 'كفرين': 'كفر', 'كفرون': 'كفر',
        'علمين': 'علم', 'صحب': 'صحب', 'اصحب': 'صحب', 'خلدين': 'خلد', 'خلدون': 'خلد',
        'انهر': 'نهر', 'صرط': 'صرط', 'مليكه': 'ملك', 'غفلون': 'غفل', 'غفلين': 'غفل',
        'قنتين': 'قنت', 'صدقين': 'صدق', 'صبرين': 'صبر', 'شكرين': 'شكر', 'محسنين': 'حسن',
        'مفسدين': 'فسد', 'مجرمين': 'جرم', 'مسلمين': 'سلم', 'مسلمون': 'سلم', 'مشركين': 'شرك',
        'مشركون': 'شرك', 'منفقين': 'نفق', 'منافقين': 'نفق', 'منفقون': 'نفق', 'كذبين': 'كذب',
        'فاسقين': 'فسق', 'فسقين': 'فسق', 'فسقون': 'فسق', 'طغين': 'طغي', 'خسرين': 'خسر',
        'خاشعين': 'خشع', 'خشعين': 'خشع', 'ركعين': 'ركع', 'سجدين': 'سجد', 'عبدين': 'عبد',
        'عالمين': 'علم', 'رحمين': 'رحم', 'حفظين': 'حفظ', 'شهدين': 'شهد', 'غلبين': 'غلب',
        'ورثين': 'ورث', 'وارثين': 'ورث', 'مفلحون': 'فلح', 'مفلحين': 'فلح', 'مهتدون': 'هدي',
        'مهتدين': 'هدي', 'مقربون': 'قرب', 'مقربين': 'قرب', 'مرسلين': 'رسل', 'مرسلون': 'رسل',
        'مسرفين': 'سرف', 'معتدين': 'عدو', 'متوكلين': 'وكل', 'متطهرين': 'طهر', 'مستكبرين': 'كبر',
        'اعمل': 'عمل', 'ابصر': 'بصر', 'اقوم': 'قوم', 'انعم': 'نعم', 'اخلق': 'خلق', 'امثل': 'مثل',
        'اعنق': 'عنق', 'اغلل': 'غلل', 'اذقن': 'ذقن', 'اصنم': 'صنم', 'ارحم': 'رحم', 'السن': 'لسن',
        'امرت': 'أمر', 'يوقن': 'يقن', 'توقن': 'يقن', 'موقن': 'يقن', 'يقين': 'يقن',
        'تسال': 'سأل', 'يسال': 'سأل', 'نسال': 'سأل', 'اسال': 'سأل', 'سال': 'سأل', 'سيل': 'سأل', 'مسول': 'سأل',
        'تاكل': 'أكل', 'ياكل': 'أكل', 'ناكل': 'أكل', 'اكل': 'أكل', 'كلو': 'أكل',
        'تاخذ': 'أخذ', 'ياخذ': 'أخذ', 'ناخذ': 'أخذ', 'اخذ': 'أخذ', 'خذ': 'أخذ',
        'تامر': 'أمر', 'يامر': 'أمر', 'نامر': 'أمر', 'امر': 'أمر',
        'تاذن': 'أذن', 'ياذن': 'أذن', 'اذن': 'أذن', 'اذان': 'أذن',
        'دون': 'دون', 'بين': 'بين', 'تحت': 'تحت', 'فوق': 'فوق', 'خلف': 'خلف', 'حول': 'حول', 'عند': 'عند', 'غير': 'غير', 'مثل': 'مثل', 'بعض': 'بعض',
        'واحد': 'وحد', 'واحده': 'وحد', 'احد': 'أحد', 'الاء': 'ألو', 'الباب': 'لبب', 'ابرهم': 'ابرهيم',
        'توريه': 'وري', 'توراه': 'وري', 'وراء': 'وري', 'دابه': 'دبب', 'دواب': 'دبب', 'وجوه': 'وجه',
        'ازواج': 'زوج', 'ازوج': 'زوج', 'يضل': 'ضلل', 'تضل': 'ضلل', 'نضل': 'ضلل', 'اضل': 'ضلل',
        'يرد': 'رود', 'ترد': 'رود', 'نرد': 'رود', 'استهز': 'هزأ', 'يستهز': 'هزأ', 'تستهز': 'هزأ',
        'ارءيت': 'رأي', 'اريت': 'رأي', 'ارايت': 'رأي', 'دار': 'دور', 'ديار': 'دور', 'دير': 'دور',
        'بغته': 'بغت', 'بغت': 'بغت', 'ابتغاء': 'بغي', 'يهتد': 'هدي', 'تهتد': 'هدي', 'نهتد': 'هدي',
        'اسل': 'سأل', 'يسل': 'سأل', 'تسل': 'سأل', 'نسل': 'سأل', 'يقولن': 'قول', 'تقولن': 'قول',
        'مقمح': 'قمح', 'ويل': 'ويل', 'ال': 'أهل'
    });

    function normalizeArabicBare(str) {
        return String(str || '')
            .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uE000-\uF8FF\u200C\u200D]/g, '')
            .replace(/ݹ/g, 'ا')
            .replace(/[أإآٱ]/g, 'ا')
            .replace(/[ىیئ]/g, 'ي')
            .replace(/ک/g, 'ك')
            .replace(/[ةہ]/g, 'ه')
            .replace(/ؤ/g, 'و')
            .replace(/[^\u0621-\u064A]/g, '')
            .trim();
    }

    function normalizeArabicText(str) {
        return String(str || '')
            .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uE000-\uF8FF\u200C\u200D]/g, '')
            .replace(/ݹ/g, 'ا')
            .replace(/[أإآٱ]/g, 'ا')
            .replace(/[ىیئ]/g, 'ي')
            .replace(/ک/g, 'ك')
            .replace(/[ةہ]/g, 'ه')
            .replace(/ؤ/g, 'و')
            .replace(/[^\u0621-\u064A\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    const PARTICLE_ROOTS = new Set(['حرف', 'ضمير', 'موصول', 'نداء', 'إشارة', 'مقطعات']);

    // Build normalized lookup maps so hamzated roots (أمن، أرض، قرأ، شيأ...) always resolve cleanly
    const NORM_TO_CANON_ROOT = Object.create(null);
    Object.keys(ROOT_LEXICON).forEach((r) => {
        const nr = normalizeArabicBare(r);
        if (nr && !NORM_TO_CANON_ROOT[nr]) NORM_TO_CANON_ROOT[nr] = r;
    });

    const NORM_PARTICLE_MAP = Object.create(null);
    Object.keys(PARTICLE_MAP).forEach((k) => {
        const nk = normalizeArabicBare(k);
        if (nk && !NORM_PARTICLE_MAP[nk]) NORM_PARTICLE_MAP[nk] = PARTICLE_MAP[k];
    });

    const NORM_DIRECT_MAP = Object.create(null);
    Object.keys(DIRECT_MAP).forEach((k) => {
        const nk = normalizeArabicBare(k);
        if (nk && !NORM_DIRECT_MAP[nk]) NORM_DIRECT_MAP[nk] = DIRECT_MAP[k];
    });

    const NORM_STEM_TO_ROOT = Object.create(null);
    Object.keys(STEM_TO_ROOT).forEach((k) => {
        const nk = normalizeArabicBare(k);
        if (nk && !NORM_STEM_TO_ROOT[nk]) NORM_STEM_TO_ROOT[nk] = STEM_TO_ROOT[k];
    });

    // Programmatic recognition for Preposition/Particle + Pronominal Suffix (له، لهم، عليه، عليهم، فيها، منه، بهم، إليك، إنه، إنهم، لعلكم...)
    const PREP_PREFIXES = [
        ['علي', 'Preposition + Pronoun (على + ضمير)', 'Upon / On + pronoun', 'پر + ضمیر'],
        ['الي', 'Preposition + Pronoun (إلى + ضمير)', 'To / Toward + pronoun', 'کی طرف + ضمیر'],
        ['في', 'Preposition + Pronoun (في + ضمير)', 'In / Within + pronoun', 'میں + ضمیر'],
        ['من', 'Preposition + Pronoun (من + ضمير)', 'From / Of + pronoun', 'سے + ضمیر'],
        ['عن', 'Preposition + Pronoun (عن + ضمير)', 'From / About + pronoun', 'سے / بارے میں + ضمیر'],
        ['مع', 'Preposition + Pronoun (مع + ضمير)', 'With + pronoun', 'ساتھ + ضمیر'],
        ['لدي', 'Preposition + Pronoun (لدى + ضمير)', 'With / Before + pronoun', 'پاس + ضمیر'],
        ['لدن', 'Preposition + Pronoun (لدن + ضمير)', 'From presence of + pronoun', 'پاس سے + ضمیر'],
        ['لعل', 'Particle + Pronoun (لعل + ضمير)', 'Perhaps / So that + pronoun', 'تاکہ / شاید + ضمیر'],
        ['لكن', 'Particle + Pronoun (لكن + ضمير)', 'But / However + pronoun', 'لیکن + ضمیر'],
        ['ليت', 'Particle + Pronoun (ليت + ضمير)', 'Would that + pronoun', 'کاش + ضمیر'],
        ['كان', 'Particle + Pronoun (كأن + ضمير)', 'As if + pronoun', 'گویا + ضمیر'],
        ['ايا', 'Detached Object Pronoun (إيا + ضمير)', 'Alone (direct object pronoun)', 'صرف + ضمیرِ مفعول'],
        ['ان', 'Emphatic Particle + Pronoun (إنّ / أنّ + ضمير)', 'Indeed / That + pronoun', 'بیشک / کہ + ضمیر'],
        ['ل', 'Preposition + Pronoun (لـ + ضمير)', 'For / Belonging to + pronoun', 'کے لیے + ضمیر'],
        ['ب', 'Preposition + Pronoun (بـ + ضمير)', 'With / In / By + pronoun', 'کے ساتھ / میں + ضمیر']
    ];
    const PRON_SUFFIX_RE = /^(هما|هم|هن|كم|كما|كن|نا|ها|ني|ه|ك|ي)$/;

    function matchParticleOrPronoun(bare) {
        if (NORM_PARTICLE_MAP[bare]) {
            const [r, pos, en, ur] = NORM_PARTICLE_MAP[bare];
            return { bare, root: r, spacedRoot: r, pos, isParticle: true, meaningEn: en, meaningUr: ur };
        }
        // Check proclitic conjunction/preposition + particle (e.g. ولا، وما، ومن، والذين، فاوليك، وبما، ومما، فهم، وهو، وانتم)
        const proclitics = [
            ['وب', 'Conj + Prep + '], ['ول', 'Conj + Prep + '], ['فل', 'Conj + Prep + '],
            ['فب', 'Conj + Prep + '], ['وك', 'Conj + Prep + '], ['او', 'Interrog + Conj + '],
            ['اف', 'Interrog + Conj + '], ['و', 'Conj + '], ['ف', 'Conj + '],
            ['ب', 'Prep + '], ['ل', 'Prep + '], ['ك', 'Prep + '], ['ا', 'Interrog + ']
        ];
        for (let i = 0; i < proclitics.length; i++) {
            const [p, label] = proclitics[i];
            if (bare.startsWith(p) && bare.length > p.length + 1) {
                const rest = bare.slice(p.length);
                if (NORM_PARTICLE_MAP[rest]) {
                    const [r, pos, en, ur] = NORM_PARTICLE_MAP[rest];
                    return { bare, root: r, spacedRoot: r, pos: label + pos, isParticle: true, meaningEn: en, meaningUr: ur };
                }
            }
        }
        // Check Preposition / Inna-sister + Pronominal Suffix (optionally preceded by و or ف)
        const candidates = [[bare, '']];
        if ((bare.startsWith('و') || bare.startsWith('ف')) && bare.length >= 3) {
            candidates.push([bare.slice(1), 'Conj + ']);
        }
        if ((bare.startsWith('ب') || bare.startsWith('ل')) && bare.length >= 4) {
            candidates.push([bare.slice(1), 'Prep + ']);
        }
        for (let c = 0; c < candidates.length; c++) {
            const [tok, pLabel] = candidates[c];
            for (let i = 0; i < PREP_PREFIXES.length; i++) {
                const [base, pos, en, ur] = PREP_PREFIXES[i];
                if (tok.startsWith(base) && tok.length > base.length) {
                    const suf = tok.slice(base.length);
                    if (PRON_SUFFIX_RE.test(suf)) {
                        // Guard against real nouns/verbs colliding with short prep+pron (e.g. كانه = كأن+ه ok, but كان+ي/ك/نا -> كون!)
                        if (base === 'كان' && !/^(ه|ها|هم|هما|هن|ك|كم)$/.test(suf)) continue;
                        if (base === 'ب' && suf === 'كم') {
                            // بكم is overwhelmingly "with you" (prep + pron) in Quran
                        }
                        // Guard against 2-letter real words like بي/لي/به/له/بك/لك vs بن/بر/بل
                        const rootTag = (base === 'ايا') ? 'ضمير' : 'حرف';
                        return { bare, root: rootTag, spacedRoot: rootTag, pos: pLabel + pos, isParticle: true, meaningEn: en, meaningUr: ur };
                    }
                }
            }
        }
        return null;
    }

    function formatRootResult(bare, root, pos) {
        const canon = NORM_TO_CANON_ROOT[normalizeArabicBare(root)] || root;
        const lex = ROOT_LEXICON[canon];
        const isP = !lex && PARTICLE_ROOTS.has(canon);
        return {
            bare,
            root: canon,
            spacedRoot: (canon.length <= 4 && !isP) ? canon.split('').join(' ') : canon,
            pos: pos || 'Noun / Verb (كلمة)',
            isParticle: isP,
            meaningEn: lex ? lex.en : 'Quranic Arabic lexical root',
            meaningUr: lex ? lex.ur : 'قرآنی عربی مادہ (جذر)'
        };
    }

    const SUFFIXES = [
        'كموه', 'هموه', 'تموه', 'تكم', 'تهم', 'تني', 'تنه', 'ونه', 'ونك', 'ونها', 'ونهم', 'ينك', 'ينها', 'ينهم',
        'هما', 'كما', 'تمو', 'نكم', 'نهم', 'نها', 'تمن', 'اكم', 'اهم', 'اها',
        'كم', 'هم', 'هن', 'كن', 'نا', 'ها', 'ني', 'ون', 'ين', 'ات', 'ان', 'وا', 'تم', 'تن', 'تي', 'ته', 'تا',
        'ءون', 'ءين', 'ه', 'ك', 'ي', 'ت', 'ا', 'ن'
    ];

    function tryExtractKnownRoot(stem, basePosHint) {
        let posHint = basePosHint;
        // 1. Direct lexicon or stem match
        if (NORM_TO_CANON_ROOT[stem]) return [NORM_TO_CANON_ROOT[stem], posHint];
        if (NORM_STEM_TO_ROOT[stem]) return [NORM_STEM_TO_ROOT[stem], posHint];

        // 2. Strip pronominal / plural / conjugation suffixes (trying both stem and suffix-stripped)
        const stemsToTry = [[stem, posHint]];
        for (let i = 0; i < SUFFIXES.length; i++) {
            const suf = SUFFIXES[i];
            if (stem.endsWith(suf) && stem.length - suf.length >= 2) {
                const sub = stem.slice(0, -suf.length);
                if (sub.length >= 3 || NORM_STEM_TO_ROOT[sub]) {
                    stemsToTry.push([sub, posHint]);
                    // Also allow stripping a second suffix (e.g. verb ending + pronoun: رزق + ن + هم, انذر + ت + هم, خلق + نا + كم)
                    if (sub.length >= 4) {
                        for (let j = 0; j < SUFFIXES.length; j++) {
                            const suf2 = SUFFIXES[j];
                            if (sub.endsWith(suf2) && sub.length - suf2.length >= 2) {
                                const sub2 = sub.slice(0, -suf2.length);
                                if (sub2.length >= 3 || NORM_STEM_TO_ROOT[sub2]) {
                                    stemsToTry.push([sub2, posHint]);
                                    break;
                                }
                            }
                        }
                    }
                }
            }
        }

        for (let t = 0; t < stemsToTry.length; t++) {
            const [s0, p0] = stemsToTry[t];
            if (NORM_TO_CANON_ROOT[s0]) return [NORM_TO_CANON_ROOT[s0], p0];
            if (NORM_STEM_TO_ROOT[s0]) return [NORM_STEM_TO_ROOT[s0], p0];

            // Form X: يست/تست/نست/است/مست
            if (/^(يست|تست|نست|است|مست)/.test(s0) && s0.length >= 5) {
                const sub = s0.slice(3);
                const pX = s0.startsWith('مست') ? 'Form X Participle (مستفعل)' : 'Form X Verb (استفعال)';
                if (NORM_TO_CANON_ROOT[sub]) return [NORM_TO_CANON_ROOT[sub], pX];
                if (NORM_STEM_TO_ROOT[sub]) return [NORM_STEM_TO_ROOT[sub], pX];
                const coreX = sub.replace(/[اوي]/g, '');
                if (coreX.length === 3 && NORM_TO_CANON_ROOT[coreX]) return [NORM_TO_CANON_ROOT[coreX], pX];
            }

            // Form V / VI / VII / VIII prefixes: يت/تت/نت/مت/ان/ين/تن/من
            if (/^(يت|تت|نت|مت|ان|ين|تن|من)/.test(s0) && s0.length >= 5) {
                const sub = s0.slice(2);
                const pD = s0.startsWith('م') ? 'Derived Participle (اسم فاعل/مفعول)' : 'Derived Verb (فعل مزيد)';
                if (NORM_TO_CANON_ROOT[sub]) return [NORM_TO_CANON_ROOT[sub], pD];
                if (NORM_STEM_TO_ROOT[sub]) return [NORM_STEM_TO_ROOT[sub], pD];
                const coreD = sub.replace(/[اوي]/g, '');
                if (coreD.length === 3 && NORM_TO_CANON_ROOT[coreD]) return [NORM_TO_CANON_ROOT[coreD], pD];
            }

            // Form VIII infix ت (افتعل / يفتعل / مفتعل): prefix [يتنام] + C1 + ت + C2 + C3
            if (s0.length >= 5 && /^[يتنام]/.test(s0) && s0[2] === 'ت') {
                const f8 = s0[1] + s0.slice(3);
                const p8 = s0[0] === 'م' ? 'Form VIII Participle (مفتعل)' : 'Form VIII Verb (افتعال)';
                if (NORM_TO_CANON_ROOT[f8]) return [NORM_TO_CANON_ROOT[f8], p8];
                if (NORM_STEM_TO_ROOT[f8]) return [NORM_STEM_TO_ROOT[f8], p8];
                const core8 = f8.replace(/[اوي]/g, '');
                if (core8.length === 3 && NORM_TO_CANON_ROOT[core8]) return [NORM_TO_CANON_ROOT[core8], p8];
            }

            // Single prefix: Imperfect (ي/ت/ن/ا), Form IV (ا/م), Participle/Noun of place (م/ت)
            if (/^[يتنام]/.test(s0) && s0.length >= 4) {
                const sub = s0.slice(1);
                const p1 = s0[0] === 'م'
                    ? 'Derived Noun / Participle (اسم مشتق)'
                    : (s0[0] === 'ا' ? 'Form IV / Elative / Plural (أفعل)' : 'Imperfect Verb / Verbal Noun');
                if (NORM_TO_CANON_ROOT[sub]) return [NORM_TO_CANON_ROOT[sub], p1];
                if (NORM_STEM_TO_ROOT[sub]) return [NORM_STEM_TO_ROOT[sub], p1];
                const core1 = sub.replace(/[اوي]/g, '');
                if (core1.length === 3 && NORM_TO_CANON_ROOT[core1]) return [NORM_TO_CANON_ROOT[core1], p1];
                // Handle Form II/III/IV participles & verbal nouns with long vowel (مفعول، تفعيل، مفاعلة، أفعال)
                if (core1.length === 2 && NORM_STEM_TO_ROOT[core1]) return [NORM_STEM_TO_ROOT[core1], p1];
                // Hollow root with long vowel stripped leaving 2 chars + middle و/ي (e.g. يقيم -> قيم -> قوم, يقول -> قول)
                if (sub.length === 3 && (sub[1] === 'ا' || sub[1] === 'ي' || sub[1] === 'و')) {
                    const asWaw = sub[0] + 'و' + sub[2];
                    const asYeh = sub[0] + 'ي' + sub[2];
                    if (NORM_TO_CANON_ROOT[asWaw]) return [NORM_TO_CANON_ROOT[asWaw], p1];
                    if (NORM_TO_CANON_ROOT[asYeh]) return [NORM_TO_CANON_ROOT[asYeh], p1];
                }
            }

            // Standard triliteral templates with infixed long vowels (فاعل، فعول، فعيل، فعال، فعالة)
            if (s0.length >= 4 && s0.length <= 6) {
                const core = s0.replace(/[اوي]/g, '');
                if (core.length === 3 && NORM_TO_CANON_ROOT[core]) return [NORM_TO_CANON_ROOT[core], p0];
                if (core.length === 4 && NORM_TO_CANON_ROOT[core]) return [NORM_TO_CANON_ROOT[core], p0];
                // Hollow C1 + ا/ي/و + C3 (e.g. قائل، خائف، قائم -> قوم)
                if (s0.length === 4 && s0[1] === 'ا' && s0[2] === 'ي') {
                    const asWaw = s0[0] + 'و' + s0[3];
                    const asYeh = s0[0] + 'ي' + s0[3];
                    if (NORM_TO_CANON_ROOT[asWaw]) return [NORM_TO_CANON_ROOT[asWaw], 'Active Participle (اسم فاعل)'];
                    if (NORM_TO_CANON_ROOT[asYeh]) return [NORM_TO_CANON_ROOT[asYeh], 'Active Participle (اسم فاعل)'];
                }
            }
            // Hollow 3-char stem with alif/yeh/waw (e.g. سار -> سير, قال -> قول)
            if (s0.length === 3 && (s0[1] === 'ا' || s0[1] === 'ي' || s0[1] === 'و')) {
                const asWaw = s0[0] + 'و' + s0[2];
                const asYeh = s0[0] + 'ي' + s0[2];
                if (NORM_TO_CANON_ROOT[asWaw]) return [NORM_TO_CANON_ROOT[asWaw], p0];
                if (NORM_TO_CANON_ROOT[asYeh]) return [NORM_TO_CANON_ROOT[asYeh], p0];
            }
            // Defective 3-char stem ending in ا/ي/و/ه
            if (s0.length === 3 && /[اويه]$/.test(s0)) {
                const base2 = s0.slice(0, 2);
                if (NORM_TO_CANON_ROOT[base2 + 'ي']) return [NORM_TO_CANON_ROOT[base2 + 'ي'], p0];
                if (NORM_TO_CANON_ROOT[base2 + 'و']) return [NORM_TO_CANON_ROOT[base2 + 'و'], p0];
                if (NORM_TO_CANON_ROOT[base2 + 'ا']) return [NORM_TO_CANON_ROOT[base2 + 'ا'], p0];
            }
        }
        return null;
    }

    function guessPosAndRoot(rawWord) {
        const bare = normalizeArabicBare(rawWord);
        if (!bare) return { bare: '', root: '', spacedRoot: '', pos: 'Token', meaningEn: '', meaningUr: '', isParticle: false };

        // 1. Exact direct lexicon hit (takes priority for words like الله، بسم، المتقين، للمتقين، اياك vs particles)
        if (NORM_DIRECT_MAP[bare]) {
            const [r, pos] = NORM_DIRECT_MAP[bare];
            return formatRootResult(bare, r, pos);
        }

        // 2. Particle / Pronoun / Demonstrative / Relative / Huruf Muqatta'at check
        const partHit = matchParticleOrPronoun(bare);
        if (partHit) return partHit;

        // 3. Check direct map after stripping single proclitic (و/ف/ب/ل/ك) BEFORE ال-stripping!
        //    Ensures والناس -> الناس -> أنس, والقران -> القران -> قرأ, بالحق -> الحق -> حقق, برب -> رب -> ربب
        const singleProclitics = [
            ['وب', 'Conj + Prep + '], ['ول', 'Conj + Prep + '], ['فل', 'Conj + Prep + '], ['فب', 'Conj + Prep + '],
            ['و', 'Conj + '], ['ف', 'Conj + '], ['ب', 'Prep + '], ['ل', 'Prep + '], ['ك', 'Prep + '], ['س', 'Future + '], ['ا', 'Interrog + ']
        ];
        for (let i = 0; i < singleProclitics.length; i++) {
            const [p, label] = singleProclitics[i];
            if (bare.startsWith(p) && bare.length > p.length + 1) {
                const rest = bare.slice(p.length);
                if (NORM_DIRECT_MAP[rest]) {
                    const [r, pos] = NORM_DIRECT_MAP[rest];
                    return formatRootResult(bare, r, label + pos);
                }
            }
        }

        // 4. Multi-candidate morphological root extraction (UNSTRIPPED FIRST so كفروا/كانوا/سمعهم are NEVER mangled!)
        const stripCandidates = [[bare, 'Noun / Verb (كلمة)']];
        if (/^(وبال|فبال|كال|وال|فال|بال|لل)/.test(bare) && bare.length > 4) {
            stripCandidates.push([bare.replace(/^(وبال|فبال|كال|وال|فال|بال|لل)/, ''), 'Definite Noun (اسم معرف)']);
        }
        if (bare.startsWith('ال') && bare.length > 3) {
            stripCandidates.push([bare.slice(2), 'Definite Noun (اسم معرف بال)']);
        }
        if (/^(وب|ول|فل|فب|وك)/.test(bare) && bare.length > 4) {
            stripCandidates.push([bare.slice(2), 'Prep / Conj + Stem']);
        }
        if (/^[وف]/.test(bare) && bare.length >= 3) {
            stripCandidates.push([bare.slice(1), 'Conj + Word']);
        }
        if (/^[بل]/.test(bare) && bare.length >= 3) {
            stripCandidates.push([bare.slice(1), 'Prep + Word']);
        }
        if (/^[كسء]/.test(bare) && bare.length >= 4) {
            stripCandidates.push([bare.slice(1), 'Prefixed Word']);
        }

        for (let i = 0; i < stripCandidates.length; i++) {
            const [cand, hint] = stripCandidates[i];
            const found = tryExtractKnownRoot(cand, hint);
            if (found) return formatRootResult(bare, found[0], found[1]);
        }

        // 5. Fallback for rare roots not in ROOT_LEXICON: extract cleanest 3-letter consonant skeleton
        let s = bare;
        let posHint = 'Noun / Verb (كلمة)';
        if (/^(وبال|فبال|كال|وال|فال|بال|لل)/.test(s) && s.length > 4) {
            s = s.replace(/^(وبال|فبال|كال|وال|فال|بال|لل)/, '');
            posHint = 'Definite Noun (اسم معرف)';
        } else if (s.startsWith('ال') && s.length > 3) {
            s = s.slice(2);
            posHint = 'Definite Noun (اسم معرف بال)';
        } else if (/^[وف]/.test(s) && s.length > 4) {
            s = s.slice(1);
        }
        for (let i = 0; i < SUFFIXES.length; i++) {
            const suf = SUFFIXES[i];
            if (s.endsWith(suf) && s.length - suf.length >= 3) {
                s = s.slice(0, -suf.length);
                break;
            }
        }
        if (/^(يست|تست|نست|است|مست)/.test(s) && s.length >= 6) {
            s = s.slice(3);
            posHint = 'Form X (استفعال)';
        } else if (/^[يتنام]/.test(s) && s.length >= 4) {
            posHint = s[0] === 'م' ? 'Derived Noun / Participle (اسم مشتق)' : 'Imperfect Verb (فعل مضارع)';
            s = s.slice(1);
        }
        const core = s.length > 3 ? s.replace(/[اوي]/g, '') : s;
        const fallbackRoot = core.length >= 3 ? core.slice(0, 3) : s.slice(0, 3);
        return formatRootResult(bare, fallbackRoot, posHint);
    }

    // Special word-bounded regexes for irregular / weak / geminate / assimilated high-frequency roots
    const SPECIAL_ROOT_WORD_RE = Object.freeze({
        'وقي': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:اتق|يتق|تتق|نتق|متق|تقو|تقي|وقي|واق|تقا|يق[هك]|وق[هك])/,
        'أيي': /^(?:و|ف|ب|ل|ك|ال|وال|فال|بال|لل)?(?:ايه|ايت|ايات)/,
        'حيي': /^(?:و|ف|ب|ل|س|ال|وال|فال|بال|لل)?(?:حي|احي|يحي|تحي|نحي|محي|استحي)(?:ي|و|ا|ه|ت|ن|ك|م|$)/,
        'أنس': /^(?:و|ف|ب|ل|ك|ال|وال|فال|بال|لل)?(?:ناس|اناس|انسان|انسن|انس)(?:ه|ها|هم|ك|كم|ي|نا|ا|$)/,
        'سمو': /^(?:و|ف|ب|ل|ك|ال|وال|فال|بال|لل)?(?:سمو|سماء|سماو|اسم|بسم|سمي|تسم|مسم)/,
        'صلو': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:صلو|صلاه|يصلي|تصلي|نصلي|اصلي|مصل|صلوا|صلي)/,
        'زكو': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:زكو|زكاه|يزكي|تزكي|نزكي|زكي|ازكي|تزك)/,
        'شيأ': /^(?:و|ف|ب|ل)?(?:شاء|يشاء|تشاء|نشاء|اشاء|شيء|شيا|اشياء)/,
        'شيع': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:شيع|اشياع|تشيع)/,
        'أمن': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:امن|يومن|تومن|نومن|اومن|مومن|ايمان|امان|امنت|امنو)/,
        'أخذ': /^(?:و|ف|ب|ل|س)?(?:اخذ|ياخذ|تاخذ|ناخذ|خذ|اتخذ|يتخذ|تتخذ|نتخذ|متخذ|تخذ|ماخذ)/,
        'ربب': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:رب|ارباب|ربان|ربيب)(?:ي|ك|كم|كما|كن|ه|ها|هم|هما|هن|نا|ا|ين|ون|$)/,
        'حقق': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:حق|حقيق|احق|تحق|يحق|استحق)(?:ا|ه|ها|هم|ك|كم|نا|ي|ت|و|ق|ن|$)/,
        'جنن': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:جن|اجنه|مجنون)(?:ه|ت|ات|ان|ين|ون|ا|$)/,
        'قول': /^(?:و|ف|ب|ل|س|ال|وال|فال|بال|لل)?(?:قال|قل|قيل|يقول|تقول|نقول|اقول|قائل|قول|اقوال|اقاويل)(?:وا|ت|تم|تن|نا|ه|ها|هم|ك|كم|ي|ون|ين|ا|$)/,
        'كون': /^(?:و|ف|ب|ل|س|ال|وال|فال|بال|لل)?(?:كان|كن|يكون|تكون|نكون|اكون|يكن|تكن|نكن|اكن|مكان|مكانه)(?:وا|ت|تم|تن|نا|ه|ها|هم|ك|كم|ون|ين|ا|$)/,
        'موت': /^(?:و|ف|ب|ل|س|ال|وال|فال|بال|لل)?(?:مات|موت|ميت|يموت|تموت|نموت|اموت|يميت|تميت|نميت|اميت|اموات|اموت|ممات|متنا|متم|متت)(?:ه|ها|هم|ك|كم|نا|ا|ت|وا|ون|ين|ي|$)/,
        'نور': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:نور|نار|منير|انوار|استنار)(?:ه|ها|هم|ك|كم|نا|ي|ا|ين|ون|$)/,
        'دعو': /^(?:و|ف|ب|ل|س|ال|وال|فال|بال|لل)?(?:دعا|دعو|دعاء|ادع|يدع|تدع|ندع|داع|استدع)/,
        'هدي': /^(?:و|ف|ب|ل|س|ال|وال|فال|بال|لل)?(?:هدي|هدا|اهد|يهد|تهد|نهد|اهتد|يهتد|تهتد|مهتد|هاد)/,
        'دين': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:دين|يدين|تدين|مدين|ديان)(?:ه|ها|هم|ك|كم|نا|ي|ا|ون|ين|$)/,
        'يوم': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:يوم|ايام)(?:يذ|ئذ|ه|هم|كم|نا|ا|ين|$)/,
        'ليل': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:ليل|يل|ليال)(?:ه|ها|ي|ا|$)/,
        'غيب': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:غيب|غيوب|غائب|غياب|يغتب|تغتب)/,
        'يقن': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:يقن|يقين|يوقن|توقن|نوقن|موقن|استيقن)/,
        'خير': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:خير|خيره|خيرات|خيرت|اختار|يختار|تختار|خيار)/,
        'جزي': /^(?:و|ف|ب|ل|س|ال|وال|فال|بال|لل)?(?:جزي|جزا|جزاء|يجز|تجز|نجز|اجز|جاز)/,
        'شفي': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:شفاء|شفي|شفا$|يشفي|تشفي|يشفين|يشف$)/,
        'نهي': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:نهي|نها|نهو|ينهي|تنهي|ننهي|انهي|ينهون|تنهون|انتهي|انتهوا|ينتهي|ينتهون|تنتهي|تنتهون|منتهون|منتهين|نهيت|نهينا|نهوا|ناهي|نهيك)(?:ه|ها|هم|ك|كم|نا|ا|$)/,
        'عصي': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:عصي|عصا|عصو|يعص|تعص|نعص|اعص|معصي|عصيان|عاص)/,
        'وسوس': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:وسوس|يوسوس|توسوس|وسواس)/,
        'أبو': /^(?:و|ف|ب|ل|ك|ال|وال|فال|بال|لل)?(?:ابو|ابي|ابا|اباء|اباو|ابوين|ابوي)(?:ه|ها|هم|ك|كم|نا|ي|$)/,
        'أخو': /^(?:و|ف|ب|ل|ك|ال|وال|فال|بال|لل)?(?:اخو|اخي|اخا|اخوان|اخون|اخوه|اخت|اخوات)(?:ه|ها|هم|ك|كم|نا|ي|ين|ان|$)/,
        'يدي': /^(?:و|ف|ب|ل|ك|ال|وال|فال|بال|لل)?(?:يد|يدي|ايدي|ايد)(?:ه|ها|هم|ك|كم|نا|ي|ين|ان|$)/,
        'موه': /^(?:و|ف|ب|ل|ال|وال|فال|بال|لل)?(?:ماء)(?:ه|ها|هم|ك|كم|نا|ي|ا|$)/,
        'أتي': /^(?:و|ف|ب|ل|س)?(?:اتي|اتا|اتو|يات|تات|نات|اوت|موتي|اتين|اتيك|اتيه)/,
        'رأي': /^(?:و|ف|ب|ل|س|ا)?(?:راي|رايت|راوا|يري|تري|نري|اري|يرون|ترون|يرو|ترو|رويا|مراء|رائي)/,
        'جيأ': /^(?:و|ف|ب|ل|س)?(?:جاء|جيء|جئت|جئنا|جئتم|يجي|تجي|نجي)/,
        'اله': /^(?:و|ف|ب|ل|ت)?(?:الله|لله|اله|الهه|الها|الهكم|الهنا|الهك|الهه|اللهم)$/
    });

    const WORD_PREF = '(?:و|ف|ب|ل|ك|س|ال|وال|فال|بال|كال|لل|وبال|فبال|ي|ت|ن|ا|م|است|مست|يست|تست|نست|مت|يت|تت|نت|ان|ين|تن|من)?';
    const WORD_SUF = '(?:ه|ها|هم|هما|هن|ك|كم|كما|كن|ي|نا|ون|ين|ات|ان|وا|ت|تم|تن|تا|ا)?';

    function buildWordRootMatcher(rootOrBare) {
        const canon = NORM_TO_CANON_ROOT[normalizeArabicBare(rootOrBare)] || rootOrBare;
        if (SPECIAL_ROOT_WORD_RE[canon]) return SPECIAL_ROOT_WORD_RE[canon];

        const t = normalizeArabicBare(canon);
        if (!t || t.length < 2) return null;

        // Quadriliteral / proper noun (4+ letters)
        if (t.length >= 4) {
            return new RegExp('^' + WORD_PREF + t[0] + '[اوي]?' + t[1] + '[اوي]?' + t[2] + '[اوي]?' + t[3]);
        }
        if (t.length === 2) {
            return new RegExp('^' + WORD_PREF + t + WORD_SUF + '$');
        }
        // Geminate root (C1 C2 C2, e.g. شدد، ضلل، شرر، حبب، حجج، عزز، مدد، ردد، ظنن، مسس، سدد، عدد، كلل)
        if (t[1] === t[2]) {
            const c1 = t[0], c2 = t[1];
            return new RegExp('^(?:' + WORD_PREF + c1 + '[ا]?' + c2 + WORD_SUF + '$|' + WORD_PREF + c1 + '[اويت]?' + c2 + '[اوي]?' + c2 + ')');
        }
        // Hollow root (C1 [وي] C3, e.g. قوم، عون، خوف، توب، صوم، رود، زيد، سير، بيع، ذوق، فوز، عود، ريب، طيب)
        if (t[1] === 'و' || t[1] === 'ي') {
            const c1 = t[0], c3 = t[2];
            return new RegExp('^' + WORD_PREF + c1 + '[ت]?[اوي]?' + c3 + WORD_SUF + '$|' + c1 + '[اوي]' + c3);
        }
        // Defective / final-weak / final-hamza root (C1 C2 [ويا])
        if (t[2] === 'و' || t[2] === 'ي' || t[2] === 'ا') {
            const c1 = t[0], c2 = t[1];
            return new RegExp('^' + WORD_PREF + c1 + '[اويت]?' + c2 + '(?:[اويءهت]|' + WORD_SUF + '$)');
        }
        // Initial-weak root (و C2 C3, e.g. وعد، وزن، ورث، وصف، وهب، وجد، وضع، وقع، وصل، ولد)
        if (t[0] === 'و') {
            const c2 = t[1], c3 = t[2];
            return new RegExp('^(?:' + WORD_PREF + '[ويمت]' + c2 + '[اوي]?' + c3 + '|' + WORD_PREF + 'و[ا]?' + c2 + '[اوي]?' + c3 + ')');
        }
        // Initial-hamza root (ا C2 C3, e.g. أكل، أمر، أذن، ألم، أجر، أخر، أرض، أهل)
        if (t[0] === 'ا') {
            const c2 = t[1], c3 = t[2];
            return new RegExp('^' + WORD_PREF + '[ايوم]?' + c2 + '[اوي]?' + c3);
        }
        // Standard sound triliteral root (C1 C2 C3) within single Arabic word
        return new RegExp('^' + WORD_PREF + t[0] + '[اويت]{0,2}' + t[1] + '[اوي]{0,2}' + t[2]);
    }

    // WeakMap cache of normalized word arrays per AYAH_SEARCH_INDEX instance
    let _cachedIndexRef = null;
    let _cachedNormWords = null;

    function getNormalizedCorpus(idxData) {
        if (_cachedIndexRef === idxData && _cachedNormWords) return _cachedNormWords;
        const out = new Array(idxData.length);
        for (let i = 0; i < idxData.length; i++) {
            const item = idxData[i];
            const raw = item.arc || item.ar_norm || item.an || item.ar || item.a_txt || '';
            const norm = normalizeArabicText(raw);
            out[i] = norm ? norm.split(' ') : [];
        }
        _cachedIndexRef = idxData;
        _cachedNormWords = out;
        return out;
    }

    function findRootOccurrences(rootOrBare, limit) {
        const max = limit || 12;
        const target = normalizeArabicBare(rootOrBare);
        if (!target || target.length < 2) return { total: 0, matches: [] };
        if (PARTICLE_ROOTS.has(rootOrBare) && !ROOT_LEXICON[rootOrBare]) return { total: 0, matches: [] };
        const idxData = global.AYAH_SEARCH_INDEX;
        if (!Array.isArray(idxData) || !idxData.length) return { total: 0, matches: [] };

        const wordRe = buildWordRootMatcher(rootOrBare);
        if (!wordRe) return { total: 0, matches: [] };

        const corpus = getNormalizedCorpus(idxData);
        const matches = [];
        let total = 0;

        for (let i = 0; i < idxData.length; i++) {
            const words = corpus[i];
            let hit = false;
            for (let w = 0; w < words.length; w++) {
                const word = words[w];
                if (word.length < 2) continue;
                if (wordRe.test(word)) {
                    // Guard against common particles falsely matching 2-letter contracted forms
                    if (NORM_PARTICLE_MAP[word]) continue;
                    hit = true;
                    break;
                }
            }
            if (hit) {
                total++;
                if (matches.length < max) {
                    const item = idxData[i];
                    matches.push({
                        s: item.s || item.surah,
                        a: item.a || item.ayah,
                        ar: item.ar || item.arabic || '',
                        en: item.en || item.english || ''
                    });
                }
            }
        }
        return { total, matches };
    }

    global.DeenWordRoots = Object.freeze({
        normalizeArabicBare,
        analyzeWord: guessPosAndRoot,
        findRootOccurrences,
        ROOT_LEXICON
    });
})(typeof window !== 'undefined' ? window : globalThis);
