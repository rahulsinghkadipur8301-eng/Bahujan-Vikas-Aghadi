import { LocalizedText, TimelineMilestone } from './types';

export const PARTY_IDENTITY = {
  fullName: {
    mr: 'बहुजन विकास आघाडी',
    en: 'Bahujan Vikas Aaghadi',
    hi: 'बहुजन विकास आघाडी'
  },
  registeredSpellingNote: {
    mr: 'निवडणूक आयोगाच्या नोंदींमध्ये "Bahujan Vikas Aghadi" / "Bahujan Vikas Aaghadi" (लघुरूप: BVA) असे नोंदवले गेले आहे; हे नाव वंचित बहुजन आघाडी (VBA) पेक्षा स्वतंत्र आहे.',
    en: 'Consistently identified as Bahujan Vikas Aghadi / Bahujan Vikas Aaghadi (BVA), distinct from the separate political party Vanchit Bahujan Aghadi (VBA).',
    hi: 'निर्वाचन आयोग के अभिलेखों में इसे बहुजन विकास आघाडी (BVA) के रूप में दर्ज किया गया है, जो वंचित बहुजन आघाडी (VBA) से पूर्णतः भिन्न है।'
  },
  shortName: 'BVA',
  symbol: {
    mr: 'शिट्टी (Whistle)',
    en: 'Whistle (शिट्टी)',
    hi: 'सीटी (Whistle / शिट्टी)'
  },
  registrationDate: {
    mr: '६ मार्च २००७ (भारत निवडणूक आयोग नोंद)',
    en: '6 March 2007 (Election Commission of India record)',
    hi: '6 मार्च 2007 (भारत निर्वाचन आयोग अभिलेख)'
  },
  registrationStatus: {
    mr: 'नोंदणीकृत अमान्यताप्राप्त राजकीय पक्ष (उद्धृत निवडणूक आयोग विवरणपत्रानुसार)',
    en: 'Registered unrecognised political party (as recorded in the cited Election Commission filing)',
    hi: 'पंजीकृत गैर-मान्यता प्राप्त राजनीतिक दल (उद्धृत निर्वाचन आयोग विवरण के अनुसार)'
  },
  regionAssociation: {
    mr: 'वसई, विरार, नालासोपारा आणि पालघर जिल्हा (महाराष्ट्र)',
    en: 'Vasai, Virar, Nalasopara and the wider Palghar district, Maharashtra',
    hi: 'वसई, विरार, नालासोपारा और पालघर जिला, महाराष्ट्र'
  },
  filingAddressHistorical: {
    mr: 'A/301, आरती अपार्टमेंट, वरताळ रोड, विरार (पश्चिम), तालुका वसई, जिल्हा पालघर (२०२३–२४ च्या निवडणूक विवरणपत्रात नमूद; अद्ययावत कार्यालयीन पत्त्याची खातरजमा अपेक्षित)',
    en: 'A/301, Aarti Apartment, Vartal Road, Virar (West), Taluka Vasai, District Palghar (shown in the 2023–24 contribution filing; confirm current operational headquarters before official publication)',
    hi: 'A/301, आरती अपार्टमेंट, वरताल रोड, विरार (पश्चिम), तालुका वसई, जिला पालघर (2023–24 के अभिलेख में दर्ज; प्रकाशन से पूर्व वर्तमान मुख्यालय की पुष्टि आवश्यक)'
  },
  officialWebsite: 'https://www.bahujanvikasaghadi.com/',
  introParagraph: {
    mr: 'बहुजन विकास आघाडी ही महाराष्ट्रातील वसई–विरार प्रदेशात रुजलेली एक प्रादेशिक राजकीय संघटना आहे. तिचा इतिहास या प्रदेशातील राजकीय प्रतिनिधित्व तसेच पक्षाच्या ऐतिहासिक नोंदींमध्ये वर्णन केलेल्या शैक्षणिक, सांस्कृतिक, सामाजिक आणि पायाभूत सुविधांशी संबंधित उपक्रमांशी घट्ट जोडलेला आहे.',
    en: 'Bahujan Vikas Aaghadi is a regional political organization rooted in the Vasai–Virar region of Maharashtra. Its history is closely associated with political representation in the region and with educational, cultural, social and infrastructure-related activities described in the party’s historical accounts.',
    hi: 'बहुजन विकास आघाडी महाराष्ट्र के वसई–विरार क्षेत्र में जड़ें जमाने वाला एक क्षेत्रीय राजनीतिक संगठन है। इसका इतिहास इस क्षेत्र के राजनीतिक प्रतिनिधित्व और दल के ऐतिहासिक अभिलेखों में वर्णित शैक्षणिक, सांस्कृतिक, सामाजिक तथा बुनियादी ढांचे से जुड़े उपक्रमों से गहराई से जुड़ा है।'
  },
  conceptDisclosure: {
    mr: 'स्वतंत्र संकल्पना प्रात्यक्षिक: अधिकृत पक्ष मान्यतेपर्यंत हे संकेतस्थळ बविआ नेतृत्वासमोर सादरीकरणासाठी तयार केलेली स्वतंत्र संशोधन-आधारित डिजिटल संकल्पना आहे.',
    en: 'Independent Concept Presentation: Until formally authorized by BVA leadership, this portal is an independent, source-grounded digital concept and does not claim official party status.',
    hi: 'स्वतंत्र अवधारणा प्रस्तुति: दल नेतृत्व की औपचारिक स्वीकृति तक यह पोर्टल एक स्वतंत्र, स्रोत-आधारित डिजिटल अवधारणा है और आधिकारिक दलीय दर्जे का दावा नहीं करता।'
  },
  historicalDistinctions: [
    {
      title: {
        mr: 'नोंदणीपूर्व प्रादेशिक राजकीय पार्श्वभूमी',
        en: 'Pre-Registration Regional Political Background',
        hi: 'पंजीकरण-पूर्व क्षेत्रीय राजनीतिक पृष्ठभूमि'
      },
      body: {
        mr: '६ मार्च २००७ रोजी निवडणूक आयोगाकडे अधिकृत नोंदणी होण्यापूर्वी, १९९० पासून हितेंद्र ठाकूर यांची वसई विधानसभा मतदारसंघातील राजकीय कारकीर्द आणि स्थानिक शैक्षणिक व सामाजिक चळवळी कार्यरत होत्या. ही पार्श्वभूमी नोंदणीच्या तारखेपेक्षा स्वतंत्रपणे मांडली जाते.',
        en: 'Before formal Election Commission registration on 6 March 2007, Hitendra Thakur’s public and electoral career in Vasai and regional civic movements operated across the former municipal areas of Vasai, Virar, Nalasopara and Navghar-Manikpur. This background is kept distinct from the party’s legal registration date.',
        hi: '6 मार्च 2007 को औपचारिक पंजीकरण से पहले, 1990 के दशक से हितेंद्र ठाकुर का वसई विधानसभा में राजनीतिक जीवन और स्थानीय सामाजिक-शैक्षणिक गतिविधियाँ सक्रिय थीं। इसे कानूनी स्थापना तिथि से अलग प्रस्तुत किया गया है।'
      }
    },
    {
      title: {
        mr: 'पक्ष कार्य, ट्रस्ट संस्था आणि शासकीय प्राधिकरणे यातील स्पष्ट भेद',
        en: 'Clear Separation of Party, Charitable Trusts & Government Bodies',
        hi: 'दल, धर्मार्थ न्यास और सरकारी प्राधिकरणों का स्पष्ट पृथक्करण'
      },
      body: {
        mr: 'या अभिलेखात बविआचे राजकीय कार्य, VIVA ठाकूर चॅरिटेबल ट्रस्टसारख्या स्वतंत्र संस्थांचे शैक्षणिक-सामाजिक उपक्रम, वसई-विरार शहर महानगरपालिका (VVCMC) ची नागरी कामे आणि MMRDA चे प्रादेशिक प्रकल्प यांना स्वतंत्र श्रेय दिले आहे.',
        en: 'Throughout this archive, BVA political activities, programmes run by independent charitable trusts (such as VIVA Thakur Charitable Trust), VVCMC municipal works, and MMRDA/state-government infrastructure projects are attributed separately to their actual implementing bodies.',
        hi: 'इस संपूर्ण अभिलेख में बविआ की राजनीतिक गतिविधियों, स्वतंत्र धर्मार्थ न्यासों (जैसे VIVA ठाकुर चैरिटेबल ट्रस्ट) के कार्यों, VVCMC के नगर निगम प्रकल्पों और MMRDA की क्षेत्रीय परियोजनाओं को अलग-अलग श्रेय दिया गया है।'
      }
    }
  ]
};

