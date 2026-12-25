/* Al-Ehsan Complete 80-Qari EveryAyah Catalog & Dual Arabic+Urdu Translation Streams */
(function (global) {
  'use strict';

  var GROUPS = Object.freeze([
    {
      group: 'Word-By-Word & Featured Reciters',
      items: [
        { id: 'Alafasy_128kbps', name: 'Mishary Rashid Alafasy (128kbps)', wbw: true },
        { id: 'Abdul_Basit_Murattal_192kbps', name: 'Abdul Basit Abdus Samad - Murattal (192kbps)', wbw: true },
        { id: 'Abdul_Basit_Mujawwad_128kbps', name: 'Abdul Basit Abdus Samad - Mujawwad (128kbps)', wbw: true },
        { id: 'Husary_128kbps', name: 'Mahmoud Khalil Al-Husary - Murattal (128kbps)', wbw: true },
        { id: 'Saood_ash-Shuraym_128kbps', name: 'Saood Ash-Shuraym (128kbps)', wbw: true },
        { id: 'Hani_Rifai_192kbps', name: 'Hani Ar-Rifai (192kbps)', wbw: true }
      ]
    },
    {
      group: 'Popular & Haramain Reciters',
      items: [
        { id: 'Alafasy_64kbps', name: 'Mishary Rashid Alafasy (64kbps)', wbw: false },
        { id: 'Abdurrahmaan_As-Sudais_192kbps', name: 'Abdurrahmaan As-Sudais (192kbps)', wbw: false },
        { id: 'Abdurrahmaan_As-Sudais_64kbps', name: 'Abdurrahmaan As-Sudais (64kbps)', wbw: false },
        { id: 'Saood_ash-Shuraym_64kbps', name: 'Saood Ash-Shuraym (64kbps)', wbw: false },
        { id: 'MaherAlMuaiqly128kbps', name: 'Maher Al-Muaiqly (128kbps)', wbw: false },
        { id: 'Maher_AlMuaiqly_64kbps', name: 'Maher Al-Muaiqly (64kbps)', wbw: false },
        { id: 'Ghamadi_40kbps', name: 'Saad Al-Ghamdi (40kbps)', wbw: false },
        { id: 'Yasser_Ad-Dussary_128kbps', name: 'Yasser Ad-Dussary (128kbps)', wbw: false },
        { id: 'Nasser_Alqatami_128kbps', name: 'Nasser Al-Qatami (128kbps)', wbw: false },
        { id: 'Abu_Bakr_Ash-Shaatree_128kbps', name: 'Abu Bakr Ash-Shaatree (128kbps)', wbw: false },
        { id: 'Abu_Bakr_Ash-Shaatree_64kbps', name: 'Abu Bakr Ash-Shaatree (64kbps)', wbw: false },
        { id: 'ahmed_ibn_ali_al_ajamy_128kbps', name: 'Ahmed ibn Ali Al-Ajamy (128kbps)', wbw: false },
        { id: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', name: 'Ahmed ibn Ali Al-Ajamy - KetabAllah (128kbps)', wbw: false },
        { id: 'Ahmed_ibn_Ali_al-Ajamy_64kbps_QuranExplorer.Com', name: 'Ahmed ibn Ali Al-Ajamy (64kbps)', wbw: false },
        { id: 'Hudhaify_128kbps', name: 'Ali Al-Hudhaify (128kbps)', wbw: false },
        { id: 'Hudhaify_64kbps', name: 'Ali Al-Hudhaify (64kbps)', wbw: false },
        { id: 'Hudhaify_32kbps', name: 'Ali Al-Hudhaify (32kbps)', wbw: false },
        { id: 'Muhammad_Ayyoub_128kbps', name: 'Muhammad Ayyoub (128kbps)', wbw: false },
        { id: 'Muhammad_Ayyoub_64kbps', name: 'Muhammad Ayyoub (64kbps)', wbw: false },
        { id: 'Muhammad_Ayyoub_32kbps', name: 'Muhammad Ayyoub (32kbps)', wbw: false },
        { id: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', name: 'Abdullah Awad Al-Juhaynee (128kbps)', wbw: false },
        { id: 'Salah_Al_Budair_128kbps', name: 'Salah Al-Budair (128kbps)', wbw: false },
        { id: 'Muhsin_Al_Qasim_192kbps', name: 'Abdul Muhsin Al-Qasim (192kbps)', wbw: false },
        { id: 'Ali_Jaber_64kbps', name: 'Ali Jaber (64kbps)', wbw: false }
      ]
    },
    {
      group: 'Classic Masters',
      items: [
        { id: 'Husary_64kbps', name: 'Mahmoud Khalil Al-Husary - Murattal (64kbps)', wbw: false },
        { id: 'Husary_128kbps_Mujawwad', name: 'Mahmoud Khalil Al-Husary - Mujawwad (128kbps)', wbw: false },
        { id: 'Husary_Mujawwad_64kbps', name: 'Mahmoud Khalil Al-Husary - Mujawwad (64kbps)', wbw: false },
        { id: 'Husary_Muallim_128kbps', name: 'Mahmoud Khalil Al-Husary - Muallim (128kbps)', wbw: false },
        { id: 'Abdul_Basit_Murattal_64kbps', name: 'Abdul Basit Abdus Samad - Murattal (64kbps)', wbw: false },
        { id: 'AbdulSamad_64kbps_QuranExplorer.Com', name: 'Abdul Basit Abdus Samad - QuranExplorer (64kbps)', wbw: false },
        { id: 'Minshawy_Murattal_128kbps', name: 'Mohamed Siddiq Al-Minshawi - Murattal (128kbps)', wbw: false },
        { id: 'Menshawi_32kbps', name: 'Mohamed Siddiq Al-Minshawi - Murattal (32kbps)', wbw: false },
        { id: 'Menshawi_16kbps', name: 'Mohamed Siddiq Al-Minshawi - Murattal (16kbps)', wbw: false },
        { id: 'Minshawy_Mujawwad_192kbps', name: 'Mohamed Siddiq Al-Minshawi - Mujawwad (192kbps)', wbw: false },
        { id: 'Minshawy_Mujawwad_64kbps', name: 'Mohamed Siddiq Al-Minshawi - Mujawwad (64kbps)', wbw: false },
        { id: 'Minshawy_Teacher_128kbps', name: 'Mohamed Siddiq Al-Minshawi - Teacher (128kbps)', wbw: false },
        { id: 'Muhammad_Jibreel_128kbps', name: 'Muhammad Jibreel (128kbps)', wbw: false },
        { id: 'Muhammad_Jibreel_64kbps', name: 'Muhammad Jibreel (64kbps)', wbw: false },
        { id: 'Mohammad_al_Tablaway_128kbps', name: 'Mohammad Al-Tablaway (128kbps)', wbw: false },
        { id: 'Mohammad_al_Tablaway_64kbps', name: 'Mohammad Al-Tablaway (64kbps)', wbw: false },
        { id: 'Mustafa_Ismail_48kbps', name: 'Mustafa Ismail (48kbps)', wbw: false },
        { id: 'mahmoud_ali_al_banna_32kbps', name: 'Mahmoud Ali Al-Banna (32kbps)', wbw: false },
        { id: 'Ahmed_Neana_128kbps', name: 'Ahmed Nuaina (128kbps)', wbw: false }
      ]
    },
    {
      group: 'More Renowned Qaris',
      items: [
        { id: 'Abdullah_Basfar_192kbps', name: 'Abdullah Basfar (192kbps)', wbw: false },
        { id: 'Abdullah_Basfar_64kbps', name: 'Abdullah Basfar (64kbps)', wbw: false },
        { id: 'Abdullah_Basfar_32kbps', name: 'Abdullah Basfar (32kbps)', wbw: false },
        { id: 'Hani_Rifai_64kbps', name: 'Hani Ar-Rifai (64kbps)', wbw: false },
        { id: 'Nabil_Rifa3i_48kbps', name: 'Nabil Ar-Rifai (48kbps)', wbw: false },
        { id: 'Fares_Abbad_64kbps', name: 'Fares Abbad (64kbps)', wbw: false },
        { id: 'Salaah_AbdulRahman_Bukhatir_128kbps', name: 'Salah Bukhatir (128kbps)', wbw: false },
        { id: 'Abdullah_Matroud_128kbps', name: 'Abdullah Matroud (128kbps)', wbw: false },
        { id: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', name: 'Khalid Al-Qahtani (192kbps)', wbw: false },
        { id: 'khalefa_al_tunaiji_64kbps', name: 'Khalefa Al-Tunaiji (64kbps)', wbw: false },
        { id: 'Ayman_Sowaid_64kbps', name: 'Dr. Ayman Suwayd - Tajweed (64kbps)', wbw: false },
        { id: 'Ibrahim_Akhdar_32kbps', name: 'Ibrahim Al-Akhdar (32kbps)', wbw: false },
        { id: 'Muhammad_AbdulKareem_128kbps', name: 'Muhammad AbdulKareem (128kbps)', wbw: false },
        { id: 'Akram_AlAlaqimy_128kbps', name: 'Akram Al-Alaqimy (128kbps)', wbw: false },
        { id: 'Ali_Hajjaj_AlSuesy_128kbps', name: 'Ali Hajjaj Al-Suesy (128kbps)', wbw: false },
        { id: 'Sahl_Yassin_128kbps', name: 'Sahl Yassin (128kbps)', wbw: false },
        { id: 'Yaser_Salamah_128kbps', name: 'Yaser Salamah (128kbps)', wbw: false },
        { id: 'aziz_alili_128kbps', name: 'Aziz Alili (128kbps)', wbw: false },
        { id: 'Parhizgar_48kbps', name: 'Shahriar Parhizgar (48kbps)', wbw: false },
        { id: 'Karim_Mansoori_40kbps', name: 'Karim Mansoori (40kbps)', wbw: false }
      ]
    },
    {
      group: 'Warsh Recitations (Riwayat Warsh)',
      items: [
        { id: 'warsh/warsh_ibrahim_aldosary_128kbps', name: '(Warsh) Ibrahim Al-Dosary (128kbps)', wbw: false },
        { id: 'warsh/warsh_yassin_al_jazaery_64kbps', name: '(Warsh) Yassin Al-Jazaery (64kbps)', wbw: false },
        { id: 'warsh/warsh_Abdul_Basit_128kbps', name: '(Warsh) Abdul Basit (128kbps)', wbw: false }
      ]
    },
    {
      group: 'Audio Translations & Multi-Language',
      items: [
        { id: 'translations/urdu_shamshad_ali_khan_46kbps', name: '(Urdu) Shamshad Ali Khan Translation (46kbps)', wbw: false },
        { id: 'translations/urdu_farhat_hashmi', name: '(Urdu) Dr. Farhat Hashmi - Lafzi Tarjuma (32kbps)', wbw: false },
        { id: 'English/Sahih_Intnl_Ibrahim_Walk_192kbps', name: '(English) Sahih International - Ibrahim Walk (192kbps)', wbw: false },
        { id: 'MultiLanguage/Basfar_Walk_192kbps', name: '(Arabic + English) Basfar & Walk (192kbps)', wbw: false },
        { id: 'translations/besim_korkut_ajet_po_ajet', name: '(Bosnian) Besim Korkut Translation (128kbps)', wbw: false },
        { id: 'translations/Fooladvand_Hedayatfar_40Kbps', name: '(Persian) Fooladvand - Hedayatfar (40kbps)', wbw: false },
        { id: 'translations/Makarem_Kabiri_16Kbps', name: '(Persian) Makarem - Kabiri (16kbps)', wbw: false },
        { id: 'translations/azerbaijani/balayev', name: '(Azerbaijani) Balayev Translation (64kbps)', wbw: false }
      ]
    }
  ]);

  var FLAT = Object.freeze(
    GROUPS.reduce(function (acc, g) { return acc.concat(g.items); }, [])
  );
  var MAP = Object.freeze(
    FLAT.reduce(function (m, r) { m[r.id] = r.name; return m; }, {})
  );
  var URDU_VOICES = Object.freeze([
    { id: 'translations/urdu_shamshad_ali_khan_46kbps', name: 'Shamshad Ali Khan (Urdu Translation)', ur: 'شمشاد علی خان (اردو ترجمہ)' },
    { id: 'translations/urdu_farhat_hashmi', name: 'Dr. Farhat Hashmi (Lafzi Urdu)', ur: 'ڈاکٹر فرحت ہاشمی (لفظی ترجمہ)' }
  ]);

  global.EVERYAYAH_RECITER_GROUPS = GROUPS;
  global.EVERYAYAH_RECITERS = FLAT;
  global.EVERYAYAH_RECITER_MAP = MAP;
  global.AE_URDU_AUDIO_RECITERS = URDU_VOICES;
})(typeof window !== 'undefined' ? window : globalThis);
