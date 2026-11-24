import {
  LocalityRecord,
  LocalizedText,
  MediaItemRecord,
  NewsArticleRecord,
  PublicationRecord,
  RouteId
} from './types';

export const NEWS_ARTICLES: NewsArticleRecord[] = [
  {
    id: 'news-2026-07-drainage-probe',
    title: {
      mr: 'वसई–विरारमधील नालेसफाई कामांची महाराष्ट्र शासनाकडून चौकशी जाहीर',
      en: 'Maharashtra Government Orders Inquiry into Vasai–Virar Drain-Desilting Works',
      hi: 'महाराष्ट्र सरकार ने वसई–विरार में नाला सफाई कार्यों की जांच के आदेश दिए'
    },
    publisher: 'The Times of India',
    url: 'https://timesofindia.indiatimes.com/city/mumbai/maharashtra-government-orders-probe-into-drain-desilting-works-in-vasai-virar-seeks-report-in-8-days/articleshow/132164333.cms',
    publicationDate: '2026-07-08',
    year: 2026,
    category: 'civic-accountability',
    sourceType: 'press-report',
    summary: {
      mr: 'वसई–विरार महानगरपालिका क्षेत्रातील पावसाळी जलसाचणी व नालेसफाईच्या तक्रारींच्या पार्श्वभूमीवर महाराष्ट्र शासनाने ८ दिवसांत अहवाल सादर करण्याची चौकशी जाहीर केल्याचे जुलै २०२६ मध्ये वृत्त प्रसिद्ध झाले.',
      en: 'Times of India reported in July 2026 that the Maharashtra government ordered an inquiry into pre-monsoon drain-desilting works in Vasai–Virar, seeking a report within eight days amid persistent waterlogging concerns.',
      hi: 'जुलाई 2026 में टाइम्स ऑफ इंडिया ने रिपोर्ट किया कि जलभराव की शिकायतों के बाद महाराष्ट्र सरकार ने वसई–विरार में नाला सफाई कार्यों की जांच कर 8 दिनों में रिपोर्ट मांगी।'
    },
    relatedProjectId: 'drainage-flooding-challenges',
    imageSrc: undefined,
    imageAttribution: {
      mr: 'द टाइम्स ऑफ इंडिया — अधिकृत वृत्त संदर्भ',
      en: 'The Times of India — Verified Press Citation',
      hi: 'द टाइम्स ऑफ इंडिया — सत्यापित प्रेस संदर्भ'
    }
  },
  {
    id: 'news-2026-03-vvcmc-budget',
    title: {
      mr: 'वसई–विरार महानगरपालिकेचा ₹४,२०६.८७ कोटींचा २०२६–२७ अर्थसंकल्प सादर',
      en: 'VVCMC Unveils ₹4,206.87 Crore 2026–27 Civic Budget Focused on Infra & Healthcare',
      hi: 'VVCMC ने बुनियादी ढांचे और स्वास्थ्य पर केंद्रित ₹4,206.87 करोड़ का 2026–27 बजट पेश किया'
    },
    publisher: 'Hindustan Times',
    url: 'https://www.hindustantimes.com/cities/mumbai-news/vasaivirar-civic-body-unveils-rs-4-206-cr-budget-focuses-on-infra-healthcare-101773147061245-amp.html',
    publicationDate: '2026-03-11',
    year: 2026,
    category: 'development',
    sourceType: 'press-report',
    summary: {
      mr: '₹१,७९२.०७ कोटींच्या बांधकाम तरतुदीसह आचोळे येथील ४०० खाटांचे रुग्णालय, १३ प्रमुख रस्ते, ३८ किमी रिंग रोड, भूमिगत मलनिस्सारण, अमृत २.० जलकुंभ आणि क्रीडा व उद्यान प्रस्तावांचा अर्थसंकल्पात समावेश.',
      en: 'Includes ₹1,792.07 crore for construction works alongside proposals for the 400-bed Achole hospital, 13 major roads, a 38 km ring road, underground sewerage, AMRUT 2.0 reservoirs, sports complexes, and green civic parks.',
      hi: '₹1,792.07 करोड़ के निर्माण प्रावधान सहित आचोले 400 बिस्तर अस्पताल, 13 प्रमुख सड़कें, 38 किमी रिंग रोड, भूमिगत सीवरेज और खेल-उद्यान प्रस्ताव शामिल।'
    },
    relatedProjectId: 'vvcmc-municipal-governance',
    imageSrc: undefined,
    imageAttribution: {
      mr: 'हिंदुस्तान टाइम्स — महापालिका अर्थसंकल्प संदर्भ',
      en: 'Hindustan Times — Civic Budget Coverage',
      hi: 'हिंदुस्तान टाइम्स — नगर निगम बजट संदर्भ'
    }
  },
  {
    id: 'news-2026-01-vvcmc-victory',
    title: {
      mr: 'जानेवारी २०२६ VVCMC निवडणूक: बविआने ११५ पैकी ७१ जागांसह महापालिका गड राखला',
      en: 'January 2026 VVCMC Election: BVA Retains Civic Bastion with 71 of 115 Seats',
      hi: 'जनवरी 2026 VVCMC चुनाव: बविआ ने 115 में से 71 सीटों के साथ महापालिका गढ़ बरकरार रखा'
    },
    publisher: 'Hindustan Times',
    url: 'https://www.hindustantimes.com/cities/mumbai-news/bva-retains-its-bastion-with-71-of-115-seats-in-vvcmc-101768594315964.html',
    publicationDate: '2026-01-17',
    year: 2026,
    category: 'elections',
    sourceType: 'press-report',
    summary: {
      mr: 'जानेवारी २०२६ च्या वसई–विरार शहर महानगरपालिका सार्वत्रिक निवडणुकीत बहुजन विकास आघाडीने ११५ पैकी ७१ जागा जिंकून निर्णायक बहुमत मिळवले; भाजप–शिवसेना युतीला ४४ जागा मिळाल्या.',
      en: 'In the January 2026 Vasai–Virar City Municipal Corporation general election, BVA secured a decisive 71-seat majority in the 115-member civic body, with the BJP–Shiv Sena alliance winning 44 seats.',
      hi: 'जनवरी 2026 के वसई–विरार शहर महानगरपालिका चुनाव में बविआ ने 115 में से 71 सीटें जीतकर स्पष्ट बहुमत प्राप्त किया, जबकि भाजपा–शिवसेना गठबंधन को 44 सीटें मिलीं।'
    },
    relatedLeaderId: 'hitendra-thakur',
    imageSrc: undefined,
    imageAttribution: {
      mr: 'हिंदुस्तान टाइम्स — महापालिका निवडणूक अभिलेख',
      en: 'Hindustan Times — Municipal Election Archive',
      hi: 'हिंदुस्तान टाइम्स — नगर निगम चुनाव अभिलेख'
    }
  },
  {
    id: 'news-2025-09-roads-mmrda',
    title: {
      mr: '७२ किमी रस्ते काँक्रिटीकरणासाठी VVCMC कडून MMRDA कडे ₹२,८६१ कोटींचा निधी प्रस्ताव',
      en: 'VVCMC Seeks ₹2,861 Crore from MMRDA to Concretise 72 km of Arterial Roads',
      hi: '72 किमी सड़कों के कंक्रीटीकरण हेतु VVCMC ने MMRDA से ₹2,861 करोड़ की मांग की'
    },
    publisher: 'The Times of India',
    url: 'https://timesofindia.indiatimes.com/city/mumbai/maharashtra-vvcmc-seeks-rs-2861-crore-from-mmrda-72-km-of-roads-to-be-concretised/articleshow/124147474.cms',
    publicationDate: '2025-09-24',
    year: 2025,
    category: 'development',
    sourceType: 'press-report',
    summary: {
      mr: 'वसई, नालासोपारा आणि विरारमधील मुख्य रस्त्यांची टिकाऊ काँक्रिटीकरण सुधारणा करण्यासाठी महापालिकेने MMRDA कडे ₹२,८६१ कोटींच्या प्रस्तावित निधीची मागणी सादर केली.',
      en: 'Municipal authorities submitted a ₹2,861 crore funding proposal to MMRDA to upgrade 72 km of key urban corridors into concrete roads across the municipal limits.',
      hi: 'नगर निगम ने 72 किमी प्रमुख शहरी मार्गों के कंक्रीटीकरण के लिए MMRDA को ₹2,861 करोड़ का वित्तीय प्रस्ताव भेजा।'
    },
    relatedProjectId: 'roads-bridges-connectivity',
    imageSrc: undefined,
    imageAttribution: {
      mr: 'द टाइम्स ऑफ इंडिया — पायाभूत सुविधा वृत्त',
      en: 'The Times of India — Infrastructure Coverage',
      hi: 'द टाइम्स ऑफ इंडिया — बुनियादी ढांचा संदर्भ'
    }
  },
  {
    id: 'news-2024-11-assembly-loss',
    title: {
      mr: 'महाराष्ट्र विधानसभा निकाल २०२४: वसई, नालासोपारा व बोईसर मतदारसंघ निकाल अभिलेख',
      en: 'Maharashtra Assembly Results 2024: Vasai, Nalasopara & Boisar Constituency Outcomes',
      hi: 'महाराष्ट्र विधानसभा परिणाम 2024: वसई, नालासोपारा और बोईसर निर्वाचन क्षेत्र परिणाम'
    },
    publisher: 'The Times of India',
    url: 'https://timesofindia.indiatimes.com/city/mumbai/maharashtra-election-results-bva-faces-historic-loss-in-vasai-first-full-sweep-defeat-in-30-years/amp_articleshow/115608807.cms',
    publicationDate: '2024-11-24',
    year: 2024,
    category: 'elections',
    sourceType: 'press-report',
    summary: {
      mr: '२४ नोव्हेंबर २०२४ च्या महाराष्ट्र विधानसभा निकालात वसई (अंतर ३,१५३ मते), नालासोपारा (अंतर ३६,८७५ मते) आणि बोईसर (अंतर ४४,४५५ मते) या तिन्ही मतदारसंघांचे अंतिम निकाल जाहीर झाले.',
      en: 'Times of India documented the 24 November 2024 Maharashtra Assembly constituency results across Vasai (3,153 margin), Nalasopara (36,875 margin), and Boisar (44,455 margin).',
      hi: 'टाइम्स ऑफ इंडिया ने 24 नवंबर 2024 को वसई, नालासोपारा और बोईसर विधानसभा सीटों के आधिकारिक परिणामों की रिपोर्ट प्रकाशित की।'
    },
    relatedLeaderId: 'kshitij-thakur',
    imageSrc: undefined,
    imageAttribution: {
      mr: 'द टाइम्स ऑफ इंडिया — विधानसभा निकाल अभिलेख',
      en: 'The Times of India — Assembly Election Record',
      hi: 'द टाइम्स ऑफ इंडिया — विधानसभा परिणाम अभिलेख'
    }
  },
  {
    id: 'news-2023-11-surya-mmrda',
    title: {
      mr: 'MMRDA सूर्य प्रादेशिक पाणीपुरवठा योजना: टप्पा १ नियमित पुरवठा सुरू (१५ नोव्हेंबर २०२३)',
      en: 'MMRDA Surya Regional Water Supply Scheme: Phase I Regular Supply Commenced',
      hi: 'MMRDA सूर्य क्षेत्रीय जल आपूर्ति योजना: चरण 1 नियमित आपूर्ति प्रारंभ'
    },
    publisher: 'MMRDA Official Project Record',
    url: 'https://mmrda.maharashtra.gov.in/en/projects/environment/surya-regional-water-supply-scheme/details-project',
    publicationDate: '2023-11-15',
    year: 2023,
    category: 'development',
    sourceType: 'official-record',
    summary: {
      mr: '४०३ MLD एकूण क्षमतेच्या MMRDA सूर्य प्रकल्पातील टप्पा १ मधून काशिदकोपर MBR द्वारे वसई–विरार महानगरपालिकेस १६०–१७० MLD नियमित पाणीपुरवठा सुरू होऊन सुमारे १४ लाख नागरिकांना लाभ झाला.',
      en: 'Official MMRDA technical documentation confirms Phase I regular bulk supply (160–170 MLD to VVCMC via Kashidkopar MBR) serving ~14 lakh residents, with Phase II targeted for December 2026.',
      hi: 'MMRDA के आधिकारिक अभिलेख के अनुसार 15 नवंबर 2023 से चरण 1 के अंतर्गत लगभग 14 लाख नागरिकों को 160–170 MLD नियमित जलापूर्ति प्रारंभ हुई।'
    },
    relatedProjectId: 'surya-water-supply',
    imageSrc: undefined,
    imageAttribution: {
      mr: 'MMRDA अधिकृत शासकीय प्रकल्प नोंद',
      en: 'MMRDA Official Project Documentation',
      hi: 'MMRDA आधिकारिक परियोजना अभिलेख'
    }
  },
  {
    id: 'news-2018-06-kalakrida-arts',
    title: {
      mr: 'प्रादेशिक नृत्य व कला प्रतिभा: वसई–विरारमधील कला-क्रीडा संस्कृतीची दखल',
      en: 'Regional Performing Arts & Dance Talent Emerging from Greater Mumbai–Vasai Belt',
      hi: 'क्षेत्रीय नृत्य एवं कला प्रतिभा: वसई–विरार की सांस्कृतिक पहचान'
    },
    publisher: 'The Indian Express',
    url: 'https://indianexpress.com/article/lifestyle/art-and-culture/world-dance-league-hip-hop-mumbai-dancers-5220719/',
    publicationDate: '2018-06-18',
    year: 2018,
    category: 'culture-sports',
    sourceType: 'press-report',
    summary: {
      mr: 'वसई–विरारमधील युवा कलाकार आणि कला-क्रीडा महोत्सवासारख्या स्थानिक व्यासपीठांमधून घडलेल्या कला कौशल्याची माध्यमांत घेतलेली दखल.',
      en: 'Feature reporting highlighting regional youth dance and performing-arts talent nurtured in the Mumbai–Vasai cultural ecosystem.',
      hi: 'मुंबई–वसई क्षेत्र की युवा नृत्य और मंच कला प्रतिभा पर इंडियन एक्सप्रेस की रिपोर्ट।'
    },
    imageSrc: undefined,
    imageAttribution: {
      mr: 'द इंडियन एक्सप्रेस — सांस्कृतिक वृत्त संदर्भ',
      en: 'The Indian Express — Cultural Feature Reference',
      hi: 'द इंडियन एक्सप्रेस — सांस्कृतिक संदर्भ'
    }
  },
  {
    id: 'news-2013-10-employment-cell',
    title: {
      mr: 'ऐतिहासिक नोंद (३ ऑक्टोबर २०१३): बविआ रोजगार कक्ष संकेतस्थळाचा शुभारंभ',
      en: 'Historical Entry (3 Oct 2013): Launch of BVA Employment Cell Website',
      hi: 'ऐतिहासिक अभिलेख (3 अक्टूबर 2013): बविआ रोजगार प्रकोष्ठ वेबसाइट का शुभारंभ'
    },
    publisher: 'The Times of India',
    url: 'https://timesofindia.indiatimes.com/-the-website-of-former-vasai-mla-hitendra-thakurs-party-bahujan-vikas-aghadis-bva-employment-cell-was-launched-on-thursday-/articleshow/23469600.cms',
    publicationDate: '2013-10-03',
    year: 2013,
    category: 'employment-history',
    sourceType: 'press-report',
    summary: {
      mr: '३ ऑक्टोबर २०१३ रोजी प्रसिद्ध झालेल्या वृत्तानुसार बविआ रोजगार कक्षाचे संकेतस्थळ सुरू करण्यात आले होते. ऐतिहासिक अचूकतेसाठी ही नोंद २०१३ मधील घडामोड म्हणून जतन केली आहे—सद्यस्थितीत कार्यरत जॉब पोर्टल म्हणून नव्हे.',
      en: 'Times of India reported on 3 October 2013 the launch of a BVA Employment Cell website. Preserved transparently as a dated 2013 historical initiative without claiming current live portal operation.',
      hi: '3 अक्टूबर 2013 को टाइम्स ऑफ इंडिया ने बविआ रोजगार प्रकोष्ठ वेबसाइट के शुभारंभ की खबर दी थी। इसे ऐतिहासिक अभिलेख के रूप में संरक्षित किया गया है।'
    },
    relatedLeaderId: 'hitendra-thakur',
    imageSrc: undefined,
    imageAttribution: {
      mr: 'द टाइम्स ऑफ इंडिया — २०१३ ऐतिहासिक संदर्भ',
      en: 'The Times of India — 2013 Historical Archive Reference',
      hi: 'द टाइम्स ऑफ इंडिया — 2013 ऐतिहासिक संदर्भ'
    }
  }
];