export const HISTORICAL_TIMELINE: TimelineMilestone[] = [
  {
    id: 'pre-registration-roots',
    year: '1990s',
    exactDate: 'Pre-2007 Political Background',
    era: 'pre-registration',
    title: {
      mr: 'नोंदणीपूर्व प्रादेशिक राजकीय पार्श्वभूमी व शैक्षणिक-सामाजिक चळवळ',
      en: 'Pre-Registration Regional Political Background & Civic Roots',
      hi: 'पंजीकरण-पूर्व क्षेत्रीय राजनीतिक पृष्ठभूमि और नागरिक आंदोलन'
    },
    summary: {
      mr: 'वसई, विरार, नालासोपारा आणि नवघर-माणिकपूर या पूर्व नगरपालिकांमध्ये स्थानिक प्रतिनिधित्व, शिक्षण आणि कला-क्रीडा उपक्रमांचा विस्तार.',
      en: 'Hitendra Thakur’s early legislative career in Vasai and regional educational, cultural and Vasai Kala-Krida initiatives predating formal ECI party registration.',
      hi: 'वसई, विरार, नालासोपारा और नवघर-माणिकपुर क्षेत्र में हितेंद्र ठाकुर का प्रारंभिक विधायी सफर तथा शैक्षणिक-सांस्कृतिक पहल।'
    },
    detail: {
      mr: 'अधिकृत पक्ष परिचय आणि चरित्रानुसार, १९९० च्या सुमारास वसई कला-क्रीडा महोत्सव, स्थानिक शाळा-महाविद्यालयीन उपक्रम आणि पाणीप्रश्नावरील पाठपुरावा सुरू झाला. ही नोंदणीपूर्व राजकीय पार्श्वभूमी असून तिला कायदेशीर स्थापना तारीख मानले जात नाही.',
      en: 'Official party and biographical accounts trace regional grassroots mobilization, Vasai Kala-Krida Mahotsav (origins placed around 1990), and educational institutions to this era. These pre-2007 activities are documented strictly as pre-registration political background rather than a formal party founding date.',
      hi: 'दलीय और जीवनी अभिलेखों के अनुसार लगभग 1990 में वसई कला-क्रीडा महोत्सव, स्थानीय शिक्षा संस्थानों और जल-आपूर्ति अभियानों की शुरुआत हुई। इसे कानूनी स्थापना तिथि न मानकर पंजीकरण-पूर्व पृष्ठभूमि के रूप में दर्ज किया गया है।'
    },
    contentStatus: 'attributed',
    imageSrc: '/images/conceptual/timeline_1990s_roots.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · १९९० च्या दशकातील वसई–विरार प्रादेशिक सामाजिक व शैक्षणिक पार्श्वभूमी',
      en: 'Conceptual Archival Illustration · 1990s Vasai–Virar coastal & civic grassroots era',
      hi: 'संकल्पनात्मक चित्र · 1990 के दशक की वसई–विरार क्षेत्रीय सामाजिक पृष्ठभूमि'
    },
    sourceIds: ['bva-about', 'ht-work'],
    relatedRoute: 'about'
  },
  {
    id: 'eci-registration-2007',
    year: '2007',
    exactDate: '6 March 2007',
    era: 'formation',
    title: {
      mr: 'भारत निवडणूक आयोगाकडे बहुजन विकास आघाडीची अधिकृत नोंदणी',
      en: 'Formal Election Commission Registration of Bahujan Vikas Aghadi',
      hi: 'भारत निर्वाचन आयोग में बहुजन विकास आघाडी का औपचारिक पंजीकरण'
    },
    summary: {
      mr: '६ मार्च २००७ रोजी बहुजन विकास आघाडीची नोंदणीकृत अमान्यताप्राप्त राजकीय पक्ष म्हणून निवडणूक आयोगाकडे नोंद.',
      en: 'Election Commission of India filings record 6 March 2007 as the official registration date of Bahujan Vikas Aghadi with its historic Whistle symbol.',
      hi: 'निर्वाचन आयोग के दस्तावेजों में 6 मार्च 2007 को बहुजन विकास आघाडी के औपचारिक पंजीकरण की तिथि दर्ज है।'
    },
    detail: {
      mr: 'मुख्य निवडणूक अधिकारी, महाराष्ट्र यांच्या २०२३–२४ च्या पक्षीय योगदान विवरणपत्र (PDF) मध्ये ६ मार्च २००७ ही नोंदणी तारीख स्पष्टपणे नोंदवली आहे. या टप्प्यापासून प्रादेशिक चळवळीला अधिकृत पक्षीय स्वरूप प्राप्त झाले.',
      en: 'The party contribution filing published by the Chief Electoral Officer, Maharashtra explicitly records 6 March 2007 as the registration date for Bahujan Vikas Aghadi, establishing its formal legal identity as a registered unrecognised political party.',
      hi: 'मुख्य निर्वाचन अधिकारी, महाराष्ट्र द्वारा प्रकाशित 2023–24 के अभिलेख में 6 मार्च 2007 को पंजीकरण तिथि और पंजीकृत गैर-मान्यता प्राप्त दल के रूप में स्थिति दर्ज है।'
    },
    contentStatus: 'verified',
    imageSrc: '/images/conceptual/timeline_2007_registration.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · ६ मार्च २००७ भारत निवडणूक आयोग नोंदणी व शिट्टी चिन्ह वारसा',
      en: 'Conceptual Archival Illustration · 6 March 2007 ECI registration milestone',
      hi: 'संकल्पनात्मक चित्र · 6 मार्च 2007 निर्वाचन आयोग पंजीकरण पड़ाव'
    },
    sourceIds: ['eci-registration-2023-24', 'bva-about'],
    relatedRoute: 'about'
  },
  {
    id: 'employment-cell-2013',
    year: '2013',
    exactDate: '3 October 2013',
    era: 'formation',
    title: {
      mr: 'बविआ-संलग्न रोजगार कक्ष संकेतस्थळाचा शुभारंभ (ऐतिहासिक नोंद)',
      en: 'Launch of BVA-Associated Employment Cell Website (Historical Record)',
      hi: 'बविआ-संबद्ध रोजगार प्रकोष्ठ वेबसाइट का शुभारंभ (ऐतिहासिक अभिलेख)'
    },
    summary: {
      mr: '३ ऑक्टोबर २०१३ च्या टाइम्स ऑफ इंडिया वृत्तानुसार स्थानिक तरुणांसाठी रोजगार कक्ष संकेतस्थळाची सुरुवात.',
      en: 'A 3 October 2013 Times of India report documented the launch of a BVA-associated employment-cell website for local youth.',
      hi: '3 अक्टूबर 2013 की टाइम्स ऑफ इंडिया रिपोर्ट में बविआ से जुड़े रोजगार प्रकोष्ठ की वेबसाइट लॉन्च होने का उल्लेख है।'
    },
    detail: {
      mr: 'ही नोंद ३ ऑक्टोबर २०१३ च्या वृत्तपत्रीय अहवालावर आधारित ऐतिहासिक उपक्रम म्हणून जतन केली आहे. अद्ययावत पुष्टीशिवाय हा रोजगार कक्ष सध्या सुरू असल्याचा दावा केला जात नाही.',
      en: 'Preserved strictly as a dated historical initiative corroborated by the 2013 press report. Without updated party confirmation, this archive does not claim the employment portal remains currently operational.',
      hi: 'इसे 2013 की प्रेस रिपोर्ट पर आधारित ऐतिहासिक पहल के रूप में प्रस्तुत किया गया है; अद्यतन पुष्टि के बिना इसे वर्तमान में सक्रिय नहीं बताया गया है।'
    },
    contentStatus: 'verified',
    imageSrc: '/images/conceptual/timeline_2013_employment.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · ३ ऑक्टोबर २०१३ रोजगार कक्ष संकेतस्थळ ऐतिहासिक नोंद',
      en: 'Conceptual Archival Illustration · 2013 regional youth employment outreach milestone',
      hi: 'संकल्पनात्मक चित्र · 2013 युवा रोजगार प्रकोष्ठ ऐतिहासिक पहल'
    },
    sourceIds: ['toi-employment-2013'],
    relatedRoute: 'work'
  },
  {
    id: 'vvcmc-2015',
    year: '2015',
    exactDate: '2015 VVCMC General Election',
    era: 'municipal',
    title: {
      mr: 'वसई-विरार शहर महानगरपालिका निवडणूक २०१५ — भक्कम बहुमत',
      en: '2015 VVCMC Municipal Election — Decisive Municipal Majority',
      hi: '2015 वसई-विरार महानगरपालिका चुनाव — प्रचंड बहुमत'
    },
    summary: {
      mr: '११५ पैकी प्रचंड बहुमत मिळवून वसई-विरार महानगरपालिकेत बविआचे भक्कम वर्चस्व (१०८ विरुद्ध १०६ जागांच्या आकडेवारीची नोंद).',
      en: 'BVA achieved a sweeping majority in the 115-seat Vasai–Virar City Municipal Corporation; media archives report 108/115 (Hindustan Times) and 106/115 (contemporary reports).',
      hi: '115 सदस्यीय वसई-विरार महानगरपालिका में बविआ ने भारी बहुमत हासिल किया (स्रोत रिपोर्टों में 108/115 और 106/115 का अंतर दर्ज है)।'
    },
    detail: {
      mr: '२०१५ च्या महानगरपालिका निवडणुकीत बविआने विरोधी पक्षांना मागे टाकत मोठा विजय मिळवला. वेगवेगळ्या वृत्तपत्रांमध्ये १०८/११५ (हिंदुस्तान टाइम्स) आणि १०६/११५ (समकालीन अहवाल) अशी आकडेवारी आढळत असल्याने अधिकृत राज्य निवडणूक आयोगाच्या अंतिम तक्त्यानुसार पडताळणी टीप दिली आहे.',
      en: 'BVA secured a commanding majority across the 115-member VVCMC civic body in 2015. Because secondary press reports cite both 108 of 115 and 106 of 115 seats, this archive transparently flags the seat count for reconciliation against the official Maharashtra State Election Commission gazette.',
      hi: '2015 के मनपा चुनाव में बविआ ने निर्णायक बहुमत प्राप्त किया। विभिन्न रिपोर्टों में 108/115 और 106/115 दोनों संख्याएँ मिलने के कारण आधिकारिक राज्य निर्वाचन आयोग के अंतिम राजपत्र से मिलान का उल्लेख किया गया है।'
    },
    reconciliationNote: {
      mr: 'आकडेवारी पडताळणी टीप: संशोधन दस्तऐवजात १०८/११५ तर समकालीन वृत्तांमध्ये १०६/११५ जागांचा उल्लेख आहे; अधिकृत राज्य निवडणूक आयोग तक्त्याशी मिलान प्रलंबित.',
      en: 'Reconciliation Notice: The dossier cites 108/115 (Hindustan Times) whereas several 2015 contemporary reports cite 106/115; verify against SEC final ward returns.',
      hi: 'सत्यापन नोट: शोध दस्तावेज़ में 108/115 तथा समकालीन रिपोर्टों में 106/115 का उल्लेख है; राज्य निर्वाचन आयोग के अंतिम रिकॉर्ड से मिलान आवश्यक है।'
    },
    contentStatus: 'disputed',
    imageSrc: '/images/verified/vasai_road_station.jpg',
    imageCaption: {
      mr: 'वसई-विरार नागरी प्रशासन व महानगरपालिका कालखंडातील दृश्य',
      en: 'Vasai–Virar civic landscape and municipal governance milestone',
      hi: 'वसई-विरार नगर प्रशासन और शहरी विकास का दृश्य'
    },
    sourceIds: ['toi-2015-vvcmc', 'maha-sec'],
    relatedRoute: 'elections'
  },
  {
    id: 'assembly-2019',
    year: '2019',
    exactDate: 'October–November 2019',
    era: 'assembly',
    title: {
      mr: '२०१९ महाराष्ट्र विधानसभा: वसई, नालासोपारा आणि बोईसरमध्ये तीनही जागांवर प्रतिनिधित्व',
      en: '2019 Maharashtra Assembly: Representation Across Vasai, Nalasopara & Boisar',
      hi: '2019 महाराष्ट्र विधानसभा: वसई, नालासोपारा और बोईसर में प्रतिनिधित्व'
    },
    summary: {
      mr: 'हितेंद्र ठाकूर (वसई), क्षितिज ठाकूर (नालासोपारा) आणि राजेश रघुनाथ पाटील (बोईसर) यांनी २०१९–२०२४ विधानसभा कार्यकाळात प्रतिनिधित्व केले.',
      en: 'Hitendra Thakur (Vasai), Kshitij Thakur (Nalasopara), and Rajesh Raghunath Patil (Boisar, term beginning 28 Nov 2019 per PRS India) represented BVA in the 14th Maharashtra Legislative Assembly.',
      hi: 'हितेंद्र ठाकुर (वसई), क्षितिज ठाकुर (नालासोपारा) और राजेश रघुनाथ पाटिल (बोईसर) ने 2019–2024 विधानसभा सत्र में बविआ का प्रतिनिधित्व किया।'
    },
    detail: {
      mr: '२०१९ च्या विधानसभा निवडणुकीत बविआने पालघर जिल्ह्यातील तीन विधानसभा मतदारसंघांमध्ये विजय मिळवत राज्य विधीमंडळात स्थानिक पाणी, रेल्वे आणि नागरी प्रश्न मांडले.',
      en: 'During the 2019–2024 term, BVA held three Palghar-district Assembly seats, raising regional water, suburban transport, and civic infrastructure concerns in the Maharashtra Vidhan Sabha.',
      hi: '2019–2024 के कार्यकाल में बविआ ने पालघर जिले की तीन विधानसभा सीटों पर जीत दर्ज कर क्षेत्रीय जल, रेल और नागरिक मुद्दों को सदन में उठाया।'
    },
    contentStatus: 'verified',
    imageSrc: '/images/verified/nalasopara_station.jpg',
    imageCaption: {
      mr: '२०१९ विधीमंडळ प्रतिनिधित्व व प्रादेशिक नेतृत्वाचा टप्पा',
      en: '2019–2024 legislative representation across Vasai, Nalasopara and Boisar',
      hi: '2019–2024 विधानसभा प्रतिनिधित्व का अभिलेखीय दृश्य'
    },
    sourceIds: ['ceo-maharashtra', 'prs-rajesh-patil'],
    relatedRoute: 'leadership'
  },
  {
    id: 'vvcmc-2026',
    year: '2026',
    exactDate: '17 January 2026',
    era: 'recent',
    title: {
      mr: 'जानेवारी २०२६ VVCMC महानगरपालिका निवडणूक — ११५ पैकी ७१ जागांसह बहुमत',
      en: 'January 2026 VVCMC Municipal Election — Clear Majority (71 of 115 Seats)',
      hi: 'जनवरी 2026 VVCMC मनपा चुनाव — 115 में से 71 सीटों के साथ स्पष्ट बहुमत'
    },
    summary: {
      mr: '१७ जानेवारी २०२६ रोजी वसई-विरार शहर महानगरपालिकेत बविआने ११५ पैकी ७१ जागा जिंकून बहुमत मिळवले; भाजप-शिवसेना युतीला ४४ जागा मिळाल्या.',
      en: 'Hindustan Times and Maharashtra State Election Commission party-wise results record BVA winning 71 of 115 VVCMC seats (BJP–Shiv Sena alliance: 44 seats).',
      hi: 'हिंदुस्तान टाइम्स और महाराष्ट्र राज्य निर्वाचन आयोग की दल-वार तालिका में बविआ को 115 में से 71 सीटें और भाजपा-शिवसेना गठबंधन को 44 सीटें दर्ज की गई हैं।'
    },
    detail: {
      mr: 'जानेवारी २०२६ मध्ये झालेल्या वसई-विरार शहर महानगरपालिकेच्या सार्वत्रिक निवडणुकीत बविआने ११५ पैकी ७१ जागा जिंकून ६१.७% स्पष्ट बहुमत प्राप्त केले. ही नोंद एक सत्यापित महापालिका निकाल म्हणून मांडली असून सुरू असलेल्या नागरी प्रकल्पांची स्थिती स्वतंत्र विकास विभागात दर्शवली आहे.',
      en: 'In the January 2026 municipal general election, BVA secured a clear 71-of-115 seat majority (61.7%) in the Vasai–Virar City Municipal Corporation. Presented strictly as a verified civic mandate—ongoing infrastructure works are tracked separately in the Development section.',
      hi: 'जनवरी 2026 के नगर निगम आम चुनाव में बविआ ने 115 में से 71 सीटें (61.7%) जीतकर स्पष्ट बहुमत प्राप्त किया। इसे सत्यापित नगर निगम परिणाम के रूप में दर्ज किया गया है।'
    },
    reconciliationNote: {
      mr: 'अधिकृत राज्य निवडणूक आयोग प्रभागनिहाय अंतिम तक्त्याशी पडताळणी संदर्भ जोडला आहे.',
      en: 'Cross-referenced with Hindustan Times (17 Jan 2026) and the Maharashtra State Election Commission party-wise portal.',
      hi: 'हिंदुस्तान टाइम्स (17 जनवरी 2026) एवं राज्य निर्वाचन आयोग के पोर्टल से सत्यापित।'
    },
    contentStatus: 'verified',
    imageSrc: '/images/conceptual/timeline_2026_civic_mandate.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · जानेवारी २०२६ वसई–विरार महापालिका (७१/११५) नागरी जनादेश',
      en: 'Conceptual Archival Illustration · January 2026 VVCMC 71/115 civic mandate',
      hi: 'संकल्पनात्मक चित्र · जनवरी 2026 VVCMC 71/115 नगर निगम जनादेश'
    },
    sourceIds: ['ht-2026-vvcmc', 'maha-sec'],
    relatedRoute: 'elections'
  }
];

