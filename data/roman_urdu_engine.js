/* ==========================================================================
   OFFLINE ROMAN URDU TRANSLITERATION ENGINE (v2.0.0)
   Converts authentic Urdu text (Mufti Taqi Usmani - Aasan Tarjuma-e-Quran,
   Topics & Duas) into fluent, natural Roman Urdu (Urdu written in English
   letters for Urdu speakers who do not read Urdu script).
   Zero external dependencies | 100% offline | Shared by MyQuran & Quran Verses
   ========================================================================== */
(function (root) {
    'use strict';

    const LEX = {"اور":"aur","ہے":"hai","کے":"ke","سے":"se","میں":"mein","ان":"un","کی":"ki","اس":"us","کو":"ko","کہ":"ke","نے":"ne","وہ":"woh","ہیں":"hain","اللہ":"Allah","جو":"jo","کا":"ka","یہ":"yeh","تم":"tum","تو":"toh","پر":"par","نہیں":"nahin","بھی":"bhi","ہم":"hum","کیا":"kya","کر":"kar","لیے":"liye","لئے":"liye","گے":"ge","ہو":"ho","نہ":"na","کوئی":"koi","لوگ":"log","لوگوں":"logon","ایک":"ek","اپنے":"apne","گا":"ga","جس":"jis","پھر":"phir","جب":"jab","تمہیں":"tumhein","تمہارے":"tumhare","ہی":"hi","کچھ":"kuch","کرتے":"karte","بات":"baat","اگر":"agar","تھا":"tha","تھے":"the","ہوں":"hoon","کرو":"karo","انہیں":"unhein","اے":"Aye","پاس":"paas","پروردگار":"Parwardigar","کہا":"kaha","جن":"jin","سب":"sab","ایمان":"imaan","کسی":"kisi","طرف":"taraf","والا":"wala","اپنی":"apni","رہے":"rahe","کرنے":"karne","طرح":"tarah","جائے":"jaye","لے":"le","انہوں":"unhon","دن":"din","اسے":"use","زمین":"zameen","ہر":"har","یا":"ya","دو":"do","اسی":"usi","دے":"de","دیا":"diya","ساتھ":"saath","پیغمبر":"Paighambar","تک":"tak","ہوئے":"huye","عذاب":"azaab","بہت":"bohat","وقت":"waqt","شخص":"shakhs","ایسے":"aise","چیز":"cheez","پیدا":"paida","تاکہ":"taake","کام":"kaam","والے":"wale","پہلے":"pehle","ہوا":"hua","ہوگا":"hoga","آپ":"aap","کریں":"karein","آئے":"aaye","اب":"ab","تھی":"thi","ہمارے":"hamare","کرے":"kare","لیا":"liya","چنانچہ":"chunancha","دی":"di","یقین":"yaqeen","تمہاری":"tumhari","میرے":"mere","گی":"gi","والوں":"walon","حق":"haq","سوا":"siwa","ایسا":"aisa","وہی":"wohi","کہہ":"keh","یقینا":"yaqeenan","یقیناً":"yaqeenan","گیا":"gaya","کتاب":"kitaab","حقیقت":"haqeeqat","بڑا":"bada","مجھے":"mujhe","کرتا":"karta","علم":"ilm","خود":"khud","رکھو":"rakho","بعد":"baad","تمہارا":"tumhara","رب":"Rabb","قوم":"qaum","لہذا":"lihaza","رسول":"Rasool","ایسی":"aisi","حکم":"hukm","دوسرے":"doosre","راستے":"raaste","ہمیں":"hamein","بڑی":"badi","زیادہ":"zyada","اپنا":"apna","کہیں":"kahein","عمل":"amal","ہوئی":"hui","کہتے":"kehte","نازل":"naazil","کیے":"kiye","کئے":"kiye","کفر":"kufr","موسیٰ":"Moosa","موسی":"Moosa","بارے":"baare","دونوں":"donon","بنا":"bana","سامنے":"saamne","میری":"meri","یاد":"yaad","عطا":"ata","اختیار":"ikhtiyar","ہدایت":"hidayat","کردیا":"kar diya","دیتا":"deta","رکھا":"rakha","تمام":"tamaam","بیشک":"beshak","بےشک":"beshak","درمیان":"darmiyan","چاہتا":"chahta","ہماری":"hamari","دل":"dil","جنہوں":"jinhon","نیک":"nek","پوری":"poori","عبادت":"ibaadat","آسمانوں":"aasmanon","کافروں":"kafiron","پیچھے":"peechhe","باتیں":"baatein","بھلا":"bhala","گئی":"gayi","آخرت":"aakhirat","خوب":"khoob","مالک":"maalik","جیسے":"jaise","لو":"lo","کون":"kaun","لیکن":"lekin","پورا":"poora","حاصل":"haasil","یہی":"yehi","کہو":"kaho","دنیا":"dunya","قسم":"qasam","وجہ":"wajah","چھوڑ":"chhod","آسمان":"aasman","جانتا":"janta","حالانکہ":"halanke","قرآن":"Qur'an","نصیحت":"naseehat","ہوگی":"hogi","جائیں":"jayein","زندگی":"zindagi","و":"o","بلکہ":"balke","رحمت":"rahmat","چاہے":"chahe","رہا":"raha","مال":"maal","منہ":"munh","ہمیشہ":"hamesha","باتوں":"baaton","سارے":"saare","لگے":"lage","دیں":"dein","بن":"ban","میرا":"mera","رہیں":"rahein","رہو":"raho","ظلم":"zulm","والی":"wali","صرف":"sirf","داخل":"daakhil","قیامت":"Qiyamat","ہوتا":"hota","لائے":"laaye","کبھی":"kabhi","آگ":"aag","انسان":"insaan","دیتے":"dete","بڑے":"bade","بہتر":"behtar","حکمت":"hikmat","ضرور":"zaroor","کہنے":"kehne","یہاں":"yahan","کافر":"kaafir","ہوتی":"hoti","دیکھ":"dekh","رکھتے":"rakhte","پانی":"paani","مہربان":"meharban","یعنی":"ya'ni","گئے":"gaye","ذریعے":"zariye","جاؤ":"jao","مدد":"madad","آگے":"aage","جانو":"jaano","بھیجا":"bheja","اعمال":"a'maal","شامل":"shaamil","بس":"bas","دلوں":"dilon","دین":"deen","دوزخ":"dozakh","فیصلہ":"faisla","رزق":"rizq","کردے":"kar de","آیتوں":"aayaton","والو":"walo","رات":"raat","بنایا":"banaya","ابراہیم":"Ibrahim","جاتا":"jata","جگہ":"jagah","سخت":"sakht","اقتدار":"iqtidar","مگر":"magar","انہی":"unhi","کرنا":"karna","ہوتے":"hote","جبکہ":"jabke","دینے":"dene","سزا":"saza","راستہ":"raasta","ڈال":"daal","گھر":"ghar","جان":"jaan","پڑے":"pade","نماز":"namaaz","معلوم":"ma'loom","آیا":"aaya","ظالم":"zaalim","ذرا":"zara","عورتوں":"auraton","ہرگز":"hargiz","کھلی":"khuli","کیوں":"kyun","جسے":"jise","شریک":"shareek","زندہ":"zinda","نشانیاں":"nishaniyan","لگا":"laga","گناہ":"gunaah","باپ":"baap","طور":"taur","قتل":"qatl","جھٹلایا":"jhutlaaya","حالت":"haalat","کیونکہ":"kyunke","انکار":"inkaar","بالکل":"bilkul","بخشنے":"bakhshne","ہاتھ":"haath","فرعون":"Fir'aun","چیزوں":"cheezon","سمجھ":"samajh","ساری":"saari","دور":"door","آئیں":"aayein","وعدہ":"waada","معبود":"ma'bood","بندوں":"bandon","دیکھا":"dekha","مومن":"momin","ہونے":"hone","قائم":"qaaim","ہوجائے":"ho jaye","شیطان":"Shaitan","فضل":"fazl","پتہ":"pata","بتاؤ":"batao","اولاد":"aulaad","وحی":"wahi","صبر":"sabr","خبردار":"khabardaar","موت":"maut","جانتے":"jaante","لیتے":"lete","جاتے":"jaate","واپس":"waapas","چل":"chal","ذات":"zaat","کھول":"khol","حصہ":"hissa","برابر":"baraabar","البتہ":"albatta","نقصان":"nuqsaan","لیں":"lein","پہنچا":"pahuncha","نبی":"Nabi","چلے":"chale","بھائی":"bhai","یوسف":"Yusuf","رکھتا":"rakhta","ٹھیک":"theek","جنت":"Jannat","فرشتے":"farishte","قبول":"qubool","پیغمبروں":"paighambaron","ہاں":"haan","بدلہ":"badla","پاک":"paak","دار":"daar","مقرر":"muqarrar","آنے":"aane","تھیں":"theen","جہنم":"Jahannam","خرچ":"kharch","حال":"haal","دیکھو":"dekho","ملے":"mile","جنہیں":"jinhein","کس":"kis","جاتی":"jaati","خوشخبری":"khushkhabri","اوپر":"oopar","خلاف":"khilaaf","انجام":"anjaam","پسند":"pasand","مجھ":"mujh","اچھا":"achha","معاف":"maaf","شکر":"shukr","چاہتے":"chahte","گروہ":"giroh","ڈرتے":"darte","نشانی":"nishaani","فرمایا":"farmaya","خدا":"Khuda","گواہی":"gawaahi","اچھی":"achhi","خوف":"khauf","لوگو":"logo","واضح":"waazeh","دوبارہ":"dobaara","نکال":"nikaal","سامان":"saamaan","حرام":"haraam","رہنے":"rehne","زبردست":"zabardast","گمراہی":"gumraahi","سی":"si","رہ":"reh","وہاں":"wahan","طریقے":"tareeqe","بہترین":"behtareen","صاف":"saaf","اکثر":"aksar","نظر":"nazar","نام":"naam","جہاں":"jahan","دوسری":"doosri","کردیں":"kar dein","بوجھ":"bojh","ہلاک":"halaak","توبہ":"taubah","بھلائی":"bhalaai","قریب":"qareeb","شک":"shak","واقعی":"waaqai","کرلیا":"kar liya","علیہ":"Alaihi","عہد":"ahd","رکھی":"rakhi","کردی":"kar di","کردیتا":"kar deta","برا":"bura","نیچے":"neeche","پیش":"pesh","دنیوی":"dunyawi","بغیر":"baghair","مومنوں":"mominon","نعمتوں":"ne'maton","گمراہ":"gumraah","سوائے":"siwaye","طے":"tai","ادا":"adaa","چیزیں":"cheezein","رکھ":"rakh","نوح":"Nooh","دردناک":"dardnaak","سچے":"sachhe","ہوجاؤ":"ho jao","گھروں":"gharon","اہل":"ahl","تقوی":"taqwa","تقویٰ":"taqwa","دعا":"dua","مزہ":"maza","آؤ":"aao","معاملہ":"mu'amla","دشمن":"dushman","راہ":"raah","ہمارا":"hamara","رکھے":"rakhe","مددگار":"madadgaar","کامل":"kaamil","تکلیف":"takleef","دیکھتے":"dekhte","اجر":"ajr","آیتیں":"aayatein","بیان":"bayaan","پہنچ":"pahunch","ڈرو":"daro","آخر":"aakhir","ٹھکانا":"thikana","نکاح":"nikaah","کہے":"kahe","تیار":"tayyar","نشانیوں":"nishaniyon","چاہیے":"chahiye","چاہیئے":"chahiye","مغفرت":"maghfirat","ہوجائیں":"ho jayein","لائیں":"laayein","مذاق":"mazaaq","باغات":"baaghaat","بنادیا":"bana diya","بیوی":"biwi","مبتلا":"mubtala","بیٹھے":"baithe","آج":"aaj","بری":"buri","دیجیے":"dijiye","دیجئے":"dijiye","بدلے":"badle","آئی":"aayi","لوٹ":"laut","فرشتوں":"farishton","مت":"mat","ظالموں":"zaalimon","آپس":"aapas","مرد":"mard","سکتے":"sakte","دوسروں":"doosron","جنگ":"jang","کاموں":"kaamon","قدرت":"qudrat","گواہ":"gawaah","ذمہ":"zimma","رہی":"rahi","ہوگیا":"ho gaya","فائدہ":"faida","پہنچے":"pahunche","اسرائیل":"Israel","ہوگئے":"ho gaye","نکل":"nikal","انسانوں":"insaanon","موجود":"maujood","مطابق":"mutaabiq","داری":"daari","ذکر":"zikr","آدمی":"aadmi","مقابلے":"muqaable","پکڑ":"pakad","رکھنے":"rakhne","لاتے":"laate","کھڑے":"khade","پاکیزہ":"paakeeza","تسبیح":"tasbeeh","معاملے":"mu'amle","کرلو":"kar lo","مردوں":"mardon","رہتے":"rehte","رحمن":"Rahman","رحمٰن":"Rahman","آنکھوں":"aankhon","نیکی":"neki","نتیجہ":"nateeja","کرلے":"kar le","صاحب":"saahib","واقعہ":"waaqia","فساد":"fasaad","مثال":"misaal","بستی":"basti","پڑھ":"padh","بھیج":"bhej","لانے":"laane","جانے":"jaane","طاقت":"taaqat","سمجھتے":"samajhte","عورت":"aurat","آجائے":"aa jaye","برائی":"buraai","حساب":"hisaab","باخبر":"ba-khabar","بھروسہ":"bharosa","جواب":"jawaab","مسلمانو":"Musalmano","اجازت":"ijaazat","خاطر":"khaatir","مل":"mil","حصے":"hisse","باز":"baaz","بچا":"bacha","الگ":"alag","کافی":"kaafi","جھوٹ":"jhooth","نہریں":"nehrein","کلام":"kalaam","سمندر":"samandar","جانوں":"jaanon","مسلمانوں":"Musalmanon","عقل":"aql","بھیجے":"bheje","جیسا":"jaisa","موقع":"mauqa","چکے":"chuke","جہاد":"jihaad","سیدھے":"seedhe","فرما":"farma","صحیح":"saheeh","جا":"jaa","حد":"had","باہر":"baahar","جمع":"jama","پیغام":"paighaam","ارادہ":"iraada","بندے":"bande","اتارا":"utaara","سجدہ":"sajdah","ڈالا":"daala","مریم":"Maryam","جادو":"jaadoo","جاننے":"jaanne","کھلا":"khula","جلدی":"jaldi","انتظار":"intizaar","شرک":"shirk","کھلے":"khule","جارہا":"jaa raha","لوط":"Loot","خدائے":"Khuda-e","دلیل":"daleel","آتے":"aate","چاہیں":"chahein","محبت":"mohabbat","غرض":"gharaz","عورتیں":"auratein","خبر":"khabar","روشن":"roshan","رحم":"raham","سنا":"suna","عنقریب":"anqareeb","کار":"kaar","حلال":"halaal","صبح":"subah","خاص":"khaas","سورج":"sooraj","گناہوں":"gunaahon","دیے":"diye","دئے":"diye","فلاح":"falaah","آواز":"aawaaz","کھاؤ":"khao","درخت":"darakht","کرلی":"kar li","پیروی":"pairwi","کروں":"karoon","نیز":"neez","اختلاف":"ikhtilaaf","ابھی":"abhi","غالب":"ghaalib","انصاف":"insaaf","کونسی":"kaunsi","مکمل":"mukammal","سننے":"sunne","جیسی":"jaisi","صورت":"soorat","نزدیک":"nazdeek","نافرمانی":"nafarmani","مسلمان":"Musalman","گزر":"guzar","پناہ":"panaah","زیادتی":"zyaadti","پکار":"pukaar","انعام":"in'aam","سرکشی":"sarkashi","لاؤ":"lao","بہتی":"behti","راست":"raast","ثواب":"sawaab","ہاتھوں":"haathon","موڑ":"mod","کرلیں":"kar lein","مختلف":"mukhtalif","سکتا":"sakta","برے":"bure","سن":"sun","بنو":"bano","ہونا":"hona","کرسکتے":"kar sakte","خوش":"khush","آتا":"aata","باقی":"baaqi","بنے":"bane","آتی":"aati","دادوں":"daadon","آجائیں":"aa jayein","تب":"tab","روک":"rok","سچا":"sachha","محفوظ":"mahfooz","جنات":"jinnaat","مہر":"mohar","نجات":"najaat","کرتی":"karti","درجے":"darje","اٹھا":"utha","کیسا":"kaisa","عیسیٰ":"Eesa","عیسی":"Eesa","کتنی":"kitni","فائدے":"faide","آگیا":"aa gaya","مہلت":"mohlat","وارث":"waaris","مٹی":"mitti","آنکھیں":"aankhein","یقینی":"yaqeeni","بھیجی":"bheji","پچھلے":"pichhle","ظاہر":"zaahir","جانا":"jaana","تورات":"Taurat","واقعے":"waaqie","کہنا":"kehna","السلام":"As-Salaam","کاش":"kaash","رخ":"rukh","مصیبت":"museebat","دعوت":"da'wat","احسان":"ehsaan","سچ":"sach","بارش":"baarish","ارتکاب":"irtikaab","بنی":"bani","نعمت":"ne'mat","ذمے":"zimme","کم":"kam","زور":"zor","اندیشہ":"andesha","بیویوں":"biwiyon","الا":"illa","باغ":"baagh","ہوگئی":"ho gayi","مانو":"maano","نتیجے":"nateeje","دوست":"dost","بیٹے":"bete","برحق":"bar-haq","اٹھانے":"uthane","کیسے":"kaise","شکل":"shakl","گزار":"guzaar","شہر":"shehar","رشتہ":"rishta","رکھوالا":"rakhwala","پکارا":"pukaara","مجرم":"mujrim","شروع":"shuru","اتاری":"utaari","روشنی":"roshni","بھر":"bhar","بنائے":"banaye","پھیر":"pher","سفر":"safar","قرار":"qaraar","طریقہ":"tareeqa","بچے":"bachhe","جہان":"jahaan","تھوڑا":"thoda","بڑھ":"badh","کان":"kaan","تکبر":"takabbur","جھٹلاؤ":"jhutlao","لی":"li","باطل":"baatil","زکوٰۃ":"zakaat","زکوۃ":"zakaat","زکات":"zakaat","سنتے":"sunte","سال":"saal","پاؤں":"paaon","قدم":"qadam","مضبوط":"mazboot","دولت":"daulat","سلام":"salaam","سچی":"sachhi","خوشنودی":"khushnoodi","متقی":"muttaqi","صلی":"Sallallahu","نافرمان":"nafarman","مدت":"muddat","اتنی":"itni","بیٹوں":"beton","تعالیٰ":"Ta'ala","تعالی":"Ta'ala","بناتے":"banate","روح":"rooh","سر":"sar","کردو":"kar do","بار":"baar","تر":"tar","کھانا":"khaana","کہاں":"kahan","پہلی":"pehli","سیدھا":"seedha","جھوٹے":"jhoote","پکارتے":"pukaarte","پہاڑوں":"pahadon","اونچی":"oonchi","گزرے":"guzre","وآلہ":"wa aalihi","وسلم":"wasallam","آدم":"Aadam","بول":"bol","کردیتے":"kar dete","عبرت":"ibrat","گمان":"gumaan","دینا":"dena","دوں":"doon","چلو":"chalo","پیٹ":"pet","سنتا":"sunta","چاند":"chaand","تلاش":"talaash","فرمائی":"farmaayi","تعریف":"ta'reef","اطاعت":"itaa'at","بہتان":"bohtaan","ڈر":"dar","نور":"noor","ورنہ":"warna","غم":"gham","بجائے":"bajaye","لینے":"lene","رکھیں":"rakhein","جانور":"jaanwar","دکھا":"dikha","پایا":"paaya","امید":"umeed","لشکر":"lashkar","غور":"ghaur","کھاتے":"khaate","عزت":"izzat","حفاظت":"hifaazat","شان":"shaan","بتوں":"buton","منافق":"munaafiq","قابل":"qaabil","اضافہ":"izaafa","دیکھنے":"dekhne","پھل":"phal","شمار":"shumaar","بھاری":"bhaari","اتنا":"itna","زبان":"zabaan","خواہشات":"khwahishaat","رسولوں":"rasoolon","کوشش":"koshish","کہتا":"kehta","خوشی":"khushi","نکالا":"nikaala","ساتھی":"saathi","جایا":"jaaya","کمائی":"kamaai","قسمیں":"qasmein","ماں":"maan","میعاد":"mee'aad","ثابت":"saabit","پہاڑ":"pahaad","بنائی":"banaayi","مان":"maan","کھا":"khaa","کشتی":"kashti","جہانوں":"jahaanon","پڑا":"pada","سات":"saat","خیال":"khayaal","ناحق":"naa-haq","والدین":"waalidain","سلیمان":"Sulaiman","فرمانبردار":"farmanbardaar","بدترین":"badtareen","حالات":"haalaat","مقصد":"maqsad","میسر":"muyassar","جلد":"jald","آچکی":"aa chuki","ڈالے":"daale","دیکھے":"dekhe","جھوٹا":"jhootha","اچانک":"achaanak","ملکیت":"milkiyat","مزے":"maze","فرمائے":"farmaye","اکٹھا":"ikattha","دائیں":"daayein","گھڑ":"ghad","لیتا":"leta","مخلوق":"makhlooq","کھانے":"khaane","باوجود":"baawajood","علاوہ":"alaawa","پھٹکار":"phitkaar","اتار":"utaar","پیٹھ":"peeth","مشرکین":"mushrikeen","آزمائش":"aazmaaish","ہوچکا":"ho chuka","راضی":"raazi","یعقوب":"Ya'qoob","مرتبہ":"martaba","بےحیائی":"be-hayaai","لکھ":"likh","پورے":"poore","معاملات":"mu'amlaat","سکیں":"sakein","اجرت":"ujrat","کمزور":"kamzor","پہنچانے":"pahunchane","دھوکے":"dhoke","تیرے":"tere","واقعات":"waaqi'aat","مانتے":"maante","ذلیل":"zaleel","یوں":"yoon","سکے":"sake","عاد":"Aad","اصلاح":"islaah","تصدیق":"tasdeeq","سکو":"sako","عمر":"umr","وسعت":"wus'at","امت":"ummat","لگائے":"lagaye","چلتے":"chalte","احکام":"ahkaam","دیدے":"de de","جارہی":"jaa rahi","ہارون":"Haroon","بےنیاز":"be-niyaaz","دیکھتا":"dekhta","ہوجاتا":"ho jata","مکہ":"Makkah","کامیابی":"kaamyaabi","آسان":"aasaan","بلا":"bulaa","سنو":"suno","بنانے":"banane","سفارش":"sifaarish","مستحق":"mustahiq","کھڑا":"khada","لگ":"lag","سلطنت":"saltanat","قادر":"qaadir","بیٹا":"beta","درحقیقت":"dar-haqeeqat","سراپا":"saraapa","چہرے":"chehre","مسجد":"masjid","جانوروں":"jaanwaron","تین":"teen","رجوع":"rujoo","بناؤ":"banao","ذریعہ":"zariya","قبضے":"qabze","شاید":"shaayad","چھپی":"chhupi","روکا":"roka","موڑے":"mode","ثمود":"Samood","سجدے":"sajde","تیری":"teri","غضب":"ghazab","کرسکو":"kar sako","بیویاں":"biwiyan","چاہو":"chaho","اصل":"asl","کہی":"kahi","ذلت":"zillat","بتائے":"bataye","کیسی":"kaisi","تھوڑے":"thode","بلند":"buland","پائے":"paaye","ڈالیں":"daalein","کرچکے":"kar chuke","امن":"amn","تابع":"taabe","بولے":"bole","ناشکری":"naa-shukri","خدائی":"khudaai","پوچھتے":"poochhte","چلا":"chala","چکا":"chuka","ہجرت":"hijrat","آنا":"aana","وعدے":"waade","گروہوں":"girohon","لائق":"laaiq","لگی":"lagi","رہنا":"rehna","ہوسکتا":"ho sakta","مار":"maar","سلامتی":"salaamti","کھیل":"khel","جھٹلا":"jhutla","گھڑی":"ghadi","عرش":"Arsh","والد":"waalid","روز":"roz","تلاوت":"tilaawat","سارا":"saara","آپکڑا":"aa pakda","دروازے":"darwaaze","بخشش":"bakhshish","بیچ":"beech","غافل":"ghaafil","ابن":"ibn","فتح":"fatah","پاؤ":"pao","پوچھا":"poocha","مشکل":"mushkil","پھیلا":"phaila","فرض":"Farz","اندر":"andar","رکھنا":"rakhna","مشرک":"mushrik","مانا":"maana","کھل":"khul","خواہش":"khwahish","پہنچاتا":"pahunchata","جھٹلاتے":"jhutlate","چکھو":"chakho","مسلط":"musallat","بھائیوں":"bhaiyon","چلتا":"chalta","تجھے":"tujhe","تجھی":"tujhi","لایا":"laaya","شام":"shaam","مجرموں":"mujrimon","بستیوں":"bastiyon","خرابی":"kharaabi","پتھر":"patthar","تذکرہ":"tazkira","فضیلت":"fazeelat","غرق":"gharq","خیر":"khair","مانگتا":"maangta","مانگتے":"maangte","دیتی":"deti","کئی":"kayi","چہروں":"chehron","مردہ":"murda","لعنت":"la'nat","کتنے":"kitne","غلام":"ghulaam","کثرت":"kasrat","دودھ":"doodh","کردیجیے":"kar dijiye","بخش":"bakhsh","لاتا":"laata","آکر":"aa kar","معین":"mu'ayyan","بچاؤ":"bachao","غیب":"ghaib","برباد":"barbaad","سینوں":"seenon","لوٹا":"lauta","سرزمین":"sar-zameen","چپکے":"chupke","تنگ":"tang","جادوگر":"jaadoogar","باغوں":"baaghon","چورا":"choora","یوم":"yaum","نصیب":"naseeb","لگتا":"lagta","توڑ":"tod","ڈالتے":"daalte","کرلیتے":"kar lete","خون":"khoon","ورزی":"warzi","داروں":"daaron","آگئی":"aa gayi","کرتوت":"kartoot","عظیم":"azeem","درگزر":"darguzar","کیں":"keen","سیدھی":"seedhi","خالص":"khaalis","تخلیق":"takhleeq","تنگی":"tangi","معافی":"maafi","لباس":"libaas","مہینے":"maheene","اٹھائے":"uthaye","سودا":"sauda","پوچھو":"poochho","داؤد":"Dawood","بحث":"behas","بل":"bal","ہوچکے":"ho chuke","جھوٹی":"jhoothi","پہنچنے":"pahunchne","فیصلے":"faisle","فرمانبرداری":"farmanbardaari","اڑا":"uda","تبدیل":"tabdeel","خواب":"khwaab","سنائی":"sunaayi","قوموں":"qaumon","پکارو":"pukaaro","جوڑے":"jode","شعیب":"Shu'aib","قوت":"quwwat","کاٹ":"kaat","حمد":"hamd","ہوگے":"ho ge","مرنے":"marne","من":"man","مضبوطی":"mazbooti","جاکر":"jaa kar","یتیموں":"yateemon","دشمنوں":"dushmanon","بھٹک":"bhatak","بھٹکے":"bhatke","العالمین":"al-Aalameen","اسحاق":"Ishaaq","دلائل":"dalaail","اڑاتے":"udate","اچھے":"achhe","قسموں":"qasmon","چار":"chaar","بشرطیکہ":"ba-sharteke","بادشاہ":"baadshah","دریا":"dariya","اپنایا":"apnaya","وجود":"wujood","رسوا":"ruswa","بنائیں":"banayein","تعلق":"ta'alluq","خاندان":"khaandaan","لگیں":"lagein","محسوس":"mehsoos","صلہ":"sila","دکھ":"dukh","سا":"sa","کھجور":"khajoor","کردیے":"kar diye","عالم":"aalam","جھٹلانے":"jhutlane","حاضر":"haazir","ماننے":"maanne","سبق":"sabaq","صالح":"saalih","پھینک":"phenk","دیر":"der","بولا":"bola","دھیان":"dhiyaan","نکلے":"nikle","یہودی":"Yahoodi","پائیں":"paayein","تباہی":"tabaahi","تھوڑی":"thodi","گنتی":"ginti","آدمیوں":"aadmiyon","پہچان":"pehchaan","دراصل":"dar-asl","پشت":"pusht","بنیاد":"bunyaad","مقام":"maqaam","منتخب":"muntakhab","چھپا":"chhupa","سو":"sau","کمی":"kami","تعداد":"ta'daad","کب":"kab","طلاق":"talaaq","سوار":"sawaar","قرض":"qarz","فرمادے":"farma de","ساتھیوں":"saathiyon","کرسکے":"kar sake","خوشنما":"khushnuma","جاندار":"jaandaar","آگئے":"aa gaye","روکتے":"rokte","ملا":"mila","بیٹیاں":"betiyan","رہتا":"rehta","چلنے":"chalne","مویشیوں":"maweshiyon","جتنے":"jitne","گھاٹے":"ghaate","خداؤں":"khudaon","معبودوں":"ma'boodon","چڑھ":"chadh","بستیاں":"bastiyan","منزل":"manzil","عجیب":"ajeeb","ٹکڑے":"tukde","ہوچکی":"ho chuki","ختم":"khatm","نامہ":"naama","جزاء":"jaza","جزا":"jaza","اندھے":"andhe","منافقوں":"munaafiqon","عیش":"aish","قدر":"qadr","بھول":"bhool","جھکے":"jhuke","ہوجاتے":"ho jaate","آسمانی":"aasmani","کتابوں":"kitaabon","تعلیم":"ta'leem","وصیت":"wasiyyat","دشمنی":"dushmani","پہنچتی":"pahunchti","حج":"Hajj","کرلیتا":"kar leta","سمجھا":"samjha","آزاد":"aazaad","روانہ":"rawaana","اسلام":"Islam","افسوس":"afsos","شوہر":"shauhar","منع":"mana","زبردستی":"zabardasti","پینے":"peene","امانت":"amaanat","سامنا":"saamna","جماعت":"jamaa'at","جمے":"jame","اوندھے":"aundhe","پہنچائے":"pahunchaye","ملامت":"malaamat","کھاتا":"khaata","قبروں":"qabron","چلتی":"chalti","دکھایا":"dikhaaya","بربادی":"barbaadi","قید":"qaid","لاچکے":"laa chuke","برسایا":"barsaya","بخشی":"bakhshi","اٹھے":"uthe","ابلیس":"Iblees","رویہ":"rawayya","اتر":"utar","فدیہ":"fidya","بادل":"baadal","بدی":"badi","پکا":"pakka","مسکینوں":"miskeenon","انجیل":"Injeel","تنہا":"tanha","تاکید":"taakeed","پہنچی":"pahunchee","خیانت":"khiyaanat","حرمت":"hurmat","تفصیل":"tafseel","روش":"rawish","بڑھا":"badha","عدت":"iddat","جسم":"jism","گوشت":"gosht","واقف":"waaqif","خفیہ":"khufiya","آخری":"aakhiri","کتنا":"kitna","جارہے":"jaa rahe","نئی":"nayi","تقسیم":"taqseem","اٹھایا":"uthaya","باعزت":"baa-izzat","بھٹکا":"bhatka","ہوسکتے":"ho sakte","دم":"dam","مانگ":"maang","رہوں":"rahoon","قابو":"qaaboo","درج":"darj","بھرے":"bhare","پوشیدہ":"posheeda","مایوس":"maayoos","اندھا":"andha","سرداروں":"sardaaron","ابا":"abba","پوچھ":"poochh","لڑکے":"ladke","تعریفیں":"ta'reefein","روگ":"rog","محمد":"Muhammad","مطلب":"matlab","چھپاتے":"chhupaate","منکر":"munkir","ملنے":"milne","بدل":"badal","مانگا":"maanga","خواہ":"khwaah","فرماتا":"farmata","رنگ":"rang","تیز":"tez","کھیتی":"kheti","لکھی":"likhi","بعض":"ba'z","تلقین":"talqeen","دکھاؤ":"dikhao","پہنچتا":"pahunchta","کردوں":"kar doon","نکلنے":"nikalne","مشتمل":"mushtamil","تبدیلی":"tabdeeli","روزے":"roze","لڑائی":"ladaai","ڈالو":"daalo","قربانی":"qurbaani","مانگو":"maango","ضد":"zid","شراب":"sharaab","فکر":"fikr","بردبار":"burdbaaar","دوسرا":"doosra","جتنا":"jitna","لاحق":"laahiq","کرسکیں":"kar sakein","بعید":"ba'eed","برائیوں":"buraaiyon","سمجھتا":"samajhta","آئندہ":"aainda","گاہ":"gaah","نبوت":"nubuwwat","جتنی":"jitni","جوڑ":"jod","رعب":"roab","نگرانی":"nigraani","ڈالی":"daali","بادشاہی":"baadshahi","احاطہ":"ihaata","اڑایا":"udaya","آرام":"aaraam","باندھے":"baandhe","سنیں":"sunein","بسنے":"basne","عاجز":"aajiz","راستوں":"raaston","رہنمائی":"rahnumaai","ہود":"Hood","دیکھیں":"dekhein","بھاگ":"bhaag","جھگڑے":"jhagde","اونچے":"oonche","پانے":"paane","سورت":"surah","معمولی":"ma'mooli","لاٹھی":"laathi","چشمے":"chashme","یہودیوں":"Yahoodiyon","لکھا":"likha","گائے":"gaaye","دکھاتا":"dikhata","پھٹ":"phat","کرسکتا":"kar sakta","باسی":"baasi","نفسانی":"nafsaani","حوالے":"hawaale","ہزار":"hazaar","دہ":"dah","اسماعیل":"Isma'eel","پھلوں":"phalon","خوگر":"khoogar","بندگی":"bandagi","ضائع":"zaaya","بھیجتا":"bhejta","آسانی":"aasaani","حدود":"hudood","کل":"kul","بچ":"bach","بچہ":"bachha","مناسب":"munaasib","وضاحت":"wazaahat","پڑی":"padi","ہڈیوں":"haddiyon","اطمینان":"itminaan","اتنے":"itne","بلایا":"bulaaya","سچائی":"sachhaai","موڑا":"moda","پرہیزگاروں":"parhezgaaron","مخلوقات":"makhlooqaat","نامراد":"naamraad","ہٹ":"hat","غنیمت":"ghaneemat","پرورش":"parwarish","بننے":"banne","بھڑکتی":"bhadakti","دعوی":"da'wa","دعویٰ":"da'wa","پرلے":"parle","دکھائے":"dikhaye","معاہدہ":"mu'aahida","بیٹھ":"baith","قبض":"qabz","مادہ":"maada","مانیں":"maanein","ڈرتا":"darta","ہائے":"haaye","خشکی":"khushki","لگتے":"lagte","ستارے":"sitaare","تہہ":"teh","بائیں":"baayein","آڑ":"aad","بڑائی":"badaai","گھمنڈ":"ghamand","گرا":"gira","ریزہ":"reza","چلیں":"chalein","غفلت":"ghaflat","لا":"laa","غلہ":"ghalla","کانوں":"kaanon","بہرے":"behre","مچاتے":"machate","بےجان":"be-jaan","بھید":"bhed","قیمت":"qeemat","پڑھتے":"padhte","ذبح":"zibah","طلب":"talab","آرہے":"aa rahe","زمانے":"zamaane","بیخبر":"be-khabar","باندھتے":"baandhte","دنوں":"dinon","گھیر":"gher","رسوائی":"ruswaai","ترین":"tareen","محض":"mahaz","سوال":"sawaal","جھکا":"jhuka","غمگین":"ghamgeen","ہوجا":"ho jaa","ہوجاتی":"ho jaati","آجاؤ":"aa jao","چڑھا":"chadha","آمادہ":"aamaada","آچکا":"aa chuka","ہوجانے":"ho jaane","بادلوں":"baadalon","اعلان":"i'laan","بیمار":"beemaar","متعین":"muta'ayyan","واقع":"waaqe","بچوں":"bachhon","واجب":"Waajib","مقررہ":"muqarrarah","لشکروں":"lashkaron","دوستی":"dosti","تھام":"thaam","پہنچاتے":"pahunchate","پہنچائی":"pahunchaayi","علانیہ":"alaaniya","ناشکرا":"naa-shukra","صدقہ":"sadaqah","چھپ":"chhup","لیجیے":"lijiye","لیجئے":"lijiye","انتظام":"intizaam","اتباع":"ittibaa","تراش":"taraash","زکریا":"Zakariya","پیدائش":"paidaish","مسیح":"Maseeh","تدبیر":"tadbeer","غیر":"ghair","رکاوٹ":"rukaawat","پلٹ":"palat","منافقین":"munaafiqeen","ملیں":"milein","مظاہرہ":"muzaahira","انداز":"andaaz","یتیم":"yateem","چھوڑا":"chhoda","ہٹا":"hata","فتنے":"fitne","مسلسل":"musalsal","پڑیں":"padein","ارے":"are","جھک":"jhuk","غلط":"ghalat","مجبور":"majboor","پھرتے":"phirte","آنکھ":"aankh","پچھلی":"pichhli","بےہودہ":"be-hooda","برکت":"barkat","ملی":"mili","ناپ":"naap","طاری":"taari","پکارے":"pukaare","حرکت":"harkat","آباد":"aabaad","فریاد":"faryaad","بالا":"baala","مانے":"maane","چنگھاڑ":"chinghaad","عربی":"Arabi","خانے":"khaane","ڈرایا":"daraaya","احساس":"ehsaas","بھٹکتے":"bhatakte","ملتا":"milta","عاجزی":"aajizi","راتوں":"raaton","کرکے":"kar ke","سروں":"saron","پھوٹ":"phoot","کوہ":"koh","چاہا":"chaaha","چھپائے":"chhupaye","چند":"chand","سلوک":"sulook","ہوش":"hosh","تمنا":"tamanna","شیاطین":"shayaateen","حقیقی":"haqeeqi","بچانے":"bachane","چن":"chun","بند":"band","عادی":"aadi","مطالبہ":"mutaalba","صلح":"sulah","مہینوں":"maheenon","فتنہ":"fitnah","لڑتے":"ladte","حضور":"huzoor","دس":"das","لازم":"laazim","دھوپ":"dhoop","نسلیں":"naslein","سناتے":"sunate","سمجھو":"samjho","آرہا":"aa raha","گندگی":"gandagi","شوہروں":"shauharon","گنا":"guna","کفارہ":"kaffaara","ناپسند":"naa-pasand","لکھنے":"likhne","سکتی":"sakti","ملکر":"mil kar","موڑیں":"modein","چالیں":"chaalein","باری":"baari","اکٹھے":"ikatthe","ناپاک":"naa-paak","گلے":"gale","فضول":"fuzool","دادا":"daada","شدہ":"shuda","بےدیکھی":"be-dekhi","بے":"be","نہایت":"nihaayat","درود":"durood","شریف":"shareef","آل":"aal","اصحاب":"ashaab","حضرت":"Hazrat","شفا":"shifa","سکینہ":"sakeenah","توفیق":"taufeeq","برکتیں":"barkatein","کرم":"karam","نواز":"nawaaz","حاسد":"haasid","حسد":"hasad","شر":"sharr","جادوگرنیوں":"jaadoogarniyon","گرہوں":"girahon","پھونک":"phoonk","وسوسہ":"waswasa","اندھیرے":"andhere","پچھتاوا":"pachtawa","تھامنے":"thaamne","اونگھ":"oongh","نیند":"neend","کرسی":"Kursi","گھیرے":"ghere","تھکاتی":"thakaati","قصورواروں":"qusoorwaron","الم":"Alif-Laam-Meem","المص":"Alif-Laam-Meem-Saad","الر":"Alif-Laam-Raa","یس":"Yaa-Seen","یٰس":"Yaa-Seen","حم":"Haa-Meem","طہ":"Taa-Haa","ق":"Qaaf","ص":"Saad","ن":"Noon","کھیعص":"Kaaf-Haa-Yaa-Ain-Saad","اکیلا":"akela","ہمسر":"hamsar","جنا":"jana","جنی":"jani","فلق":"falaq","سپیدہ":"sapeda","پھیل":"phail","تاریکی":"taareeki","چمک":"chamak","وظیفہ":"wazeefa","تسبیحات":"tasbeehaat","اوراد":"awraad","وظائف":"wazaif","استغفار":"istighfaar","قنوت":"qunoot","حاجت":"haajat","استخارہ":"istikhaarah","کلمہ":"kalimah","طیبہ":"tayyibah","شہادت":"shahaadat","تمجید":"tamjeed","توحید":"tauheed","رد":"radd","مجمل":"mujmal","مفصل":"mufassal","بیماری":"beemaari","بیماریوں":"beemaariyon","پریشانی":"pareshaani","پریشانیوں":"pareshaaniyon","درد":"dard","مصائب":"masaaib","قرضہ":"qarza","کشادگی":"kushaadgi","محتاجی":"mohtaaji","والدہ":"waalida","بچپن":"bachpan","بڑھاپے":"budhaape","سستی":"susti","کاہلی":"kaahili","بزدلی":"buzdili","بخل":"bukhl","قبر":"qabr","عافیت":"aafiyat","تندرستی":"tandurusti","حافظہ":"haafiza","ذہن":"zehn","فہم":"fehm","کامیاب":"kaamyaab","سواری":"sawaari","بھوک":"bhook","پیاس":"pyaas","سونے":"sone","جاگنے":"jaagne","عیادت":"iyaadat","مریض":"mareez","ٹھنڈک":"thandak","امام":"imaam","شہید":"Shaheed","ولی":"wali","اولیاء":"auliya","پیر":"peer","مرشد":"murshid","سلسلہ":"silsilah","نقشبندیہ":"Naqshbandiyah","مجددیہ":"Mujaddidiyah","طریقت":"tareeqat","شریعت":"shari'at","معرفت":"ma'rifat","سنت":"sunnat","صحابہ":"Sahaabah","کرام":"Kiraam","رضی":"RaziAllahu","عنہ":"Anhu","عنہم":"Anhum","رحمۃ":"Rahmatullah","برکاتہ":"Barakatuhu","آمین":"Aameen","یااللہ":"Ya Allah","یارب":"Ya Rabb","الٰہی":"Ilaahi","مولا":"Maula","مولیٰ":"Maula","حبیب":"Habeeb","مصطفیٰ":"Mustafa","احمد":"Ahmad","مجتبیٰ":"Mujtaba","خاتم":"Khaatam","انبیاء":"Ambiya","مرسلین":"Mursaleen","صدیق":"Siddeeq","فاروق":"Farooq","عثمان":"Usmaan","علی":"Ali","حسن":"Hasan","حسین":"Husain","فاطمہ":"Faatimah","عائشہ":"Aaishah","خدیجہ":"Khadeejah","شجرہ":"Shajrah","منظوم":"Manzoom","رقیہ":"Ruqyah","نظرِ":"nazar-e","بد":"bad","چین":"chain","سکون":"sukoon","فراوانی":"farawaani","آسودگی":"aasoodgi","خوشحالی":"khushhaali","مدینہ":"Madinah","منورہ":"Munawwarah","مکرمہ":"Mukarramah","حرمین":"Haramain","کعبہ":"Ka'bah","قبلہ":"Qiblah","رمضان":"Ramadan","شعبان":"Sha'ban","محرم":"Muharram","جمعہ":"Jumu'ah","فجر":"Fajr","ظہر":"Zuhr","عصر":"Asr","مغرب":"Maghrib","عشاء":"Isha","تہجد":"Tahajjud","وتر":"Witr","نفل":"Nafl","کینہ":"keena","بغض":"bughz","غصہ":"ghussa","حرص":"hirs","لالچ":"laalach","ریاکاری":"riyaakaari","منافقت":"munaafiqat","دیانت":"diyaanat","شرم":"sharm","حیا":"haya","عفت":"iffat","پاکدامنی":"paakdaamani","مظلوم":"mazloom","غریب":"ghareeb","مسکین":"miskeen","مسافر":"musaafir","پڑوسی":"padosi","رحمی":"rahmi","محشر":"mahshar","میزان":"meezaan","صراط":"siraat","حوض":"hauz","کوثر":"Kausar","شفاعت":"shafaa'at","دیدار":"deedaar","رضوان":"rizwaan","رضامندی":"razaamandi","ناراضگی":"naaraazgi","ہوسکتی":"ho sakti","کرسکتی":"kar sakti","چاہتی":"chahti","رہتی":"rehti","بناتی":"banaati","پہنچتے":"pahunchte","پہنچایا":"pahunchaya","دکھائی":"dikhaayi","بتایا":"bataya","بتاتے":"batate","بتاتا":"batata","بتائی":"bataayi","پڑھتا":"padhta","پڑھتی":"padhti","پڑھو":"padho","پڑھے":"padhe","پڑھا":"padha","پڑھیں":"padhein","لکھتے":"likhte","لکھے":"likhe","سننا":"sunna","سنایا":"sunaaya","سنی":"suni","سنے":"sune","دیکھتی":"dekhti","دیکھنا":"dekhna","دیکھی":"dekhi","جانتی":"jaanti","جاننا":"jaanna","مانتا":"maanta","مانتی":"maanti","ماننا":"maanna","مانی":"maani","چاہنے":"chahne","رکھتی":"rakhti","لینا":"lena","لیتی":"leti","پاتے":"paate","پاتا":"paata","پاتی":"paati","پانا":"paana","پائی":"paayi","لاتی":"laati","لانا":"laana","لائی":"laayi","ڈالتا":"daalta","ڈالتی":"daalti","ڈالنا":"daalna","نکلتا":"nikalta","نکلتی":"nikalti","نکلنا":"nikalna","نکلا":"nikla","نکلی":"nikli","نکالتا":"nikaalta","نکالتے":"nikaalte","بھیجتے":"bhejte","بھیجتی":"bhejti","بھیجنا":"bhejna","اتارتا":"utaarta","اتارتے":"utaarte","اتارنا":"utaarna","اترے":"utre","اترا":"utra","اتری":"utri","بڑھتا":"badhta","بڑھتے":"badhte","بڑھتی":"badhti","بڑھایا":"badhaya","بڑھاتا":"badhata","گرتا":"girta","گرتے":"girte","گرتی":"girti","گرے":"gire","گری":"giri","چلنا":"chalna","چلی":"chali","بچتا":"bachta","بچتے":"bachte","بچنا":"bachna","بچایا":"bachaaya","بچاتا":"bachata","بچاتے":"bachate","بچاتی":"bachati","چھوڑتے":"chhodte","چھوڑتا":"chhodta","چھوڑنا":"chhodna","چھوڑی":"chhodi","چھوڑے":"chhode","چھوڑو":"chhodo","چھوڑیں":"chhodein","پکڑتے":"pakadte","پکڑتا":"pakadta","پکڑنا":"pakadna","پکڑا":"pakda","پکڑی":"pakdi","پکڑے":"pakde","پکڑو":"pakdo","بخشے":"bakhshe","بخشا":"bakhsha","بخشتا":"bakhshta","بخشو":"bakhsho","بخشنا":"bakhshna","بخشیں":"bakhshein","فرماتے":"farmate","فرماتی":"farmati","فرمانا":"farmana","فرمائیں":"farmayein","فرماؤ":"farmao","فرمادیا":"farma diya","فرمادیں":"farma dein","پکارتا":"pukaarta","پکارنا":"pukaarna","پکاری":"pukaari","پکاریں":"pukaarein","چکھتا":"chakhta","چکھتے":"chakhte","چکھا":"chakha","چکھے":"chakhe","کھلتی":"khulti","کھلتا":"khulta","کھلتے":"khulte","کھولتا":"kholta","کھولتے":"kholte","کھولا":"khola","کھولی":"kholi","کھولے":"khole","ڈراتا":"daraata","ڈراتے":"daraate","ڈراؤ":"darao","ڈرانے":"daraane","ڈریں":"darein","ڈرنا":"darna","ڈرا":"dara","ڈرے":"dare","بھولتے":"bhoolte","بھولتا":"bhoolta","بھولا":"bhoola","بھولے":"bhoole","بھولو":"bhoolo","بھولیں":"bhoolein","سمجھنا":"samajhna","سمجھیں":"samjhein","سمجھے":"samjhe","سمجھی":"samjhi","سمجھایا":"samjhaaya","سمجھاتے":"samjhate","لوٹتے":"lautte","لوٹتا":"lautta","لوٹنا":"lautna","لوٹے":"laute","لوٹو":"lauto","لوٹیں":"lautein","لوٹایا":"lautaaya","لوٹائے":"lautaye","پھیلتا":"phailta","پھیلتے":"phailte","پھیلتی":"phailti","پھیلایا":"phailaaya","پھیلاتے":"phailate","پھیلاتا":"phailata","پھیلی":"phaili","پھیلے":"phaile","ملتے":"milte","ملتی":"milti","ملنا":"milna","ملایا":"milaya","ملاتے":"milate","ملاتا":"milata","روکتا":"rokta","روکتی":"rokti","روکنا":"rokna","روکے":"roke","روکی":"roki","روکو":"roko","روکیں":"rokein","توڑتے":"todte","توڑتا":"todta","توڑنا":"todna","توڑا":"toda","توڑی":"todi","توڑے":"tode","باندھتا":"baandhta","باندھنا":"baandhna","باندھا":"baandha","باندھی":"baandhi","اٹھتے":"uthte","اٹھتا":"uthta","اٹھتی":"uthti","اٹھنا":"uthna","اٹھی":"uthi","اٹھو":"utho","اٹھیں":"uthein","بیٹھتے":"baithte","بیٹھتا":"baithta","بیٹھتی":"baithti","بیٹھنا":"baithna","بیٹھا":"baitha","بیٹھی":"baithi","بیٹھو":"baitho","بیٹھیں":"baithein","پھینکتا":"phenkta","پھینکتے":"phenkte","پھینکا":"phenka","پھینکے":"phenke","پھینکو":"phenko","لگاتے":"lagate","لگاتا":"lagata","لگانا":"lagana","لگایا":"lagaaya","لگائی":"lagaayi","لگتی":"lagti","لگنا":"lagna","ہنس":"hans","ہنستے":"hanste","ہنستا":"hansta","رونا":"rona","روتے":"rote","مرتا":"marta","مرتے":"marte","مرتی":"marti","مرنا":"marna","مرا":"mara","مری":"mari","مرے":"mare","مرجائیں":"mar jayein","مارتے":"maarte","مارتا":"maarta","مارنا":"maarna","مارا":"maara","ماری":"maari","مارے":"maare","جلتا":"jalta","جلتے":"jalte","جلتی":"jalti","جلنا":"jalna","جلا":"jala","جلایا":"jalaaya","جلاتے":"jalate","بہتا":"behta","بہتے":"behte","بہنا":"behna","سوتا":"sota","سوتے":"sote","سوتی":"soti","سونا":"sona","سویا":"soya","جاگتا":"jaagta","جاگتے":"jaagte","جاگنا":"jaagna","جاگا":"jaaga","چمکتا":"chamakta","چمکتے":"chamakte","چمکتی":"chamakti","بھٹکنے":"bhatakne","بھٹکتی":"bhatakti","بھٹکتا":"bhatakta","گھبراتے":"ghabrate","گھبراتا":"ghabrata","گھبرانا":"ghabrana","گھبراؤ":"ghabrao","شرمندہ":"sharminda","پشیمان":"pashemaan","نادم":"naadim","پہلا":"pehla","تیسرا":"teesra","چوتھا":"chautha","پانچواں":"paanchwaan","چھٹا":"chhata","ساتواں":"saatwaan","آٹھواں":"aathwaan","نواں":"nawaan","دسواں":"daswaan","پانچ":"paanch","چھ":"chhe","آٹھ":"aath","نو":"nau","گیارہ":"gyaarah","بارہ":"baarah","بیس":"bees","تیس":"tees","چالیس":"chaalees","پچاس":"pachaas","ساٹھ":"saath","ستر":"sattar","نوے":"nawwe","لاکھ":"laakh","کروڑ":"karod","سنبھالے":"sambhaale","سنبھالنے":"sambhaalne","نگہبانی":"nigehbaani","عظمت":"azmat","گھیرا":"ghera","کائنات":"kaainaat","سدا":"sada","دائرے":"daaire","عالی":"aali","یونس":"Yunus","مچھلی":"machhli","اندھیریوں":"andheriyon","اندھیروں":"andheron","اندھیرا":"andhera","عیب":"aib","عیبوں":"aibon","قصور":"qusoor","قصوروار":"qusoorwaar","وار":"waar","لحاظ":"lihaaz","لاسکتے":"laa sakte","خفا":"khafa","خالق":"Khaaliq","رازق":"Raaziq","عزیز":"Azeez","حکیم":"Hakeem","خبیر":"Khabeer","بصیر":"Baseer","سمیع":"Samee","لطیف":"Lateef","غفور":"Ghafoor","رحیم":"Raheem","ودود":"Wadood","مجید":"Majeed","وکیل":"Wakeel","قوی":"Qawi","متین":"Mateen","حمید":"Hameed","کریم":"Kareem","حلیم":"Haleem","شکور":"Shakoor","حفیظ":"Hafeez","محیط":"Muheet","قدیر":"Qadeer","علیم":"Aleem","تواب":"Tawwaab","وہاب":"Wahhaab","نصرت":"nusrat","بچائی":"bachaayi","سکھایا":"sikhaaya","سکھائی":"sikhaayi","جھٹلائی":"jhutlaayi","ہلایا":"hilaaya","چلایا":"chalaaya"};

    // Patch known anomalous entries in base LEX and extend with curated high-frequency Quranic Urdu vocabulary
    delete LEX['صلی'];
    LEX['بردبار'] = 'burdbaar';
    LEX['پہنچی'] = 'pahunchi';
    Object.assign(LEX, {
        "بیوقوف":"bewaqoof","بےوقوف":"bewaqoof","درخواست":"darkhwast","ترکاریاں":"tarkariyan",
        "متکبرانہ":"mutakabbirana","اندھیریاں":"andheriyan","قبلے":"qible","مسلم":"Muslim",
        "پیغبر":"Paighambar","فرشتہ":"farishta","سجھائی":"sujhaai","نگران":"nigraan",
        "لگو":"lago","باشندے":"bashinde","باشندوں":"bashindon","ٹوٹ":"toot","مزید":"mazeed",
        "توقع":"tawaqqo","پھونکا":"phoonka","نگاہیں":"nigahein","نگاہوں":"nigahon",
        "تباہ":"tabaah","تیرا":"tera","تجھ":"tujh","تعجب":"ta'ajjub","سردار":"sardaar",
        "اونٹنی":"oontni","مدین":"Madyan","برتر":"bartar","ترقی":"taraqqi","چال":"chaal",
        "میدان":"maidaan","غار":"ghaar","گرد":"gird","کن":"kin","دیوار":"deewaar",
        "تنبیہ":"tanbeeh","تنبیہات":"tanbeehaat","جنتی":"jannati","دھوکا":"dhoka",
        "پھیلانے":"phailane","ڈھیل":"dheel","تجارت":"tijaarat","طرز":"tarz","مانگی":"maangi",
        "رکوع":"ruku","خشوع":"khushu","طواف":"tawaaf","اعتکاف":"i'tikaaf","عمرہ":"Umrah",
        "ٹھہرایا":"thehraya","ٹھہراؤ":"thehrao","ٹھہر":"thehar","ٹھہرنا":"theharna",
        "الزام":"ilzaam","مند":"mand","مشرق":"mashriq","مغرب":"maghrib","پڑھنے":"padhne",
        "نسل":"nasl","بازی":"baazi","بناتا":"banaata","گردش":"gardish","حسرت":"hasrat",
        "نقش":"naqsh","ضرورت":"zaroorat","مخالفت":"mukhaalafat","قریبی":"qareebi",
        "غلطی":"ghalti","غلطیاں":"ghaltiyan","نئے":"naye","باندھ":"baandh","جھگڑا":"jhagda",
        "ممکن":"mumkin","گرفت":"girift","گرفتار":"giriftaar","کھائی":"khaayi","کھائیں":"khaayein",
        "ماؤں":"maaon","بادشاہت":"baadshahat","پرندے":"parinde","پرندوں":"parindon",
        "صدقات":"sadaqaat","سود":"sood","گنہگار":"gunahgaar","ٹیڑھ":"tedh",
        "چوپائے":"chaupaye","چوپایوں":"chaupayon","بتاؤں":"bataoon","لڑکا":"ladka",
        "بشر":"bashar","گارے":"gaare","گئیں":"gayein","سبب":"sabab","اچھائی":"achhaai",
        "مر":"mar","مڑ":"mud","چھا":"chha","مگن":"magan","میراث":"meeraas","معنی":"ma'ni",
        "زنا":"zina","دھنسا":"dhansa","پیچھا":"peechha","سرکش":"sarkash","خسارے":"khasaare",
        "شکار":"shikaar","گر":"gir","چوری":"chori","کپڑے":"kapde","چھو":"chho",
        "مشرکوں":"mushrikon","خزانے":"khazaane","سفارشی":"sifaarishi","غائب":"ghaaib",
        "مہیا":"muhayya","پڑ":"pad","تول":"tol","گھڑت":"ghadat","برپا":"barpa",
        "دھمکی":"dhamki","کیجیے":"kijiye","کیجئے":"kijiye","کہیے":"kahiye","کہئے":"kahiye",
        "فرمایے":"farmayiye","فرمائیے":"farmayiye","فرمائے":"farmaye","رکھیے":"rakhiye","رکھئے":"rakhiye",
        "دیئے":"diye","دئیے":"diye","لیئے":"liye","لئیے":"liye","وبال":"wabaal","وادی":"waadi",
        "آندھی":"aandhi","چکھائیں":"chakhaayein","نوجوان":"naujawan","پکی":"pakki",
        "تعبیر":"ta'beer","صور":"soor","سرگوشی":"sargoshi","میوے":"mewe","پختہ":"pukhta",
        "بتلاؤ":"batlao","بچھڑے":"bachhde","بچھڑا":"bachhda","نصرانی":"Nasraani",
        "عیسائی":"Eesaai","عیسائیوں":"Eesaaiyon","پس":"pas","دعائیں":"duayein",
        "نبیوں":"Nabiyon","بیٹو":"beto","بیت":"Bait","بجا":"baja","کھینچ":"kheench",
        "کمایا":"kamaya","پہچانتے":"pehchaante","ہلکا":"halka","لگاؤ":"lagao",
        "وصول":"wasool","بہا":"baha","اوقات":"auqaat","سنگین":"sangeen","اٹھ":"uth",
        "دوڑ":"daud","کھیتیاں":"khetiyan","حمل":"haml","فوقیت":"fauqiyat","برتاؤ":"bartaao",
        "بچنے":"bachne","تلے":"tale","ملک":"mulk","دانائی":"daanaai","دفاع":"difa",
        "خراب":"kharaab","نفرت":"nafrat","پڑو":"pado","جھٹلائے":"jhutlaye","جھٹلائیں":"jhutlayein",
        "غارت":"gharat","پاکیزگی":"paakeezgi","مقرب":"muqarrab","سہارا":"sahaara",
        "کنارے":"kinaare","سیاہ":"siyaah","جما":"jama","تیزی":"tezi","پہنچیں":"pahunchein",
        "کمزوری":"kamzori","آزمایا":"aazmaya","آزمائے":"aazmaye","آزمائیں":"aazmayein",
        "جہالت":"jahaalat","مقدر":"muqaddar","رائے":"raaye","طوق":"tauq","بہن":"behan",
        "مستثنی":"mustasna","مستثنیٰ":"mustasna","محل":"mahal","قبل":"qabl","پرواہ":"parwaah",
        "بیزار":"bezaar","پڑھی":"padhi","بنیں":"banein","نوازا":"nawaaza","گھس":"ghus",
        "یہیں":"yahein","وہیں":"wahein","نفس":"nafs","برائیاں":"buraaiyan","تبلیغ":"tableegh",
        "قیام":"qiyaam","پھرو":"phiro","سراغ":"suraagh","معجزہ":"mu'jiza","چکی":"chuki",
        "چھائی":"chhaayi","شریکوں":"shareekon","جانشین":"jaanasheen","کھلم":"khullam",
        "ہوائیں":"hawayein","ہواؤں":"hawaon","جادوگروں":"jaadoogaron","میٹ":"met",
        "محنت":"mehnat","عمارت":"imaarat","بھری":"bhari","کشتیاں":"kashtiyan","کشتیوں":"kashtiyon",
        "آگاہ":"aagaah","مہمانی":"mehmaani","کنویں":"kunwein","قمیص":"qamees","لپیٹ":"lapet",
        "سایہ":"saaya","سائے":"saaye","مثالیں":"misaalein","چشموں":"chashmon",
        "نشستوں":"nishiston","نطفے":"nutfe","نطفہ":"nutfa","تکیہ":"takiya","پردہ":"parda",
        "اچک":"uchak","سوں":"son","متوجہ":"mutawajjeh","جی":"ji","چھپاؤ":"chhupao",
        "امتحان":"imtihaan","سختی":"sakhti","پتھروں":"pattharon","بوجھتے":"boojhte",
        "نکالنا":"nikaalna","نکالے":"nikaale","نکلو":"niklo","بت":"but","نحوست":"nahoosat",
        "آیت":"aayat","پیشوا":"peshwa","پیشواؤں":"peshwaon","عرصے":"arse","لطف":"lutf",
        "صالحین":"saaliheen","فورا":"fauran","فوراً":"fauran","الٹے":"ulte","دادے":"daade",
        "مسافروں":"musaafiron","دستور":"dastoor","بہتری":"behtari","سفید":"safed",
        "جاری":"jaari","ویسی":"waisi","ویسے":"waise","یونہی":"yoonhi","اکارت":"akaarat",
        "لغو":"laghw","ارادے":"iraade","تجاوز":"tajaawuz","جبریل":"Jibreel","میکائیل":"Mika'eel",
        "تخفیف":"takhfeef","تائید":"taayeed","غلاف":"ghilaaf","تحریف":"tahreef",
        "مخصوص":"makhsoos","معتدل":"mo'tadil","شفقت":"shafaqat","بجلی":"bijli",
        "انگلیاں":"ungliyan","کڑک":"kadak","کڑکوں":"kadakon","کڑکے":"kadake",
        "بچھونا":"bichhona","ایندھن":"eendhan","گونگے":"goonge","رشتوں":"rishton","رشتے":"rishte",
        "گندم":"gandum","ککڑیاں":"kakdiyan","دالیں":"daalein","پیاز":"pyaaz","بندر":"bandar",
        "دھتکارے":"dhutkaare","سنیچر":"saneechar","سبت":"Sabt","نادانوں":"naadaanon",
        "زرد":"zard","شبہ":"shubah","بوڑھی":"boodhi","سالم":"saalim","قیدی":"qaidi",
        "مقتول":"maqtool","مخاطب":"mukhaatib","منسوخ":"mansookh","معذرت":"ma'zarat",
        "حمایت":"himaayat","حمایتی":"himaayati","بابل":"Baabil","ہاروت":"Haaroot","ماروت":"Maaroot",
        "مشیئت":"mashiyyat","مذہب":"mazhab","ویران":"weeraan","بندش":"bandish","موجد":"moojid",
        "مرضی":"marzi","یہود":"Yahood","نصاریٰ":"Nasaara","نصاری":"Nasaara","تصور":"tasawwur",
        "حماقت":"hamaaqat","انحراف":"inhiraaf","تفریق":"tafreeq","حجت":"hujjat","سمت":"simt",
        "عنایتیں":"inaayatein","صفا":"Safa","مروہ":"Marwa","پیروکاروں":"pairokaron",
        "بےتعلقی":"be-ta'alluqi","مردار":"murdaar","سور":"sooar","انتہائی":"intihaai",
        "مجبوری":"majboori","لذت":"lazzat","اندازہ":"andaaza","تنہائی":"tanhaai","ماحول":"maahaul",
        "سلب":"salb","مجسم":"mujassam","آشکارا":"aashkaara","منتر":"mantar","منتروں":"mantaron",
        "جدائی":"judaai","خاموش":"khaamosh","قبیلے":"qabeele","قبیلہ":"qabeela","غذا":"ghiza",
        "گھٹیا":"ghatiya","بیکسی":"be-kasi","ٹھپا":"thappa","زیادتیاں":"zyaadtiyan",
        "برعکس":"bar-aks","برخلاف":"bar-khilaaf","انپڑھ":"anpadh","آرزوئیں":"aarzooein",
        "آمدنی":"aamadani","تحریر":"tahreer","پرستوں":"paraston","شرماتا":"sharmaata",
        "سکھاتا":"sikhaata","سکھا":"sikha","بڑھنے":"badhne","اٹھانا":"uthana","پھیرنے":"pherne",
        "چھپائی":"chhupaai","سہنے":"sehne","لوٹنے":"lautne","ڈرائیں":"darayein","چھوئے":"chhooye",
        "بلائے":"bulaye","بلاؤ":"bulao","خطائیں":"khataayein","کہنی":"kehni","رکھنی":"rakhni",
        "ڈرنے":"darne","انسانو":"insaano","بندو":"bando","مشرکو":"mushriko","کافرو":"kaafiro",
        "ظالمو":"zaalimo","مومنو":"momino","نبیو":"Nabiyo","بیویو":"biwiyo","زندوں":"zindon",
        "مچائے":"machaye","مچاؤ":"machao","فصلیں":"faslein","تباہ":"tabaah","اصلی":"asli",
        "وطن":"watan","سوالات":"sawalaat","صدمہ":"sadma","جلدی":"jaldi","نزاکت":"nazaakat",
        "بلند":"buland","کثرت":"kasrat","سجدے":"sajde","تسبیح":"tasbeeh","سویرے":"sawere",
        "سامری":"Saamiri","نظام":"nizaam","مذکورہ":"mazkoorah","خرید":"khareed","فروخت":"farokht",
        "بیعت":"bai'at","شگون":"shagoon","کھنڈر":"khandar","دیوانے":"deewane","آنحضرت":"Aanhazrat",
        "پیمانہ":"paimaana","قافلے":"qaafile","چور":"chor","مہمانوں":"mehmaanon","بازو":"baazoo",
        "افسانے":"afsaane","صندوق":"sandooq","ساحل":"saahil","جہالت":"jahaalat","آراستہ":"aaraasta",
        "چٹانوں":"chataanon","میخوں":"mekhon","سلسلے":"silsile","غفلت":"ghaflat","پابندی":"paabandi",
        "مغالطے":"mughaalte","بدگمانیاں":"bad-gumaaniyan","باندی":"baandi","باندیوں":"baandiyon",
        "حیض":"haiz","ادھار":"udhaar","کوڑھی":"kodhi","مادرزاد":"maadar-zaad","طالب":"taalib",
        "گندی":"gandi","گندے":"gande","پاکباز":"paakbaaz","شرمگاہوں":"sharmgaahon",
        "جنسی":"jinsi","ہوس":"hawas","ڈاکے":"daake","مجلس":"majlis","بناؤ":"banao","سنگھار":"singhaar",
        "طرازی":"taraazi","ملاقات":"mulaaqaat","تکلیفیں":"takleefein","شروع":"shuru","انوکھی":"anokhi",
        "انوکھی":"anokhi","انوکھا":"anokha","پھیلی":"phaili","دوڑاؤ":"daudao","کارآمد":"kaar-aamad",
        "بےحس":"be-his","بےحد":"be-had","مطلب":"matlab","شامل":"shaamil","خبردار":"khabardaar",
        "انداز":"andaaz","بیویوں":"biwiyon","کھو":"kho","تاک":"taak","سرپرست":"sarparast",
        "چالبازی":"chaalbaazi","واقف":"waaqif","عابد":"aabid","پانی":"paani","چوپائے":"chaupaye",
        "رشتہ":"rishta","قریب":"qareeb","والدہ":"waalida","بہت":"bohat","مرتبہ":"martaba",
        "اقرار":"iqraar","ملاپ":"milaap","ملتوی":"multawi","فراہم":"faraaham",
        "جرم":"jurm","پرہیز":"parhez","پرندہ":"parinda","تندرست":"tandurust","بتا":"bata",
        "شوق":"shauq","بگاڑا":"bigaada","اگایا":"ugaaya","اترو":"utro","ٹھپہ":"thappa",
        "گہوارے":"gehware","یکایک":"yakaayak","رعایت":"ri'aayat","روایت":"riwaayat",
        "روایتی":"riwaayati","عنایت":"inaayat","علائقہ":"ilaaqa","چیزایسی":"cheez aisi",
        "مچ":"much","پہنچا":"pahuncha","اظہار":"izhaar"
    });

    const ASPIRATED = {
        'بھ': 'bh', 'پھ': 'ph', 'تھ': 'th', 'ٹھ': 'th', 'جھ': 'jh',
        'چھ': 'chh', 'دھ': 'dh', 'ڈھ': 'dh', 'ڑھ': 'dh', 'کھ': 'kh', 'گھ': 'gh'
    };

    const CONS_MAP = {
        'ب': 'b', 'پ': 'p', 'ت': 't', 'ٹ': 't', 'ث': 's', 'ج': 'j', 'چ': 'ch',
        'ح': 'h', 'خ': 'kh', 'د': 'd', 'ڈ': 'd', 'ذ': 'z', 'ر': 'r', 'ڑ': 'd',
        'ز': 'z', 'ژ': 'zh', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'z', 'ط': 't',
        'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ک': 'k', 'ك': 'k',
        'گ': 'g', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ں': 'n', 'ہ': 'h', 'ھ': 'h',
        'ۃ': 't', 'ة': 't', 'ه': 'h'
    };

    const COMPOUND_AUX = [
        'دیتے', 'دیتی', 'دیتا', 'دینا', 'دیجیے', 'دیجئے', 'دیئے', 'دئیے', 'دیے', 'دئے', 'دیا', 'دیں', 'دے', 'دی', 'دو',
        'لیتے', 'لیتی', 'لیتا', 'لینا', 'لیجیے', 'لیجئے', 'لیئے', 'لئیے', 'لیے', 'لئے', 'لیا', 'لیں', 'لے', 'لی', 'لو',
        'جاتے', 'جاتی', 'جاتا', 'جانا', 'جائیں', 'جائے', 'جاؤ', 'گئیں', 'گئے', 'گئی', 'گیا',
        'سکتے', 'سکتی', 'سکتا', 'سکیں', 'سکے', 'سکو',
        'چکے', 'چکی', 'چکا',
        'رہے', 'رہی', 'رہا',
        'ڈالے', 'ڈالی', 'ڈالا', 'ڈالو', 'ڈالنا', 'ڈالتے',
        'پڑے', 'پڑی', 'پڑا', 'پڑتے', 'پڑتی', 'پڑتا',
        'ہوئے', 'ہوئی', 'ہوا', 'ہوگا', 'ہوگی', 'ہوں',
        'آئے', 'آئی', 'آیا', 'آتے', 'آتی', 'آتا', 'آنا', 'آؤ',
        'کرتے', 'کرتی', 'کرتا', 'کرنا', 'کریں', 'کرے', 'کرو', 'کر',
        'پکڑا', 'پکڑے', 'پکڑی'
    ];

    const CODA_CONS = /^(n|r|l|m|s|sh|kh|f|z|q|k|p|t|b|h|d|ch|j|g)$/;

    function normalizeUrduWord(w) {
        return String(w || '')
            .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u200C\u200D\u0640]/g, '')
            .replace(/ك/g, 'ک')
            .replace(/ي/g, 'ی')
            .replace(/ة/g, 'ۃ')
            .replace(/ه/g, 'ہ');
    }

    // Phonological Urdu -> Roman Urdu fallback with compound splitting & natural syllable restoration
    function translitFallback(word) {
        const w = normalizeUrduWord(word);
        if (!w) return '';
        if (LEX[w]) return LEX[w];

        // 1. Joined Urdu compound verb splitting (e.g. سکھادیئے -> sikha diye, لگادی -> laga di, کررہے -> kar rahe)
        for (let i = 0; i < COMPOUND_AUX.length; i++) {
            const aux = COMPOUND_AUX[i];
            if (w.length > aux.length + 1 && w.endsWith(aux)) {
                const left = w.slice(0, -aux.length);
                if (LEX[left] && (left.length >= 2 || left === 'آ')) {
                    const rightRoman = LEX[aux] || translitFallback(aux);
                    return LEX[left] + ' ' + rightRoman;
                }
            }
        }

        // 2. Morphological prefix lookup
        const prefixes = [
            ['بے', 'be-'], ['نا', 'naa-'], ['بد', 'bad-'], ['خوش', 'khush-'],
            ['ہم', 'ham-'], ['با', 'baa-'], ['لا', 'laa-'], ['غیر', 'ghair-']
        ];
        for (let i = 0; i < prefixes.length; i++) {
            const [p, rp] = prefixes[i];
            if (w.startsWith(p) && w.length > p.length + 1) {
                const rest = w.slice(p.length);
                if (LEX[rest]) return rp + LEX[rest];
            }
        }

        // 3. Morphological suffix lookup (longest suffixes first to avoid Nab+on bugs!)
        const suffixes = [
            ['یوں', 'iyon'], ['یاں', 'iyan'], ['ئیں', 'yein'],
            ['دار', 'daar'], ['گار', 'gaar'], ['کار', 'kaar'], ['ناک', 'naak'],
            ['مند', 'mand'], ['پن', 'pan'], ['یت', 'iyat'], ['گی', 'gi'],
            ['وں', 'on'], ['یں', 'ein']
        ];
        for (let i = 0; i < suffixes.length; i++) {
            const [s, rs] = suffixes[i];
            if (w.endsWith(s) && w.length > s.length + 1) {
                const stem = w.slice(0, -s.length);
                if (LEX[stem]) {
                    const stemVal = LEX[stem];
                    if ((s === 'وں' || s === 'یں') && /i$/i.test(stemVal)) {
                        return stemVal + 'y' + rs;
                    }
                    const base = stemVal.replace(/[ae]$/, '');
                    return base + rs;
                }
            }
        }

        const chars = Array.from(w);
        const tokens = [];
        let i = 0;
        const isUrduVowel = (c) => c === 'ا' || c === 'آ' || c === 'أ' || c === 'إ' || c === 'و' || c === 'ؤ' || c === 'ی' || c === 'ي' || c === 'ے' || c === 'ئ' || c === 'ء';

        while (i < chars.length) {
            const ch = chars[i];
            const nextCh = i + 1 < chars.length ? chars[i + 1] : '';
            const next2Ch = i + 2 < chars.length ? chars[i + 2] : '';
            const prevTok = tokens.length ? tokens[tokens.length - 1] : null;
            const pair = nextCh ? ch + nextCh : '';

            // Persian khw- (خواب، درخواست، خواہش)
            if (ch === 'خ' && nextCh === 'و' && (next2Ch === 'ا' || next2Ch === 'ی' || next2Ch === 'ے')) {
                tokens.push({ t: 'C', v: 'khw', raw: 'خو' });
                i += 2;
                continue;
            }
            if (ASPIRATED[pair]) {
                tokens.push({ t: 'C', v: ASPIRATED[pair], raw: pair });
                i += 2;
                continue;
            }
            // Common Urdu hamzah-yeh verb/plural endings
            if (ch === 'ئ' && nextCh === 'ی' && next2Ch === 'ں') {
                tokens.push({ t: 'V', v: 'yein', raw: 'ئیں' });
                i += 3;
                continue;
            }
            if (ch === 'ئ' && nextCh === 'ے') {
                tokens.push({ t: 'V', v: (prevTok && prevTok.v === 'ee') ? 'ye' : 'ye', raw: 'ئے' });
                i += 2;
                continue;
            }
            if (ch === 'ئ' && nextCh === 'ی') {
                tokens.push({ t: 'V', v: 'yi', raw: 'ئی' });
                i += 2;
                continue;
            }
            if (ch === 'آ') {
                tokens.push({ t: 'V', v: 'aa', raw: ch });
            } else if (ch === 'ا' || ch === 'أ' || ch === 'إ') {
                if (i === 0) {
                    if (nextCh === 'و' && next2Ch) {
                        tokens.push({ t: 'V', v: 'au', raw: 'او' });
                        i += 2;
                        continue;
                    }
                    tokens.push({ t: 'V', v: 'a', raw: ch });
                } else if (i === chars.length - 1) {
                    tokens.push({ t: 'V', v: 'a', raw: ch });
                } else {
                    tokens.push({ t: 'V', v: 'aa', raw: ch });
                }
            } else if (ch === 'و' || ch === 'ؤ') {
                if (ch === 'ؤ' && nextCh === 'ں') {
                    tokens.push({ t: 'V', v: 'on', raw: 'ؤں' });
                    i += 2;
                    continue;
                }
                if (i === 0 || (prevTok && prevTok.t === 'V') || nextCh === 'ا' || nextCh === 'ی' || nextCh === 'ے') {
                    tokens.push({ t: 'C', v: 'w', raw: ch });
                } else if (i === chars.length - 1) {
                    tokens.push({ t: 'V', v: 'o', raw: ch });
                } else if (nextCh === 'ں' && i + 1 === chars.length - 1) {
                    tokens.push({ t: 'V', v: 'o', raw: ch });
                } else {
                    tokens.push({ t: 'V', v: 'oo', raw: ch });
                }
            } else if (ch === 'ی' || ch === 'ي') {
                if (i === 0 || (prevTok && prevTok.t === 'V' && isUrduVowel(nextCh)) || (prevTok && prevTok.t === 'V' && nextCh === 'ں')) {
                    tokens.push({ t: 'C', v: 'y', raw: ch });
                } else if (nextCh === 'ا' || nextCh === 'و' || nextCh === 'ے') {
                    tokens.push({ t: 'V', v: 'i', raw: ch });
                    tokens.push({ t: 'C', v: 'y', raw: '' });
                } else if (i === chars.length - 1) {
                    tokens.push({ t: 'V', v: 'i', raw: ch });
                } else if (nextCh === 'ں' && i + 1 === chars.length - 1) {
                    tokens.push({ t: 'V', v: 'ei', raw: ch });
                } else {
                    tokens.push({ t: 'V', v: 'ee', raw: ch });
                }
            } else if (ch === 'ے') {
                tokens.push({ t: 'V', v: 'e', raw: ch });
            } else if (ch === 'ئ' || ch === 'ء') {
                tokens.push({ t: 'V', v: 'i', raw: ch });
            } else if (ch === 'ع') {
                tokens.push({ t: 'V', v: 'a', raw: ch });
            } else if (ch === 'ہ' && i === chars.length - 1 && chars.length > 2) {
                tokens.push({ t: 'V', v: 'a', raw: ch });
            } else if (CONS_MAP[ch]) {
                tokens.push({ t: 'C', v: CONS_MAP[ch], raw: ch });
            }
            i++;
        }

        // Insert natural Urdu inherent 'a' using syllable-coda awareness
        let out = '';
        let prevHadVowel = false;
        for (let k = 0; k < tokens.length; k++) {
            const cur = tokens[k];
            const nxt = k + 1 < tokens.length ? tokens[k + 1] : null;
            const nxt2 = k + 2 < tokens.length ? tokens[k + 2] : null;
            out += cur.v;
            if (cur.t === 'V') {
                prevHadVowel = true;
                continue;
            }
            if (cur.t === 'C' && nxt && nxt.t === 'C') {
                const isFinalCluster = (k + 1 === tokens.length - 1) && prevHadVowel && CODA_CONS.test(cur.v);
                const isMedialCoda = prevHadVowel && nxt2 && nxt2.t === 'V' && CODA_CONS.test(cur.v) && cur.v !== nxt.v;
                if (!isFinalCluster && !isMedialCoda) {
                    out += 'a';
                    prevHadVowel = true;
                } else {
                    prevHadVowel = false;
                }
            } else {
                prevHadVowel = false;
            }
        }
        return out
            .replace(/aaa+/g, 'aa')
            .replace(/eee+/g, 'ee')
            .replace(/ooo+/g, 'oo')
            .replace(/iii+/g, 'i')
            .replace(/uuu+/g, 'u')
            .replace(/eeoo/g, 'ew')
            .replace(/uuoo/g, 'uw')
            .replace(/aaie/g, 'aye')
            .replace(/ooie/g, 'oye')
            .replace(/eeie/g, 'iye')
            .replace(/eeye/g, 'iye')
            .replace(/aaye/g, 'aye')
            .replace(/ooa/g, 'uwa')
            .replace(/eea/g, 'iya')
            .replace(/aaii/g, 'aai')
            .replace(/ieen/g, 'iyein')
            .replace(/aaeek/g, 'ayak')
            .replace(/aaeet/g, 'ayat')
            .replace(/aaoon/g, 'aoon');
    }

    // Light verb predicates where following 'کیا' means "did/made" (kiya), never "what" (kya)
    const KIYA_PREDICATES = new Set([
        'paida', 'naazil', 'ata', 'ikhtiyar', 'waada', 'wada', 'inkaar', 'zulm', 'muqarrar',
        'halaak', 'ikhtilaaf', 'irtikaab', 'zinda', 'qatl', 'kharch', 'zikr', 'gumraah', 'pesh',
        'jihaad', 'bayaan', 'faisla', 'amal', 'iqraar', 'zibah', 'barbaad', 'jama', 'maaf',
        'qubool', 'qabool', 'tabdeel', 'haraam', 'halaal', 'farz', 'waajib', 'mana', 'khatm',
        'shuru', 'iraada', 'gumaan', 'sawaal', 'sawalaat', 'i\'laan', 'ehsaan', 'sajdah', 'sajde',
        'mazaaq', 'fasaad', 'shirk', 'kufr', 'sabr', 'shukr', 'in\'aam', 'hukm', 'adaa', 'daakhil',
        'haasil', 'zaahir', 'saabit', 'bura', 'achha', 'nek', 'tabaah', 'ahd', 'muntakhab',
        'musallat', 'mahfooz', 'mubtala', 'kharaab', 'band', 'aabaad', 'talaash', 'takhleeq',
        'taakeed', 'taqseem', 'tasleem', 'tazkira', 'takabbur', 'tawakkul', 'tasawwur',
        'mutaalba', 'muqaabla', 'mashwara', 'mu\'amla', 'mehsoos', 'ma\'loom', 'muhayya',
        'dafa', 'da\'wa', 'radd', 'rujoo', 'rawaana', 'zyaadti', 'safar', 'sulook', 'shumaar',
        'gharq', 'fatah', 'faida', 'qaaim', 'qasd', 'nikaah', 'nuqsaan', 'waazeh', 'wasiyyat',
        'yaad', 'yaqeen', 'halka', 'khada', 'bada', 'poora', 'tayyar', 'jaari', 'juda', 'khaalis',
        'door', 'zaleel', 'raast', 'roshan', 'sakht', 'seedha', 'saaf', 'zaaya', 'aam', 'qareeb',
        'kam', 'mazboot', 'mukammal', 'narm', 'naseeb', 'nafa', 'aasaan', 'aazaad', 'alag',
        'paak', 'pasand', 'tang', 'khush', 'durust', 'ruswa', 'shaamil', 'ghaalib', 'qaid',
        'laazim', 'majboor', 'mehroom', 'mustahiq', 'mushkil', 'munaasib', 'naamraad', 'naaraaz',
        'izaafa', 'khabardaar', 'bharosa', 'ghaur', 'bartaao', 'hisaab', 'intizaam', 'kaam',
        'khair', 'gunaah', 'taubah', 'istighfaar', 'dua', 'da\'wat', 'hijrat', 'tableegh',
        'tilaawat', 'ibaadat', 'itaa\'at', 'nafarmani', 'sarkashi', 'pairwi', 'madad', 'hifaazat',
        'sifaarish', 'khiyaanat', 'amaanat', 'bohtaan', 'faryaad', 'la\'nat', 'bai\'at', 'sulah',
        'koshish', 'shikaar', 'chori', 'qarz', 'warzi', 'khilaaf-warzi', 'faarigh', 'tasdeeq',
        'tawajjoh', 'haya', 'parda', 'qabza', 'difa', 'sadaqah', 'zakaat', 'hajj', 'umrah',
        'qurbaani', 'tawaaf', 'roza', 'namaaz', 'hasad', 'bughz', 'keena', 'ghussa', 'raham',
        'karam', 'fazl', 'lutf', 'qadr', 'izzat', 'zillat', 'shafaqat', 'mohabbat', 'nafrat',
        'dushmani', 'dosti', 'behas', 'jhagda', 'ladaai', 'jang', 'intizaar', 'mansookh',
        'aazmaaish', 'imtihaan', 'insaaf', 'adl', 'dhoka', 'chaal', 'khauf', 'dar', 'umeed',
        'aaraam', 'sukoon', 'itminaan', 'shifa', 'ta\'ajjub', 'afsos', 'hasrat', 'ghuroor',
        'ghamand', 'malaamat', 'tanbeeh', 'naseehat', 'hidayat', 'rahnumaai', 'shahaadat',
        'gawaahi', 'qasam', 'mu\'aahida', 'raaye', 'khayaal', 'fikr', 'tasbeeh', 'hamd',
        'salaam', 'darkhwast', 'sauda', 'sadma', 'jaldi', 'baat', 'buland', 'kami', 'tamanna',
        'shak', 'ihaata', 'muqaddar', 'makhsoos', 'muta\'ayyan', 'tai', 'qaraar', 'darj',
        'hawaale', 'supurd', 'qurbaan', 'himaayat', 'taayeed', 'tasalli', 'faraaham', 'talaaq',
        'weeraan', 'bandish', 'tahreef', 'inhiraaf', 'tafreeq', 'hujjat', 'be-ta\'alluqi',
        'tajaawuz', 'paabandi', 'aisa', 'waisa', 'kuch', 'nahin', 'na', 'mat', 'zaroor',
        'bilkul', 'ba-qaidagi', 'khul', 'khullam', 'saaf', 'poori', 'mukhtas', 'mustasna',
        'qaim', 'barpa', 'be-hayaai', 'naa-shukri', 'naa-insaafi', 'be-adabi', 'bad-gumaani',
        'baaz-purs', 'muhaasira', 'istiqbaal', 'khidmat', 'bandagi', 'parastish', 'aaghaaz',
        'khata', 'qusoor', 'jurm', 'fitnah', 'fitna', 'baghaawat', 'tughyaani', 'ghalat',
        'theek', 'saheeh', 'behtar', 'badtar', 'dugna', 'zyada', 'baraabar', 'mukhtalif',
        'bila-shubah', 'shuru', 'aashkaara', 'posheeda', 'mu\'ayyan', 'mahdood', 'jald',
        'hargiz', 'kabhi', 'pehle', 'dobaara', 'sath', 'saath', 'bhi', 'hi', 'taraf',
        'muzaahira', 'milaap', 'ada', 'multawi', 'sawaar', 'haazir', 'parhez', 'ikattha', 'izhaar'
    ]);

    const INTERROGATIVE_FOLLOW_VERBS = /^(kaha|kehte|kehta|kehti|kahoge|kahein|bheja|diya|liya|dekha|suna|padha|khaya|piya|chhoda|rakha|paaya|khoya|kamaya|maanga|likha|socha|samjha|chaha|banaya|uthaya|bataya|sikhaya|dikhaya|pukaara|kiya|kya|hua|hoga|hogi|ho|gaya|aaya|mila|likha|farmaya)$/i;

    function disambiguateKyaKiya(text) {
        // 1. Handle explicit "kya kya" phrases first
        let s = text
            .replace(/\b(saath|unhon\s+ne|tum\s+ne|us\s+ne|hum\s+ne|mein\s+ne)\s+kya\s+kya\b/gi, '$1 kya kiya')
            .replace(/\bkya\s+kya\s+(karte|karo|kiya)\b/gi, 'kya kiya $1');

        // 2. Token-level contextual disambiguation for all remaining standalone 'kya'
        const parts = s.split(/(\s+)/);
        const wordIndices = [];
        for (let i = 0; i < parts.length; i++) {
            if (parts[i] && !/^\s+$/.test(parts[i])) wordIndices.push(i);
        }

        for (let w = 0; w < wordIndices.length; w++) {
            const idx = wordIndices[w];
            const raw = parts[idx];
            const m = raw.match(/^([^A-Za-z']*)([Kk]ya)([^A-Za-z']*)$/);
            if (!m) continue;
            const leadPunc = m[1];
            const word = m[2];
            const trailPunc = m[3];

            const prevRaw = w > 0 ? parts[wordIndices[w - 1]] : '';
            const prev2Raw = w > 1 ? parts[wordIndices[w - 2]] : '';
            const nextRaw = w + 1 < wordIndices.length ? parts[wordIndices[w + 1]] : '';
            const prevWord = prevRaw.replace(/[^A-Za-z'-]/g, '').toLowerCase();
            const prev2Word = prev2Raw.replace(/[^A-Za-z'-]/g, '').toLowerCase();
            const nextWord = nextRaw.replace(/[^A-Za-z'-]/g, '').toLowerCase();
            const prevEndsClause = !prevRaw || /[.?!:;,(]$/.test(prevRaw) || leadPunc.includes('(');

            if (prevEndsClause) continue; // sentence/clause-initial 'kya' is always interrogative

            let isKiya = false;

            // Passive & habitual verbal auxiliaries: "kiya gaya/jaye/jaata/jaa raha/karo"
            if (/^(gaya|jaye|jaaye|jaata|jata|karo|karna)$/.test(nextWord)) {
                isKiya = true;
            } else if (nextWord === 'jaa' || nextWord === 'ja') {
                const next2Raw = w + 2 < wordIndices.length ? parts[wordIndices[w + 2]] : '';
                if (/^rah/i.test(next2Raw)) isKiya = true;
            } else if (nextWord === 'karte') {
                // "kya karte" = "what do [they] do" after "mein/ya/tum/woh/hum/aap", else "kiya karte"
                if (prevWord && !/^(mein|ya|tum|woh|hum|aap|yeh|log|ke|toh|aur|phir|ab|bhala|aakhir)$/.test(prevWord)) {
                    isKiya = true;
                }
            } else if (nextWord === 'hua' || nextWord === 'huye' || nextWord === 'hui') {
                // "tujhe/tumhein/use/unhein kya hua" = "what happened"; else "se/ka/pred kiya hua"
                if (!/^(tujhe|tumhein|use|unhein|hamein|mujhe|ko|kya)$/.test(prevWord)) {
                    isKiya = true;
                }
            }

            // Light-verb predicate immediately before 'kya' (e.g. paida kiya, naazil kiya, ikhtiyar kiya, nahin kiya)
            if (!isKiya && KIYA_PREDICATES.has(prevWord)) {
                // Guard against "bhi/hi/saath/taraf kya + interrogative subject/verb"
                if ((prevWord === 'bhi' || prevWord === 'hi' || prevWord === 'saath' || prevWord === 'taraf' || prevWord === 'kuch' || prevWord === 'aisa' || prevWord === 'waisa' || prevWord === 'pehle' || prevWord === 'phir' || prevWord === 'dobaara' || prevWord === 'kabhi' || prevWord === 'zaroor' || prevWord === 'bilkul' || prevWord === 'hargiz')) {
                    // Only kiya if followed by auxiliary/clause-end OR preceded by 'ne' or another predicate
                    if (/^(hai|hain|tha|the|thi|hoga|hogi|ho|hota|gaya|jaye|jaata|jata|karo|karte|hua|huye|hui|toh|aur|phir|balke|lekin|magar|taake|ke|)$/.test(nextWord) || /[.,;)]/.test(trailPunc)) {
                        if (prevWord !== 'kuch' || prev2Word === 'jo' || prev2Word === 'sab' || prev2Word === 'ne' || prev2Word === 'woh' || /^(tha|the|thi|hai|hain|hoga|ho)$/.test(nextWord)) {
                            isKiya = true;
                        }
                    }
                } else {
                    isKiya = true;
                }
            }

            // Ergative 'ne' + 'kya' (e.g. "us ne kiya", "Allah ne kiya hai") unless followed by another main verb ("aap ne kya kaha")
            if (!isKiya && prevWord === 'ne') {
                if (!nextWord || !INTERROGATIVE_FOLLOW_VERBS.test(nextWord) || /^(hai|hain|tha|the|thi|hoga|hogi|ho|hota|toh|aur|phir|balke|lekin|magar|ke|taake)$/.test(nextWord) || /[.,;)]/.test(trailPunc)) {
                    // Check if followed by interrogative noun ("ne kya baat/cheez/faisla/gunah/kasoor")
                    if (!/^(baat|cheez|gunah|gunaah|qusoor|matlab|faisla|jawab|jawaab|kaam|amal|zulm|sawaal|faida|nuqsaan|farq|harj|uzr|saboot|daleel|haq|khabar|pata|ma'loom|parwaah|zaroorat|haalat|anjaam|badla|saza|ajar|ajr|sawaab|nateeja|hukm|cheezein|baatein|kuch|kaha|farmaya|diya|liya|bheja|dekha|suna|likha|khaya|banaya|paaya|maanga|rakha|chhoda|socha|samjha|chaha|bataaya|bataya|dikhaya|sikhaya|uthaya|pukaara|kya)$/.test(nextWord)) {
                        isKiya = true;
                    }
                }
            }

            // "liye / par + kya + tha/hai/gaya/jaye" in relative/declarative clauses (e.g. "waalida par kiya tha", "us liye kiya tha")
            if (!isKiya && (prevWord === 'liye' || prevWord === 'par') && /^(tha|the|thi|hai|hain|gaya|jaye|jaata|jata|hoga|ho)$/.test(nextWord)) {
                if (!/\?/.test(nextRaw) && !/^(kis|kya|kyun|kahan|kaun)$/i.test(prev2Word)) {
                    isKiya = true;
                }
            }

            // "nahin / na / mat" + 'kya' (e.g. "amal nahin kiya tha", "kuch na kiya")
            if (!isKiya && (prevWord === 'nahin' || prevWord === 'na' || prevWord === 'mat') && !/[,?!]/.test(prevRaw)) {
                isKiya = true;
            }

            if (isKiya) {
                parts[idx] = leadPunc + (word[0] === 'K' ? 'Kiya' : 'kiya') + trailPunc;
            }
        }
        return parts.join('');
    }

    function transliterateUrdu(text) {
        if (!text) return '';
        let s = String(text);

        // 1. Pre-normalize Durood Sharif, sacred ligatures, source-text typos & multi-word Islamic phrases
        s = s.replace(/صلی\s+اللہ\s+علیہ\s+و\s*آلہ\s+وسلم/g, 'Sallallahu Alaihi wa Sallam')
             .replace(/صلی\s+اللہ\s+علیہ\s+وسلم/g, 'Sallallahu Alaihi wa Sallam')
             .replace(/کہا\s+صلی\s+وطن/g, 'کہ اصلی وطن')
             .replace(/۔\s*ف(?=\s*$)/g, '۔')
             .replace(/معا\s+ف(?=\s|[،۔?!)]|$)/g, 'معاف')
             .replace(/آئند\s+ہ(?=\s|[،۔?!)]|$)/g, 'آئندہ')
             .replace(/(^|[\s(])د\s+یا(?=\s)/g, '$1دیا')
             .replace(/(^|[\s(])س\s+وا(?=\s)/g, '$1سوا')
             .replace(/(^|[\s(])ط\s+ور(?=\s)/g, '$1طور')
             .replace(/(^|[\s(])لو\s+ط(?=[\s،۔?!)]|$)/g, '$1لوط')
             .replace(/تھوڑ\s+ا(?=\s)/g, 'تھوڑا')
             .replace(/(^|[\s(])ر\s+وز(?=\s)/g, '$1روز')
             .replace(/(^|[\s(])د\s+ل(?=\s)/g, '$1دل')
             .replace(/(^|[\s(])و\s+ادی(?=\s)/g, '$1وادی')
             .replace(/وپرا\s+پورا/g, 'پورا پورا')
             .replace(/\(\s*[\u064B-\u065F]+\s*\)/g, '')
             .replace(/ﷺ/g, 'Sallallahu Alaihi wa Sallam')
             .replace(/ؑ/g, '(AS)')
             .replace(/ؓ/g, '(RA)')
             .replace(/ؒ/g, '(RH)')
             .replace(/بیت\s+اللہ/g, 'Baitullah')
             .replace(/من\s+و\s*سلویٰ?/g, 'mann-o-salwa')
             .replace(/روح\s+القدس/g, 'Rooh-ul-Qudus')
             .replace(/نبی\s+آخر\s+الزما[ںن]/g, 'Nabi Aakhir-uz-Zamaan')
             .replace(/خاتم\s+النبیین/g, 'Khaatam-un-Nabiyyeen')
             .replace(/مسجد\s+حرام/g, 'Masjid-ul-Haraam')
             .replace(/بنی\s+اسرائیل/g, 'Bani Israel')
             .replace(/رسول\s+اللہ/g, 'Rasoolullah')
             .replace(/رب\s+العالمین/g, 'Rabb-ul-Aalameen')
             .replace(/اہل\s+کتاب/g, 'Ahl-e-Kitaab')
             .replace(/یوم\s+آخرت/g, 'yaum-e-aakhirat')
             .replace(/روز\s+جزاء?/g, 'roz-e-jaza')
             .replace(/روز\s+قیامت/g, 'roz-e-Qiyamat')
             .replace(/روز\s+حساب/g, 'roz-e-hisaab')
             .replace(/کوہ\s+طور/g, 'Koh-e-Toor')
             .replace(/مقام\s+ابراہیم/g, 'Maqaam-e-Ibrahim')
             .replace(/راہ\s+راست/g, 'raah-e-raast')
             .replace(/طرز\s+عمل/g, 'tarz-e-amal')
             .replace(/صورت\s+حال/g, 'soorat-e-haal')
             .replace(/نقش\s+قدم/g, 'naqsh-e-qadam')
             .replace(/حسن\s+سلوک/g, 'husn-e-sulook')
             .replace(/پس\s+پشت/g, 'pas-e-pusht')
             .replace(/پے\s+در\s*پے/g, 'pai-dar-pai')
             .replace(/سر\s+تسلیم\s+خم/g, 'sar-e-tasleem kham')
             .replace(/بذات\s+خود/g, 'ba-zaat-e-khud')
             .replace(/براہ\s+راست/g, 'baraah-e-raast')
             .replace(/باز\s+پرس/g, 'baaz-purs')
             .replace(/گڈ\s+مڈ/g, 'gad-mad')
             .replace(/خلاف\s+ورزی/g, 'khilaaf-warzi')
             .replace(/جان\s+بوجھ/g, 'jaan boojh')
             .replace(/جانتے\s+بوجھتے/g, 'jaante boojhte')
             .replace(/یارومددگار/g, 'yaar-o-madadgaar')
             .replace(/ان\s+پڑھ/g, 'anpadh')
             .replace(/باوجودیکہ/g, 'baawajood ye ke')
             .replace(/بالضرور/g, 'biz-zaroor')
             .replace(/بالآخر|بالآخر/g, 'bil-aakhir')
             .replace(/مشرق\s+و\s+مغرب/g, 'mashriq-o-maghrib')
             .replace(/یہود\s+و\s+نصاریٰ?/g, 'Yahood-o-Nasaara')
             .replace(/علیہ\s+السلام/g, 'Alaihis-Salaam')
             .replace(/علیہم\s+السلام/g, 'Alaihimus-Salaam')
             .replace(/رضی\s+اللہ\s+عنہم/g, 'RaziAllahu Anhum')
             .replace(/رضی\s+اللہ\s+عنہا/g, 'RaziAllahu Anha')
             .replace(/رضی\s+اللہ\s+عنہ/g, 'RaziAllahu Anhu')
             .replace(/اللہ\s+تعالیٰ?/g, "Allah Ta'ala")
             .replace(/سبحان\s+اللہ/g, 'SubhanAllah')
             .replace(/ان\s+شاء\s+اللہ/g, 'InshaAllah')
             .replace(/ما\s+شاء\s+اللہ/g, 'MashaAllah')
             .replace(/لا\s+الہ\s+الا\s+اللہ/g, 'La ilaha illAllah')
             .replace(/اعوذ\s+باللہ/g, "A'uzu billah")
             .replace(/استغفر\s+اللہ/g, 'Astaghfirullah')
             .replace(/مادر\s+زاد/g, 'maadar-zaad')
             .replace(/سچ\s+مچ/g, 'sach much')
             .replace(/۔/g, '.')
             .replace(/،/g, ',')
             .replace(/؟/g, '?')
             .replace(/؛/g, ';')
             .replace(/‘|’/g, "'")
             .replace(/“|”/g, '"');

        // 2. Translate Urdu word runs while preserving punctuation/parentheses/digits & vocalized مُردوں
        const out = s.replace(/[\u0620-\u065F\u0670-\u06D3\u06D5\uFB50-\uFDFF\uFE70-\uFEFF]+/g, function (tok) {
            if (/^م\u064Fردوں$/.test(tok)) return 'murdon';
            if (LEX[tok]) return LEX[tok];
            const norm = normalizeUrduWord(tok);
            if (LEX[norm]) return LEX[norm];
            // Handle Izafat (kasrah-e-izafat at end of word like نظرِ -> nazar-e)
            if (tok.endsWith('\u0650')) {
                const base = normalizeUrduWord(tok.slice(0, -1));
                const r = LEX[base] || translitFallback(base);
                return r + '-e';
            }
            return translitFallback(tok);
        });

        // 3. Natural contextual Urdu phrasing refinements
        let cleaned = out
            .replace(/\btoh\s+(ne|har|hi|paak|mera|hamara|bada|khud|apne|apni)\b/gi, 'tu $1')
            // Context-accurate مُردوں ("the dead" -> murdon) vs مَردوں ("men" -> mardon)
            .replace(/\bmardon(?=\s+(?:ko\s+(?:bhi\s+|phir\s+se\s+|kaise\s+|\([^)]*\)\s*)?zinda|ko\s+\(zinda\)|ka\s+ta'alluq[^.?!]{0,40}qabron\s+se|ko\s+apni\s+baat\s+nahin\s+suna\s+sakte|se\s+baat\s+kar))/gi, 'murdon')
            .replace(/\b(zindon\s+ko\s+bhi\s+aur)\s+mardon\b/gi, '$1 murdon');

        // 4. Context-accurate 'کیا' (kiya = did vs kya = what)
        cleaned = disambiguateKyaKiya(cleaned);

        // 5. Punctuation & spacing normalization (NO mid-sentence parenthesis capitalization!)
        cleaned = cleaned
            .replace(/,\s*\./g, '.')
            .replace(/([?!])\s*\./g, '$1')
            .replace(/\.\s*\./g, '.')
            .replace(/\s+([.,?;:!])/g, '$1')
            .replace(/\(\s+/g, '(')
            .replace(/\s+\)/g, ')')
            .replace(/\s{2,}/g, ' ')
            .trim();

        if (cleaned) {
            cleaned = cleaned.replace(/(^|[.?!]\s+)(["'(\s]*)([a-z])/g, function (_, p, open, ch) {
                return p + open + ch.toUpperCase();
            });
        }
        return cleaned;
    }

    const _verseCache = new Map();
    function getCachedTranslit(urdu) {
        if (!urdu) return '';
        let res = _verseCache.get(urdu);
        if (res !== undefined) return res;
        res = transliterateUrdu(urdu);
        if (_verseCache.size > 7000) _verseCache.clear();
        _verseCache.set(urdu, res);
        return res;
    }

    function getQuranVerseRomanUrdu(surahId, ayahNum, fallbackUrdu) {
        if (fallbackUrdu) return getCachedTranslit(fallbackUrdu);
        const s = Number(surahId);
        const a = Number(ayahNum);
        if (s >= 1 && s <= 114 && a >= 1 && root && root.ROMAN_URDU_USMANI) {
            const arr = root.ROMAN_URDU_USMANI[s] || root.ROMAN_URDU_USMANI[String(s)];
            if (Array.isArray(arr) && arr[a - 1]) return arr[a - 1];
        }
        return '';
    }

    const RomanUrduEngine = {
        VERSION: '2.0.0',
        SCHOLAR: 'Mufti Taqi Usmani (Aasan Tarjuma-e-Quran)',
        transliterate: transliterateUrdu,
        getVerse: getQuranVerseRomanUrdu,
        getAyahRomanUrdu: getQuranVerseRomanUrdu
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = RomanUrduEngine;
    }
    if (root) {
        root.RomanUrduEngine = RomanUrduEngine;
    }
})(typeof window !== 'undefined' ? window : globalThis);