export const MEDIA_ITEMS: MediaItemRecord[] = [
  {
    id: 'media-video-mmrda-surya',
    type: 'video-reference',
    title: {
      mr: 'अधिकृत प्रकल्प संदर्भ: MMRDA सूर्य प्रादेशिक पाणीपुरवठा योजना (४०३ MLD)',
      en: 'Official Technical Record: MMRDA Surya Regional Water Supply Scheme (403 MLD)',
      hi: 'आधिकारिक संदर्भ: MMRDA सूर्य क्षेत्रीय जल आपूर्ति योजना (403 MLD)'
    },
    caption: {
      mr: 'काशिदकोपर MBR द्वारे वसई–विरार, मीरा-भाईंदर व ४४ गावांसाठीच्या पाणीपुरवठा प्रकल्पाचा अधिकृत MMRDA तांत्रिक अहवाल.',
      en: 'Official MMRDA project brief covering Phase I bulk supply to VVCMC (170 MLD), MBMC (218 MLD), and 44 en-route Palghar villages (15 MLD).',
      hi: 'VVCMC (170 MLD), मीरा-भाईंदर (218 MLD) और 44 गांवों हेतु MMRDA का आधिकारिक परियोजना विवरण।'
    },
    year: '2023',
    person: 'MMRDA Official Record',
    event: { mr: 'अधिकृत प्रकल्प संदर्भ', en: 'Official Project Record', hi: 'आधिकारिक परियोजना अभिलेख' },
    location: { mr: 'पालघर जिल्हा', en: 'Palghar District', hi: 'पालघर जिला' },
    category: 'infrastructure',
    src: undefined,
    externalVideoUrl: 'https://mmrda.maharashtra.gov.in/en/projects/environment/surya-regional-water-supply-scheme/details-project',
    credit: {
      mr: 'MMRDA अधिकृत शासकीय संदर्भ',
      en: 'MMRDA Official Government Reference',
      hi: 'MMRDA आधिकारिक सरकारी संदर्भ'
    }
  },
  {
    id: 'media-archive-vvcmc-sports',
    type: 'video-reference',
    title: {
      mr: 'VVCMC क्रीडा विभाग व १२ महापालिका मैदानांची अधिकृत नोंद',
      en: 'VVCMC Sports Department Portal & 12 Municipal Grounds Record',
      hi: 'VVCMC खेल विभाग पोर्टल एवं 12 नगर निगम मैदान अभिलेख'
    },
    caption: {
      mr: 'वसई–विरार महानगरपालिकेच्या क्रीडा पायाभूत सुविधा आणि खेळाडू प्रोत्साहन योजनांचे अधिकृत दस्तऐवज.',
      en: 'Municipal documentation detailing 8 developed and 4 in-progress sports grounds and athlete incentive tiers.',
      hi: '8 विकसित और 4 निर्माणाधीन नगर निगम खेल मैदानों तथा खिलाड़ी प्रोत्साहन योजनाओं का आधिकारिक विवरण।'
    },
    year: '2025',
    person: 'VVCMC Sports Dept',
    event: { mr: 'महानगरपालिका क्रीडा अभिलेख', en: 'Municipal Sports Record', hi: 'नगर निगम खेल अभिलेख' },
    location: { mr: 'वसई–विरार', en: 'Vasai–Virar', hi: 'वसई–विरार' },
    category: 'culture',
    src: undefined,
    externalVideoUrl: 'https://vvcmc.in/',
    credit: {
      mr: 'वसई–विरार शहर महानगरपालिका (VVCMC)',
      en: 'Vasai–Virar City Municipal Corporation (VVCMC)',
      hi: 'वसई–विरार शहर महानगरपालिका (VVCMC)'
    }
  },
  {
    id: 'media-archive-eci-filing',
    type: 'video-reference',
    title: {
      mr: 'भारत निवडणूक आयोग नोंदणी अभिलेख — ६ मार्च २००७ (CEO महाराष्ट्र)',
      en: 'Election Commission Registration Archive — 6 March 2007 (CEO Maharashtra)',
      hi: 'भारत निर्वाचन आयोग पंजीकरण अभिलेख — 6 मार्च 2007'
    },
    caption: {
      mr: 'बहुजन विकास आघाडीची ६ मार्च २००७ ची कायदेशीर नोंदणी व निवडणूक विवरणपत्र संदर्भ.',
      en: 'Official CEO Maharashtra public filing confirming registration date 6 March 2007 and Whistle symbol heritage.',
      hi: 'मुख्य निर्वाचन अधिकारी, महाराष्ट्र पोर्टल पर उपलब्ध 6 मार्च 2007 का आधिकारिक पंजीकरण अभिलेख।'
    },
    year: '2007',
    person: 'Election Commission of India',
    event: { mr: 'पक्ष नोंदणी दस्तऐवज', en: 'Official Party Registration', hi: 'आधिकारिक दल पंजीकरण' },
    location: { mr: 'महाराष्ट्र', en: 'Maharashtra', hi: 'महाराष्ट्र' },
    category: 'archive',
    src: undefined,
    externalVideoUrl: 'https://ceoelection.maharashtra.gov.in/',
    credit: {
      mr: 'मुख्य निवडणूक अधिकारी, महाराष्ट्र',
      en: 'Chief Electoral Officer, Maharashtra',
      hi: 'मुख्य निर्वाचन अधिकारी, महाराष्ट्र'
    }
  },
  {
    id: 'media-archive-prs-legislature',
    type: 'video-reference',
    title: {
      mr: 'PRS लेजिस्लेटिव्ह रिसर्च — २०१९–२०२४ विधानसभा कामकाज अभिलेख',
      en: 'PRS Legislative Research — 2019–2024 Assembly Participation Archive',
      hi: 'PRS लेजिस्लेटिव रिसर्च — 2019–2024 विधानसभा अभिलेख'
    },
    caption: {
      mr: 'माजी बोईसर आमदार राजेश रघुनाथ पाटील यांची ८२.६% उपस्थिती व २४३ प्रश्नांची स्वतंत्र नोंद.',
      en: 'Independent legislative tracker documenting 82.6% attendance and 243 questions for former Boisar MLA Rajesh Raghunath Patil.',
      hi: 'पूर्व बोईसर विधायक राजेश रघुनाथ पाटिल की 82.6% उपस्थिति और 243 प्रश्नों का स्वतंत्र अभिलेख।'
    },
    year: '2024',
    person: 'Rajesh Raghunath Patil',
    event: { mr: 'विधीमंडळ कामकाज अभिलेख', en: 'Legislative Track Record', hi: 'विधायी कार्य अभिलेख' },
    location: { mr: 'बोईसर / मुंबई', en: 'Boisar / Mumbai', hi: 'बोईसर / मुंबई' },
    category: 'leadership',
    src: undefined,
    externalVideoUrl: 'https://prsindia.org/mlatrack/rajesh-raghunath-patil',
    credit: {
      mr: 'PRS लेजिस्लेटिव्ह रिसर्च (स्वतंत्र अभिलेख)',
      en: 'PRS Legislative Research (Independent Record)',
      hi: 'PRS लेजिस्लेटिव रिसर्च (स्वतंत्र अभिलेख)'
    }
  },
  {
    id: 'media-archive-bva-official',
    type: 'video-reference',
    title: {
      mr: 'अधिकृत बविआ परिचय व ऐतिहासिक कार्यक्रम संग्रह संदर्भ',
      en: 'Official BVA Party Account & Community Heritage Reference',
      hi: 'आधिकारिक बविआ परिचय एवं सामुदायिक विरासत संदर्भ'
    },
    caption: {
      mr: 'अधिकृत हक्क-प्रमाणित कार्यक्रम छायाचित्रे व भाषणे उपलब्ध होईपर्यंत येथे अधिकृत पक्ष संदर्भ जोडला आहे. शून्य-पुनरावृत्ती धोरणानुसार इतर विभागांतील छायाचित्रे येथे पुन्हा दाखवलेली नाहीत.',
      en: 'Direct link to official party biography and historical accounts. Under the Zero-Repetition Policy, photographs already assigned to dedicated sections are never duplicated here.',
      hi: 'आधिकारिक दलीय विवरण एवं ऐतिहासिक संदर्भ। शून्य-पुनरावृत्ति नीति के अंतर्गत अन्य अनुभागों के चित्र यहाँ दोहराए नहीं गए हैं।'
    },
    year: '2026',
    person: 'Hitendra Thakur (Appa) & Kshitij Thakur (Dada)',
    event: { mr: 'अधिकृत माध्यम संदर्भ', en: 'Official Media Archive Reference', hi: 'आधिकारिक मीडिया संदर्भ' },
    location: { mr: 'वसई–विरार, पालघर', en: 'Vasai–Virar, Palghar', hi: 'वसई–विरार, पालघर' },
    category: 'community',
    src: undefined,
    externalVideoUrl: 'https://www.bahujanvikasaghadi.com/',
    credit: {
      mr: 'अधिकृत संदर्भ · शून्य-पुनरावृत्ती अभिलेख धोरण',
      en: 'Official Reference · Zero-Repetition Archive Policy',
      hi: 'आधिकारिक संदर्भ · शून्य-पुनरावृत्ति नीति'
    }
  }
];