export const ORGANISATION_STRUCTURE: {
  id: string;
  title: LocalizedText;
  scope: LocalizedText;
  statusNote: LocalizedText;
}[] = [
  {
    id: 'central-leadership',
    title: {
      mr: 'मध्यवर्ती व प्रमुख पक्ष नेतृत्व',
      en: 'Central & Principal Leadership',
      hi: 'केंद्रीय एवं प्रमुख दल नेतृत्व'
    },
    scope: {
      mr: 'हितेंद्र विष्णू ठाकूर (प्रमुख राजकीय नेते), क्षितिज ठाकूर (राजकीय नेते) आणि राजेश रघुनाथ पाटील (नेते) हे सार्वजनिक नोंदींमध्ये स्थापित प्रमुख नेतृत्व आहेत.',
      en: 'Hitendra Vishnu Thakur, Kshitij Thakur and Rajesh Raghunath Patil are publicly verified principal political figures; formal current internal party office designations await party confirmation.',
      hi: 'हितेंद्र विष्णु ठाकुर, क्षितिज ठाकुर और राजेश रघुनाथ पाटिल सार्वजनिक अभिलेखों में स्थापित प्रमुख नेता हैं; वर्तमान दलीय पदों की औपचारिक पुष्टि प्रतीक्षित है।'
    },
    statusNote: {
      mr: 'प्रमुख नेते प्रमाणित · अंतर्गत पदनामांची अधिकृत यादी अपेक्षित',
      en: 'Principal figures verified · Official internal designation roster pending',
      hi: 'प्रमुख नेता सत्यापित · आधिकारिक पदनाम सूची प्रतीक्षित'
    }
  },
  {
    id: 'district-palghar',
    title: {
      mr: 'पालघर जिल्हा व राज्यस्तरीय संघटना',
      en: 'Palghar District & State-Level Organisation',
      hi: 'पालघर जिला एवं राज्य-स्तरीय संगठन'
    },
    scope: {
      mr: 'वसई, विरार, नालासोपारा तसेच पालघर, बोईसर आणि डहाणू परिसरातील संघटनात्मक घटक. अधिकृत जिल्हा पदाधिकाऱ्यांची प्रमाणित यादी पक्षाकडून प्राप्त झाल्यावर येथे प्रकाशित केली जाईल.',
      en: 'Regional organisational footprint spanning Vasai–Virar, Boisar, Palghar and Dahanu. Authorised district and state office-bearers will be listed once supplied by the party office.',
      hi: 'वसई–विरार, बोईसर, पालघर और डहाणू क्षेत्र में संगठनात्मक विस्तार। अधिकृत पदाधिकारियों की सूची दल कार्यालय से प्राप्त होने पर जोड़ी जाएगी।'
    },
    statusNote: {
      mr: 'अधिकृत यादी प्रलंबित (काल्पनिक नावे टाळली आहेत)',
      en: 'Awaiting authorised party roster (no fabricated profiles displayed)',
      hi: 'अधिकृत सूची प्रतीक्षित (कोई काल्पनिक नाम नहीं)'
    }
  },
  {
    id: 'local-units',
    title: {
      mr: 'वसई तालुका, विरार व नालासोपारा स्थानिक विभाग',
      en: 'Vasai Taluka, Virar & Nalasopara Local Units',
      hi: 'वसई तालुका, विरार एवं नालासोपारा स्थानीय इकाइयाँ'
    },
    scope: {
      mr: 'नागरी व ग्रामीण प्रभागांतील शाखा, वॉर्ड समन्वयक आणि स्थानिक कार्यकर्ते रचना.',
      en: 'Local civic and rural coordination units across Vasai East/West, Virar East/West, Nalasopara East/West, Naigaon and coastal belts.',
      hi: 'वसई, विरार, नालासोपारा, नायगांव और तटीय क्षेत्रों की स्थानीय समन्वय इकाइयाँ।'
    },
    statusNote: {
      mr: 'पक्ष कार्यालयाकडून प्रमाणित तपशील संकलन सुरू',
      en: 'Structured slot ready for authorised ward & branch directory',
      hi: 'अधिकृत वार्ड एवं शाखा सूची के लिए संरचित अनुभाग'
    }
  },
  {
    id: 'municipal-wings',
    title: {
      mr: 'महानगरपालिका नगरसेवक, युवा आघाडी व महिला आघाडी',
      en: 'Municipal Representatives, Youth Wing & Women’s Organisation',
      hi: 'नगर निगम पार्षद, युवा मोर्चा एवं महिला संगठन'
    },
    scope: {
      mr: 'जानेवारी २०२६ च्या VVCMC निवडणुकीत निवडून आलेल्या ७१ नगरसेवकांची प्रभागनिहाय अधिकृत यादी, तसेच युवा व महिला आघाडीचे प्रमाणित पदाधिकारी येथे अद्ययावत करण्याची रचना.',
      en: 'Dedicated directory architecture for the 71 VVCMC municipal corporators (Jan 2026 mandate), Youth Organisation and Women’s Organisation—populated strictly from verified official rosters.',
      hi: 'जनवरी 2026 में निर्वाचित 71 VVCMC पार्षदों, युवा संगठन और महिला संगठन के लिए सत्यापित निर्देशिका संरचना।'
    },
    statusNote: {
      mr: 'प्रभागनिहाय अधिकृत यादी व छायाचित्रे संकलन टप्पा',
      en: 'Ward-wise verified corporator & wing roster required before publication',
      hi: 'प्रकाशन से पूर्व वार्ड-वार सत्यापित सूची आवश्यक'
    }
  }
];

