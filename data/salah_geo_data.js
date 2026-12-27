/* ==========================================================================
   MYQURAN SALAH GEOGRAPHIC & AVIATION OFFLINE DATA ENGINE
   Exposes window.MQCities (~350 Global Cities + DST-Proof Intl TZ Engine)
   and window.MQAirports (246 International IATA Hubs + Jetstream Estimator)
   Zero dependencies, zero network calls, shared canonical IANA TZ table.
   ========================================================================== */
(function (global) {
  'use strict';

  // 1. Canonical IANA timezone table (append-only; shared by MQCities & MQAirports)
  const TZ = (
    'Asia/Karachi|Asia/Kolkata|Asia/Dhaka|Asia/Colombo|Asia/Kathmandu|Asia/Kabul|Indian/Maldives|' +
    'Asia/Riyadh|Asia/Dubai|Asia/Qatar|Asia/Kuwait|Asia/Bahrain|Asia/Muscat|Asia/Aden|Asia/Amman|' +
    'Asia/Baghdad|Asia/Damascus|Asia/Beirut|Asia/Jerusalem|Asia/Gaza|Asia/Tehran|Europe/Istanbul|Asia/Baku|' +
    'Asia/Tbilisi|Asia/Jakarta|Asia/Makassar|Asia/Jayapura|Asia/Kuala_Lumpur|Asia/Singapore|Asia/Brunei|' +
    'Asia/Bangkok|Asia/Ho_Chi_Minh|Asia/Manila|Asia/Yangon|Asia/Phnom_Penh|Asia/Tokyo|Asia/Seoul|' +
    'Asia/Shanghai|Asia/Hong_Kong|Asia/Taipei|Asia/Ulaanbaatar|Asia/Tashkent|Asia/Almaty|Asia/Bishkek|Asia/Dushanbe|' +
    'Asia/Ashgabat|Europe/London|Europe/Dublin|Europe/Lisbon|Europe/Paris|Europe/Berlin|Europe/Amsterdam|Europe/Brussels|' +
    'Europe/Madrid|Europe/Rome|Europe/Zurich|Europe/Vienna|Europe/Prague|Europe/Warsaw|Europe/Budapest|Europe/Stockholm|' +
    'Europe/Oslo|Europe/Copenhagen|Europe/Helsinki|Europe/Athens|Europe/Bucharest|Europe/Sofia|Europe/Sarajevo|Europe/Belgrade|' +
    'Europe/Zagreb|Europe/Tirane|Europe/Kyiv|Europe/Moscow|Atlantic/Reykjavik|America/New_York|America/Detroit|America/Chicago|' +
    'America/Denver|America/Phoenix|America/Los_Angeles|America/Anchorage|Pacific/Honolulu|America/Toronto|America/Vancouver|America/Edmonton|' +
    'America/Winnipeg|America/Halifax|America/St_Johns|America/Mexico_City|America/Cancun|America/Panama|America/Bogota|America/Lima|' +
    'America/Santiago|America/Argentina/Buenos_Aires|America/Sao_Paulo|America/Caracas|Africa/Cairo|Africa/Casablanca|Africa/Algiers|' +
    'Africa/Tunis|Africa/Tripoli|Africa/Khartoum|Africa/Lagos|Africa/Accra|Africa/Dakar|Africa/Abidjan|Africa/Nairobi|' +
    'Africa/Addis_Ababa|Africa/Mogadishu|Africa/Dar_es_Salaam|Africa/Kampala|Africa/Johannesburg|Indian/Mauritius|Australia/Sydney|Australia/Melbourne|' +
    'Australia/Brisbane|Australia/Perth|Australia/Adelaide|Australia/Hobart|Australia/Darwin|Pacific/Auckland|Pacific/Fiji'
  ).split('|');

  const TZ_LEG = {};
  (
    'Asia/Calcutta:1|Asia/Saigon:31|Europe/Kiev:71|Asia/Katmandu:4|Asia/Rangoon:33|Asia/Dacca:2|Asia/Chungking:37|Asia/Chongqing:37|' +
    'Asia/Macao:38|Asia/Macau:38|Asia/Ujung_Pandang:25|Asia/Tel_Aviv:18|Asia/Istanbul:21|Turkey:21|Asia/Ashkhabad:45|' +
    'Asia/Samarkand:41|Asia/Qyzylorda:42|Asia/Kuching:27|Asia/Pontianak:24|Asia/Hebron:19|Asia/Nicosia:64|Europe/Nicosia:64|' +
    'Europe/Belfast:46|GB:46|Eire:47|Europe/Luxembourg:52|Europe/Bratislava:57|Europe/Ljubljana:69|Europe/Skopje:68|Europe/Minsk:72|' +
    'US/Eastern:74|US/Central:76|US/Mountain:77|US/Arizona:78|US/Pacific:79|US/Alaska:80|US/Hawaii:81|US/Michigan:75|US/East-Indiana:74|' +
    'America/Indiana/Indianapolis:74|Canada/Eastern:82|Canada/Central:85|Canada/Mountain:84|Canada/Pacific:83|Canada/Atlantic:86|' +
    'Canada/Newfoundland:87|America/Montreal:82|America/Buenos_Aires:94|America/Monterrey:88|Australia/ACT:114|Australia/Canberra:114|' +
    'Australia/NSW:114|Australia/Victoria:115|Australia/Queensland:116|Australia/South:118|Australia/West:117|Australia/Tasmania:119|' +
    'Australia/North:120|NZ:121|Africa/Asmera:108|Africa/Timbuktu:106|Egypt:97|Iran:20|Singapore:28|Hongkong:38|Japan:35|ROK:36|PRC:37'
  ).split('|').forEach(function (e) { const i = e.indexOf(':'); TZ_LEG[e.slice(0, i)] = TZ[+e.slice(i + 1)]; });

  // 2. Country table: CC -> [CountryName, defaultMethodId, defaultAsrMadhab]
  const METHODS = 'Karachi,MWL,ISNA,UmmAlQura,Egyptian,Dubai,Qatar,Kuwait,Singapore,Malaysia,Indonesia,Turkey,Tehran,MoonsightingCommittee'.split(',');
  const CC = {};
  (
    'PK|Pakistan|0|h;IN|India|0|h;BD|Bangladesh|0|h;AF|Afghanistan|0|h;NP|Nepal|0|h;LK|Sri Lanka|0|h;MV|Maldives|0|h;BT|Bhutan|0|h;' +
    'SA|Saudi Arabia|3|s;YE|Yemen|3|s;OM|Oman|3|s;BH|Bahrain|3|s;AE|United Arab Emirates|5|s;QA|Qatar|6|s;KW|Kuwait|7|s;' +
    'TR|Turkey|11|s;IR|Iran|12|s;SG|Singapore|8|s;MY|Malaysia|9|s;BN|Brunei|9|s;ID|Indonesia|10|s;' +
    'EG|Egypt|4|s;PS|Palestine|4|s;JO|Jordan|4|s;LB|Lebanon|4|s;SY|Syria|4|s;IQ|Iraq|4|s;MA|Morocco|4|s;DZ|Algeria|4|s;' +
    'TN|Tunisia|4|s;LY|Libya|4|s;SD|Sudan|4|s;MR|Mauritania|4|s;SN|Senegal|4|s;GM|Gambia|4|s;ML|Mali|4|s;GN|Guinea|4|s;CI|Ivory Coast|4|s;' +
    'GH|Ghana|4|s;NG|Nigeria|4|s;NE|Niger|4|s;TD|Chad|4|s;CM|Cameroon|4|s;KE|Kenya|4|s;TZ|Tanzania|4|s;UG|Uganda|4|s;RW|Rwanda|4|s;' +
    'ET|Ethiopia|4|s;SO|Somalia|4|s;DJ|Djibouti|4|s;ER|Eritrea|4|s;ZA|South Africa|4|s;ZW|Zimbabwe|4|s;MZ|Mozambique|4|s;MU|Mauritius|4|s;' +
    'US|United States|2|s;CA|Canada|2|s;MX|Mexico|2|s;GB|United Kingdom|13|s;IE|Ireland|13|s;' +
    'FR|France|1|s;DE|Germany|1|s;NL|Netherlands|1|s;BE|Belgium|1|s;ES|Spain|1|s;PT|Portugal|1|s;IT|Italy|1|s;CH|Switzerland|1|s;' +
    'AT|Austria|1|s;CZ|Czechia|1|s;PL|Poland|1|s;HU|Hungary|1|s;SE|Sweden|1|s;NO|Norway|1|s;DK|Denmark|1|s;FI|Finland|1|s;' +
    'IS|Iceland|1|s;GR|Greece|1|s;RO|Romania|1|s;BG|Bulgaria|1|s;BA|Bosnia & Herzegovina|1|s;RS|Serbia|1|s;HR|Croatia|1|s;' +
    'AL|Albania|1|s;XK|Kosovo|1|s;MK|North Macedonia|1|s;UA|Ukraine|1|s;RU|Russia|1|s;AZ|Azerbaijan|1|s;GE|Georgia|1|s;' +
    'AU|Australia|1|s;NZ|New Zealand|1|s;FJ|Fiji|1|s;TH|Thailand|1|s;VN|Vietnam|1|s;PH|Philippines|1|s;MM|Myanmar|1|s;KH|Cambodia|1|s;LA|Laos|1|s;' +
    'JP|Japan|1|s;KR|South Korea|1|s;CN|China|1|s;HK|Hong Kong|1|s;TW|Taiwan|1|s;MN|Mongolia|1|s;UZ|Uzbekistan|1|s;KZ|Kazakhstan|1|s;' +
    'KG|Kyrgyzstan|1|s;TJ|Tajikistan|1|s;TM|Turkmenistan|1|s;BR|Brazil|1|s;AR|Argentina|1|s;CL|Chile|1|s;CO|Colombia|1|s;PE|Peru|1|s;VE|Venezuela|1|s;PA|Panama|1|s;TT|Trinidad & Tobago|1|s'
  ).split(';').forEach(function (r) { const p = r.split('|'); CC[p[0]] = [p[1], METHODS[+p[2]], p[3] === 'h' ? 'hanafi' : 'shafi']; });

  // 3. Packed cities: Name|CC|lat|lon|tzIdx[|methodOverride] (1st per tzIdx = primary hub)
  const CITY_RAW =
    'Karachi|PK|24.86|67|0;Lahore|PK|31.52|74.36|0;Islamabad|PK|33.68|73.05|0;Rawalpindi|PK|33.57|73.02|0;Faisalabad|PK|31.45|73.14|0;Multan|PK|30.16|71.52|0;Peshawar|PK|34.02|71.52|0;Quetta|PK|30.18|66.98|0;Hyderabad|PK|25.4|68.36|0;Gujranwala|PK|32.19|74.19|0;Sialkot|PK|32.49|74.52|0;Bahawalpur|PK|29.4|71.68|0;Sargodha|PK|32.08|72.67|0;Sukkur|PK|27.71|68.86|0;Abbottabad|PK|34.17|73.22|0;Mardan|PK|34.2|72.04|0;Muzaffarabad|PK|34.37|73.47|0;Gilgit|PK|35.92|74.31|0;Larkana|PK|27.56|68.21|0;Gwadar|PK|25.12|62.33|0;' +
    'New Delhi|IN|28.61|77.21|1;Mumbai|IN|19.08|72.88|1;Bengaluru|IN|12.97|77.59|1;Hyderabad|IN|17.39|78.49|1;Kolkata|IN|22.57|88.36|1;Chennai|IN|13.08|80.27|1;Lucknow|IN|26.85|80.95|1;Ahmedabad|IN|23.02|72.57|1;Pune|IN|18.52|73.86|1;Jaipur|IN|26.91|75.79|1;Srinagar|IN|34.08|74.8|1;Bhopal|IN|23.26|77.41|1;Patna|IN|25.59|85.14|1;Kanpur|IN|26.45|80.33|1;Surat|IN|21.17|72.83|1;Nagpur|IN|21.15|79.09|1;Indore|IN|22.72|75.86|1;Agra|IN|27.18|78.01|1;Varanasi|IN|25.32|82.97|1;Aligarh|IN|27.9|78.09|1;Meerut|IN|28.98|77.71|1;Bareilly|IN|28.37|79.43|1;Deoband|IN|29.7|77.68|1;Ajmer|IN|26.45|74.64|1;Kozhikode|IN|11.26|75.78|1;Kochi|IN|9.93|76.27|1;Thiruvananthapuram|IN|8.52|76.94|1;Malappuram|IN|11.05|76.07|1;Guwahati|IN|26.14|91.74|1;Chandigarh|IN|30.73|76.78|1;Vadodara|IN|22.31|73.18|1;Coimbatore|IN|11.02|76.96|1;Mangaluru|IN|12.91|74.86|1;Amritsar|IN|31.63|74.87|1;' +
    'Shivamogga|IN|13.9299|75.5681|1;Mysuru|IN|12.2958|76.6394|1;Hubballi|IN|15.3647|75.124|1;Belagavi|IN|15.8497|74.4977|1;Kalaburagi|IN|17.3297|76.8343|1;Davanagere|IN|14.4644|75.9218|1;Ballari|IN|15.1394|76.9214|1;Udupi|IN|13.3409|74.7421|1;Hassan|IN|13.0072|76.0962|1;Tumakuru|IN|13.3379|77.1173|1;Bhatkal|IN|13.987|74.557|1;Vijayapura|IN|16.8302|75.71|1;Bidar|IN|17.9104|77.5199|1;' +
    'Madurai|IN|9.9252|78.1198|1;Tiruchirappalli|IN|10.7905|78.7047|1;Kannur|IN|11.8745|75.3704|1;Thrissur|IN|10.5276|76.2144|1;Visakhapatnam|IN|17.6868|83.2185|1;Vijayawada|IN|16.5062|80.648|1;Warangal|IN|17.9689|79.5941|1;Panaji|IN|15.4909|73.8278|1;Nashik|IN|19.9975|73.7898|1;Aurangabad|IN|19.8762|75.3433|1;Solapur|IN|17.6599|75.9064|1;Kolhapur|IN|16.705|74.2433|1;Nanded|IN|19.1383|77.321|1;Thane|IN|19.2183|72.9781|1;Rajkot|IN|22.3039|70.8022|1;Jodhpur|IN|26.2389|73.0243|1;Udaipur|IN|24.5854|73.7125|1;Saharanpur|IN|29.968|77.5552|1;Moradabad|IN|28.8386|78.7733|1;Prayagraj|IN|25.4358|81.8463|1;Dehradun|IN|30.3165|78.0322|1;Jammu|IN|32.7266|74.857|1;Ranchi|IN|23.3441|85.3096|1;Raipur|IN|21.2514|81.6296|1;Bhubaneswar|IN|20.2961|85.8245|1;' +
    'Dhaka|BD|23.81|90.41|2;Chattogram|BD|22.36|91.78|2;Sylhet|BD|24.89|91.87|2;Rajshahi|BD|24.37|88.6|2;Khulna|BD|22.85|89.54|2;Barishal|BD|22.7|90.35|2;Rangpur|BD|25.74|89.28|2;Cumilla|BD|23.46|91.18|2;' +
    'Colombo|LK|6.93|79.86|3;Kandy|LK|7.29|80.63|3;Kathmandu|NP|27.72|85.32|4;Kabul|AF|34.56|69.21|5;Kandahar|AF|31.63|65.74|5;Male|MV|4.18|73.51|6;' +
    'Riyadh|SA|24.71|46.68|7;Makkah|SA|21.4225|39.8262|7;Madinah|SA|24.4672|39.6111|7;Jeddah|SA|21.54|39.17|7;Dammam|SA|26.42|50.09|7;Khobar|SA|26.22|50.2|7;Taif|SA|21.27|40.42|7;Abha|SA|18.22|42.51|7;Tabuk|SA|28.38|36.56|7;Buraidah|SA|26.33|43.98|7;Yanbu|SA|24.09|38.06|7;' +
    'Dubai|AE|25.2|55.27|8;Abu Dhabi|AE|24.45|54.38|8;Sharjah|AE|25.35|55.42|8;Ajman|AE|25.41|55.51|8;Al Ain|AE|24.21|55.74|8;Doha|QA|25.29|51.53|9;Kuwait City|KW|29.38|47.98|10;Manama|BH|26.23|50.59|11;Muscat|OM|23.59|58.38|12;Salalah|OM|17.02|54.09|12;Sanaa|YE|15.37|44.19|13;Aden|YE|12.79|45.02|13;' +
    'Amman|JO|31.95|35.93|14;Irbid|JO|32.56|35.85|14;Baghdad|IQ|33.32|44.37|15;Basra|IQ|30.51|47.78|15;Erbil|IQ|36.19|44.01|15;Mosul|IQ|36.34|43.12|15;Najaf|IQ|32|44.34|15;Damascus|SY|33.51|36.28|16;Aleppo|SY|36.2|37.13|16;Beirut|LB|33.89|35.5|17;Al-Quds|PS|31.7767|35.2345|18;Gaza|PS|31.5|34.47|19;Hebron|PS|31.53|35.1|19;Nablus|PS|32.22|35.25|19;Ramallah|PS|31.9|35.2|19;' +
    'Tehran|IR|35.69|51.39|20;Mashhad|IR|36.26|59.62|20;Isfahan|IR|32.65|51.67|20;Shiraz|IR|29.59|52.58|20;Qom|IR|34.64|50.87|20;Istanbul|TR|41.01|28.98|21;Ankara|TR|39.93|32.86|21;Izmir|TR|38.42|27.14|21;Bursa|TR|40.19|29.06|21;Antalya|TR|36.9|30.71|21;Konya|TR|37.87|32.49|21;Adana|TR|37|35.32|21;Trabzon|TR|41|39.72|21;Baku|AZ|40.41|49.87|22;Tbilisi|GE|41.72|44.83|23;' +
    'Jakarta|ID|-6.21|106.85|24;Surabaya|ID|-7.26|112.75|24;Bandung|ID|-6.92|107.62|24;Medan|ID|3.6|98.67|24;Semarang|ID|-6.97|110.42|24;Palembang|ID|-2.98|104.78|24;Yogyakarta|ID|-7.8|110.37|24;Banda Aceh|ID|5.55|95.32|24;Makassar|ID|-5.15|119.43|25;Denpasar|ID|-8.67|115.21|25;Jayapura|ID|-2.59|140.67|26;' +
    'Kuala Lumpur|MY|3.14|101.69|27;Johor Bahru|MY|1.49|103.74|27;Penang|MY|5.41|100.33|27;Shah Alam|MY|3.07|101.52|27;Ipoh|MY|4.6|101.09|27;Kota Kinabalu|MY|5.98|116.07|27;Kuching|MY|1.55|110.36|27;Singapore|SG|1.35|103.82|28;Bandar Seri Begawan|BN|4.9|114.94|29;Bangkok|TH|13.76|100.5|30;Phuket|TH|7.88|98.39|30;Pattani|TH|6.87|101.25|30;Ho Chi Minh City|VN|10.82|106.63|31;Hanoi|VN|21.03|105.83|31;Manila|PH|14.6|120.98|32;Davao|PH|7.19|125.46|32;Cebu|PH|10.32|123.89|32;Yangon|MM|16.87|96.2|33;Phnom Penh|KH|11.56|104.93|34;' +
    'Tokyo|JP|35.68|139.65|35;Osaka|JP|34.69|135.5|35;Fukuoka|JP|33.59|130.4|35;Seoul|KR|37.57|126.98|36;Busan|KR|35.18|129.08|36;Shanghai|CN|31.23|121.47|37;Beijing|CN|39.9|116.41|37;Guangzhou|CN|23.13|113.26|37;Shenzhen|CN|22.54|114.06|37;Urumqi|CN|43.83|87.62|37;Hong Kong|HK|22.32|114.17|38;Taipei|TW|25.03|121.57|39;Ulaanbaatar|MN|47.89|106.91|40;Tashkent|UZ|41.3|69.24|41;Samarkand|UZ|39.65|66.96|41;Bukhara|UZ|39.77|64.43|41;Almaty|KZ|43.22|76.85|42;Astana|KZ|51.16|71.47|42;Bishkek|KG|42.87|74.57|43;Dushanbe|TJ|38.56|68.79|44;Ashgabat|TM|37.96|58.33|45;' +
    'London|GB|51.51|-0.13|46;Birmingham|GB|52.49|-1.89|46;Manchester|GB|53.48|-2.24|46;Bradford|GB|53.8|-1.76|46;Leeds|GB|53.8|-1.55|46;Leicester|GB|52.64|-1.14|46;Luton|GB|51.88|-0.42|46;Glasgow|GB|55.86|-4.25|46;Edinburgh|GB|55.95|-3.19|46;Liverpool|GB|53.41|-2.99|46;Bristol|GB|51.45|-2.59|46;Sheffield|GB|53.38|-1.47|46;Belfast|GB|54.6|-5.93|46;' +
    'Dublin|IE|53.35|-6.26|47;Lisbon|PT|38.72|-9.14|48;Porto|PT|41.16|-8.63|48;Paris|FR|48.86|2.35|49;Marseille|FR|43.3|5.37|49;Lyon|FR|45.76|4.84|49;Nice|FR|43.71|7.26|49;Berlin|DE|52.52|13.41|50;Frankfurt|DE|50.11|8.68|50;Munich|DE|48.14|11.58|50;Hamburg|DE|53.55|9.99|50;Cologne|DE|50.94|6.96|50;Amsterdam|NL|52.37|4.9|51;Rotterdam|NL|51.92|4.48|51;Brussels|BE|50.85|4.35|52;Antwerp|BE|51.22|4.4|52;Madrid|ES|40.42|-3.7|53;Barcelona|ES|41.39|2.17|53;Valencia|ES|39.47|-0.38|53;Granada|ES|37.18|-3.6|53;Cordoba|ES|37.89|-4.78|53;Rome|IT|41.9|12.5|54;Milan|IT|45.46|9.19|54;Naples|IT|40.85|14.27|54;Zurich|CH|47.38|8.54|55;Geneva|CH|46.2|6.14|55;Vienna|AT|48.21|16.37|56;Prague|CZ|50.08|14.44|57;Warsaw|PL|52.23|21.01|58;Budapest|HU|47.5|19.04|59;Stockholm|SE|59.33|18.07|60;Malmo|SE|55.61|13|60;Oslo|NO|59.91|10.75|61;Tromso|NO|69.65|18.96|61;Copenhagen|DK|55.68|12.57|62;Helsinki|FI|60.17|24.94|63;Athens|GR|37.98|23.73|64;Bucharest|RO|44.43|26.1|65;Sofia|BG|42.7|23.32|66;Sarajevo|BA|43.86|18.41|67;Belgrade|RS|44.79|20.45|68;Zagreb|HR|45.82|15.98|69;Tirana|AL|41.33|19.82|70;Kyiv|UA|50.45|30.52|71;Moscow|RU|55.76|37.62|72;Kazan|RU|55.8|49.11|72;Reykjavik|IS|64.15|-21.94|73;' +
    'New York|US|40.71|-74.01|74;Washington DC|US|38.91|-77.04|74;Boston|US|42.36|-71.06|74;Atlanta|US|33.75|-84.39|74;Miami|US|25.76|-80.19|74;Philadelphia|US|39.95|-75.17|74;Orlando|US|28.54|-81.38|74;Tampa|US|27.95|-82.46|74;Charlotte|US|35.23|-80.84|74;Columbus|US|39.96|-83|74;Indianapolis|US|39.77|-86.16|74;Paterson|US|40.92|-74.17|74;Detroit|US|42.33|-83.05|75;Dearborn|US|42.32|-83.18|75;Chicago|US|41.88|-87.63|76;Houston|US|29.76|-95.37|76;Dallas|US|32.78|-96.8|76;Minneapolis|US|44.98|-93.27|76;Austin|US|30.27|-97.74|76;Denver|US|39.74|-104.99|77;Phoenix|US|33.45|-112.07|78;Los Angeles|US|34.05|-118.24|79;San Francisco|US|37.77|-122.42|79;Seattle|US|47.61|-122.33|79;San Diego|US|32.72|-117.16|79;San Jose|US|37.34|-121.89|79;Las Vegas|US|36.17|-115.14|79;Anchorage|US|61.22|-149.9|80;Honolulu|US|21.31|-157.86|81;' +
    'Toronto|CA|43.65|-79.38|82;Mississauga|CA|43.59|-79.64|82;Brampton|CA|43.73|-79.76|82;Montreal|CA|45.5|-73.57|82;Ottawa|CA|45.42|-75.7|82;Vancouver|CA|49.28|-123.12|83;Edmonton|CA|53.55|-113.49|84;Calgary|CA|51.04|-114.07|84;Winnipeg|CA|49.9|-97.14|85;Halifax|CA|44.65|-63.58|86;St. John\'s|CA|47.56|-52.71|87;Mexico City|MX|19.43|-99.13|88;Guadalajara|MX|20.66|-103.35|88;Cancun|MX|21.16|-86.85|89;' +
    'Panama City|PA|8.98|-79.52|90;Bogota|CO|4.71|-74.07|91;Lima|PE|-12.05|-77.04|92;Santiago|CL|-33.45|-70.67|93;Buenos Aires|AR|-34.6|-58.38|94;Sao Paulo|BR|-23.55|-46.63|95;Rio de Janeiro|BR|-22.91|-43.17|95;Caracas|VE|10.48|-66.9|96;' +
    'Cairo|EG|30.04|31.24|97;Alexandria|EG|31.2|29.92|97;Giza|EG|30.01|31.21|97;Hurghada|EG|27.26|33.81|97;Sharm El Sheikh|EG|27.92|34.33|97;Casablanca|MA|33.57|-7.59|98;Rabat|MA|34.02|-6.84|98;Fes|MA|34.02|-5.01|98;Marrakech|MA|31.63|-7.98|98;Tangier|MA|35.76|-5.83|98;Algiers|DZ|36.75|3.06|99;Oran|DZ|35.7|-0.63|99;Constantine|DZ|36.37|6.61|99;Tunis|TN|36.81|10.18|100;Sfax|TN|34.74|10.76|100;Tripoli|LY|32.89|13.19|101;Benghazi|LY|32.12|20.09|101;Khartoum|SD|15.5|32.56|102;Port Sudan|SD|19.62|37.22|102;Lagos|NG|6.52|3.38|103;Kano|NG|12|8.59|103;Abuja|NG|9.08|7.4|103;Ibadan|NG|7.38|3.95|103;Niamey|NE|13.51|2.13|103;N\'Djamena|TD|12.13|15.06|103;Douala|CM|4.05|9.77|103;Accra|GH|5.6|-0.19|104;Dakar|SN|14.72|-17.47|105;Abidjan|CI|5.36|-4.01|106;Bamako|ML|12.64|-8|106;Conakry|GN|9.64|-13.58|106;Nouakchott|MR|18.07|-15.96|106;Nairobi|KE|-1.29|36.82|107;Mombasa|KE|-4.04|39.67|107;Addis Ababa|ET|9.03|38.75|108;Mogadishu|SO|2.05|45.32|109;Hargeisa|SO|9.56|44.07|109;Dar es Salaam|TZ|-6.79|39.21|110;Zanzibar|TZ|-6.17|39.2|110;Kampala|UG|0.35|32.58|111;Johannesburg|ZA|-26.2|28.05|112;Cape Town|ZA|-33.92|18.42|112;Durban|ZA|-29.86|31.02|112;Pretoria|ZA|-25.75|28.23|112;Harare|ZW|-17.83|31.03|112;Port Louis|MU|-20.16|57.5|113;' +
    'Sydney|AU|-33.87|151.21|114;Canberra|AU|-35.28|149.13|114;Newcastle|AU|-32.93|151.78|114;Wollongong|AU|-34.43|150.89|114;Melbourne|AU|-37.81|144.96|115;Geelong|AU|-38.15|144.36|115;Brisbane|AU|-27.47|153.03|116;Gold Coast|AU|-28.02|153.4|116;Cairns|AU|-16.92|145.78|116;Perth|AU|-31.95|115.86|117;Adelaide|AU|-34.93|138.6|118;Hobart|AU|-42.88|147.33|119;Darwin|AU|-12.46|130.85|120;Auckland|NZ|-36.85|174.76|121;Wellington|NZ|-41.29|174.78|121;Christchurch|NZ|-43.53|172.64|121;Hamilton|NZ|-37.79|175.28|121;Suva|FJ|-18.14|178.44|122';

  const CITY_ALIAS_RAW =
    'Makkah:mecca,haram,مکہ,مکہ المکرمہ;Madinah:medina,madina,مدینہ,المدینہ;Riyadh:ruh,ریاض,الرياض;Jeddah:jed,jiddah,جدہ;' +
    'Karachi:khi,کراچی,کراتشی;Lahore:lhe,لاہور;Islamabad:isb,اسلام آباد;Rawalpindi:pindi,راولپنڈی;Faisalabad:lyallpur,lyp,فیصل آباد;' +
    'Multan:mux,ملتان;Peshawar:pew,پشاور;Quetta:uet,کوئٹہ;Hyderabad|PK:حیدرآباد;Hyderabad|IN:hyd,حیدرآباد;' +
    'New Delhi:delhi,del,دہلی,نئی دہلی;Mumbai:bombay,bom,ممبئی,بمبئی;Bengaluru:bangalore,blr,بنگلور,بینگلور;' +
    'Kolkata:calcutta,ccu,کولکاتہ,کلکتہ;Chennai:madras,maa,چنئی,مدراس;Lucknow:lko,لکھنؤ;Pune:poona;Srinagar:sxr,kashmir,سری نگر;' +
    'Deoband:دیوبند;Bareilly:بریلی;Aligarh:علی گڑھ;Ajmer:اجمیر;Varanasi:benares;Kozhikode:calicut;Kochi:cochin;Thiruvananthapuram:trivandrum;' +
    'Mangaluru:mangalore;Vadodara:baroda;Shivamogga:shimoga,rqy,شیموگہ;Mysuru:mysore,myq,میسور;Hubballi:hubli,dharwad,hbx;Belagavi:belgaum,ixg;Kalaburagi:gulbarga,gbi,گلبرگہ;Davanagere:davangere;Ballari:bellary;Udupi:udipi,manipal;Tumakuru:tumkur;Vijayapura:bijapur,بیجاپور;Bidar:بیدر;' +
    'Madurai:ixm;Tiruchirappalli:trichy,tiruchy,trz;Kannur:cannanore,cnn;Thrissur:trichur;Visakhapatnam:vizag,vishakhapatnam,vtz;Vijayawada:vga,bezawada;Panaji:goa,panjim,goi;Nashik:nasik;Aurangabad:sambhajinagar,chhatrapati sambhajinagar,ixu,اورنگ آباد;Solapur:sholapur;Saharanpur:سہارنپور;Moradabad:مرادآباد;Prayagraj:allahabad,ixd,الہ آباد;Jammu:ixj,جموں;Bhubaneswar:bhubaneshwar,bbi;' +
    'Dhaka:dacca,dac,ڈھاکہ;Chattogram:chittagong;Cumilla:comilla;Kabul:kbl,کابل;' +
    'Dubai:dxb,دبئی,دبی;Abu Dhabi:auh,ابوظہبی,ابوظبی;Doha:doh,دوحہ;Kuwait City:kuwait,کویت;Manama:bahrain;Muscat:مسقط;Sanaa:sana;' +
    'Amman:عمان;Baghdad:بغداد;Damascus:دمشق;Beirut:بیروت;Al-Quds:jerusalem,quds,القدس,بیت المقدس;Gaza:غزہ;Tehran:تہران;' +
    'Istanbul:ist,constantinople,استنبول,اسطنبول;Ankara:انقرہ;Cairo:cai,قاہرہ,القاہرہ;London:lhr,لندن;Birmingham:برمنگھم;Manchester:مانچسٹر;' +
    'Paris:cdg,پیرس;Berlin:برلن;Rome:روم;Kyiv:kiev;Moscow:ماسکو;New York:nyc,jfk,ewr,نیویارک,نیو یارک;Washington DC:dc,واشنگٹن;' +
    'Chicago:ord,شکاگو;Houston:ہیوسٹن;Dallas:ڈلاس;Los Angeles:lax;Toronto:yyz,ٹورنٹو,تورونتو;Sydney:syd,سڈنی,سیدنی;Melbourne:mel,میلبورن;' +
    'Jakarta:cgk,جکارتہ;Kuala Lumpur:kl,kul,کوالالمپور;Penang:george town;Singapore:sin,سنگاپور;Bandar Seri Begawan:brunei;' +
    'Ho Chi Minh City:saigon;Yangon:rangoon;Tokyo:tyo,hnd,nrt,ٹوکیو;Beijing:peking,بیجنگ;Guangzhou:canton;Astana:nursultan;Casablanca:الدار البیضاء;Fes:fez;Marrakech:marrakesh;Algiers:الجزائر;Tunis:تونس;Khartoum:خرطوم';

  const POPULAR_KEYS = 'Makkah|SA,Madinah|SA,Karachi|PK,Lahore|PK,Islamabad|PK,New Delhi|IN,Mumbai|IN,Bengaluru|IN,Dhaka|BD,Riyadh|SA,Dubai|AE,Doha|QA,Istanbul|TR,Cairo|EG,Al-Quds|PS,London|GB,New York|US,Toronto|CA,Sydney|AU,Jakarta|ID,Kuala Lumpur|MY,Singapore|SG'.split(',');

  // 4. Packed international airports: IATA|Name|CC|lat|lon|tzIdx (246 hubs, reuses TZ)
  const AP_RAW =
    'KHI|Karachi Jinnah|PK|24.91|67.16|0;LHE|Lahore Allama Iqbal|PK|31.52|74.4|0;ISB|Islamabad|PK|33.55|72.83|0;PEW|Peshawar|PK|33.99|71.51|0;MUX|Multan|PK|30.2|71.42|0;SKT|Sialkot|PK|32.54|74.36|0;UET|Quetta|PK|30.25|66.94|0;LYP|Faisalabad|PK|31.37|72.99|0;' +
    'DEL|New Delhi|IN|28.56|77.1|1;BOM|Mumbai|IN|19.09|72.87|1;BLR|Bengaluru Kempegowda|IN|13.2|77.71|1;MAA|Chennai|IN|12.99|80.17|1;HYD|Hyderabad|IN|17.24|78.43|1;CCU|Kolkata|IN|22.65|88.45|1;COK|Kochi|IN|10.15|76.4|1;AMD|Ahmedabad|IN|23.08|72.63|1;GOI|Goa Dabolim|IN|15.38|73.83|1;GOX|Goa Mopa|IN|15.73|73.87|1;PNQ|Pune|IN|18.58|73.92|1;LKO|Lucknow|IN|26.76|80.89|1;ATQ|Amritsar|IN|31.71|74.8|1;JAI|Jaipur|IN|26.82|75.81|1;TRV|Thiruvananthapuram|IN|8.48|76.92|1;CCJ|Kozhikode|IN|11.14|75.96|1;CNN|Kannur|IN|11.92|75.55|1;CJB|Coimbatore|IN|11.03|77.04|1;TRZ|Tiruchirappalli|IN|10.77|78.71|1;IXE|Mangaluru|IN|12.96|74.89|1;SXR|Srinagar|IN|33.99|74.77|1;IXC|Chandigarh|IN|30.67|76.79|1;GAU|Guwahati|IN|26.11|91.59|1;IXM|Madurai|IN|9.83|78.09|1;' +
    'DAC|Dhaka|BD|23.84|90.4|2;CGP|Chattogram|BD|22.25|91.81|2;ZYL|Sylhet|BD|24.96|91.87|2;CMB|Colombo|LK|7.18|79.88|3;KTM|Kathmandu|NP|27.7|85.36|4;MLE|Male|MV|4.19|73.53|6;KBL|Kabul|AF|34.57|69.21|5;KDH|Kandahar|AF|31.51|65.85|5;' +
    'JED|Jeddah King Abdulaziz|SA|21.68|39.16|7;RUH|Riyadh|SA|24.96|46.7|7;MED|Madinah|SA|24.55|39.71|7;DMM|Dammam|SA|26.47|49.8|7;TIF|Taif|SA|21.48|40.54|7;AHB|Abha|SA|18.24|42.66|7;ELQ|Qassim|SA|26.3|43.77|7;TUU|Tabuk|SA|28.37|36.62|7;GIZ|Jazan|SA|16.9|42.59|7;YNB|Yanbu|SA|24.14|38.06|7;' +
    'DXB|Dubai|AE|25.25|55.36|8;AUH|Abu Dhabi|AE|24.43|54.65|8;SHJ|Sharjah|AE|25.33|55.52|8;DWC|Dubai Al Maktoum|AE|24.9|55.16|8;DOH|Doha Hamad|QA|25.27|51.61|9;KWI|Kuwait|KW|29.23|47.97|10;BAH|Bahrain|BH|26.27|50.63|11;MCT|Muscat|OM|23.59|58.28|12;SLL|Salalah|OM|17.04|54.09|12;' +
    'IST|Istanbul|TR|41.28|28.75|21;SAW|Istanbul Sabiha|TR|40.9|29.31|21;ESB|Ankara|TR|40.13|33|21;AYT|Antalya|TR|36.9|30.8|21;ADB|Izmir|TR|38.29|27.16|21;TZX|Trabzon|TR|41|39.79|21;CAI|Cairo|EG|30.12|31.41|97;HRG|Hurghada|EG|27.18|33.8|97;SSH|Sharm El Sheikh|EG|27.98|34.39|97;HBE|Alexandria|EG|30.92|29.7|97;' +
    'AMM|Amman|JO|31.72|35.99|14;BEY|Beirut|LB|33.82|35.49|17;DAM|Damascus|SY|33.41|36.52|16;BGW|Baghdad|IQ|33.26|44.23|15;EBL|Erbil|IQ|36.24|43.96|15;NJF|Najaf|IQ|31.99|44.4|15;BSR|Basra|IQ|30.55|47.66|15;IKA|Tehran|IR|35.42|51.15|20;MHD|Mashhad|IR|36.24|59.64|20;ADE|Aden|YE|12.83|45.03|13;' +
    'LHR|London Heathrow|GB|51.47|-0.45|46;LGW|London Gatwick|GB|51.15|-0.19|46;STN|London Stansted|GB|51.89|0.24|46;LTN|London Luton|GB|51.87|-0.37|46;MAN|Manchester|GB|53.35|-2.27|46;BHX|Birmingham|GB|52.45|-1.75|46;EDI|Edinburgh|GB|55.95|-3.37|46;GLA|Glasgow|GB|55.87|-4.43|46;BRS|Bristol|GB|51.38|-2.72|46;NCL|Newcastle|GB|55.04|-1.69|46;LBA|Leeds Bradford|GB|53.87|-1.66|46;BFS|Belfast|GB|54.66|-6.22|46;DUB|Dublin|IE|53.42|-6.27|47;' +
    'CDG|Paris CDG|FR|49.01|2.55|49;ORY|Paris Orly|FR|48.72|2.38|49;LYS|Lyon|FR|45.73|5.08|49;MRS|Marseille|FR|43.44|5.21|49;NCE|Nice|FR|43.66|7.22|49;FRA|Frankfurt|DE|50.04|8.56|50;MUC|Munich|DE|48.35|11.79|50;BER|Berlin|DE|52.37|13.5|50;DUS|Dusseldorf|DE|51.29|6.77|50;HAM|Hamburg|DE|53.63|9.99|50;AMS|Amsterdam Schiphol|NL|52.31|4.76|51;BRU|Brussels|BE|50.9|4.48|52;' +
    'MAD|Madrid|ES|40.47|-3.56|53;BCN|Barcelona|ES|41.3|2.08|53;AGP|Malaga|ES|36.67|-4.5|53;LIS|Lisbon|PT|38.78|-9.14|48;OPO|Porto|PT|41.25|-8.68|48;FCO|Rome Fiumicino|IT|41.8|12.24|54;MXP|Milan Malpensa|IT|45.63|8.72|54;VCE|Venice|IT|45.51|12.35|54;NAP|Naples|IT|40.89|14.29|54;ZRH|Zurich|CH|47.46|8.55|55;GVA|Geneva|CH|46.24|6.11|55;VIE|Vienna|AT|48.11|16.57|56;' +
    'PRG|Prague|CZ|50.1|14.26|57;WAW|Warsaw|PL|52.17|20.97|58;BUD|Budapest|HU|47.44|19.26|59;ARN|Stockholm|SE|59.65|17.92|60;OSL|Oslo|NO|60.19|11.1|61;CPH|Copenhagen|DK|55.62|12.66|62;HEL|Helsinki|FI|60.32|24.96|63;KEF|Reykjavik|IS|63.99|-22.61|73;ATH|Athens|GR|37.94|23.94|64;OTP|Bucharest|RO|44.57|26.08|65;SOF|Sofia|BG|42.7|23.41|66;SJJ|Sarajevo|BA|43.82|18.33|67;BEG|Belgrade|RS|44.82|20.31|68;ZAG|Zagreb|HR|45.74|16.07|69;TIA|Tirana|AL|41.41|19.72|70;SVO|Moscow Sheremetyevo|RU|55.97|37.41|72;DME|Moscow Domodedovo|RU|55.41|37.91|72;' +
    'JFK|New York JFK|US|40.64|-73.78|74;EWR|Newark|US|40.69|-74.17|74;LGA|New York LaGuardia|US|40.78|-73.87|74;BOS|Boston|US|42.37|-71.01|74;IAD|Washington Dulles|US|38.95|-77.46|74;DCA|Washington Reagan|US|38.85|-77.04|74;PHL|Philadelphia|US|39.87|-75.24|74;ATL|Atlanta|US|33.64|-84.43|74;MIA|Miami|US|25.8|-80.29|74;MCO|Orlando|US|28.43|-81.31|74;CLT|Charlotte|US|35.21|-80.94|74;ORD|Chicago O\'Hare|US|41.98|-87.9|76;DTW|Detroit|US|42.21|-83.35|75;MSP|Minneapolis|US|44.88|-93.22|76;DFW|Dallas/Fort Worth|US|32.9|-97.04|76;IAH|Houston|US|29.98|-95.34|76;DEN|Denver|US|39.86|-104.67|77;PHX|Phoenix|US|33.43|-112.01|78;LAS|Las Vegas|US|36.08|-115.15|79;LAX|Los Angeles|US|33.94|-118.41|79;SFO|San Francisco|US|37.62|-122.38|79;SEA|Seattle|US|47.45|-122.31|79;ANC|Anchorage|US|61.17|-150|80;HNL|Honolulu|US|21.32|-157.92|81;' +
    'YYZ|Toronto Pearson|CA|43.68|-79.63|82;YUL|Montreal|CA|45.47|-73.74|82;YOW|Ottawa|CA|45.32|-75.67|82;YYC|Calgary|CA|51.13|-114.01|84;YEG|Edmonton|CA|53.31|-113.58|84;YVR|Vancouver|CA|49.19|-123.18|83;YWG|Winnipeg|CA|49.91|-97.24|85;YHZ|Halifax|CA|44.88|-63.51|86;MEX|Mexico City|MX|19.44|-99.07|88;CUN|Cancun|MX|21.04|-86.88|89;PTY|Panama City|PA|9.07|-79.38|90;BOG|Bogota|CO|4.7|-74.15|91;LIM|Lima|PE|-12.02|-77.11|92;SCL|Santiago|CL|-33.39|-70.79|93;EZE|Buenos Aires|AR|-34.82|-58.54|94;GRU|Sao Paulo|BR|-23.44|-46.47|95;' +
    'SYD|Sydney|AU|-33.95|151.18|114;MEL|Melbourne|AU|-37.67|144.84|115;BNE|Brisbane|AU|-27.38|153.12|116;PER|Perth|AU|-31.94|115.97|117;ADL|Adelaide|AU|-34.95|138.53|118;CBR|Canberra|AU|-35.31|149.2|114;DRW|Darwin|AU|-12.41|130.88|120;AKL|Auckland|NZ|-37.01|174.79|121;CHC|Christchurch|NZ|-43.49|172.53|121;WLG|Wellington|NZ|-41.33|174.81|121;' +
    'SIN|Singapore Changi|SG|1.36|103.99|28;KUL|Kuala Lumpur|MY|2.75|101.71|27;PEN|Penang|MY|5.3|100.28|27;JHB|Johor Bahru|MY|1.64|103.67|27;BKI|Kota Kinabalu|MY|5.94|116.05|27;CGK|Jakarta|ID|-6.13|106.66|24;SUB|Surabaya|ID|-7.38|112.79|24;DPS|Bali|ID|-8.75|115.17|25;KNO|Medan|ID|3.64|98.89|24;UPG|Makassar|ID|-5.06|119.55|25;BWN|Brunei|BN|4.94|114.93|29;BKK|Bangkok|TH|13.69|100.75|30;HKT|Phuket|TH|8.11|98.32|30;SGN|Ho Chi Minh|VN|10.82|106.65|31;HAN|Hanoi|VN|21.22|105.81|31;MNL|Manila|PH|14.51|121.02|32;CEB|Cebu|PH|10.31|123.98|32;RGN|Yangon|MM|16.91|96.13|33;' +
    'HND|Tokyo Haneda|JP|35.55|139.78|35;NRT|Tokyo Narita|JP|35.76|140.39|35;KIX|Osaka Kansai|JP|34.43|135.24|35;ICN|Seoul Incheon|KR|37.46|126.44|36;GMP|Seoul Gimpo|KR|37.56|126.79|36;PEK|Beijing Capital|CN|40.08|116.58|37;PKX|Beijing Daxing|CN|39.51|116.41|37;PVG|Shanghai Pudong|CN|31.14|121.81|37;CAN|Guangzhou|CN|23.39|113.3|37;HKG|Hong Kong|HK|22.31|113.92|38;TPE|Taipei|TW|25.08|121.23|39;ULN|Ulaanbaatar|MN|47.65|106.82|40;' +
    'TAS|Tashkent|UZ|41.26|69.28|41;SKD|Samarkand|UZ|39.7|66.98|41;ALA|Almaty|KZ|43.35|77.04|42;NQZ|Astana|KZ|51.02|71.47|42;FRU|Bishkek|KG|43.06|74.48|43;DYU|Dushanbe|TJ|38.54|68.83|44;ASB|Ashgabat|TM|37.99|58.36|45;GYD|Baku|AZ|40.47|50.05|22;TBS|Tbilisi|GE|41.67|44.95|23;' +
    'CMN|Casablanca|MA|33.37|-7.59|98;RAK|Marrakech|MA|31.61|-8.04|98;TNG|Tangier|MA|35.73|-5.92|98;ALG|Algiers|DZ|36.69|3.22|99;ORN|Oran|DZ|35.62|-0.62|99;TUN|Tunis|TN|36.85|10.23|100;TIP|Tripoli|LY|32.89|13.28|101;KRT|Khartoum|SD|15.59|32.55|102;LOS|Lagos|NG|6.58|3.32|103;ABV|Abuja|NG|9.01|7.26|103;KAN|Kano|NG|12.05|8.52|103;ACC|Accra|GH|5.61|-0.17|104;DSS|Dakar|SN|14.67|-17.07|105;ABJ|Abidjan|CI|5.26|-3.93|106;NBO|Nairobi|KE|-1.32|36.93|107;MBA|Mombasa|KE|-4.03|39.59|107;ADD|Addis Ababa|ET|8.98|38.8|108;MGQ|Mogadishu|SO|2.01|45.3|109;DAR|Dar es Salaam|TZ|-6.88|39.2|110;ZNZ|Zanzibar|TZ|-6.22|39.22|110;EBB|Entebbe|UG|0.04|32.44|111;JNB|Johannesburg|ZA|-26.14|28.25|112;CPT|Cape Town|ZA|-33.97|18.6|112;MRU|Mauritius|MU|-20.43|57.68|113';

  const AP_ALIAS_RAW =
    'bangalore:BLR|bombay:BOM|calcutta:CCU|madras:MAA|cochin:COK|calicut:CCJ|trivandrum:TRV|mangalore:IXE|poona:PNQ|lyallpur:LYP|dacca:DAC|chittagong:CGP|pindi:ISB|kashmir:SXR|' +
    'makkah:JED,TIF|mecca:JED,TIF|medina:MED|madinah:MED|umrah:JED,MED|hajj:JED,MED|changi:SIN|schiphol:AMS|hamad:DOH|klia:KUL|ohare:ORD|roissy:CDG|charles de gaulle:CDG|saigon:SGN|rangoon:RGN|peking:PEK,PKX|' +
    'nyc:JFK,EWR,LGA|dc:IAD,DCA|tse:NQZ|nursultan:NQZ|kampala:EBB|denpasar:DPS|مکہ:JED,TIF|مدینہ:MED|دبئی:DXB|لندن:LHR,LGW|کراچی:KHI|لاہور:LHE|دہلی:DEL|ممبئی:BOM|بنگلور:BLR';

  const AP_PRESETS = 'BLR-LHR,DEL-JFK,KHI-JED,LHE-LHR,DXB-LHR,SYD-DXB,JFK-DXB,KUL-JED,LHR-IST,BOM-JED,ISB-MAN,DAC-JED,CGK-JED,YYZ-LHE,SIN-LHR'.split(',');
  const AP_POP = 'JED,MED,DXB,LHR,KHI,LHE,ISB,DEL,BOM,BLR,DOH,IST,JFK,YYZ,SYD,SIN'.split(',');

  // 5. Shared utilities
  const RAD = Math.PI / 180, DEG = 180 / Math.PI, R_KM = 6371;
  const LEX = { '\u00f8': 'o', '\u0131': 'i', '\u0142': 'l', '\u0111': 'd', '\u00df': 'ss', '\u00e6': 'ae' };
  const _d0 = new Int32Array(64), _d1 = new Int32Array(64), _d2 = new Int32Array(64);

  function normStr(s) {
    if (!s) return '';
    return String(s).toLowerCase()
      .replace(/[\u00f8\u0131\u0142\u0111\u00df\u00e6]/g, function (c) { return LEX[c]; })
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/[\u064a\u06cc\u0649]/g, '\u06cc')
      .replace(/[\u0643\u06a9]/g, '\u06a9').replace(/[\u0629\u0647\u06c1]/g, '\u06c1')
      .replace(/[-'\u2019.,_/()]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function havKm(a1, o1, a2, o2) {
    const dA = (a2 - a1) * RAD, dO = (((o2 - o1 + 540) % 360) - 180) * RAD;
    const s1 = Math.sin(dA * 0.5), s2 = Math.sin(dO * 0.5);
    return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(s1 * s1 + Math.cos(a1 * RAD) * Math.cos(a2 * RAD) * s2 * s2)));
  }

  function dlDist(a, b, maxD) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > maxD || lb >= 64) return maxD + 1;
    if (a === b) return 0;
    let p2 = _d0, p1 = _d1, cur = _d2;
    for (let j = 0; j <= lb; j++) p1[j] = j;
    for (let i = 1; i <= la; i++) {
      cur[0] = i;
      let rmin = i, ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= lb; j++) {
        const cb = b.charCodeAt(j - 1);
        let v = p1[j] + 1, ins = cur[j - 1] + 1, sub = p1[j - 1] + (ca === cb ? 0 : 1);
        if (ins < v) v = ins;
        if (sub < v) v = sub;
        if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === cb && p2[j - 2] + 1 < v) v = p2[j - 2] + 1;
        cur[j] = v;
        if (v < rmin) rmin = v;
      }
      if (rmin > maxD) return maxD + 1;
      const t = p2; p2 = p1; p1 = cur; cur = t;
    }
    return p1[lb];
  }

  function p2(n) { return n < 10 ? '0' + n : '' + n; }

  // 6. DST-proof Intl timezone engine (cached formatters, h23 + Safari 24:xx guard)
  const fmts = new Map(), tzOk = new Map();

  function validTz(tz) {
    if (!tz || typeof tz !== 'string') return false;
    if (tzOk.has(tz)) return tzOk.get(tz);
    let ok = false;
    try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); ok = true; } catch (e) {}
    tzOk.set(tz, ok);
    return ok;
  }

  function safeResolveTz(tz, lon) {
    if (tz && typeof tz === 'string') {
      if (tz === 'UTC' || tz === 'GMT' || tz === 'Etc/UTC' || tz === 'Etc/GMT') return 'UTC';
      const m = TZ_LEG[tz] || tz;
      if (validTz(m)) return m;
      if (m !== tz && validTz(tz)) return tz;
    }
    if (Number.isFinite(lon)) {
      const h = Math.max(-12, Math.min(12, Math.round(lon / 15)));
      const etc = h === 0 ? 'UTC' : ('Etc/GMT' + (h > 0 ? '-' + h : '+' + (-h)));
      if (validTz(etc)) return etc;
    }
    return 'UTC';
  }

  function getFmt(tz, m) {
    const k = tz + m;
    let f = fmts.get(k);
    if (f) return f;
    f = new Intl.DateTimeFormat('en-US', m === 'f'
      ? { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }
      : m === 'h' ? { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
      : m === 'd' ? { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }
      : { timeZone: tz, timeZoneName: 'short' });
    fmts.set(k, f);
    return f;
  }

  function toMs(x) { return x === undefined ? Date.now() : (x instanceof Date ? x.getTime() : +x); }
  function isValidEpochMs(ms) { return Number.isFinite(ms) && Math.abs(ms) <= 8.64e15; }
  function partsOf(f, ms) {
    const ps = f.formatToParts(new Date(ms)), o = {};
    for (let i = 0; i < ps.length; i++) if (ps[i].type !== 'literal') o[ps[i].type] = ps[i].value;
    return o;
  }

  function getTargetDate(ms, tz) {
    const t = toMs(ms);
    if (!isValidEpochMs(t)) return null;
    const p = partsOf(getFmt(safeResolveTz(tz), 'd'), t), y = +p.year, m = +p.month, d = +p.day;
    return { y: y, m: m, d: d, iso: y + '-' + p2(m) + '-' + p2(d) };
  }

  function getOffsetMinutes(epochMs, tz) {
    const ms = toMs(epochMs);
    if (!isValidEpochMs(ms)) return null;
    const p = partsOf(getFmt(safeResolveTz(tz), 'f'), ms);
    const h = +p.hour === 24 ? 0 : +p.hour;
    return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, h, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000) / 60000);
  }

  function getTzBadge(epochMs, tz) {
    const ms = toMs(epochMs);
    if (!isValidEpochMs(ms)) return { offMin: 0, abbr: 'UTC', utcStr: 'UTC+0', label: 'UTC+0' };
    const stz = safeResolveTz(tz), offMin = getOffsetMinutes(ms, stz);
    const a = Math.abs(offMin), hh = Math.floor(a / 60), mm = a % 60;
    const utcStr = offMin === 0 ? 'UTC+0' : ('UTC' + (offMin > 0 ? '+' : '-') + hh + (mm ? ':' + p2(mm) : ''));
    const abbr = partsOf(getFmt(stz, 'a'), ms).timeZoneName || utcStr;
    return { offMin: offMin, abbr: abbr, utcStr: utcStr, label: /^(GMT|UTC)[+-]\d/.test(abbr) ? utcStr : (abbr + ' (' + utcStr + ')') };
  }

  function formatWallTime(epochMs, tz, use24h) {
    if (epochMs === null || epochMs === undefined) return '--:--';
    const ms = epochMs instanceof Date ? epochMs.getTime() : +epochMs;
    if (!isValidEpochMs(ms)) return '--:--';
    const p = partsOf(getFmt(safeResolveTz(tz), 'h'), ms), h = +p.hour === 24 ? 0 : +p.hour, m = +p.minute;
    return use24h ? (p2(h) + ':' + p2(m)) : (((h % 12) || 12) + ':' + p2(m) + (h >= 12 ? ' PM' : ' AM'));
  }

  function localDateTimeToUtcMs(y, m, d, hour, min, tz) {
    const stz = safeResolveTz(tz), g = Date.UTC(y, m - 1, d, hour || 0, min || 0, 0);
    if (!isValidEpochMs(g)) return NaN;
    const o1 = getOffsetMinutes(g, stz);
    if (o1 === null) return NaN;
    const u1 = g - o1 * 60000, o2 = getOffsetMinutes(u1, stz);
    if (o2 === null) return NaN;
    if (o2 === o1) return u1;
    const u2 = g - o2 * 60000;
    return getOffsetMinutes(u2, stz) === o2 ? u2 : Math.max(u1, u2);
  }

  // 7. Unified tiered search engine (<0.2ms with bounded DL typo tolerance)
  function scoreRecords(index, q, limit, opts) {
    const ccF = opts && opts.cc ? String(opts.cc).toUpperCase() : null, isAp = !!(opts && opts.isAp);
    const toks = q.split(' '), multi = toks.length > 1, scored = [], seen = new Set();

    if (isAp && _apAliasMap.has(q)) {
      const codes = _apAliasMap.get(q);
      for (let i = 0; i < codes.length; i++) {
        const a = _apMap.get(codes[i]);
        if (a && !seen.has(a.iata)) { seen.add(a.iata); scored.push([960 - i * 5, i, a]); }
      }
    }

    for (let i = 0; i < index.length; i++) {
      const r = index[i], uid = isAp ? r.item.iata : r.idx;
      if ((ccF && r.item.cc !== ccF) || seen.has(uid)) continue;
      let sc = 0;
      if (isAp && r.nIata === q) sc = 1000;
      else if (r.nName === q) sc = isAp ? 940 : 1000;
      else for (let a = 0; a < r.nAl.length; a++) if (r.nAl[a] === q) { sc = 980; break; }

      if (!sc && r.nCtry === q) sc = 910;
      if (!sc && isAp && q.length <= 3 && r.nIata.indexOf(q) === 0) sc = 860;
      if (!sc && r.nName.indexOf(q) === 0) sc = 880 - Math.min(40, r.nName.length - q.length);
      if (!sc) for (let a = 0; a < r.nAl.length; a++) if (r.nAl[a].indexOf(q) === 0) sc = Math.max(sc, 850 - Math.min(40, r.nAl[a].length - q.length));
      if (!sc) for (let w = 1; w < r.nW.length; w++) if (r.nW[w].indexOf(q) === 0) { sc = 760; break; }

      if (!sc && multi) {
        let all = true, hit = false, cHit = false;
        for (let t = 0; t < toks.length; t++) {
          const tk = toks[t];
          let ok = (isAp && r.nIata === tk) || r.nName.indexOf(tk) !== -1;
          if (ok) hit = true;
          if (!ok) for (let a = 0; a < r.nAl.length; a++) if (r.nAl[a].indexOf(tk) !== -1) { ok = hit = true; break; }
          if (!ok && (r.nCC === tk || r.nCtry.indexOf(tk) === 0 || (' ' + r.nCtry).indexOf(' ' + tk) !== -1)) ok = cHit = true;
          if (!ok) { all = false; break; }
        }
        if (all && (hit || isAp)) sc = (cHit ? 820 : 720) + (r.nName.indexOf(toks[0]) === 0 ? 30 : 0);
      }

      if (!sc && r.nCC === q) sc = 600;
      if (!sc && r.nName.indexOf(q) !== -1) sc = 520;
      if (!sc) for (let a = 0; a < r.nAl.length; a++) if (r.nAl[a].indexOf(q) !== -1) { sc = 480; break; }
      if (!sc && r.nCtry.indexOf(q) === 0) sc = 350;
      else if (!sc && q.length >= 3 && r.nCtry.indexOf(q) !== -1) sc = 250;
      if (sc) { seen.add(uid); scored.push([sc, r.idx, r.item]); }
    }

    if (scored.length < limit && q.length >= 3) {
      const maxD = q.length >= 6 ? 2 : 1;
      for (let i = 0; i < index.length; i++) {
        const r = index[i], uid = isAp ? r.item.iata : r.idx;
        if (seen.has(uid) || (ccF && r.item.cc !== ccF)) continue;
        let best = isAp ? maxD + 1 : dlDist(q, r.nName, maxD);
        if (best > 1 && (isAp || r.nW.length > 1)) for (let w = 0; w < r.nW.length; w++) { const d = dlDist(q, r.nW[w], maxD); if (d < best) best = d; }
        if (best > 1 && r.nAl.length) for (let a = 0; a < r.nAl.length; a++) { const d = dlDist(q, r.nAl[a], maxD); if (d < best) best = d; }
        if (best <= maxD) scored.push([220 - best * 40, r.idx, r.item]);
      }
    }

    scored.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
    const out = [], n = Math.min(limit, scored.length);
    for (let i = 0; i < n; i++) out.push(scored[i][2]);
    return out;
  }

  // 8. MQCities
  let _cities = null, _cityMap = null, _cityIdx = null, _tzHub = null;

  function initCities() {
    if (_cities) return;
    const list = [], byKey = new Map(), tzHub = new Map(), aKey = new Map(), aName = new Map(), idx = [];
    CITY_ALIAS_RAW.split(';').forEach(function (line) {
      const c = line.indexOf(':'), k = line.slice(0, c), tgt = k.indexOf('|') !== -1 ? aKey : aName, arr = tgt.get(k) || [];
      line.slice(c + 1).split(',').forEach(function (v) { const n = normStr(v); if (n) arr.push(n); });
      tgt.set(k, arr);
    });
    const rows = CITY_RAW.split(';');
    for (let i = 0; i < rows.length; i++) {
      const p = rows[i].split('|'), cc = p[1], tzIdx = +p[4], tz = TZ[tzIdx], ci = CC[cc] || [cc, 'MWL', 'shafi'], key = p[0] + '|' + cc;
      const city = { key: key, name: p[0], cc: cc, country: ci[0], lat: +p[2], lon: +p[3], tz: tz, tzIdx: tzIdx, method: p[5] || ci[1], madhab: ci[2] };
      list.push(city); byKey.set(key, city);
      if (!tzHub.has(tz)) tzHub.set(tz, city);
      const nn = normStr(p[0]);
      idx.push({ item: city, idx: i, nName: nn, nW: nn.split(' '), nCtry: normStr(ci[0]), nCC: cc.toLowerCase(), nAl: aKey.get(key) || aName.get(p[0]) || [] });
    }
    _cities = list; _cityMap = byKey; _tzHub = tzHub; _cityIdx = idx;
  }

  function isLikelyMajorLandmass(a, o) {
    // 1. Australia mainland & Tasmania
    if (a >= -39.2 && a <= -10.8 && o >= 113.0 && o <= 153.7) {
      const inCarpentaria = (a > -16.5 && o > 136.5 && o < 141.4);
      const inBight = (a < -32.4 && o >= 124.0 && o <= 134.5) || (a < -35.6 && o >= 118.5 && o <= 136.5);
      const inNwOffshore = (a > -21.5 && o < 114.0 + (a + 21.8) * 1.55);
      const inNeCoral = (a > -26.0 && o > 142.8 + (-10.8 - a) * 0.76);
      const inSeTasman = (a < -29.0 && o > 153.8 - (-29.0 - a) * 0.42);
      if (!inCarpentaria && !inBight && !inNwOffshore && !inNeCoral && !inSeTasman) return true;
    }
    if (a >= -43.7 && a <= -40.5 && o >= 144.5 && o <= 148.5) return true; // Tasmania

    // 2. New Zealand (North & South Islands)
    if (a >= -41.7 && a <= -34.3 && o >= 172.6 && o <= 178.6) return true; // North Island
    if (a >= -46.8 && a <= -40.5 && o >= 166.4 && o <= 174.4) return true; // South Island

    // 3. Indian Subcontinent, Pakistan, Afghanistan, Nepal, Bangladesh, Sri Lanka & Mainland SE Asia
    if (a >= 5.9 && a <= 9.9 && o >= 79.6 && o <= 81.9) return true; // Sri Lanka
    if (a >= 8.0 && a < 20.5) {
      const wMin = a < 15.5 ? (76.8 - (a - 8.0) * 0.44) : (73.5 - (a - 15.5) * 0.20);
      const eMax = a < 13.5 ? (78.3 + (a - 8.0) * 0.45) : (80.5 + (a - 13.5) * 0.85);
      if (o >= wMin && o <= eMax) return true; // Peninsular India
    }
    if (a >= 20.5 && a < 22.0 && ((o >= 68.8 && o <= 87.2) || (o >= 91.6 && o <= 98.5))) return true;
    if (a >= 22.0 && a < 23.6 && o >= 68.8 && o <= 98.5) return true;
    if (a >= 23.6 && a < 24.8 && o >= 67.2 && o <= 97.5) return true;
    if (a >= 24.8 && a <= 37.5 && o >= 61.0 && o <= 97.5) return true; // Pakistan, N. India, Nepal, Bangladesh
    if (a >= 16.0 && a <= 23.6 && o >= 94.0 && o <= 109.2) return true; // Myanmar, N. Thailand, Laos, N. Vietnam
    if (a >= 10.0 && a < 16.0 && o >= 98.5 && o <= 109.2) return true; // Thailand, Cambodia, S. Vietnam

    // 4. Arabian Peninsula, Levant, Iraq, Iran, Turkey, Caucasus
    const inRedSeaWater = (a >= 12.6 && a <= 27.0 && Math.abs(o - (32.5 + (30.0 - a) * 0.62)) <= 1.15);
    const inPersianGulfWater =
      (a >= 26.4 && a <= 29.6 && o >= 48.8 && o <= 52.6 && a <= 30.2 - (o - 48.8) * 0.65 && a >= 28.8 - (o - 48.8) * 0.85) ||
      (a >= 25.5 && a <= 27.2 && o >= 52.0 && o <= 56.0 && a >= 24.8 + (o - 52.0) * 0.25 && a <= 27.6 - (o - 52.0) * 0.15);
    const inGulfOfOmanWater = (a >= 23.7 && a <= 25.3 && o >= 56.6 && o <= 61.0);
    const inHormuzWater = (a >= 25.7 && a <= 26.9 && o >= 55.8 && o <= 57.0);
    const inCaspianWater = (a >= 37.2 && a <= 46.8 && o >= 50.1 && o <= 53.6);
    if (a >= 12.6 && a <= 32.5 && o >= 34.4 && o <= 59.8) {
      const inSeArabianWater = (o > 45.1 && a < 12.6 + (o - 45.1) * 0.45);
      const inEastMedWater = (a >= 31.6 && o < 35.1);
      if (!inRedSeaWater && !inPersianGulfWater && !inGulfOfOmanWater && !inHormuzWater && !inSeArabianWater && !inEastMedWater) return true;
    }
    if (a >= 36.2 && a <= 41.3 && o >= 26.2 && o <= 44.8) return true; // Turkey / Anatolia
    if (a >= 25.4 && a <= 42.5 && o >= 35.0 && o <= 61.5 && !inPersianGulfWater && !inHormuzWater && !inCaspianWater && !(a >= 31.6 && a <= 36.2 && o < 35.1)) return true;

    // 5. UK, Ireland & Continental Europe (plus Russia)
    if (a >= 50.0 && a <= 58.7 && o >= -5.7 && o <= 1.8 && !(a >= 52.2 && a <= 54.4 && o >= -5.6 && o <= -3.4)) return true; // Great Britain
    if (a >= 51.4 && a <= 55.4 && o >= -10.5 && o <= -5.4) return true; // Ireland
    if (a >= 36.1 && a <= 43.8 && o >= -9.5 && o <= 3.3 && !(a < 40.5 && o > 0.2)) return true; // Iberian Peninsula
    if (a >= 42.6 && a <= 54.8 && o >= -4.8 && o <= 60.0) {
      const inBiscay = (a >= 43.6 && a <= 47.5 && o < -1.5);
      const inAdriatic = (a >= 40.4 && a <= 44.8 && Math.abs(o - (13.2 + (45.2 - a) * 1.1)) <= 1.1);
      const inBlackSea = (a >= 41.4 && a <= 45.8 && o >= 28.5 && o <= 40.8);
      if (!inBiscay && !inAdriatic && !inBlackSea && !inCaspianWater) return true;
    }
    if (a >= 63.3 && a <= 66.6 && o >= -24.6 && o <= -13.4) return true; // Iceland
    if (a >= 37.8 && a <= 45.6 && o >= 7.0 && o <= 16.5 && !(a < 42.5 && o < 10.5) && !(a > 40.5 && a < 44.8 && o > 14.2 + (44.8 - a) * 0.5)) return true; // Italy
    if (a >= 36.8 && a <= 45.0 && o >= 19.0 && o <= 28.5 && !(a < 40.2 && o > 24.2)) return true; // Balkans & Greece
    if (a >= 55.0 && a <= 70.5 && o >= 5.0 && o <= 30.5) {
      const inNorthSeaW = (o < 8.2 && a < 58.2);
      const inBalticW = (a >= 55.2 && a <= 59.8 && o >= 18.8 && o <= 21.2) || (a >= 54.6 && a <= 55.5 && o >= 14.5 && o <= 20.5);
      if (!inNorthSeaW && !inBalticW) return true; // Scandinavia
    }
    if (a >= 54.5 && a <= 68.0 && o >= 21.0 && o <= 140.0) return true; // Russia & Siberia

    // 6. North America (USA, Canada, Mexico, Central America)
    if (a >= 29.2 && a <= 49.5 && o >= -124.5 && o <= -66.5) {
      const inUsAtlOff = (a < 40.5 && o > -81.5 + (a - 25.0) * 0.72);
      const inUsPacOff = (a < 37.5 && o < -122.8 + (37.5 - a) * 1.15);
      if (!inUsAtlOff && !inUsPacOff) return true;
    }
    if (a >= 25.0 && a <= 29.5 && o >= -82.8 && o <= -79.9) return true; // Florida
    if (a >= 43.4 && a <= 52.0 && o >= -67.0 && o <= -52.5) return true; // Atlantic Canada
    if (a >= 49.0 && a <= 69.5 && o >= -165.0 && o <= -55.0) {
      const inHudson = (a >= 51.5 && a <= 63.5 && o >= -94.0 && o <= -78.0);
      const inGulfAlaska = (a < 59.5 && o < -135.0);
      if (!inHudson && !inGulfAlaska) return true;
    }
    if (a >= 15.5 && a <= 29.5 && o >= -108.0 && o <= -96.5) return true; // Mexico
    if (a >= 17.0 && a <= 21.6 && o >= -92.5 && o <= -86.6) return true; // Yucatan
    if (a >= 8.0 && a <= 17.0 && o >= -91.0 && o <= -77.5 && Math.abs(o - (-90.0 + (17.0 - a) * 1.3)) <= 2.5) return true; // Central America

    // 7. South America
    if (a >= -24.5 && a <= 11.2 && o >= -80.5 && o <= -34.8) {
      const inSaPacOff = (a < -5.0 && o < -81.0 + (-5.0 - a) * 0.55);
      const inSaAtlOff = (a < -10.0 && o > -35.0 - (-10.0 - a) * 0.62);
      if (!inSaPacOff && !inSaAtlOff) return true;
    }
    if (a >= -55.0 && a <= -24.0 && o >= -74.0 && o <= -52.5 - (-24.0 - a) * 0.50) return true; // Southern Cone

    // 8. Africa & Madagascar
    if (a >= 29.0 && a <= 37.0 && o >= -9.8 && o <= 11.3) return true; // Maghreb
    if (a >= 22.0 && a <= 33.1 && o >= 11.0 && o <= 34.4 && !inRedSeaWater) return true; // Libya & Egypt
    if (a >= 5.1 && a <= 29.5 && o >= -17.6 && o <= 49.0) {
      const inAdenWater = (a >= 11.2 && a <= 15.8 && o >= 43.0);
      const inNwAtl = (a > 16.0 && o < -16.5);
      if (!inRedSeaWater && !inAdenWater && !inNwAtl) return true;
    }
    if (a >= -34.8 && a <= 5.5 && o >= 9.0 && o <= 40.6) {
      const inGuineaW = (a >= 0.0 && o < 9.3);
      const inSwAtl = (a < -5.0 && o < 12.0 + Math.max(0, -17.0 - a) * 0.35);
      const inSeInd = (a < -26.0 && o > 33.5 - (-26.0 - a) * 0.60);
      if (!inGuineaW && !inSwAtl && !inSeInd) return true;
    }
    if (a >= 0.0 && a <= 11.5 && o >= 40.0 && o <= 51.0 && a >= (o - 41.0) * 0.40) return true; // Somalia / Horn
    if (a >= -25.6 && a <= -12.0 && o >= 43.5 && o <= 50.5) return true; // Madagascar

    // 9. East Asia, Central Asia & Maritime SE Asia
    if (a >= 1.1 && a <= 10.5 && o >= 98.2 && o <= (a <= 4.5 ? 104.3 : 103.6) && o >= 102.7 - (a - 1.2) * 0.65) return true; // Peninsular Malaysia & S. Thailand
    if (a >= -5.9 && a <= 5.8 && o >= 95.1 && o <= 106.1 && Math.abs(o - (95.5 + (5.6 - a) * 0.90)) <= 2.3) return true; // Sumatra
    if (a >= -8.9 && a <= -5.9 && o >= 105.2 && o <= 115.7) return true; // Java & Bali
    if (a >= -3.6 && a <= 7.0 && o >= 109.0 && o <= 118.8) return true; // Borneo
    if (a >= -5.7 && a <= 1.8 && o >= 118.8 && o <= 125.2) return true; // Sulawesi
    if (a >= -10.5 && a <= -0.5 && o >= 131.0 && o <= 150.5) return true; // New Guinea
    if (a >= 5.5 && a <= 18.8 && o >= 119.8 && o <= 126.6) return true; // Philippines
    if (a >= 21.5 && a <= 54.0 && o >= 58.0 && o <= 135.0) {
      const inYellow = (a >= 32.5 && a <= 39.5 && o >= 121.0 && o <= 125.8);
      const inEastChina = (a >= 24.0 && a <= 32.5 && o >= 122.2 && o <= 130.0);
      const inJapanSea = (a >= 35.5 && a <= 48.0 && o >= 129.5 && o <= 139.0);
      if (!inYellow && !inEastChina && !inJapanSea) return true; // China, Mongolia, Central Asia
    }
    if (a >= 21.9 && a <= 25.3 && o >= 120.0 && o <= 122.0) return true; // Taiwan
    if (a >= 34.4 && a <= 42.5 && o >= 125.8 && o <= 129.6) return true; // Korea
    if (a >= 31.0 && a <= 45.5 && o >= 129.8 && o <= 145.6 && !(a > 36.5 && o < 136.5) && !(a < 34.2 && o > 136.5)) return true; // Japan

    return false;
  }

  const MQCities = {
    TZ: TZ, CC: CC,
    all: function () { initCities(); return _cities; },
    byKey: function (key) {
      initCities();
      if (!key) return null;
      const d = _cityMap.get(key);
      if (d) return d;
      const low = String(key).toLowerCase();
      for (let i = 0; i < _cities.length; i++) if (_cities[i].key.toLowerCase() === low) return _cities[i];
      return null;
    },
    getPopular: function () {
      initCities();
      const out = [];
      for (let i = 0; i < POPULAR_KEYS.length; i++) { const c = _cityMap.get(POPULAR_KEYS[i]); if (c) out.push(c); }
      return out;
    },
    listTimezones: function (ms) {
      initCities();
      const t = toMs(ms), out = [];
      for (let i = 0; i < TZ.length; i++) {
        const tz = TZ[i], hub = _tzHub.get(tz), b = getTzBadge(t, tz);
        out.push({ tz: tz, tzIdx: i, primaryCity: hub ? hub.name : tz.split('/').pop().replace(/_/g, ' '), country: hub ? hub.country : '', offMin: b.offMin, utcStr: b.utcStr, label: b.label });
      }
      return out.sort(function (a, b) { return a.offMin - b.offMin || (a.tz < b.tz ? -1 : a.tz > b.tz ? 1 : 0); });
    },
    search: function (query, opts) {
      initCities();
      const lim = typeof opts === 'number' ? opts : ((opts && opts.limit) || 12), q = normStr(query);
      if (!q) {
        const pop = MQCities.getPopular(), ccF = opts && opts.cc ? String(opts.cc).toUpperCase() : null;
        return (ccF ? pop.filter(function (c) { return c.cc === ccF; }) : pop).slice(0, lim);
      }
      return scoreRecords(_cityIdx, q, lim, typeof opts === 'object' ? opts : null);
    },
    nearest: function (lat, lon) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      initCities();
      let best = null, minD = Infinity;
      for (let i = 0; i < _cities.length; i++) { const c = _cities[i], d = havKm(lat, lon, c.lat, c.lon); if (d < minD) { minD = d; best = c; } }
      if (!best) return null;
      const distKm = Math.round(minD * 10) / 10, isExact = distKm <= 25, isNear = distKm <= 100;
      const label = isExact ? best.name : isNear ? ('Near ' + best.name)
        : (Math.abs(lat).toFixed(2) + (lat >= 0 ? '\u00b0N, ' : '\u00b0S, ') + Math.abs(lon).toFixed(2) + (lon >= 0 ? '\u00b0E' : '\u00b0W'));
      return { city: best, distanceKm: distKm, label: label, sublabel: isExact ? best.country : (Math.round(distKm) + ' km from ' + best.name + ', ' + best.country), isExactCity: isExact, isNearCity: isNear };
    },
    classifyOcean: function (lat, lon) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90) return null;
      const o = (((lon + 180) % 360) + 360) % 360 - 180;
      const a = lat;
      if (isLikelyMajorLandmass(a, o)) return null;
      const mk = function (name, shortName, isEnclosedSea) {
        return { name: name, shortName: shortName, isEnclosedSea: isEnclosedSea };
      };

      // 1. Enclosed & marginal seas first (most specific)
      if (a >= 25.5 && a <= 27.1 && o >= 55.6 && o <= 57.2) return mk('Strait of Hormuz', 'Hormuz', true);
      if (a >= 23.8 && a <= 30.5 && o >= 47.8 && o <= 56.5) return mk('Persian Gulf', 'Persian Gulf', true);
      if (a >= 22.0 && a <= 26.0 && o >= 56.5 && o <= 61.5) return mk('Gulf of Oman', 'Gulf of Oman', true);
      if (a >= 12.5 && a <= 30.0 && Math.abs(o - (32.5 + (30.0 - a) * 0.62)) <= 2.6) return mk('Red Sea', 'Red Sea', true);
      if (a >= 10.5 && a <= 15.8 && o >= 43.0 && o <= 51.5) return mk('Gulf of Aden', 'Gulf of Aden', true);
      if (a >= 1.0 && a <= 6.2 && Math.abs(o - (104.2 - (a - 1.0) * 1.15)) <= 2.0) return mk('Strait of Malacca', 'Malacca', true);
      if (a >= 39.8 && a <= 45.8 && o >= 12.2 && o <= 19.8) return mk('Adriatic Sea', 'Adriatic', true);
      if (a >= 35.0 && a <= 41.0 && o >= 22.8 && o <= 27.3) return mk('Aegean Sea', 'Aegean', true);
      if (a >= 40.9 && a <= 47.3 && o >= 27.4 && o <= 41.8) return mk('Black Sea', 'Black Sea', true);
      if (a >= 36.5 && a <= 47.2 && o >= 46.6 && o <= 54.8) return mk('Caspian Sea', 'Caspian', true);
      if (a >= 30.2 && a <= 44.5 && o >= -5.6 && o <= 36.2 && !(a > 41.5 && o < 2.5) && !(a > 42.5 && o > 16.0)) {
        return mk('Mediterranean Sea', 'Mediterranean', true);
      }
      if (a >= 51.3 && a <= 55.4 && o >= -6.4 && o <= -2.8) return mk('Irish Sea', 'Irish Sea', true);
      if (a >= 51.0 && a <= 61.5 && o >= -3.5 && o <= 9.5) return mk('North Sea', 'North Sea', true);
      if (a >= 53.5 && a <= 66.0 && o >= 9.5 && o <= 30.3) return mk('Baltic Sea', 'Baltic Sea', true);
      if (a >= 51.0 && a <= 64.0 && o >= -95.0 && o <= -76.0) return mk('Hudson Bay', 'Hudson Bay', true);
      if (a >= 18.0 && a <= 30.5 && o >= -98.0 && o <= -80.5) return mk('Gulf of Mexico', 'Gulf of Mexico', true);
      if (a >= 8.5 && a <= 22.5 && o >= -88.5 && o <= -59.5) return mk('Caribbean Sea', 'Caribbean', true);
      if (a >= 5.5 && a <= 17.5 && o >= 92.2 && o <= 99.0) return mk('Andaman Sea', 'Andaman Sea', true);
      if (a >= -7.5 && a <= -2.5 && o >= 105.5 && o <= 118.5) return mk('Java Sea', 'Java Sea', true);
      if (a >= -8.5 && a <= -2.0 && o >= 122.0 && o <= 134.0) return mk('Banda Sea', 'Banda Sea', true);
      if (a >= 0.0 && a <= 23.5 && o >= 100.0 && o <= 121.0) return mk('South China Sea', 'S. China Sea', true);
      if (a >= 32.0 && a <= 41.0 && o >= 117.5 && o <= 126.8) return mk('Yellow Sea', 'Yellow Sea', true);
      if (a >= 23.5 && a <= 33.5 && o >= 118.5 && o <= 130.5) return mk('East China Sea', 'E. China Sea', true);
      if (a >= 34.5 && a <= 52.0 && o >= 127.0 && o <= 142.0) return mk('Sea of Japan', 'Sea of Japan', true);
      if (a >= 5.0 && a <= 34.5 && o >= 121.0 && o <= 146.0) return mk('Philippine Sea', 'Philippine Sea', true);
      if (a >= -25.0 && a <= -9.0 && o >= 142.0 && o <= 168.0) return mk('Coral Sea', 'Coral Sea', true);
      if (a >= -47.0 && a <= -25.0 && o >= 147.0 && o <= 174.0) return mk('Tasman Sea', 'Tasman Sea', true);
      if (a >= 51.5 && a <= 66.0 && (o >= 162.0 || o <= -157.0)) return mk('Bering Sea', 'Bering Sea', true);

      // 2. Major sub-basins
      if (a >= 5.0 && a <= 26.0 && o >= 50.0 && o <= 78.0 && !(a > 19.5 && o > 72.8) && !(a > 14.0 && o > 74.5) && !(a > 24.8 && o > 66.8) && !(a > 23.5 && o < 58.2)) {
        return mk('Arabian Sea', 'Arabian Sea', false);
      }
      if (a >= 5.0 && a <= 23.0 && o >= 78.0 && o <= 99.0 && !(a > 16.5 && o < 82.0) && !(a > 20.5 && o < 87.0) && !(a > 13.0 && o > 96.5)) {
        return mk('Bay of Bengal', 'Bay of Bengal', false);
      }
      if (a >= -5.0 && a <= 6.5 && o >= -8.0 && o <= 11.5 && !(a > 4.5 && o > 9.5)) {
        return mk('Gulf of Guinea', 'Gulf of Guinea', false);
      }
      if (a >= -26.0 && a <= -10.0 && o >= 32.0 && o <= 46.0) {
        return mk('Mozambique Channel', 'Mozambique Ch.', false);
      }

      // 3. Polar oceans
      if (a > 66.5) return mk('Arctic Ocean', 'Arctic Ocean', false);
      if (a < -60.0) return mk('Southern Ocean', 'Southern Ocean', false);

      // 4. Exclude deep continental interiors so inland coords return null
      if (a >= 31.0 && a <= 62.0 && o >= -118.0 && o <= -83.0) return null; // Inland North America
      if (a >= -26.0 && a <= 4.0 && o >= -73.0 && o <= -48.0) return null; // Inland South America
      if (a >= 6.0 && a <= 29.0 && o >= -8.0 && o <= 32.0) return null; // Sahara / West-Central Africa
      if (a >= -24.0 && a <= 6.0 && o >= 15.0 && o <= 34.0) return null; // Interior Central/Southern Africa
      if (a >= 16.0 && a <= 32.0 && o >= 39.0 && o <= 50.0) return null; // Interior Arabian Peninsula
      if (a >= 34.0 && a <= 64.0 && o >= 15.0 && o <= 122.0) return null; // Interior Eurasia
      if (a >= 14.0 && a <= 34.0 && o >= 74.0 && o <= 116.0) return null; // Interior India / China
      if (a >= -32.0 && a <= -17.0 && o >= 122.0 && o <= 146.0) return null; // Interior Australia

      // 5. Open oceans
      if (a >= -60.0 && a <= 30.0 && o >= 20.0 && o < 147.0) return mk('Indian Ocean', 'Indian Ocean', false);
      if (a >= 0.0 && a <= 66.5 && o >= -82.0 && o <= 15.0) return mk('North Atlantic Ocean', 'N. Atlantic', false);
      if (a >= -60.0 && a < 0.0 && o >= -68.0 && o < 20.0) return mk('South Atlantic Ocean', 'S. Atlantic', false);
      if (a >= 0.0 && a <= 66.5 && (o >= 120.0 || o < -78.0)) return mk('North Pacific Ocean', 'N. Pacific', false);
      if (a >= -60.0 && a < 0.0 && (o >= 147.0 || o < -68.0)) return mk('South Pacific Ocean', 'S. Pacific', false);
      return null;
    },
    fromDeviceTimezone: function (rawTz) {
      initCities();
      const now = Date.now(), yr = new Date(now).getUTCFullYear();
      const jan = Date.UTC(yr, 0, 15, 12, 0), jul = Date.UTC(yr, 6, 15, 12, 0);
      function bestByOffset(targetOffMin, janOffMin, julOffMin, contPrefix) {
        let best = null, bestSc = Infinity;
        _tzHub.forEach(function (city, z) {
          const offDiff = Math.abs(getOffsetMinutes(now, z) - targetOffMin);
          const dstDiff = Math.abs(getOffsetMinutes(jan, z) - janOffMin) + Math.abs(getOffsetMinutes(jul, z) - julOffMin);
          const sc = offDiff * 100 + dstDiff * 10 + (contPrefix && z.indexOf(contPrefix) === 0 ? 0 : 15);
          if (sc < bestSc) { bestSc = sc; best = city; }
        });
        return best;
      }

      let tz = rawTz;
      const fromDevice = !rawTz;
      if (!tz) { try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { tz = null; } }
      const devOffMin = -new Date(now).getTimezoneOffset();
      const isBareUtc = tz === 'UTC' || tz === 'GMT' || tz === 'Etc/UTC' || tz === 'Etc/GMT';
      if ((!tz || typeof tz !== 'string' || (fromDevice && isBareUtc)) && devOffMin !== 0) {
        const dJan = -new Date(yr, 0, 15, 12, 0).getTimezoneOffset();
        const dJul = -new Date(yr, 6, 15, 12, 0).getTimezoneOffset();
        return bestByOffset(devOffMin, dJan, dJul, null);
      }
      if (!tz || typeof tz !== 'string') return _tzHub.get('Europe/London');
      if (isBareUtc) return _tzHub.get('Europe/London');
      const canon = TZ_LEG[tz] || tz;
      if (_tzHub.has(canon)) return _tzHub.get(canon);
      if (_tzHub.has(tz)) return _tzHub.get(tz);
      if (!validTz(canon)) {
        if (fromDevice && devOffMin !== 0) {
          const dJan = -new Date(yr, 0, 15, 12, 0).getTimezoneOffset();
          const dJul = -new Date(yr, 6, 15, 12, 0).getTimezoneOffset();
          return bestByOffset(devOffMin, dJan, dJul, null);
        }
        return null;
      }
      const target = getOffsetMinutes(now, canon), tJan = getOffsetMinutes(jan, canon), tJul = getOffsetMinutes(jul, canon);
      const cont = canon.split('/')[0] + '/', leaf = normStr(canon.split('/').pop());
      if (leaf) {
        for (let i = 0; i < _cityIdx.length; i++) {
          const r = _cityIdx[i], z = r.item.tz;
          if (r.nName === leaf && z.indexOf(cont) === 0 && getOffsetMinutes(now, z) === target && getOffsetMinutes(jan, z) === tJan && getOffsetMinutes(jul, z) === tJul) {
            return r.item;
          }
        }
      }
      return bestByOffset(target, tJan, tJul, cont);
    },
    parseManualCoords: function (input) {
      if (!input || typeof input !== 'string') return null;
      const s = input.trim();
      if (!s) return null;
      const re = /([NSEWnsew])?\s*([+-]?\d+(?:\.\d+)?)(?:\s*[°ºdD](?:\s*(\d+(?:\.\d+)?)(?:\s*['′’mM](?:\s*(\d+(?:\.\d+)?)(?:\s*["″”]|(?:sec|s(?=\s*[NSEWnsew,;\s]|$)))?)?)?)?)?\s*([NSEWnsew])?/g, pts = [];
      let m;
      while ((m = re.exec(s)) !== null) {
        if (!m[2]) continue;
        const h = (m[1] || m[5] || '').toUpperCase(), deg = parseFloat(m[2]), mn = m[3] ? parseFloat(m[3]) : 0, sc = m[4] ? parseFloat(m[4]) : 0;
        if (!Number.isFinite(deg) || mn >= 60 || sc >= 60) return null;
        let v = Math.abs(deg) + mn / 60 + sc / 3600;
        if (deg < 0) v = -v;
        if (h === 'S' || h === 'W') v = -Math.abs(v);
        else if (h === 'N' || h === 'E') v = Math.abs(v);
        pts.push({ v: v, h: h });
      }
      if (pts.length !== 2) return null;
      let a = pts[0], b = pts[1];
      if ((a.h === 'E' || a.h === 'W') && (b.h === 'N' || b.h === 'S')) { const t = a; a = b; b = t; }
      if (a.h === 'E' || a.h === 'W' || b.h === 'N' || b.h === 'S' || a.v < -90 || a.v > 90 || b.v < -180 || b.v > 180) return null;
      return { lat: +a.v.toFixed(6), lon: +b.v.toFixed(6) };
    },
    safeResolveTz: safeResolveTz, getTargetDate: getTargetDate, getOffsetMinutes: getOffsetMinutes,
    getTzBadge: getTzBadge, formatWallTime: formatWallTime, localDateTimeToUtcMs: localDateTimeToUtcMs
  };

  // 9. MQAirports
  let _airports = null, _apMap = null, _apIdx = null, _apAliasMap = null, _apPresets = null;

  function initAirports() {
    if (_airports) return;
    const list = [], byIata = new Map(), idx = [], perIata = new Map(), aliasMap = new Map();
    AP_ALIAS_RAW.split('|').forEach(function (pair) {
      const c = pair.indexOf(':'), k = normStr(pair.slice(0, c)), codes = pair.slice(c + 1).split(',');
      if (!k) return;
      aliasMap.set(k, codes);
      for (let j = 0; j < codes.length; j++) { const arr = perIata.get(codes[j]) || []; arr.push(k); perIata.set(codes[j], arr); }
    });
    const rows = AP_RAW.split(';');
    for (let i = 0; i < rows.length; i++) {
      const p = rows[i].split('|'), iata = p[0], cc = p[2], tzIdx = +p[5], ci = CC[cc] || [cc, 'MWL', 'shafi'];
      const ap = { iata: iata, name: p[1], cc: cc, country: ci[0], lat: +p[3], lon: +p[4], tz: TZ[tzIdx], tzIdx: tzIdx };
      list.push(ap); byIata.set(iata, ap);
      const nn = normStr(p[1]);
      idx.push({ item: ap, idx: i, nIata: iata.toLowerCase(), nName: nn, nW: nn.split(' '), nCtry: normStr(ci[0]), nCC: cc.toLowerCase(), nAl: perIata.get(iata) || [] });
    }
    _airports = list; _apMap = byIata; _apIdx = idx; _apAliasMap = aliasMap;
  }

  function getAp(iata) {
    initAirports();
    if (!iata) return null;
    if (typeof iata === 'object' && iata.iata) return _apMap.get(String(iata.iata).toUpperCase()) || iata;
    return _apMap.get(String(iata).trim().toUpperCase()) || null;
  }

  function resolvePt(x) { return !x ? null : typeof x === 'string' ? getAp(x) : (typeof x === 'object' && Number.isFinite(x.lat) && Number.isFinite(x.lon)) ? x : null; }
  function apDistKm(a, b) { const pa = resolvePt(a), pb = resolvePt(b); return (pa && pb) ? Math.round(havKm(pa.lat, pa.lon, pb.lat, pb.lon) * 10) / 10 : NaN; }

  function estimateDurationMin(a, b) {
    const pa = resolvePt(a), pb = resolvePt(b);
    if (!pa || !pb) return NaN;
    const d = havKm(pa.lat, pa.lon, pb.lat, pb.lon);
    if (d < 1) return 0;
    const vBase = d < 600 ? 700 + (d / 600) * 90 : d < 2500 ? 790 + ((d - 600) / 1900) * 50 : 840 + Math.min(20, ((d - 2500) / 10000) * 20);
    const la1 = pa.lat * RAD, lo1 = pa.lon * RAD, la2 = pb.lat * RAD, lo2 = pb.lon * RAD;
    const mx = Math.cos(la1) * Math.cos(lo1) + Math.cos(la2) * Math.cos(lo2);
    const my = Math.cos(la1) * Math.sin(lo1) + Math.cos(la2) * Math.sin(lo2);
    const mz = Math.sin(la1) + Math.sin(la2);
    const midLat = (mx * mx + my * my + mz * mz > 1e-9) ? Math.atan2(mz, Math.hypot(mx, my)) * DEG : (pa.lat + pb.lat) * 0.5;
    const dLon = ((pb.lon - pa.lon + 540) % 360) - 180;
    const east = Math.max(-1, Math.min(1, (dLon * RAD * R_KM * Math.cos(midLat * RAD)) / d));
    const vEff = Math.max(550, vBase + east * Math.exp(-Math.pow((Math.abs(midLat) - 42.5) / 15, 2)) * 62);
    return Math.round(((d / vEff) * 60 + 42) / 5) * 5;
  }

  const MQAirports = {
    all: function () { initAirports(); return _airports; },
    get: getAp,
    search: function (query, limit) {
      initAirports();
      const lim = limit || 10, q = normStr(query);
      if (!q) { const out = []; for (let i = 0; i < AP_POP.length && out.length < lim; i++) { const a = _apMap.get(AP_POP[i]); if (a) out.push(a); } return out; }
      return scoreRecords(_apIdx, q, lim, { isAp: true });
    },
    distKm: apDistKm,
    estimateDurationMin: estimateDurationMin,
    presets: function () {
      if (_apPresets) return _apPresets;
      initAirports();
      const out = [];
      for (let i = 0; i < AP_PRESETS.length; i++) {
        const id = AP_PRESETS[i], p = id.split('-'), f = _apMap.get(p[0]), t = _apMap.get(p[1]);
        if (f && t) out.push({ id: id, from: f, to: t, distKm: apDistKm(f, t), durationMin: estimateDurationMin(f, t), label: f.iata + ' \u2192 ' + t.iata });
      }
      _apPresets = out;
      return out;
    },
    nearest: function (lat, lon) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      initAirports();
      let best = null, minD = Infinity;
      for (let i = 0; i < _airports.length; i++) { const a = _airports[i], d = havKm(lat, lon, a.lat, a.lon); if (d < minD) { minD = d; best = a; } }
      return best ? { airport: best, distanceKm: Math.round(minD * 10) / 10 } : null;
    }
  };

  global.MQCities = MQCities;
  global.MQAirports = MQAirports;
})(typeof window !== 'undefined' ? window : globalThis);