export const PUBLICATIONS: PublicationRecord[] = [
  {
    id: 'pub-eci-2023-24',
    title: {
      mr: 'बविआ निवडणूक आयोग नोंदणी व विवरणपत्र (२०२३–२४ PDF)',
      en: 'BVA Election Commission Contribution & Registration Filing (2023–24 PDF)',
      hi: 'बविआ निर्वाचन आयोग पंजीकरण एवं योगदान विवरण (2023–24 PDF)'
    },
    description: {
      mr: 'मुख्य निवडणूक अधिकारी, महाराष्ट्र पोर्टलवर उपलब्ध असलेला अधिकृत दस्तऐवज; ज्यात नोंदणी दिनांक ६ मार्च २००७ व ऐतिहासिक पक्ष पत्ता नमूद आहे.',
      en: 'Official PDF hosted on CEO Maharashtra documenting the 6 March 2007 registration date, registered unrecognised party status, and historical Virar West filing address.',
      hi: 'CEO महाराष्ट्र पोर्टल पर उपलब्ध आधिकारिक PDF जिसमें 6 मार्च 2007 पंजीकरण तिथि और ऐतिहासिक पता दर्ज है।'
    },
    date: '2024',
    issuingOrg: 'Chief Electoral Officer, Maharashtra',
    language: 'English',
    fileType: 'PDF',
    url: 'https://ceoelection.maharashtra.gov.in/CandidateExpenditure/PartiesExpenditure/2023-24/Bahujan_Vikas_Aaghadi_AC2023_24.pdf',
    sourceId: 'eci-registration-2023-24'
  },
  {
    id: 'pub-mmrda-surya',
    title: {
      mr: 'MMRDA सूर्य प्रादेशिक पाणीपुरवठा योजना — तांत्रिक प्रकल्प तपशील',
      en: 'MMRDA Surya Regional Water Supply Scheme — Technical Project Record',
      hi: 'MMRDA सूर्य क्षेत्रीय जल आपूर्ति योजना — तकनीकी परियोजना अभिलेख'
    },
    description: {
      mr: '४०३ MLD एकूण क्षमता, १७० MLD VVCMC वाटप, २१८ MLD MBMC वाटप, १५ MLD ४४ गावे, टप्पा १ (१५ नोव्हें २०२३) व टप्पा २ (डिसें २०२६ लक्ष्य) यांचा अधिकृत तांत्रिक तपशील.',
      en: 'Official engineering scope confirming 403 MLD total capacity (170 MLD VVCMC, 218 MLD MBMC, 15 MLD 44 villages), Phase I commencement (15 Nov 2023), and Phase II Dec 2026 target.',
      hi: '403 MLD कुल क्षमता (170 MLD VVCMC, 218 MLD MBMC, 15 MLD 44 गांव), चरण 1 प्रारंभ और चरण 2 लक्ष्य का आधिकारिक विवरण।'
    },
    date: '2023–2026',
    issuingOrg: 'MMRDA, Government of Maharashtra',
    language: 'English / Marathi',
    fileType: 'Official Portal',
    url: 'https://mmrda.maharashtra.gov.in/en/projects/environment/surya-regional-water-supply-scheme/details-project',
    sourceId: 'mmrda-surya-details'
  },
  {
    id: 'pub-vvcmc-pwd',
    title: {
      mr: 'वसई–विरार महानगरपालिका सार्वजनिक बांधकाम विभाग (PWD) नोंदी',
      en: 'VVCMC Public Works Department — Civic Assets & Road Infrastructure Record',
      hi: 'VVCMC लोक निर्माण विभाग — नागरिक परिसंपत्ति एवं सड़क अभिलेख'
    },
    description: {
      mr: 'सिमेंट-काँक्रीट रस्ते, पूल, मनपा रुग्णालये, माता व बाल आरोग्य केंद्रे, सभागृहे, उद्याने आणि तलाव सुशोभीकरण यांचे अधिकृत मनपा विवरण.',
      en: 'Official municipal record of VVCMC road concretisation, bridges, hospitals, mother-and-child care centres, auditoriums, gardens and lake beautification.',
      hi: 'सीमेंट-कंक्रीट सड़कों, पुलों, अस्पतालों, उद्यानों और तालाब सौंदर्यीकरण का आधिकारिक नगर निगम विवरण।'
    },
    date: 'Ongoing',
    issuingOrg: 'Vasai–Virar City Municipal Corporation',
    language: 'English / Marathi',
    fileType: 'Official Portal',
    url: 'https://vvcmc.in/en/pwd-department/',
    sourceId: 'vvcmc-pwd'
  },
  {
    id: 'pub-vvcmc-sports',
    title: {
      mr: 'VVCMC क्रीडा विभाग — १२ मैदाने व खेळाडू प्रोत्साहन योजना',
      en: 'VVCMC Sports Department — 12 Municipal Grounds & Athlete Incentives',
      hi: 'VVCMC खेल विभाग — 12 मैदान एवं खिलाड़ी प्रोत्साहन योजना'
    },
    description: {
      mr: '८ विकसित मैदाने, ४ प्रगतीपथावरील मैदाने आणि ₹५,००० ते ₹४० लाखांपर्यंतच्या राज्य/राष्ट्रीय/आंतरराष्ट्रीय खेळाडू पुरस्कारांची अधिकृत मनपा माहिती.',
      en: 'Official municipal documentation of 12 grounds (8 developed, 4 in progress) and monetary athlete awards ranging from ₹5,000 to ₹40 lakh.',
      hi: '12 मैदानों (8 विकसित, 4 निर्माणाधीन) और ₹5,000 से ₹40 लाख तक के खिलाड़ी पुरस्कारों का आधिकारिक विवरण।'
    },
    date: 'Ongoing',
    issuingOrg: 'VVCMC Sports Department',
    language: 'English / Marathi',
    fileType: 'Official Portal',
    url: 'https://vvcmc.in/en/sports-department/',
    sourceId: 'vvcmc-sports'
  },
  {
    id: 'pub-prs-rajesh-patil',
    title: {
      mr: 'PRS Legislative Research — राजेश रघुनाथ पाटील विधीमंडळ कार्यनोंद',
      en: 'PRS Legislative Research — Rajesh Raghunath Patil MLA Track (Boisar)',
      hi: 'PRS लेजिस्लेटिव रिसर्च — राजेश रघुनाथ पाटिल विधायी अभिलेख'
    },
    description: {
      mr: 'बोईसरचे माजी आमदार राजेश पाटील यांची ८२.६% विधीमंडळ उपस्थिती व २४३ प्रश्न (अहवाल कालावधीनुसार) दर्शवणारा स्वतंत्र विधीमंडळ अभ्यास अहवाल.',
      en: 'Independent legislative tracker documenting 82.6% session attendance and 243 questions asked by Rajesh Raghunath Patil within PRS’s covered reporting period.',
      hi: 'बोईसर के पूर्व विधायक राजेश पाटिल की 82.6% उपस्थिति और 243 प्रश्नों का स्वतंत्र विधायी अभिलेख।'
    },
    date: '2019–2024',
    issuingOrg: 'PRS Legislative Research',
    language: 'English',
    fileType: 'Legislative Record',
    url: 'https://prsindia.org/mlatrack/rajesh-raghunath-patil',
    sourceId: 'prs-rajesh-patil'
  },
  {
    id: 'pub-sec-ceo-portals',
    title: {
      mr: 'महाराष्ट्र राज्य निवडणूक आयोग (SEC) व CEO महाराष्ट्र निकाल संग्रह',
      en: 'Maharashtra SEC & CEO Maharashtra Official Election Portals',
      hi: 'महाराष्ट्र राज्य निर्वाचन आयोग (SEC) एवं CEO महाराष्ट्र पोर्टल'
    },
    description: {
      mr: 'विधानसभा व महानगरपालिका निवडणुकांच्या राजपत्रित अंतिम आकडेवारीसाठी अधिकृत शासकीय निवडणूक संकेतस्थळे.',
      en: 'Authoritative statutory portals for reconciling 2015/2026 municipal ward tallies and 2019/2024 Assembly Form-20 returns.',
      hi: '2015/2026 नगर निगम और 2019/2024 विधानसभा के राजपत्रित परिणामों के सत्यापन हेतु आधिकारिक पोर्टल।'
    },
    date: 'Statutory Portal',
    issuingOrg: 'CEO Maharashtra / State Election Commission',
    language: 'Marathi / English',
    fileType: 'Official Portal',
    url: 'https://ceoelection.maharashtra.gov.in/',
    sourceId: 'ceo-maharashtra'
  }
];

