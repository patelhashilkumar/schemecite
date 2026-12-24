// Written by ingest/load.py from ingest/catalog.json.
export const SCHEMES = {
 "pm-kisan": {
  "topics": [
   "farming"
  ],
  "name": {
   "en": "PM-KISAN",
   "hi": "पीएम-किसान",
   "gu": "પીએમ-કિસાન"
  },
  "fact": {
   "amount": "₹6,000",
   "unit": "year",
   "quote": "Rs. 6000 per annum"
  },
  "state": "Central"
 },
 "pmjjby": {
  "topics": [
   "insurance"
  ],
  "name": {
   "en": "PM Jeevan Jyoti Bima",
   "hi": "पीएम जीवन ज्योति बीमा",
   "gu": "પીએમ જીવન જ્યોતિ વીમા"
  },
  "fact": {
   "amount": "₹2 lakh",
   "unit": "life",
   "quote": "₹ 2.00 Lakh"
  },
  "missing": "online",
  "state": "Central"
 },
 "pmsby": {
  "topics": [
   "insurance"
  ],
  "name": {
   "en": "PM Suraksha Bima",
   "hi": "पीएम सुरक्षा बीमा",
   "gu": "પીએમ સુરક્ષા વીમા"
  },
  "fact": {
   "amount": "₹2 lakh",
   "unit": "accident",
   "quote": "Rs. 2 Lakhs"
  },
  "missing": "online",
  "state": "Central"
 },
 "apy": {
  "topics": [
   "pension"
  ],
  "name": {
   "en": "Atal Pension Yojana",
   "hi": "अटल पेंशन योजना",
   "gu": "અટલ પેન્શન યોજના"
  },
  "fact": {
   "amount": "₹1,000–5,000",
   "unit": "month",
   "quote": "Rs. 5000/- per month"
  },
  "missing": "offline",
  "state": "Central"
 },
 "pmuy": {
  "topics": [
   "energy"
  ],
  "name": {
   "en": "Ujjwala Yojana",
   "hi": "उज्ज्वला योजना",
   "gu": "ઉજ્જવલા યોજના"
  },
  "fact": {
   "amount": "₹1,600",
   "unit": "gas",
   "quote": "Rs. 1600 for a connection 14.2kg cylinder"
  },
  "state": "Central"
 },
 "mysy": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "Mukhyamantri Yuva Swavalamban (MYSY)",
   "hi": "मुख्यमंत्री युवा स्वावलंबन (MYSY)",
   "gu": "મુખ્યમંત્રી યુવા સ્વાવલંબન (MYSY)"
  },
  "fact": {
   "amount": "₹2 lakh",
   "unit": "upto",
   "quote": "Rs. 2,00,000/-"
  },
  "state": "Gujarat"
 },
 "ganga-swarupa-pension": {
  "topics": [
   "widow",
   "pension"
  ],
  "name": {
   "en": "Ganga Swarupa Widow Pension",
   "hi": "गंगा स्वरूपा विधवा पेंशन",
   "gu": "ગંગા સ્વરૂપા વિધવા પેન્શન"
  },
  "fact": {
   "amount": "₹1,250",
   "unit": "month",
   "quote": "₹1,250/-"
  },
  "state": "Gujarat"
 },
 "acandabc": {
  "topics": [
   "farming",
   "business"
  ],
  "name": {
   "en": "Agri-Clinics and Agri-Business Centres",
   "hi": "एग्री-क्लिनिक और एग्री-बिज़नेस सेंटर",
   "gu": "એગ્રી-ક્લિનિક અને એગ્રી-બિઝનેસ સેન્ટર"
  },
  "state": "Central"
 },
 "asd": {
  "topics": [
   "girl"
  ],
  "name": {
   "en": "Ashirwad (help for a daughter's wedding)",
   "hi": "आशीर्वाद (बेटी की शादी में मदद)",
   "gu": "આશીર્વાદ (દીકરીના લગ્નમાં સહાય)"
  },
  "fact": {
   "amount": "₹51,000",
   "unit": "once",
   "quote": "₹51,000/-"
  },
  "state": "Punjab"
 },
 "bbgspbocwwb": {
  "topics": [
   "worker",
   "girl"
  ],
  "name": {
   "en": "Balri Birth Gift",
   "hi": "बालड़ी जन्म उपहार",
   "gu": "બાલડી જન્મ ભેટ"
  },
  "fact": {
   "amount": "₹51,000",
   "unit": "once",
   "quote": "₹51,000/-"
  },
  "state": "Punjab"
 },
 "bnlbks": {
  "topics": [
   "girl"
  ],
  "name": {
   "en": "Bebe Nanki Laadli Beti",
   "hi": "बेबे नानकी लाडली बेटी",
   "gu": "બેબે નાનકી લાડલી બેટી"
  },
  "fact": {
   "amount": "₹61,000",
   "unit": "total",
   "quote": "Rs.61,000"
  },
  "state": "Punjab"
 },
 "cbssc-msy": {
  "topics": [
   "business"
  ],
  "name": {
   "en": "Mahila Samriddhi (small loans for women)",
   "hi": "महिला समृद्धि योजना (महिलाओं को छोटा लोन)",
   "gu": "મહિલા સમૃદ્ધિ યોજના (મહિલાઓને નાની લોન)"
  },
  "fact": {
   "amount": "₹1,40,000",
   "unit": "loan",
   "quote": "Rs. 1,40,000/-"
  },
  "state": "Central"
 },
 "cmssg": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "Chief Minister Scholarship",
   "hi": "मुख्यमंत्री छात्रवृत्ति योजना",
   "gu": "મુખ્યમંત્રી શિષ્યવૃત્તિ યોજના"
  },
  "fact": {
   "amount": "₹5 lakh",
   "unit": "upto",
   "quote": "₹5,00,000/-"
  },
  "state": "Gujarat"
 },
 "css-nos-st": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "National Overseas Scholarship for ST students",
   "hi": "राष्ट्रीय विदेश छात्रवृत्ति (एसटी छात्र)",
   "gu": "રાષ્ટ્રીય વિદેશ શિષ્યવૃત્તિ (ST વિદ્યાર્થી)"
  },
  "state": "Central"
 },
 "csss-cus": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "PM-USP College Scholarship",
   "hi": "पीएम-यूएसपी कॉलेज छात्रवृत्ति",
   "gu": "પીએમ-યુએસપી કોલેજ શિષ્યવૃત્તિ"
  },
  "fact": {
   "amount": "₹12,000",
   "unit": "year",
   "quote": "₹12,000/-per annum"
  },
  "state": "Central"
 },
 "dls-punjab": {
  "topics": [
   "business"
  ],
  "name": {
   "en": "Direct Lending Scheme",
   "hi": "सीधा ऋण योजना",
   "gu": "સીધી ધિરાણ યોજના"
  },
  "state": "Punjab"
 },
 "dpiit-is": {
  "topics": [
   "internship"
  ],
  "name": {
   "en": "DPIIT Internship",
   "hi": "डीपीआईआईटी इंटर्नशिप",
   "gu": "DPIIT ઇન્ટર્નશિપ"
  },
  "fact": {
   "amount": "₹10,000",
   "unit": "month",
   "quote": "₹10,000/- per month"
  },
  "state": "Central"
 },
 "dpps": {
  "topics": [
   "disability",
   "pension"
  ],
  "name": {
   "en": "Disabled Person Pension",
   "hi": "विकलांगता पेंशन योजना",
   "gu": "દિવ્યાંગ પેન્શન યોજના"
  },
  "fact": {
   "amount": "₹1,500",
   "unit": "month",
   "quote": "₹ 1,500/- per month"
  },
  "state": "Punjab"
 },
 "eotmaf": {
  "topics": [
   "farming"
  ],
  "name": {
   "en": "Milch Animal Farm (1 to 20 animals)",
   "hi": "दुधारू पशु फ़ार्म (1 से 20 पशु)",
   "gu": "દુધાળા પશુ ફાર્મ (1 થી 20 પશુ)"
  },
  "state": "Gujarat"
 },
 "eps": {
  "topics": [
   "pension"
  ],
  "name": {
   "en": "Employees' Pension Scheme",
   "hi": "कर्मचारी पेंशन योजना",
   "gu": "કર્મચારી પેન્શન યોજના"
  },
  "state": "Central"
 },
 "fesg": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "Foreign Education Loan",
   "hi": "विदेश शिक्षा लोन योजना",
   "gu": "વિદેશ અભ્યાસ લોન યોજના"
  },
  "fact": {
   "amount": "₹15 lakh",
   "unit": "loan",
   "quote": "₹15,00,000/-"
  },
  "state": "Gujarat"
 },
 "fsss": {
  "topics": [
   "farming"
  ],
  "name": {
   "en": "Farm Storage Structure",
   "hi": "खेत भंडारण गोदाम योजना",
   "gu": "ખેતર સંગ્રહ ગોડાઉન યોજના"
  },
  "state": "Gujarat"
 },
 "fwpspbocwwb": {
  "topics": [
   "worker",
   "widow"
  ],
  "name": {
   "en": "Family / Widow Pension for Workers' Families",
   "hi": "मज़दूर परिवार / विधवा पेंशन",
   "gu": "શ્રમિક પરિવાર / વિધવા પેન્શન"
  },
  "state": "Punjab"
 },
 "gobardhan": {
  "topics": [
   "farming",
   "energy"
  ],
  "name": {
   "en": "GOBARdhan (biogas from farm waste)",
   "hi": "गोबरधन (गोबर और कचरे से गैस)",
   "gu": "ગોબરધન (છાણ અને કચરામાંથી ગેસ)"
  },
  "state": "Central"
 },
 "hhs": {
  "topics": [
   "home"
  ],
  "name": {
   "en": "Halpati Housing",
   "hi": "हलपति आवास योजना",
   "gu": "હળપતિ આવાસ યોજના"
  },
  "fact": {
   "amount": "₹1,20,000",
   "unit": "once",
   "quote": "₹1,20,000"
  },
  "state": "Gujarat"
 },
 "hmcpf": {
  "topics": [
   "health"
  ],
  "name": {
   "en": "Cancer Patient Fund",
   "hi": "कैंसर मरीज़ कोष",
   "gu": "કેન્સર દર્દી ફંડ"
  },
  "fact": {
   "amount": "₹5 lakh",
   "unit": "upto",
   "quote": "₹5,00,000/-"
  },
  "state": "Central"
 },
 "hssgbocwwb": {
  "topics": [
   "home",
   "worker"
  ],
  "name": {
   "en": "Housing Subsidy for Workers",
   "hi": "श्रमिक आवास सब्सिडी",
   "gu": "શ્રમિક આવાસ સબસિડી"
  },
  "fact": {
   "amount": "₹1,50,000",
   "unit": "total",
   "quote": "₹1,50,000/-"
  },
  "state": "Gujarat"
 },
 "igndps": {
  "topics": [
   "disability",
   "pension"
  ],
  "name": {
   "en": "Indira Gandhi Disability Pension",
   "hi": "इंदिरा गांधी विकलांगता पेंशन",
   "gu": "ઇન્દિરા ગાંધી દિવ્યાંગ પેન્શન"
  },
  "fact": {
   "amount": "₹300",
   "unit": "month",
   "quote": "Rs.300/- per month"
  },
  "state": "Central"
 },
 "igndpsp": {
  "topics": [
   "disability",
   "pension"
  ],
  "name": {
   "en": "Indira Gandhi Disability Pension",
   "hi": "इंदिरा गांधी विकलांगता पेंशन",
   "gu": "ઇન્દિરા ગાંધી દિવ્યાંગ પેન્શન"
  },
  "fact": {
   "amount": "₹300",
   "unit": "month",
   "quote": "Rs. 300/- per month"
  },
  "state": "Punjab"
 },
 "ignoapsp": {
  "topics": [
   "pension"
  ],
  "name": {
   "en": "Indira Gandhi Old Age Pension",
   "hi": "इंदिरा गांधी वृद्धावस्था पेंशन",
   "gu": "ઇન્દિરા ગાંધી વૃદ્ધાવસ્થા પેન્શન"
  },
  "fact": {
   "amount": "₹200",
   "unit": "month",
   "quote": "₹200/- month"
  },
  "state": "Punjab"
 },
 "ignwps": {
  "topics": [
   "widow",
   "pension"
  ],
  "name": {
   "en": "Indira Gandhi Widow Pension",
   "hi": "इंदिरा गांधी विधवा पेंशन",
   "gu": "ઇન્દિરા ગાંધી વિધવા પેન્શન"
  },
  "fact": {
   "amount": "₹300",
   "unit": "month",
   "quote": "Rs.300/- per month"
  },
  "state": "Central"
 },
 "ignwpsp": {
  "topics": [
   "widow",
   "pension"
  ],
  "name": {
   "en": "Indira Gandhi Widow Pension",
   "hi": "इंदिरा गांधी विधवा पेंशन",
   "gu": "ઇન્દિરા ગાંધી વિધવા પેન્શન"
  },
  "fact": {
   "amount": "₹300",
   "unit": "month",
   "quote": "₹300/- per month"
  },
  "state": "Punjab"
 },
 "issoel": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "Interest Help on Education Loans",
   "hi": "शिक्षा लोन ब्याज सहायता",
   "gu": "શિક્ષણ લોન વ્યાજ સહાય"
  },
  "state": "Gujarat"
 },
 "jsy1": {
  "topics": [
   "mother"
  ],
  "name": {
   "en": "Janani Suraksha (hospital birth)",
   "hi": "जननी सुरक्षा (अस्पताल में प्रसव)",
   "gu": "જનની સુરક્ષા (હોસ્પિટલમાં પ્રસૂતિ)"
  },
  "fact": {
   "amount": "₹1,400",
   "unit": "upto",
   "quote": "₹1,400/-"
  },
  "state": "Central"
 },
 "kcc": {
  "topics": [
   "farming"
  ],
  "name": {
   "en": "Kisan Credit Card",
   "hi": "किसान क्रेडिट कार्ड",
   "gu": "કિસાન ક્રેડિટ કાર્ડ"
  },
  "state": "Central"
 },
 "masgbocwwb": {
  "topics": [
   "mother",
   "worker"
  ],
  "name": {
   "en": "Maternity Help for Workers",
   "hi": "श्रमिक प्रसूति सहायता",
   "gu": "શ્રમિક પ્રસૂતિ સહાય"
  },
  "fact": {
   "amount": "₹6,000",
   "unit": "once",
   "quote": "₹6,000/-"
  },
  "state": "Gujarat"
 },
 "mbspbocwwb": {
  "topics": [
   "mother",
   "worker"
  ],
  "name": {
   "en": "Maternity Benefit for Workers",
   "hi": "श्रमिक मातृत्व लाभ",
   "gu": "શ્રમિક માતૃત્વ લાભ"
  },
  "fact": {
   "amount": "₹21,000",
   "unit": "child",
   "quote": "₹21,000/- per child"
  },
  "state": "Punjab"
 },
 "mbvs": {
  "topics": [
   "study",
   "girl"
  ],
  "name": {
   "en": "Mai Bhago Vidya (free bicycle)",
   "hi": "माई भागो विद्या (मुफ्त साइकिल)",
   "gu": "માઈ ભાગો વિદ્યા (મફત સાયકલ)"
  },
  "state": "Punjab"
 },
 "mdiis": {
  "topics": [
   "internship"
  ],
  "name": {
   "en": "Digital India Internship",
   "hi": "डिजिटल इंडिया इंटर्नशिप",
   "gu": "ડિજિટલ ઇન્ડિયા ઇન્ટર્નશિપ"
  },
  "fact": {
   "amount": "₹10,000",
   "unit": "month",
   "quote": "₹10,000/- per month"
  },
  "state": "Central"
 },
 "mmsby": {
  "topics": [
   "health",
   "insurance"
  ],
  "name": {
   "en": "Mukh Mantri Sehat Bima",
   "hi": "मुख्यमंत्री सेहत बीमा",
   "gu": "મુખ્યમંત્રી સેહત વીમા"
  },
  "fact": {
   "amount": "₹5 lakh",
   "unit": "health",
   "quote": "₹5,00,000/-"
  },
  "state": "Punjab"
 },
 "msssgc": {
  "topics": [
   "study",
   "girl"
  ],
  "name": {
   "en": "CBSE Single Girl Child Scholarship",
   "hi": "सीबीएसई इकलौती बेटी छात्रवृत्ति",
   "gu": "CBSE એકમાત્ર દીકરી શિષ્યવૃત્તિ"
  },
  "fact": {
   "amount": "₹500",
   "unit": "month",
   "quote": "₹500/-"
  },
  "state": "Central"
 },
 "msydaadc": {
  "topics": [
   "business"
  ],
  "name": {
   "en": "Mahila Samruddhi (business loan)",
   "hi": "महिला समृद्धि (व्यवसाय लोन)",
   "gu": "મહિલા સમૃદ્ધિ (ધંધા માટે લોન)"
  },
  "fact": {
   "amount": "₹50,000",
   "unit": "loan",
   "quote": "₹50,000/-"
  },
  "state": "Gujarat"
 },
 "nfbs": {
  "topics": [
   "widow"
  ],
  "name": {
   "en": "National Family Benefit",
   "hi": "राष्ट्रीय पारिवारिक लाभ",
   "gu": "રાષ્ટ્રીય કુટુંબ સહાય"
  },
  "fact": {
   "amount": "₹20,000",
   "unit": "once",
   "quote": "₹ 20000/"
  },
  "state": "Central"
 },
 "nfbsp": {
  "topics": [
   "widow"
  ],
  "name": {
   "en": "National Family Benefit",
   "hi": "राष्ट्रीय पारिवारिक लाभ",
   "gu": "રાષ્ટ્રીય કુટુંબ સહાય"
  },
  "fact": {
   "amount": "₹20,000",
   "unit": "once",
   "quote": "₹20,000/-"
  },
  "state": "Punjab"
 },
 "nhis": {
  "topics": [
   "disability",
   "health",
   "insurance"
  ],
  "name": {
   "en": "Niramaya Health Insurance",
   "hi": "निरामया स्वास्थ्य बीमा",
   "gu": "નિરામયા આરોગ્ય વીમો"
  },
  "fact": {
   "amount": "₹1 lakh",
   "unit": "health",
   "quote": "₹1,00,000/-"
  },
  "state": "Central"
 },
 "niti-i": {
  "topics": [
   "internship"
  ],
  "name": {
   "en": "NITI Aayog Internship",
   "hi": "नीति आयोग इंटर्नशिप",
   "gu": "નીતિ આયોગ ઇન્ટર્નશિપ"
  },
  "state": "Central"
 },
 "nmmss": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "National Means-cum-Merit Scholarship",
   "hi": "राष्ट्रीय मीन्स-कम-मेरिट छात्रवृत्ति",
   "gu": "નેશનલ મીન્સ-કમ-મેરિટ શિષ્યવૃત્તિ"
  },
  "fact": {
   "amount": "₹12,000",
   "unit": "year",
   "quote": "₹12,000/- per annum"
  },
  "state": "Central"
 },
 "nps-tsep": {
  "topics": [
   "pension",
   "business"
  ],
  "name": {
   "en": "Traders and Self-Employed Pension",
   "hi": "व्यापारी और स्वरोज़गार पेंशन",
   "gu": "વેપારી અને સ્વરોજગાર પેન્શન"
  },
  "fact": {
   "amount": "₹3,000",
   "unit": "month",
   "quote": "₹3,000/-"
  },
  "state": "Central"
 },
 "nsap-ignoaps": {
  "topics": [
   "pension"
  ],
  "name": {
   "en": "Indira Gandhi Old Age Pension",
   "hi": "इंदिरा गांधी वृद्धावस्था पेंशन",
   "gu": "ઇન્દિરા ગાંધી વૃદ્ધાવસ્થા પેન્શન"
  },
  "fact": {
   "amount": "₹200",
   "unit": "month",
   "quote": "₹ 200"
  },
  "state": "Central"
 },
 "nsfpgs": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "National Post Graduate Scholarship",
   "hi": "राष्ट्रीय स्नातकोत्तर छात्रवृत्ति",
   "gu": "રાષ્ટ્રીય અનુસ્નાતક શિષ્યવૃત્તિ"
  },
  "fact": {
   "amount": "₹15,000",
   "unit": "month",
   "quote": "Rs.15,000/- per month"
  },
  "state": "Central"
 },
 "nss-g": {
  "topics": [
   "mother"
  ],
  "name": {
   "en": "NAMO Shree",
   "hi": "नमो श्री योजना",
   "gu": "નમો શ્રી યોજના"
  },
  "fact": {
   "amount": "₹12,000",
   "unit": "total",
   "quote": "₹12,000/-"
  },
  "state": "Gujarat"
 },
 "pahal-dbtl": {
  "topics": [
   "energy"
  ],
  "name": {
   "en": "PAHAL (gas subsidy in your bank)",
   "hi": "पहल (गैस सब्सिडी बैंक खाते में)",
   "gu": "પહલ (ગેસ સબસિડી બેંક ખાતામાં)"
  },
  "state": "Central"
 },
 "pdpspbocwwb": {
  "topics": [
   "disability",
   "worker"
  ],
  "name": {
   "en": "Disability Pension for Workers",
   "hi": "श्रमिक स्थायी विकलांगता पेंशन",
   "gu": "શ્રમિક કાયમી દિવ્યાંગતા પેન્શન"
  },
  "fact": {
   "amount": "₹2,000",
   "unit": "month",
   "quote": "₹2,000/- Per Month"
  },
  "state": "Punjab"
 },
 "pg-igssgc": {
  "topics": [
   "study",
   "girl"
  ],
  "name": {
   "en": "Indira Gandhi Single Girl Child Scholarship",
   "hi": "इंदिरा गांधी इकलौती बेटी छात्रवृत्ति",
   "gu": "ઇન્દિરા ગાંધી એકમાત્ર દીકરી શિષ્યવૃત્તિ"
  },
  "fact": {
   "amount": "₹36,200",
   "unit": "year",
   "quote": "₹36,200/- per annum"
  },
  "state": "Central"
 },
 "pm-gkay": {
  "topics": [
   "food"
  ],
  "name": {
   "en": "Garib Kalyan Anna (free ration)",
   "hi": "गरीब कल्याण अन्न (मुफ्त राशन)",
   "gu": "ગરીબ કલ્યાણ અન્ન (મફત રાશન)"
  },
  "state": "Central"
 },
 "pm-kusum": {
  "topics": [
   "farming",
   "energy"
  ],
  "name": {
   "en": "PM-KUSUM (solar pumps)",
   "hi": "पीएम-कुसुम (सोलर पंप)",
   "gu": "પીએમ-કુસુમ (સોલાર પંપ)"
  },
  "state": "Central"
 },
 "pm-poshan": {
  "topics": [
   "food"
  ],
  "name": {
   "en": "PM POSHAN (school meals)",
   "hi": "पीएम पोषण (स्कूल में भोजन)",
   "gu": "પીએમ પોષણ (શાળામાં ભોજન)"
  },
  "state": "Central"
 },
 "pm-svanidhi": {
  "topics": [
   "business"
  ],
  "name": {
   "en": "PM SVANidhi (street vendor loan)",
   "hi": "पीएम स्वनिधि (रेहड़ी-पटरी लोन)",
   "gu": "પીએમ સ્વનિધિ (ફેરિયા લોન)"
  },
  "fact": {
   "amount": "₹10,000",
   "unit": "loan",
   "quote": "₹10,000"
  },
  "state": "Central"
 },
 "pm-sym": {
  "topics": [
   "pension",
   "worker"
  ],
  "name": {
   "en": "PM Shram Yogi Maan-dhan",
   "hi": "पीएम श्रम योगी मानधन",
   "gu": "પીએમ શ્રમ યોગી માનધન"
  },
  "fact": {
   "amount": "₹3,000",
   "unit": "month",
   "quote": "₹3,000/- per month"
  },
  "state": "Central"
 },
 "pm-uspycsiss": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "PM-USP Education Loan Interest Help",
   "hi": "पीएम-यूएसपी शिक्षा लोन ब्याज सहायता",
   "gu": "પીએમ-યુએસપી શિક્ષણ લોન વ્યાજ સહાય"
  },
  "state": "Central"
 },
 "pm-yasasvipmsobcebcdnts": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "PM-YASASVI Post-Matric Scholarship",
   "hi": "पीएम-यशस्वी पोस्ट-मैट्रिक छात्रवृत्ति",
   "gu": "પીએમ-યશસ્વી પોસ્ટ-મેટ્રિક શિષ્યવૃત્તિ"
  },
  "state": "Central"
 },
 "pm-yasasvitcseobcebcdnts": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "PM-YASASVI Top Class School",
   "hi": "पीएम-यशस्वी टॉप क्लास स्कूल",
   "gu": "પીએમ-યશસ્વી ટોપ ક્લાસ સ્કૂલ"
  },
  "fact": {
   "amount": "₹75,000",
   "unit": "upto",
   "quote": "₹75,000/- per annum"
  },
  "state": "Central"
 },
 "pmay-g": {
  "topics": [
   "home"
  ],
  "name": {
   "en": "PM Awas Gramin (village house)",
   "hi": "पीएम आवास ग्रामीण (गाँव का घर)",
   "gu": "પીએમ આવાસ ગ્રામીણ (ગામનું ઘર)"
  },
  "fact": {
   "amount": "₹1,20,000",
   "unit": "once",
   "quote": "₹ 1,20,000"
  },
  "state": "Central"
 },
 "pmay-u": {
  "topics": [
   "home"
  ],
  "name": {
   "en": "PM Awas Urban (city house)",
   "hi": "पीएम आवास शहरी (शहर का घर)",
   "gu": "પીએમ આવાસ શહેરી (શહેરનું ઘર)"
  },
  "state": "Central"
 },
 "pmbjp": {
  "topics": [
   "business",
   "health"
  ],
  "name": {
   "en": "Jan Aushadhi (low-cost medicine shops)",
   "hi": "जन औषधि (सस्ती दवा की दुकान)",
   "gu": "જન ઔષધિ (સસ્તી દવાની દુકાન)"
  },
  "state": "Central"
 },
 "pmegp": {
  "topics": [
   "business"
  ],
  "name": {
   "en": "PMEGP (start a small business)",
   "hi": "पीएमईजीपी (छोटा उद्योग शुरू करें)",
   "gu": "PMEGP (નાનો ઉદ્યોગ શરૂ કરો)"
  },
  "state": "Central"
 },
 "pmfby": {
  "topics": [
   "farming",
   "insurance"
  ],
  "name": {
   "en": "PM Fasal Bima (crop insurance)",
   "hi": "पीएम फसल बीमा",
   "gu": "પીએમ ફસલ વીમા (પાક વીમો)"
  },
  "state": "Central"
 },
 "pmis": {
  "topics": [
   "internship"
  ],
  "name": {
   "en": "PM Internship",
   "hi": "पीएम इंटर्नशिप योजना",
   "gu": "પીએમ ઇન્ટર્નશિપ યોજના"
  },
  "fact": {
   "amount": "₹4,500",
   "unit": "month",
   "quote": "₹4500/-"
  },
  "state": "Central"
 },
 "pmksypdmc": {
  "topics": [
   "farming"
  ],
  "name": {
   "en": "Per Drop More Crop (drip irrigation)",
   "hi": "पर ड्रॉप मोर क्रॉप (ड्रिप सिंचाई)",
   "gu": "પર ડ્રોપ મોર ક્રોપ (ટપક સિંચાઈ)"
  },
  "state": "Central"
 },
 "pmmsy": {
  "topics": [
   "farming"
  ],
  "name": {
   "en": "PM Matsya Sampada (fish farming)",
   "hi": "पीएम मत्स्य संपदा (मछली पालन)",
   "gu": "પીએમ મત્સ્ય સંપદા (મત્સ્ય ઉછેર)"
  },
  "state": "Central"
 },
 "pmmvy": {
  "topics": [
   "mother"
  ],
  "name": {
   "en": "PM Matru Vandana",
   "hi": "पीएम मातृ वंदना",
   "gu": "પીએમ માતૃ વંદના"
  },
  "state": "Central"
 },
 "pmmy": {
  "topics": [
   "business"
  ],
  "name": {
   "en": "PM Mudra Loan",
   "hi": "पीएम मुद्रा लोन",
   "gu": "પીએમ મુદ્રા લોન"
  },
  "fact": {
   "amount": "₹20 lakh",
   "unit": "loan",
   "quote": "Rs. 20 lak"
  },
  "state": "Central"
 },
 "pmsfss": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "Post-Matric Scholarship for SC students",
   "hi": "पोस्ट-मैट्रिक छात्रवृत्ति (एससी छात्र)",
   "gu": "પોસ્ટ-મેટ્રિક શિષ્યવૃત્તિ (SC વિદ્યાર્થી)"
  },
  "state": "Central"
 },
 "pmsgmb": {
  "topics": [
   "energy",
   "home"
  ],
  "name": {
   "en": "PM Surya Ghar (rooftop solar)",
   "hi": "पीएम सूर्य घर (छत पर सोलर)",
   "gu": "પીએમ સૂર્ય ઘર (છત પર સોલાર)"
  },
  "fact": {
   "amount": "₹78,000",
   "unit": "upto",
   "quote": "₹ 78,000/-"
  },
  "state": "Central"
 },
 "pmss": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "PM Scholarship (ex-servicemen's children)",
   "hi": "पीएम छात्रवृत्ति (पूर्व सैनिकों के बच्चे)",
   "gu": "પીએમ શિષ્યવૃત્તિ (પૂર્વ સૈનિકોનાં બાળકો)"
  },
  "state": "Central"
 },
 "pmssrpf": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "PM Scholarship (Railway Protection Force)",
   "hi": "पीएम छात्रवृत्ति (रेलवे सुरक्षा बल)",
   "gu": "પીએમ શિષ્યવૃત્તિ (રેલવે સુરક્ષા દળ)"
  },
  "state": "Central"
 },
 "pmsswsutpp": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "PM Scholarship (state police families)",
   "hi": "पीएम छात्रवृत्ति (राज्य पुलिस परिवार)",
   "gu": "પીએમ શિષ્યવૃત્તિ (રાજ્ય પોલીસ પરિવાર)"
  },
  "state": "Central"
 },
 "pmv": {
  "topics": [
   "business",
   "worker"
  ],
  "name": {
   "en": "PM Vishwakarma (artisans)",
   "hi": "पीएम विश्वकर्मा (कारीगर)",
   "gu": "પીએમ વિશ્વકર્મા (કારીગરો)"
  },
  "fact": {
   "amount": "₹15,000",
   "unit": "tools",
   "quote": "₹ 15,000 grant"
  },
  "state": "Central"
 },
 "pmvs": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "PM Vidyalaxmi (education loan)",
   "hi": "पीएम विद्यालक्ष्मी (शिक्षा लोन)",
   "gu": "પીએમ વિદ્યાલક્ષ્મી (શિક્ષણ લોન)"
  },
  "state": "Central"
 },
 "post-dis": {
  "topics": [
   "disability",
   "study"
  ],
  "name": {
   "en": "Post-Matric Scholarship (disability)",
   "hi": "पोस्ट-मैट्रिक छात्रवृत्ति (दिव्यांग छात्र)",
   "gu": "પોસ્ટ-મેટ્રિક શિષ્યવૃત્તિ (દિવ્યાંગ વિદ્યાર્થી)"
  },
  "state": "Central"
 },
 "pre-sc": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "Pre-Matric Scholarship for SC students (class 9-10)",
   "hi": "प्री-मैट्रिक छात्रवृत्ति (एससी, कक्षा 9-10)",
   "gu": "પ્રી-મેટ્રિક શિષ્યવૃત્તિ (SC, ધોરણ 9-10)"
  },
  "state": "Central"
 },
 "psgs-deg": {
  "topics": [
   "study",
   "girl"
  ],
  "name": {
   "en": "Pragati Scholarship (girls, technical degree)",
   "hi": "प्रगति छात्रवृत्ति (छात्राएँ, तकनीकी डिग्री)",
   "gu": "પ્રગતિ શિષ્યવૃત્તિ (છોકરીઓ, ટેકનિકલ ડિગ્રી)"
  },
  "fact": {
   "amount": "₹50,000",
   "unit": "year",
   "quote": "₹ 50,000/- per annum"
  },
  "state": "Central"
 },
 "psscsbg": {
  "topics": [
   "study"
  ],
  "name": {
   "en": "Post SSC Scholarship",
   "hi": "पोस्ट एसएससी छात्रवृत्ति",
   "gu": "પોસ્ટ SSC શિષ્યવૃત્તિ"
  },
  "fact": {
   "amount": "₹5,000",
   "unit": "upto",
   "quote": "₹5,000/-"
  },
  "state": "Gujarat"
 },
 "sak-deg": {
  "topics": [
   "disability",
   "study"
  ],
  "name": {
   "en": "Saksham Scholarship",
   "hi": "सक्षम छात्रवृत्ति",
   "gu": "સક્ષમ શિષ્યવૃત્તિ"
  },
  "fact": {
   "amount": "₹50,000",
   "unit": "year",
   "quote": "₹50,000/- per annum"
  },
  "state": "Central"
 },
 "sapsf": {
  "topics": [
   "farming"
  ],
  "name": {
   "en": "Smartphone Help for Farmers",
   "hi": "किसानों को स्मार्टफ़ोन सहायता",
   "gu": "ખેડૂતોને સ્માર્ટફોન સહાય"
  },
  "state": "Gujarat"
 },
 "saygbocwwb": {
  "topics": [
   "food",
   "worker"
  ],
  "name": {
   "en": "Shramik Annapurna (₹5 meals)",
   "hi": "श्रमिक अन्नपूर्णा (₹5 में भोजन)",
   "gu": "શ્રમિક અન્નપૂર્ણા (₹5માં ભોજન)"
  },
  "fact": {
   "amount": "₹5",
   "unit": "meal",
   "quote": "₹5/- per meal"
  },
  "state": "Gujarat"
 },
 "smam": {
  "topics": [
   "farming"
  ],
  "name": {
   "en": "Farm Machinery Help",
   "hi": "कृषि मशीन सहायता",
   "gu": "કૃષિ મશીનરી સહાય"
  },
  "state": "Central"
 },
 "spay": {
  "topics": [
   "home"
  ],
  "name": {
   "en": "Sardar Patel Awas",
   "hi": "सरदार पटेल आवास",
   "gu": "સરદાર પટેલ આવાસ"
  },
  "state": "Gujarat"
 },
 "spesdp": {
  "topics": [
   "disability"
  ],
  "name": {
   "en": "Electric Scooter for Disabled Persons",
   "hi": "दिव्यांगों के लिए इलेक्ट्रिक स्कूटर",
   "gu": "દિવ્યાંગો માટે ઇલેક્ટ્રિક સ્કૂટર"
  },
  "state": "Gujarat"
 },
 "spy-gbocwwb": {
  "topics": [
   "worker"
  ],
  "name": {
   "en": "Shramik Parivahan (bus pass)",
   "hi": "श्रमिक परिवहन (बस पास)",
   "gu": "શ્રમિક પરિવહન (બસ પાસ)"
  },
  "state": "Gujarat"
 },
 "ssdcws": {
  "topics": [
   "girl"
  ],
  "name": {
   "en": "Satfera Samuh Lagna (group wedding)",
   "hi": "सात फेरा समूह लग्न (सामूहिक विवाह)",
   "gu": "સાત ફેરા સમૂહ લગ્ન"
  },
  "fact": {
   "amount": "₹12,000",
   "unit": "once",
   "quote": "₹12,000"
  },
  "state": "Gujarat"
 },
 "sspboceeb": {
  "topics": [
   "worker",
   "study"
  ],
  "name": {
   "en": "Stipend for Workers' Children",
   "hi": "मज़दूरों के बच्चों को वजीफ़ा",
   "gu": "શ્રમિકોનાં બાળકોને સ્ટાઇપેન્ડ"
  },
  "state": "Punjab"
 },
 "sspbocwwb": {
  "topics": [
   "worker",
   "girl"
  ],
  "name": {
   "en": "Shagun (daughter's wedding)",
   "hi": "शगुन (बेटी की शादी)",
   "gu": "શગુન (દીકરીના લગ્ન)"
  },
  "fact": {
   "amount": "₹31,000",
   "unit": "once",
   "quote": "₹31,000/-"
  },
  "state": "Punjab"
 },
 "sui": {
  "topics": [
   "business"
  ],
  "name": {
   "en": "Stand-Up India Loan",
   "hi": "स्टैंड-अप इंडिया लोन",
   "gu": "સ્ટેન્ડ-અપ ઇન્ડિયા લોન"
  },
  "state": "Central"
 },
 "suvesfwpbocwwb": {
  "topics": [
   "worker"
  ],
  "name": {
   "en": "Skill Training for Workers",
   "hi": "मज़दूरों को कौशल प्रशिक्षण",
   "gu": "શ્રમિકોને કૌશલ્ય તાલીમ"
  },
  "state": "Punjab"
 },
 "svsgcfrss": {
  "topics": [
   "study",
   "girl"
  ],
  "name": {
   "en": "Swami Vivekananda Single Girl Fellowship",
   "hi": "स्वामी विवेकानंद इकलौती बेटी फ़ेलोशिप",
   "gu": "સ્વામી વિવેકાનંદ એકમાત્ર દીકરી ફેલોશિપ"
  },
  "fact": {
   "amount": "₹25,000",
   "unit": "month",
   "quote": "₹25,000/- per month"
  },
  "state": "Central"
 },
 "vcsgbocwwb": {
  "topics": [
   "worker",
   "study"
  ],
  "name": {
   "en": "Coaching Fees for Workers' Children",
   "hi": "श्रमिकों के बच्चों की कोचिंग फ़ीस",
   "gu": "શ્રમિકોનાં બાળકોની કોચિંગ ફી"
  },
  "state": "Gujarat"
 }
};