export const CONTENT_COLLECTION_CHECKLIST: {
  group: LocalizedText;
  items: LocalizedText[];
}[] = [
  {
    group: {
      mr: 'पक्ष व संघटना तपशील',
      en: 'Party & Organisational Records',
      hi: 'दल एवं संगठनात्मक अभिलेख'
    },
    items: [
      {
        mr: 'अधिकृत अद्ययावत पक्ष घटना व संघटनात्मक दस्तऐवज',
        en: 'Official current party constitution or organisational document',
        hi: 'आधिकारिक वर्तमान दल संविधान एवं संगठनात्मक दस्तावेज़'
      },
      {
        mr: 'प्रमाणित जिल्हा, तालुका व प्रभाग पदाधिकारी यादी',
        en: 'Verified current office-bearer list (state, Palghar district, Vasai taluka, local units)',
        hi: 'सत्यापित वर्तमान पदाधिकारी सूची (राज्य, पालघर जिला, वसई तालुका)'
      },
      {
        mr: 'सद्यस्थितीतील मध्यवर्ती कार्यालयाचा पत्ता व संपर्क क्रमांक',
        en: 'Confirmed current headquarters address, telephone and official email',
        hi: 'वर्तमान मुख्यालय का सत्यापित पता, दूरभाष और आधिकारिक ईमेल'
      }
    ]
  },
  {
    group: {
      mr: 'नेतृत्व, नगरसेवक व विकासकामे',
      en: 'Leadership, Corporators & Project Orders',
      hi: 'नेतृत्व, पार्षद एवं परियोजना आदेश'
    },
    items: [
      {
        mr: '७१ निर्वाचित VVCMC नगरसेवकांची प्रभागनिहाय अधिकृत यादी व छायाचित्रे',
        en: 'Current municipal corporator list with ward numbers and authorised portraits',
        hi: 'वार्ड संख्या एवं अधिकृत चित्रों सहित वर्तमान पार्षदों की सूची'
      },
      {
        mr: 'आमदार निधी (MLA LAD) व मनपा पूर्णत्व प्रमाणपत्रे / शासकीय जीआर',
        en: 'MLA Local Area Development Fund records, municipal work orders & GRs',
        hi: 'विधायक निधि विवरण, नगर निगम कार्यादेश एवं शासन निर्णय (GR)'
      },
      {
        mr: 'तारीख व ठिकाणासह अधिकृत ऐतिहासिक छायाचित्रे व भाषणांचे हक्क',
        en: 'Dated, permission-cleared historical photographs, press releases and speech archives',
        hi: 'दिनांक व स्थान सहित अनुमति-प्राप्त ऐतिहासिक चित्र, प्रेस विज्ञप्तियाँ और भाषण'
      }
    ]
  }
];