export const VASAI_VIRAR_LOCALITIES: LocalityRecord[] = [
  {
    id: 'vasai-west',
    name: { mr: 'वसई पश्चिम', en: 'Vasai West', hi: 'वसई पश्चिम' },
    zone: 'Vasai',
    constituency: '133-Vasai',
    lat: 19.3667,
    lng: 72.8000,
    summary: {
      mr: 'माणिकपूर, पापडी, स्टेला, सांडोर व ऐतिहासिक हरितपट्ट्याचे केंद्र; शिक्षण, बाजारपेठ व सांस्कृतिक वारसा यांचे प्रमुख ठिकाण.',
      en: 'Civic, residential and cultural heart covering Manickpur, Papdy, Stella and Sandor, anchored by historic churches, greenery and local markets.',
      hi: 'माणिकपुर, पापडी, स्टेला और सांडोर को समेटने वाला प्रमुख आवासीय, शैक्षणिक और सांस्कृतिक केंद्र।'
    },
    landmarks: [
      { mr: 'वसई रोड रेल्वे स्थानक (पश्चिम)', en: 'Vasai Road Railway Station (W)', hi: 'वसई रोड रेलवे स्टेशन (प.)' },
      { mr: 'माणिकपूर व पापडी नागरी क्षेत्र', en: 'Manickpur & Papdy Civic Hub', hi: 'माणिकपुर एवं पापडी क्षेत्र' }
    ],
    heritageNote: {
      mr: 'पारंपरिक बागायती वसाहती, प्राचीन मंदिरे व पोर्तुगीजकालीन वास्तू वारसा.',
      en: 'Traditional green belt, historic parishes, temples and coastal community settlements.',
      hi: 'पारंपरिक हरित पट्टी, प्राचीन मंदिर और तटीय सांस्कृतिक विरासत।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.3667,72.8000'
  },
  {
    id: 'vasai-fort',
    name: { mr: 'ऐतिहासिक वसई किल्ला (बसीन फोर्ट)', en: 'Vasai Fort (Bassein Fort)', hi: 'ऐतिहासिक वसई किला' },
    zone: 'Coastal',
    constituency: '133-Vasai',
    lat: 19.3304,
    lng: 72.8152,
    summary: {
      mr: 'चिमाजी आप्पांच्या १७३९ च्या ऐतिहासिक विजयाचे साक्षीदार असलेले राष्ट्रीय संरक्षित स्मारक आणि वसईच्या सागरी इतिहासाचे वैभव.',
      en: 'Nationally protected coastal monument overlooking Vasai Creek—witness to the 1739 Maratha victory led by Chimaji Appa and centuries of maritime history.',
      hi: 'वसई खाड़ी के किनारे स्थित राष्ट्रीय संरक्षित स्मारक, जो 1739 के मराठा विजय और समुद्री इतिहास का साक्षी है।'
    },
    landmarks: [
      { mr: 'किल्ले वसई मुख्य तटबंदी', en: 'Vasai Fort Ramparts & Gates', hi: 'वसई किला प्राचीर एवं द्वार' },
      { mr: 'चिमाजी आप्पा स्मारक परिसर', en: 'Chimaji Appa Memorial Precinct', hi: 'चिमाजी अप्पा स्मारक परिसर' }
    ],
    heritageNote: {
      mr: 'भारतीय पुरातत्त्व सर्वेक्षण (ASI) संरक्षित वारसा स्थळ.',
      en: 'Archaeological Survey of India (ASI) protected heritage monument.',
      hi: 'भारतीय पुरातत्व सर्वेक्षण (ASI) संरक्षित विरासत स्थल।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.3304,72.8152'
  },
  {
    id: 'vasai-east',
    name: { mr: 'वसई पूर्व (वालीव–गोखिवरे)', en: 'Vasai East (Waliv–Gokhivare)', hi: 'वसई पूर्व (वालीव–गोखिवरे)' },
    zone: 'Vasai',
    constituency: '133-Vasai',
    lat: 19.3919,
    lng: 72.8397,
    summary: {
      mr: 'लघु व मध्यम उद्योग (MSME), राष्ट्रीय महामार्ग ४८ जोडणी आणि वेगाने विस्तारणारे नागरी व औद्योगिक उपनगर.',
      en: 'Major MSME manufacturing and residential growth corridor linking Vasai Road railhead directly to National Highway 48.',
      hi: 'लघु एवं मध्यम उद्योग (MSME) तथा राष्ट्रीय राजमार्ग 48 से जुड़ने वाला तेजी से बढ़ता शहरी क्षेत्र।'
    },
    landmarks: [
      { mr: 'गोखिवरे व एव्हरशाईन सिटी', en: 'Gokhivare & Evershine City', hi: 'गोखिवरे एवं एवरशाइन सिटी' },
      { mr: 'वालीव–सतीवली औद्योगिक पट्टा', en: 'Waliv–Sativali Industrial Belt', hi: 'वालीव–सतीवली औद्योगिक क्षेत्र' }
    ],
    heritageNote: {
      mr: 'तुंगारेश्वर वन्यजीव अभयारण्याच्या पायथ्याशी वसलेला हरित डोंगराळ परिसर.',
      en: 'Bordered by the forested foothills of Tungareshwar Wildlife Sanctuary.',
      hi: 'तुंगारेश्वर वन्यजीव अभयारण्य की तलहटी से सटा हरित क्षेत्र।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.3919,72.8397'
  },
  {
    id: 'nalasopara-west',
    name: { mr: 'नालासोपारा पश्चिम (प्राचीन शूर्पारक)', en: 'Nalasopara West (Ancient Shurparaka)', hi: 'नालासोपारा पश्चिम (प्राचीन शूर्पारक)' },
    zone: 'Nalasopara',
    constituency: '132-Nalasopara',
    lat: 19.4184,
    lng: 72.8045,
    summary: {
      mr: 'प्राचीन बौद्ध स्तूप (शूर्पारक बंदर) आणि निळेमोरे–सोपारा परिसरातील ऐतिहासिक व आधुनिक नागरी जीवन यांचा संगम.',
      en: 'Home to ancient Shurparaka Buddhist stupa heritage alongside bustling suburban residential neighbourhoods of Nilemore and Sopara.',
      hi: 'प्राचीन शूर्पारक बौद्ध स्तूप विरासत और आधुनिक उपनगरीय जीवन का संगम।'
    },
    landmarks: [
      { mr: 'सोपारा प्राचीन बौद्ध स्तूप', en: 'Ancient Sopara Buddhist Stupa', hi: 'प्राचीन सोपारा बौद्ध स्तूप' },
      { mr: 'नालासोपारा रेल्वे स्थानक (पश्चिम)', en: 'Nalasopara Station (West)', hi: 'नालासोपारा रेलवे स्टेशन (प.)' }
    ],
    heritageNote: {
      mr: 'सम्राट अशोकाच्या शिलालेखांशी संबंधित प्राचीन कोकण बंदर शूर्पारक.',
      en: 'Ancient Konkan port of Shurparaka associated with Ashokan edicts.',
      hi: 'सम्राट अशोक के शिलालेखों से जुड़ा प्राचीन कोंकण बंदरगाह शूर्पारक।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.4184,72.8045'
  },
  {
    id: 'nalasopara-east',
    name: { mr: 'नालासोपारा पूर्व (आचोळे–तुळिंज)', en: 'Nalasopara East (Achole–Tulinj)', hi: 'नालासोपारा पूर्व (आचोले–तुलिंज)' },
    zone: 'Nalasopara',
    constituency: '132-Nalasopara',
    lat: 19.4154,
    lng: 72.8318,
    summary: {
      mr: 'वसई–विरारमधील सर्वाधिक दाट लोकवस्तीचे नागरी क्षेत्र; २०२६–२७ अर्थसंकल्पात प्रस्तावित आचोळे ४०० खाटांच्या रुग्णालयाचे ठिकाण.',
      en: 'High-density suburban residential hub covering Achole, Tulinj and Moregaon—proposed site for the planned 400-bed Achole civic hospital.',
      hi: 'आचोले, तुलिंज और मोरेगांव का घनी आबादी वाला उपनगरीय केंद्र; प्रस्तावित 400 बिस्तर आचोले अस्पताल स्थल।'
    },
    landmarks: [
      { mr: 'आचोळे तलाव व नागरी क्षेत्र', en: 'Achole Lake & Civic Precinct', hi: 'आचोले तालाब एवं नागरिक क्षेत्र' },
      { mr: 'तुळिंज व सेंट्रल पार्क', en: 'Tulinj & Central Park', hi: 'तुलिंज एवं सेंट्रल पार्क' }
    ],
    heritageNote: {
      mr: 'महापालिकेतील सर्वाधिक झपाट्याने विस्तारलेला कामगार व मध्यमवर्गीय भाग.',
      en: 'Rapidly expanded commuter residential corridor along Western Railway.',
      hi: 'पश्चिम रेलवे कॉरिडोर का तेजी से विकसित उपनगरीय क्षेत्र।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.4154,72.8318'
  },
  {
    id: 'virar-west',
    name: { mr: 'विरार पश्चिम (बोळींज–ग्लोबल सिटी)', en: 'Virar West (Bolinj–Global City)', hi: 'विरार पश्चिम (बोलिंज–ग्लोबल सिटी)' },
    zone: 'Virar',
    constituency: '133-Vasai',
    lat: 19.4559,
    lng: 72.8013,
    summary: {
      mr: 'वसई–विरार महापालिका मुख्यालय, विवा महाविद्यालय संकुल, नियोजित नागरी टाऊनशिप्स आणि बोळींज क्रीडा संकुल प्रस्तावाचे केंद्र.',
      en: 'Home to the VVCMC civic headquarters, VIVA academic campuses, planned townships, and the proposed Bolinj sports complex.',
      hi: 'VVCMC मुख्यालय, VIVA शिक्षण परिसर, नियोजित टाउनशिप और प्रस्तावित बोलिंज खेल परिसर का केंद्र।'
    },
    landmarks: [
      { mr: 'वसई–विरार महानगरपालिका मुख्यालय', en: 'VVCMC Municipal Headquarters', hi: 'VVCMC महानगरपालिका मुख्यालय' },
      { mr: 'बोळींज व ग्लोबल सिटी', en: 'Bolinj & Global City', hi: 'बोलिंज एवं ग्लोबल सिटी' }
    ],
    heritageNote: {
      mr: 'अर्नाळा आणि आगाशी किनारपट्टीकडे जाणारा मुख्य पश्चिम मार्ग.',
      en: 'Gateway toward Agashi and Arnala coastal villages.',
      hi: 'आगाशी और अर्नाला तटीय क्षेत्र का प्रवेश द्वार।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.4559,72.8013'
  },
  {
    id: 'virar-east',
    name: { mr: 'विरार पूर्व (जीवदानी व चंदनसार)', en: 'Virar East (Jivdani & Chandansar)', hi: 'विरार पूर्व (जीवदानी एवं चंदनसार)' },
    zone: 'Virar',
    constituency: '132-Nalasopara',
    lat: 19.4675,
    lng: 72.8250,
    summary: {
      mr: 'सुप्रसिद्ध श्री जीवदानी देवी मंदिर डोंगर, फूलपाडा–मनवेलपाडा नागरी वसाहती आणि प्रस्तावित चंदनसार क्रिकेट प्रशिक्षण केंद्राचा परिसर.',
      en: 'Anchored by the iconic Jivdani Mata hill temple, Phoolpada–Manvelpada neighbourhoods, and the proposed Chandansar cricket training centre.',
      hi: 'प्रसिद्ध श्री जीवदानी माता पहाड़ी मंदिर, फूलपाडा–मनवेलपाडा क्षेत्र और प्रस्तावित चंदनसार क्रिकेट प्रशिक्षण केंद्र।'
    },
    landmarks: [
      { mr: 'श्री जीवदानी देवी मंदिर डोंगर', en: 'Jivdani Mata Hill Temple', hi: 'श्री जीवदानी माता मंदिर' },
      { mr: 'चंदनसार व विरार पूर्व उड्डाणपूल', en: 'Chandansar & Virar E–W Flyover', hi: 'चंदनसार एवं विरार फ्लाईओवर' }
    ],
    heritageNote: {
      mr: 'पालघर जिल्ह्यातील प्रमुख श्रद्धास्थान व सांस्कृतिक उत्सव केंद्र.',
      en: 'Major regional pilgrimage landmark drawing devotees across MMR.',
      hi: 'मुंबई महानगर क्षेत्र का प्रमुख आस्था और सांस्कृतिक केंद्र।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.4675,72.8250'
  },
  {
    id: 'naigaon',
    name: { mr: 'नायगाव (पूर्व व पश्चिम)', en: 'Naigaon (East & West)', hi: 'नायगांव (पूर्व एवं पश्चिम)' },
    zone: 'Vasai',
    constituency: '133-Vasai',
    lat: 19.3515,
    lng: 72.8468,
    summary: {
      mr: 'वसई खाडीच्या उत्तरेकडील प्रवेशद्वार; जुचंद्र, उमेळमान आणि वेगाने वाढणारे नागरी उपनगरीय केंद्र.',
      en: 'Southern gateway into Vasai–Virar across Vasai Creek, connecting Juchandra, Umelman and growing residential enclaves.',
      hi: 'वसई खाड़ी के उत्तर में वसई–विरार का दक्षिणी प्रवेश द्वार, जुचंद्र और उमेलमान का केंद्र।'
    },
    landmarks: [
      { mr: 'नायगाव रेल्वे स्थानक', en: 'Naigaon Railway Station', hi: 'नायगांव रेलवे स्टेशन' },
      { mr: 'जुचंद्र चंडिका देवी मंदिर', en: 'Juchandra Chandika Devi Temple', hi: 'जुचंद्र चंडिका देवी मंदिर' }
    ],
    heritageNote: {
      mr: 'वसई खाडीच्या काठावरील पारंपरिक मीठागरे व जुचंद्र वारसा.',
      en: 'Historic salt-pan ecology and Juchandra hill-temple heritage.',
      hi: 'वसई खाड़ी की पारंपरिक नमक खेती और जुचंद्र विरासत।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.3515,72.8468'
  },
  {
    id: 'arnala',
    name: { mr: 'अर्नाळा बेट किल्ला व किनारपट्टी', en: 'Arnala Island Fort & Coast', hi: 'अर्नाला द्वीप किला एवं तट' },
    zone: 'Coastal',
    constituency: '133-Vasai',
    lat: 19.4650,
    lng: 72.7350,
    summary: {
      mr: 'वैतरणा नदीच्या मुखाशी वसलेला ऐतिहासिक अर्नाळा सागरी किल्ला, मच्छीमार कोळीवाडा आणि पर्यटन किनारपट्टी.',
      en: 'Historic island sea-fort at the mouth of the Vaitarna River, vibrant fishing community, and coastal tourism stretch.',
      hi: 'वैतरणा नदी के मुहाने पर स्थित ऐतिहासिक समुद्री किला, मछुआरा समुदाय और तटीय पर्यटन क्षेत्र।'
    },
    landmarks: [
      { mr: 'अर्नाळा जलदुर्ग (बेट किल्ला)', en: 'Arnala Sea Fort (Island)', hi: 'अर्नाला समुद्री किला' },
      { mr: 'अर्नाळा समुद्रकिनारा व कोळीवाडा', en: 'Arnala Beach & Fishing Harbour', hi: 'अर्नाला समुद्र तट एवं कोलीवाडा' }
    ],
    heritageNote: {
      mr: 'मराठा आरमाराच्या सागरी संरक्षणातील महत्त्वाचा जलदुर्ग.',
      en: 'Strategic maritime fort in Konkan coastal defence history.',
      hi: 'कोंकण समुद्री रक्षा इतिहास का महत्वपूर्ण जलदुर्ग।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.4650,72.7350'
  },
  {
    id: 'agashi',
    name: { mr: 'आगाशी हरितपट्टा', en: 'Agashi Green & Horticultural Belt', hi: 'आगाशी हरित एवं बागवानी क्षेत्र' },
    zone: 'Coastal',
    constituency: '133-Vasai',
    lat: 19.4618,
    lng: 72.7712,
    summary: {
      mr: 'सुकेळी, केळी व पानमळ्यांच्या पारंपरिक बागायतीसाठी प्रसिद्ध असलेले आगाशी आणि भवानी शंकर मंदिर वारसा.',
      en: 'Renowned for traditional Vasai banana plantations, betel-leaf gardens, historic ship-building roots and Bhavani Shankar temple.',
      hi: 'पारंपरिक केले व पान की बागवानी और प्राचीन भवानी शंकर मंदिर के लिए प्रसिद्ध हरित क्षेत्र।'
    },
    landmarks: [
      { mr: 'आगाशी बागायती पट्टा', en: 'Agashi Banana & Betel Gardens', hi: 'आगाशी बागवानी पट्टी' },
      { mr: 'ऐतिहासिक भवानी शंकर मंदिर', en: 'Historic Bhavani Shankar Temple', hi: 'प्राचीन भवानी शंकर मंदिर' }
    ],
    heritageNote: {
      mr: 'वसईच्या पारंपरिक कृषी व सागरी व्यापार परंपरेचे प्रतीक.',
      en: 'Living symbol of Vasai’s agrarian and maritime craft heritage.',
      hi: 'वसई की पारंपरिक कृषि और समुद्री विरासत का प्रतीक।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.4618,72.7712'
  },
  {
    id: 'waliv-sativali',
    name: { mr: 'वालीव–सतीवली औद्योगिक पट्टा', en: 'Waliv–Sativali Industrial Corridor', hi: 'वालीव–सतीवली औद्योगिक गलियारा' },
    zone: 'Vasai',
    constituency: '132-Nalasopara',
    lat: 19.4025,
    lng: 72.8705,
    summary: {
      mr: 'हजारो लघु-मध्यम उत्पादन कारखाने, अभियांत्रिकी व रोजगार निर्मितीचे राष्ट्रीय महामार्ग ४८ लगतचे प्रमुख केंद्र.',
      en: 'High-employment engineering, packaging and light-manufacturing industrial corridor running along NH-48.',
      hi: 'NH-48 के किनारे स्थित प्रमुख लघु-मध्यम विनिर्माण और रोजगार केंद्र।'
    },
    landmarks: [
      { mr: 'सतीवली–वालीव औद्योगिक वसाहत', en: 'Sativali–Waliv Industrial Estates', hi: 'सतीवली–वालीव औद्योगिक क्षेत्र' },
      { mr: 'NH-48 मुंबई–अहमदाबाद महामार्ग', en: 'NH-48 Mumbai–Ahmedabad Highway', hi: 'NH-48 मुंबई–अहमदाबाद राजमार्ग' }
    ],
    heritageNote: {
      mr: 'स्थानिक रोजगार व लघु उद्योजकतेचा आर्थिक कणा.',
      en: 'Economic backbone for local small-scale industry and regional employment.',
      hi: 'स्थानीय रोजगार और लघु उद्यमिता की आर्थिक रीढ़।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.4025,72.8705'
  },
  {
    id: 'palghar-surya-corridor',
    name: { mr: 'काशिदकोपर MBR व पालघर–सूर्य जलवाहिनी पट्टा', en: 'Kashidkopar MBR & Surya Water Corridor', hi: 'काशिदकोपर MBR एवं सूर्य जल कॉरिडोर' },
    zone: 'Palghar',
    constituency: 'Palghar Corridor',
    lat: 19.5015,
    lng: 72.8620,
    summary: {
      mr: 'MMRDA च्या ४०३ MLD सूर्य प्रादेशिक पाणीपुरवठा योजनेतील काशिदकोपर मास्टर बॅलन्सिंग रिझर्व्हॉयर व मार्गावरील ४४ गावांचा प्रादेशिक पट्टा.',
      en: 'Strategic bulk-water gateway connecting MMRDA’s Surya Dam and Veti WTP via Kashidkopar Master Balancing Reservoir to VVCMC (170 MLD), MBMC (218 MLD), and 44 villages (15 MLD).',
      hi: 'MMRDA की 403 MLD सूर्य जल परियोजना का प्रमुख केंद्र—काशिदकोपर MBR के माध्यम से VVCMC (170 MLD), MBMC (218 MLD) और 44 गांवों (15 MLD) को जलापूर्ति।'
    },
    landmarks: [
      { mr: 'काशिदकोपर मास्टर बॅलन्सिंग रिझर्व्हॉयर', en: 'Kashidkopar Master Balancing Reservoir', hi: 'काशिदकोपर मास्टर बैलेंसिंग जलाशय' },
      { mr: 'पालघर–वसई जलवाहिनी मार्ग', en: 'Palghar–Vasai Bulk Transmission Line', hi: 'पालघर–वसई मुख्य जल पाइपलाइन' }
    ],
    heritageNote: {
      mr: 'MMRDA द्वारे कार्यान्वित प्रादेशिक जल सुरक्षा प्रकल्प.',
      en: 'Regional bulk drinking-water infrastructure implemented by MMRDA.',
      hi: 'MMRDA द्वारा कार्यान्वित क्षेत्रीय पेयजल अवसंरचना।'
    },
    imageSrc: undefined,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.5015,72.8620'
  }
];

export interface NavMenuItem {
  id: RouteId;
  label: LocalizedText;
  children?: {
    label: LocalizedText;
    route: RouteId;
    subTab?: string;
    description?: LocalizedText;
  }[];
}

export const PRIMARY_NAV_MENU: NavMenuItem[] = [
  {
    id: 'home',
    label: { mr: 'मुख्यपृष्ठ', en: 'HOME', hi: 'मुख्य पृष्ठ' }
  },
  {
    id: 'about',
    label: { mr: 'बविआ विषयी', en: 'ABOUT', hi: 'परिचय' },
    children: [
      {
        label: { mr: 'पक्षाचा परिचय व ओळख', en: 'Party Introduction & Identity', hi: 'दल परिचय एवं पहचान' },
        route: 'about',
        subTab: 'identity'
      },
      {
        label: { mr: 'ऐतिहासिक प्रवास (१९९०–२०२६)', en: 'Historical Journey (1990–2026)', hi: 'ऐतिहासिक यात्रा (1990–2026)' },
        route: 'about',
        subTab: 'timeline'
      },
      {
        label: { mr: 'संघटना रचना', en: 'Our Organisation', hi: 'हमारा संगठन' },
        route: 'organisation'
      },
      {
        label: { mr: 'जनसंपर्क कार्यालय (१७+ केंद्रे)', en: 'Jansampark Karyalay (Offices)', hi: 'जनसंपर्क कार्यालय (सूची)' },
        route: 'jansampark-karyalay'
      }
    ]
  },
  {
    id: 'leadership',
    label: { mr: 'नेतृत्व', en: 'LEADERSHIP', hi: 'नेतृत्व' },
    children: [
      {
        label: { mr: 'हितेंद्र ठाकूर (अप्पा)', en: 'Hitendra Thakur (Appa)', hi: 'हितेंद्र ठाकुर (अप्पा)' },
        route: 'leadership',
        subTab: 'hitendra-thakur'
      },
      {
        label: { mr: 'क्षितिज ठाकूर (दादा)', en: 'Kshitij Thakur (Dada)', hi: 'क्षितिज ठाकुर (दादा)' },
        route: 'leadership',
        subTab: 'kshitij-thakur'
      },
      {
        label: { mr: 'राजेश रघुनाथ पाटील', en: 'Rajesh Raghunath Patil', hi: 'राजेश रघुनाथ पाटिल' },
        route: 'leadership',
        subTab: 'rajesh-patil'
      },
      {
        label: { mr: 'संघटना व पदाधिकारी चौकट', en: 'Organisation & Office-Bearers', hi: 'संगठन एवं पदाधिकारी' },
        route: 'organisation'
      },
      {
        label: { mr: 'जनसंपर्क कार्यालय निर्देशिका', en: 'BVA Jansampark Karyalay', hi: 'बविआ जनसंपर्क कार्यालय' },
        route: 'jansampark-karyalay'
      }
    ]
  },
  {
    id: 'work',
    label: { mr: 'आमचे कार्य', en: 'OUR WORK', hi: 'हमारा कार्य' },
    children: [
      { label: { mr: 'शिक्षण व संधी', en: 'Education & Opportunity', hi: 'शिक्षा एवं अवसर' }, route: 'work', subTab: 'education' },
      { label: { mr: 'क्रीडा व कला-क्रीडा महोत्सव', en: 'Sports & Kala-Krida', hi: 'खेल एवं कला-क्रीडा' }, route: 'work', subTab: 'sports' }
    ]
  },
  {
    id: 'development',
    label: { mr: 'विकास', en: 'DEVELOPMENT', hi: 'विकास' },
    children: [
      { label: { mr: 'सूर्य पाणीपुरवठा (3D प्रकल्प)', en: 'Surya Water Supply (3D Viewer)', hi: 'सूर्य जल आपूर्ति (3D दृश्य)' }, route: 'development', subTab: 'surya-water-supply' },
      { label: { mr: 'रस्ते, पूल व दळणवळण', en: 'Roads, Bridges & Connectivity', hi: 'सड़कें, पुल एवं संपर्क' }, route: 'development', subTab: 'roads-bridges-connectivity' },
      { label: { mr: 'आरोग्य पायाभूत सुविधा', en: 'Healthcare Infrastructure', hi: 'स्वास्थ्य अवसंरचना' }, route: 'development', subTab: 'healthcare-infrastructure' },
      { label: { mr: 'नागरी सुविधा व पर्यावरण', en: 'Public Amenities & Environment', hi: 'नागरिक सुविधाएं एवं पर्यावरण' }, route: 'development', subTab: 'public-amenities-environment' },
      { label: { mr: 'वीज व उपयुक्तता सेवा', en: 'Electricity & Utilities', hi: 'विद्युत एवं उपयोगिताएं' }, route: 'development', subTab: 'electricity-utilities' },
      { label: { mr: 'महानगरपालिका प्रशासन (VVCMC)', en: 'Municipal Governance (VVCMC)', hi: 'नगर निगम प्रशासन' }, route: 'development', subTab: 'vvcmc-municipal-governance' },
      { label: { mr: 'पाणी निचरा व पूर आव्हाने', en: 'Drainage & Flood Challenges', hi: 'जल निकासी एवं बाढ़ चुनौतियाँ' }, route: 'development', subTab: 'drainage-flooding-challenges' }
    ]
  },
  {
    id: 'vision',
    label: { mr: 'भविष्यदृष्टी', en: 'VISION', hi: 'विज़न' }
  },
  {
    id: 'elections',
    label: { mr: 'निवडणुका', en: 'ELECTIONS', hi: 'चुनाव' }
  },
  {
    id: 'explore',
    label: { mr: 'वसई–विरार पर्यटन', en: 'EXPLORE VASAI–VIRAR', hi: 'वसई–विरार पर्यटन' },
    children: [
      { label: { mr: 'वसई–विरार पर्यटन नकाशा (६०+ स्थळे)', en: 'Explore Vasai–Virar Map (60+ Sites)', hi: 'वसई–विरार पर्यटन मानचित्र (60+ स्थल)' }, route: 'explore' },
      { label: { mr: 'बातम्या व वृत्तसंकेत', en: 'News & Press Coverage', hi: 'समाचार एवं प्रेस कवरेज' }, route: 'news' },
      { label: { mr: 'अधिकृत माध्यम संदर्भ', en: 'Media & Archive References', hi: 'मीडिया एवं अभिलेख संदर्भ' }, route: 'media' },
      { label: { mr: 'प्रकाशने व अधिकृत दस्तऐवज', en: 'Publications & Official Records', hi: 'प्रकाशन एवं अभिलेख' }, route: 'publications' },
      { label: { mr: 'संपर्क व अधिकृत पोर्टल', en: 'Contact & Official Portals', hi: 'संपर्क एवं आधिकारिक पोर्टल' }, route: 'contact' }
    ]
  }
];
