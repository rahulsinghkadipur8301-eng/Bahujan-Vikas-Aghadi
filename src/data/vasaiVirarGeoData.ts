export type MapLayerId =
  | 'heritage'
  | 'railway'
  | 'public_facilities'
  | 'cultural_landmarks'
  | 'educational'
  | 'projects';

export interface GeoLocality {
  id: string;
  nameEn: string;
  nameMr: string;
  nameHi: string;
  constituencyCode: '132' | '133' | 'Palghar';
  lat: number;
  lng: number;
  layer: MapLayerId;
  categoryLabelEn: string;
  categoryLabelMr: string;
  categoryLabelHi: string;
  summaryEn: string;
  summaryMr: string;
  summaryHi: string;
  verifiedFactsEn: string[];
  verifiedFactsMr: string[];
  verifiedFactsHi: string[];
  imagePath: string | null;
  imageStatusNote: string;
  serviceLinks: {
    labelEn: string;
    labelMr: string;
    labelHi: string;
    url: string;
  }[];
}

export const MAP_LAYERS: {
  id: MapLayerId;
  labelEn: string;
  labelMr: string;
  labelHi: string;
  color: string;
}[] = [
  { id: 'heritage', labelEn: 'Heritage', labelMr: 'ऐतिहासिक वारसा', labelHi: 'ऐतिहासिक विरासत', color: '#D7B45B' },
  { id: 'railway', labelEn: 'Railway', labelMr: 'पश्चिम रेल्वे', labelHi: 'पश्चिम रेलवे', color: '#38BDF8' },
  { id: 'public_facilities', labelEn: 'Public Facilities', labelMr: 'सार्वजनिक सुविधा', labelHi: 'सार्वजनिक सुविधाएं', color: '#10B981' },
  { id: 'cultural_landmarks', labelEn: 'Cultural Landmarks', labelMr: 'सांस्कृतिक स्थळे', labelHi: 'सांस्कृतिक स्थल', color: '#F59E0B' },
  { id: 'educational', labelEn: 'Educational Institutions', labelMr: 'शैक्षणिक संकुले', labelHi: 'शैक्षणिक संस्थान', color: '#A855F7' },
  { id: 'projects', labelEn: 'Documented Projects', labelMr: 'नोंदणीकृत प्रकल्प', labelHi: 'प्रलेखित परियोजनाएं', color: '#FFEB00' },
];

// Accurate WGS84 bounding polygons for Arabian Sea coast & Vasai–Virar urban zone (19.30–19.72 N, 72.73–72.90 E)
export const VASAI_VIRAR_LAND_POLYGONS: { id: string; label: string; color: string; height: number; coords: [number, number][] }[] = [
  {
    id: 'land-vasai-main',
    label: '133-Vasai Coastal & Urban Peninsula',
    color: '#183C85',
    height: 0.42,
    coords: [
      [19.315, 72.815],
      [19.335, 72.868],
      [19.388, 72.885],
      [19.408, 72.832],
      [19.405, 72.785],
      [19.365, 72.778],
      [19.322, 72.796],
    ],
  },
  {
    id: 'land-nalasopara-main',
    label: '132-Nalasopara & Waliv-Sativali Zone',
    color: '#1E4698',
    height: 0.48,
    coords: [
      [19.405, 72.785],
      [19.408, 72.888],
      [19.452, 72.886],
      [19.455, 72.776],
    ],
  },
  {
    id: 'land-virar-agashi',
    label: 'Virar East/West & Agashi–Arnala Belt',
    color: '#153478',
    height: 0.45,
    coords: [
      [19.455, 72.776],
      [19.452, 72.886],
      [19.498, 72.862],
      [19.512, 72.792],
      [19.488, 72.742],
      [19.458, 72.752],
    ],
  },
  {
    id: 'land-arnala-island',
    label: 'Arnala Island Heritage Fort',
    color: '#224C9B',
    height: 0.35,
    coords: [
      [19.461, 72.725],
      [19.469, 72.735],
      [19.463, 72.741],
      [19.454, 72.731],
    ],
  },
  {
    id: 'land-palghar-north',
    label: 'Wider Palghar Corridor (Vaitarna to Palghar)',
    color: '#11295E',
    height: 0.38,
    coords: [
      [19.535, 72.765],
      [19.535, 72.860],
      [19.708, 72.820],
      [19.708, 72.745],
    ],
  },
];

// Real Western Railway Suburban & Mainline station alignment coordinates
export const WESTERN_RAIL_CORRIDOR: { nameEn: string; nameMr: string; lat: number; lng: number }[] = [
  { nameEn: 'Naigaon', nameMr: 'नायगाव', lat: 19.3514, lng: 72.8467 },
  { nameEn: 'Vasai Road', nameMr: 'वसई रोड', lat: 19.3822, lng: 72.8321 },
  { nameEn: 'Nalasopara', nameMr: 'नालासोपारा', lat: 19.4174, lng: 72.8189 },
  { nameEn: 'Virar', nameMr: 'विरार', lat: 19.4559, lng: 72.8115 },
  { nameEn: 'Vaitarna', nameMr: 'वैतरणा', lat: 19.5175, lng: 72.8012 },
  { nameEn: 'Palghar', nameMr: 'पालघर', lat: 19.6967, lng: 72.7699 },
];

export const VASAI_VIRAR_LOCALITIES: GeoLocality[] = [
  {
    id: 'loc-vasai-west',
    nameEn: 'Vasai West (Manikpur & Papdy)',
    nameMr: 'वसई पश्चिम (माणिकपूर व पापडी)',
    nameHi: 'वसई पश्चिम (माणिकपुर और पापड़ी)',
    constituencyCode: '133',
    lat: 19.3738,
    lng: 72.8185,
    layer: 'public_facilities',
    categoryLabelEn: 'Municipal Civic & Sports Hub',
    categoryLabelMr: 'नागरी व क्रीडा संकुल केंद्र',
    categoryLabelHi: 'नागरी एवं खेल परिसर केंद्र',
    summaryEn: 'Administrative core of 133-Vasai, encompassing Navghar-Manikpur, Papdy, and the VVCMC Manikpur Sports Complex.',
    summaryMr: '१३३-वसईचे नागरी केंद्र; नवघर-माणिकपूर, पापडी आणि माणिकपूर क्रीडा संकुल येथे स्थित आहे.',
    summaryHi: '133-वसई का नागरिक केंद्र, जिसमें नवघर-माणिकपुर और खेल परिसर शामिल हैं।',
    verifiedFactsEn: [
      'Merged from erstwhile Navghar-Manikpur Municipal Council into VVCMC on 3 July 2009.',
      'Houses Vartak College and historic East Indian horticultural villages (Sandor, Giriz).'
    ],
    verifiedFactsMr: [
      '३ जुलै २००९ रोजी नवघर-माणिकपूर नगरपरिषद वसई-विरार महापालिकेत विलीन.',
      'वर्तक महाविद्यालय आणि पारंपरिक ईस्ट इंडियन बागायती गावे (सांडोर, गिरीज).'
    ],
    verifiedFactsHi: [
      '3 जुलाई 2009 को नवघर-माणिकपुर नगर परिषद का वीवीसीएमसी में विलय।',
      'वर्तक कॉलेज और पारंपरिक बागवानी गांव शामिल हैं।'
    ],
    imagePath: '/bva_story_6.png',
    imageStatusNote: 'VVCMC civic coordination visual record (bva_story_6.png)',
    serviceLinks: [
      { labelEn: 'VVCMC Official Portal', labelMr: 'वसई-विरार मनपा संकेतस्थळ', labelHi: 'वीवीसीएमसी आधिकारिक पोर्टल', url: 'https://vvcmc.in/' },
      { labelEn: 'Palghar District Portal', labelMr: 'पालघर जिल्हा प्रशासन', labelHi: 'पालघर जिला पोर्टल', url: 'https://palghar.gov.in/' }
    ]
  },
  {
    id: 'loc-vasai-east',
    nameEn: 'Vasai East (Waliv & Sativali)',
    nameMr: 'वसई पूर्व (वालीव व सातीवली)',
    nameHi: 'वसई पूर्व (वालिव और सातीवली)',
    constituencyCode: '133',
    lat: 19.3921,
    lng: 72.8594,
    layer: 'projects',
    categoryLabelEn: 'MSME Industrial & NH-48 Corridor',
    categoryLabelMr: 'औद्योगिक व महामार्ग जोड रस्ते',
    categoryLabelHi: 'औद्योगिक एवं NH-48 कॉरिडोर',
    summaryEn: 'Eastern industrial and residential belt connecting Vasai Road station eastward via Waliv and Sativali to NH-48 Mumbai-Ahmedabad Highway.',
    summaryMr: 'वसई पूर्वमधील वालीव व सातीवली हा प्रमुख लघुउद्योग आणि राष्ट्रीय महामार्ग-४८ जोडणारा पट्टा.',
    summaryHi: 'वालिव और सातीवली के माध्यम से एनएच-48 को जोड़ने वाला प्रमुख औद्योगिक और आवासीय क्षेत्र।',
    verifiedFactsEn: [
      'Primary manufacturing and logistics cluster supplying suburban employment.',
      'Served by Sativali, Pelhar, and NH-48 arterial transit junctions.'
    ],
    verifiedFactsMr: [
      'स्थानिक रोजगार निर्माण करणारा प्रमुख लघु व मध्यम उद्योग पट्टा.',
      'सातीवली व पेल्हार मार्गे राष्ट्रीय महामार्ग-४८ शी थेट संपर्क.'
    ],
    verifiedFactsHi: [
      'स्थानीय रोजगार का प्रमुख विनिर्माण केंद्र।',
      'सतीवली और पेल्हार के माध्यम से एनएच-48 संपर्क।'
    ],
    imagePath: '/bva_story_4.png',
    imageStatusNote: 'Regional transit and infrastructure archive record (bva_story_4.png)',
    serviceLinks: [
      { labelEn: 'VVCMC Town Planning', labelMr: 'महापालिका नगररचना विभाग', labelHi: 'नगर नियोजन विभाग', url: 'https://vvcmc.in/' }
    ]
  },
  {
    id: 'loc-vasai-fort',
    nameEn: 'Vasai Fort (Bassein Fort)',
    nameMr: 'ऐतिहासिक वसई किल्ला',
    nameHi: 'ऐतिहासिक वसई किला',
    constituencyCode: '133',
    lat: 19.3303,
    lng: 72.8152,
    layer: 'heritage',
    categoryLabelEn: 'ASI Protected Monument (Public Heritage)',
    categoryLabelMr: 'भारतीय पुरातत्व संरक्षित स्मारक',
    categoryLabelHi: 'एएसआई संरक्षित स्मारक',
    summaryEn: '16th-century coastal citadel famed for the 1739 Maratha Campaign under Chimaji Appa. Maintained by the Archaeological Survey of India (ASI); strictly public heritage.',
    summaryMr: '१७३९ मधील चिमाजीअप्पांच्या ऐतिहासिक मोहिमेचा साक्षीदार किल्ला. भारतीय पुरातत्व सर्वेक्षणाद्वारे संरक्षित सार्वजनिक वारसा स्थळ.',
    summaryHi: '1739 के मराठा अभियान का ऐतिहासिक गवाह किला। भारतीय पुरातत्व सर्वेक्षण (ASI) द्वारा संरक्षित।',
    verifiedFactsEn: [
      'Protected Monument of National Importance under ASI, Government of India.',
      'Disclaimer: Heritage monument belongs strictly to public cultural heritage, not any political party.'
    ],
    verifiedFactsMr: [
      'भारत सरकारच्या पुरातत्व विभागामार्फत (ASI) संरक्षित राष्ट्रीय स्मारक.',
      'स्पष्टीकरण: ऐतिहासिक किल्ले हा सार्वजनिक सांस्कृतिक वारसा असून कोणत्याही पक्षाच्या मालकीचा नाही.'
    ],
    verifiedFactsHi: [
      'भारतीय पुरातत्व सर्वेक्षण द्वारा संरक्षित राष्ट्रीय स्मारक।',
      'यह एक सार्वजनिक सांस्कृतिक विरासत है।'
    ],
    imagePath: null,
    imageStatusNote: 'ASI monument photo licensing clearance pending for public repository.',
    serviceLinks: [
      { labelEn: 'ASI Monument Information', labelMr: 'पुरातत्व विभाग माहिती', labelHi: 'एएसआई स्मारक जानकारी', url: 'https://asi.nic.in/' }
    ]
  },
  {
    id: 'loc-nalasopara-east',
    nameEn: 'Nalasopara East (Achole & Tulinj)',
    nameMr: 'नालासोपारा पूर्व (आचोळे व तुळींज)',
    nameHi: 'नालासोपारा पूर्व (आचोले और तुलिंज)',
    constituencyCode: '132',
    lat: 19.4192,
    lng: 72.8286,
    layer: 'projects',
    categoryLabelEn: 'Surya Water ESR & Urban Flyovers',
    categoryLabelMr: 'सूर्य जलकुंभ व उड्डाणपूल परिसर',
    categoryLabelHi: 'सूर्य जल आपूर्ति एवं फ्लाईओवर क्षेत्र',
    summaryEn: 'High-density core of 132-Nalasopara served by Achole ROB flyover and elevated storage reservoirs connected to MMRDA 185 MLD bulk allocation.',
    summaryMr: '१३२-नालासोपारा मतदारसंघातील दाट लोकवस्तीचा भाग; आचोळे उड्डाणपूल आणि सूर्य पाणीपुरवठा जलकुंभांशी जोडलेला परिसर.',
    summaryHi: '132-नालासोपारा का प्रमुख सघन आवासीय क्षेत्र; आचोले फ्लाईओवर और सूर्य जल परियोजना से जुड़ा।',
    verifiedFactsEn: [
      'MMRDA executed 403 MLD Surya scheme (185 MLD earmarked for VVCMC) feeds Pelhar & Kashidkopar reservoirs.',
      'Highlighted repeatedly in Vidhan Sabha debates for tail-end pressure optimization.'
    ],
    verifiedFactsMr: [
      'एमएमआरडीएच्या ४०३ MLD सूर्य योजनेतून (१८५ MLD बविआ मनपा वाटप) पेल्हार व काशीदकोपर जलकुंभांना पाणी.',
      'अंतर्गत वितरण पूर्णतेसाठी विधानसभेत सातत्यपूर्ण पाठपुरावा.'
    ],
    verifiedFactsHi: [
      'एमएमआरडीए की सूर्य परियोजना से 185 MLD जल का कोटा वीवीसीएमसी के लिए निर्धारित।',
      'विधानसभा में लगातार जनप्रतिनिधियों द्वारा उठाया गया विषय।'
    ],
    imagePath: '/bva_story_2.png',
    imageStatusNote: 'Surya water engineering inspection photograph (bva_story_2.png)',
    serviceLinks: [
      { labelEn: 'MMRDA Surya Scheme Portal', labelMr: 'एमएमआरडीए सूर्य प्रकल्प', labelHi: 'एमएमआरडीए सूर्य योजना', url: 'https://mmrda.maharashtra.gov.in/' }
    ]
  },
  {
    id: 'loc-nalasopara-west',
    nameEn: 'Nalasopara West (Sopara Heritage & Hospital)',
    nameMr: 'नालासोपारा पश्चिम (सोपारा व मनपा रुग्णालय)',
    nameHi: 'नालासोपारा पश्चिम (सोपारा और अस्पताल)',
    constituencyCode: '132',
    lat: 19.4153,
    lng: 72.8091,
    layer: 'public_facilities',
    categoryLabelEn: 'Civic Hospital & Ancient Sopara Port Site',
    categoryLabelMr: 'मनपा रुग्णालय व प्राचीन शूर्पारक स्तूप',
    categoryLabelHi: 'नागरिक अस्पताल व प्राचीन सोपारा स्थल',
    summaryEn: 'Combines ancient Shurparaka (Buddhist Stupa heritage) with modern civic healthcare upgrades in Nalasopara West.',
    summaryMr: 'प्राचीन शूर्पारक बौद्ध स्तूपाचा ऐतिहासिक वारसा आणि २०० खाटांचे नागरी रुग्णालय परिसर.',
    summaryHi: 'प्राचीन शूर्पारक बौद्ध स्तूप विरासत और 200-बिस्तर वाले नागरिक अस्पताल का केंद्र।',
    verifiedFactsEn: [
      'Sub-district / municipal maternal & child care hub for Nalasopara West.',
      'Near historic Ashokan-era Nalasopara Stupa site protected by ASI.'
    ],
    verifiedFactsMr: [
      'नालासोपारा पश्चिम येथील माता व बाल संगोपन आरोग्य केंद्र.',
      'ऐतिहासिक शूर्पारक बौद्ध स्तूपाजवळील नागरी क्षेत्र.'
    ],
    verifiedFactsHi: [
      'नालासोपारा पश्चिम में मातृ एवं शिशु देखभाल केंद्र।',
      'ऐतिहासिक शूर्पारक स्तूप के निकट।'
    ],
    imagePath: '/bva_story_1.png',
    imageStatusNote: 'Grassroots civic outreach archive image (bva_story_1.png)',
    serviceLinks: [
      { labelEn: 'VVCMC Health Services', labelMr: 'मनपा आरोग्य सेवा', labelHi: 'वीवीसीएमसी स्वास्थ्य सेवाएं', url: 'https://vvcmc.in/' }
    ]
  },
  {
    id: 'loc-virar-west',
    nameEn: 'Virar West (Viva Campus & Sports Complex)',
    nameMr: 'विरार पश्चिम (विवा संकुल व क्रीडा संकुल)',
    nameHi: 'विरार पश्चिम (विवा परिसर व खेल संकुल)',
    constituencyCode: '132',
    lat: 19.4552,
    lng: 72.7995,
    layer: 'educational',
    categoryLabelEn: 'Higher Education & Athletics Cluster',
    categoryLabelMr: 'उच्च शिक्षण व आधुनिक क्रीडा केंद्र',
    categoryLabelHi: 'उच्च शिक्षा एवं खेल क्लस्टर',
    summaryEn: 'Houses Vishnu Waman Thakur Charitable Trust Viva College campuses, Bolinj civic center, and Virar Indoor Sports Complex.',
    summaryMr: 'विष्णू वामन ठाकूर चॅरिटेबल ट्रस्टचे विवा महाविद्यालय संकुल, बोळींज केंद्र व इनडोअर क्रीडा संकुल.',
    summaryHi: 'विष्णु वामन ठाकुर चैरिटेबल ट्रस्ट का विवा कॉलेज परिसर और विरार इनडोर खेल संकुल।',
    verifiedFactsEn: [
      'Charitable educational trust (established 2000) providing Mumbai University affiliated degrees locally.',
      'Municipal indoor sports arena hosting Palghar district youth athletics.'
    ],
    verifiedFactsMr: [
      '२००० पासून विवा ट्रस्टमार्फत मुंबई विद्यापीठाशी संलग्न स्थानिक उच्च शिक्षण.',
      'जिल्हास्तरीय क्रीडा स्पर्धांसाठी आधुनिक क्रीडा संकुल.'
    ],
    verifiedFactsHi: [
      'वर्ष 2000 से स्थानीय स्तर पर मुंबई विश्वविद्यालय से संबद्ध उच्च शिक्षा।',
      'जिला स्तरीय खेलों के लिए आधुनिक इनडोर स्टेडियम।'
    ],
    imagePath: '/bva_story_3.png',
    imageStatusNote: 'Viva Educational Complex convocation record (bva_story_3.png)',
    serviceLinks: [
      { labelEn: 'Viva College Official', labelMr: 'विवा महाविद्यालय संकेतस्थळ', labelHi: 'विवा कॉलेज वेबसाइट', url: 'https://vivacollege.org/' }
    ]
  },
  {
    id: 'loc-virar-east',
    nameEn: 'Virar East (VVCMC HQ & Jivdani Hill)',
    nameMr: 'विरार पूर्व (मनपा मुख्यालय व जीवदानी डोंगर)',
    nameHi: 'विरार पूर्व (वीवीसीएमसी मुख्यालय व जीवदानी)',
    constituencyCode: '132',
    lat: 19.4614,
    lng: 72.8211,
    layer: 'cultural_landmarks',
    categoryLabelEn: 'Secretariat, Municipal HQ & Jivdani Shrine',
    categoryLabelMr: 'मनपा मुख्यालय व श्री जीवदानी माता मंदिर',
    categoryLabelHi: 'नगर निगम मुख्यालय व जीवदानी मंदिर',
    summaryEn: 'Houses VVCMC central administrative headquarters, BVA Central Secretariat on Viva College Road, Totale Lake, and Jivdani Mata temple hill.',
    summaryMr: 'वसई-विरार महापालिका मुख्यालय, बविआ मध्यवर्ती कार्यालय, तोताळे तलाव आणि श्री जीवदानी माता मंदिर परिसर.',
    summaryHi: 'वीवीसीएमसी प्रशासनिक मुख्यालय, बीवीए केंद्रीय सचिवालय और श्री जीवदानी माता मंदिर पहाड़ी।',
    verifiedFactsEn: [
      'VVCMC headquarters administers 4 merged civic councils and 53 villages.',
      'BVA Virar East Secretariat holds morning walk-in citizen sessions.'
    ],
    verifiedFactsMr: [
      'चार नगरपालिका व ५३ गावांचा प्रशासनिक कारभार विरार मुख्य कार्यालयातून.',
      'बविआ मध्यवर्ती कार्यालयात दररोज सकाळी थेट जनसंवाद.'
    ],
    verifiedFactsHi: [
      'वीवीसीएमसी मुख्यालय से 4 नगर परिषदों और 53 गांवों का प्रशासन।',
      'विवा कॉलेज रोड पर बीवीए केंद्रीय कार्यालय।'
    ],
    imagePath: '/bva_story_7.png',
    imageStatusNote: 'Virar Secretariat & regional youth sports archive (bva_story_7.png)',
    serviceLinks: [
      { labelEn: 'VVCMC Official Portal', labelMr: 'वसई-विरार मनपा', labelHi: 'वीवीसीएमसी पोर्टल', url: 'https://vvcmc.in/' }
    ]
  },
  {
    id: 'loc-virar-station',
    nameEn: 'Virar & Nalasopara Rail Terminus',
    nameMr: 'विरार व नालासोपारा रेल्वे जंक्शन',
    nameHi: 'विरार एवं नालासोपारा रेलवे जंक्शन',
    constituencyCode: '132',
    lat: 19.4559,
    lng: 72.8115,
    layer: 'railway',
    categoryLabelEn: 'Western Railway Suburban Terminus',
    categoryLabelMr: 'पश्चिम रेल्वे उपनगरीय टर्मिनस',
    categoryLabelHi: 'पश्चिम रेलवे उपनगरीय टर्मिनस',
    summaryEn: 'Northern terminus of Mumbai suburban EMU services transitioning into Dahanu quadruple rail corridor (MUTP-3). Schematic route pulse only—not live train tracking.',
    summaryMr: 'मुंबई उपनगरीय लोकल सेवेचे प्रमुख टर्मिनस व डहाणू चौपदरीकरण मार्ग. (नकाशावरील रेषा केवळ मार्गदर्शक आहे; लाईव्ह ट्रेन ट्रॅकिंग नाही.)',
    summaryHi: 'मुंबई उपनगरीय लोकल सेवा का प्रमुख टर्मिनस और दहानू चौहरीकरण कॉरिडोर।',
    verifiedFactsEn: [
      'MUTP-3 Virar–Dahanu third and fourth line quadrupling under construction by MRVC.',
      'Schematic pulse visualization represents route direction only.'
    ],
    verifiedFactsMr: [
      'एमयूटीपी-३ अंतर्गत विरार-डहाणू तिसरी व चौथी रेल्वे मार्गिका प्रकल्प सुरू.',
      'नकाशावरील ॲनिमेशन केवळ रेल्वे मार्गदर्शनासाठी आहे.'
    ],
    verifiedFactsHi: [
      'एमयूटीपी-3 के तहत विरार-दहानू तीसरी और चौथी लाइन परियोजना।',
      'मानचित्र पल्स केवल मार्ग दिखाने के लिए है।'
    ],
    imagePath: '/bva_story_4.png',
    imageStatusNote: 'Western Railway commuter advocacy documentation (bva_story_4.png)',
    serviceLinks: [
      { labelEn: 'Western Railway Official', labelMr: 'पश्चिम रेल्वे पोर्टल', labelHi: 'पश्चिम रेलवे वेबसाइट', url: 'https://wr.indianrailways.gov.in/' }
    ]
  },
  {
    id: 'loc-arnala',
    nameEn: 'Arnala Coastal Belt & Sea Fort',
    nameMr: 'अर्नाळा किल्ला व मच्छीमार बंदर',
    nameHi: 'अर्नाला किला एवं तटीय मत्स्य बंदर',
    constituencyCode: '133',
    lat: 19.4648,
    lng: 72.7324,
    layer: 'heritage',
    categoryLabelEn: 'Island Fort & Koliwada Fishing Heritage',
    categoryLabelMr: 'जंजिरा जलदुर्ग व पारंपरिक कोळीवाडा',
    categoryLabelHi: 'समुद्री किला एवं मछुआरा विरासत',
    summaryEn: 'Historic island fort at the Vaitarna river mouth paired with active artisanal Koli fishing communities and Maharashtra Maritime Board jetties.',
    summaryMr: 'वैतरणा नदीच्या मुखावर असलेला ऐतिहासिक अर्नाळा जलदुर्ग आणि पारंपरिक कोळी मच्छीमार बंदर.',
    summaryHi: 'वैतरणा नदी के मुहाने पर ऐतिहासिक अर्नाला समुद्री किला और पारंपरिक कोली मछुआरा समुदाय।',
    verifiedFactsEn: [
      'Public heritage island fort built by Sultan Mahmud Begada and rebuilt under Maratha rule (1737).',
      'Traditional fisherfolk settlements protected by coastal jetty breakwaters.'
    ],
    verifiedFactsMr: [
      '१७३७ मध्ये मराठा साम्राज्याने जिंकलेला ऐतिहासिक जलदुर्ग.',
      'कोळी बांधवांच्या नौकांसाठी मेरिटाइम बोर्डाची जेटी व बंधारा.'
    ],
    verifiedFactsHi: [
      '1737 में मराठा शासन के अंतर्गत ऐतिहासिक समुद्री किला।',
      'पारंपरिक मछुआरों के लिए तटीय जेटी संरक्षण।'
    ],
    imagePath: '/bva_story_5.png',
    imageStatusNote: 'Arnala traditional coastal fisherfolk gathering archive (bva_story_5.png)',
    serviceLinks: [
      { labelEn: 'Maharashtra Maritime Board', labelMr: 'महाराष्ट्र मेरिटाइम बोर्ड', labelHi: 'महाराष्ट्र मैरीटाइम बोर्ड', url: 'https://mahammb.com/' }
    ]
  },
  {
    id: 'loc-agashi',
    nameEn: 'Agashi Coastal & Agrarian Belt',
    nameMr: 'आगाशी व भवानी शंकर परिसर',
    nameHi: 'आगाशी तटीय व कृषि क्षेत्र',
    constituencyCode: '133',
    lat: 19.4526,
    lng: 72.7694,
    layer: 'cultural_landmarks',
    categoryLabelEn: 'Historic Temple & Agrarian Gaothan',
    categoryLabelMr: 'प्राचीन मंदिर व बागायती गावठाण',
    categoryLabelHi: 'प्राचीन मंदिर एवं कृषि ग्राम',
    summaryEn: 'Coastal village cluster northwest of Virar known for Bhavani Shankar temple heritage, gaothan water tanks, and coastal horticulture.',
    summaryMr: 'विरार पश्चिमेकडील आगाशी गावठाण; प्राचीन भवानी शंकर मंदिर, ऐतिहासिक तलाव आणि बागायती शेतीसाठी प्रसिद्ध.',
    summaryHi: 'विरार पश्चिम में आगाशी गांव, प्राचीन भवानी शंकर मंदिर और बागवानी खेती के लिए प्रसिद्ध।',
    verifiedFactsEn: [
      'Recognized in 2011 Bombay HC directives for gaothan property tax safeguards.',
      'Traditional betel-vine, banana, and vegetable farming community.'
    ],
    verifiedFactsMr: [
      'गावठाण हक्कांच्या संरक्षणासाठी २०११ मध्ये उच्च न्यायालयाच्या निर्देशांत विशेष नोंद.',
      'केळी व पानमळ्याच्या बागायतीसाठी सुप्रसिद्ध पट्टा.'
    ],
    verifiedFactsHi: [
      'गांवठाण अधिकारों के लिए 2011 उच्च न्यायालय निर्देशों में संरक्षित।',
      'केला और पान की पारंपरिक खेती के लिए प्रसिद्ध।'
    ],
    imagePath: null,
    imageStatusNote: 'Dedicated Agashi heritage photo pending community archive clearance.',
    serviceLinks: [
      { labelEn: 'Palghar Tourism Info', labelMr: 'पालघर पर्यटन माहिती', labelHi: 'पालघर पर्यटन जानकारी', url: 'https://palghar.gov.in/en/tourism/' }
    ]
  },
  {
    id: 'loc-naigaon',
    nameEn: 'Naigaon (Juchandra & Umelman)',
    nameMr: 'नायगाव (जुचंद्र व उमेळमान)',
    nameHi: 'नायगांव (जुचंद्र और उमेळमान)',
    constituencyCode: '133',
    lat: 19.3514,
    lng: 72.8467,
    layer: 'railway',
    categoryLabelEn: 'Southern Gateway & East–West Rail Link',
    categoryLabelMr: 'दक्षिण प्रवेशद्वार व रेल्वे स्थानक',
    categoryLabelHi: 'दक्षिणी प्रवेशद्वार एवं रेल संपर्क',
    summaryEn: 'Southern suburban gateway connecting Naigaon East–West townships and Juchandra gaothan across Vasai Creek toward Bhayandar & Mumbai.',
    summaryMr: 'वसई खाडीजवळील नायगाव पूर्व-पश्चिम परिसर आणि जुचंद्र गावठाण भाग.',
    summaryHi: 'वसई खाड़ी के किनारे नायगांव पूर्व-पश्चिम आवासीय और जुचंद्र क्षेत्र।',
    verifiedFactsEn: [
      'Key Western Railway & Vasai–Diva–Panvel mainline rail junction.',
      'High commuter concentration traveling to Mumbai suburban districts.'
    ],
    verifiedFactsMr: [
      'पश्चिम रेल्वे तसेच वसई-दिवा-पनवेल रेल्वे मार्गाचा महत्त्वाचा जोड भाग.',
      'मुंबईकडे प्रवास करणाऱ्या चाकरमान्यांची मोठी संख्या.'
    ],
    verifiedFactsHi: [
      'पश्चिम रेलवे और वसई-दिवा-पनवेल रेल लाइन का प्रमुख जंक्शन।',
      'मुंबई की ओर जाने वाले दैनिक यात्रियों का केंद्र।'
    ],
    imagePath: null,
    imageStatusNote: 'Naigaon station corridor photo pending formal media credit.',
    serviceLinks: [
      { labelEn: 'Western Railway Timetables', labelMr: 'पश्चिम रेल्वे वेळापत्रक', labelHi: 'पश्चिम रेलवे समय सारणी', url: 'https://wr.indianrailways.gov.in/' }
    ]
  },
  {
    id: 'loc-palghar',
    nameEn: 'Palghar District HQ Corridor',
    nameMr: 'पालघर जिल्हा मुख्यालय पट्टा',
    nameHi: 'पालघर जिला मुख्यालय क्षेत्र',
    constituencyCode: 'Palghar',
    lat: 19.6967,
    lng: 72.7699,
    layer: 'public_facilities',
    categoryLabelEn: 'District Collectorate & 22-Palghar PC',
    categoryLabelMr: 'जिल्हाधिकारी कार्यालय व पालघर लोकसभा',
    categoryLabelHi: 'जिला समाहरणालय व पालघर लोकसभा',
    summaryEn: 'Administrative capital of Palghar district (bifurcated from Thane on 1 August 2014). Houses Collectorate, Zilla Parishad, and 22-Palghar (ST) parliamentary hub.',
    summaryMr: '१ ऑगस्ट २०१४ रोजी निर्माण झालेल्या पालघर जिल्ह्याचे प्रशासनिक मुख्यालय; जिल्हाधिकारी कार्यालय व २२-पालघर लोकसभा केंद्र.',
    summaryHi: '1 अगस्त 2014 को गठित पालघर जिले का प्रशासनिक मुख्यालय।',
    verifiedFactsEn: [
      'Palghar carved out as Maharashtra’s 36th district in August 2014.',
      'BVA won the inaugural 22-Palghar (ST) Lok Sabha election in 2009 (Baliram Jadhav).'
    ],
    verifiedFactsMr: [
      'ऑगस्ट २०१४ मध्ये महाराष्ट्रातील ३६ वा जिल्हा म्हणून पालघरची स्थापना.',
      '२००९ मध्ये बळीराम जाधव हे २२-पालघर लोकसभेतून बविआचे पहिले खासदार.'
    ],
    verifiedFactsHi: [
      'अगस्त 2014 में महाराष्ट्र के 36वें जिले के रूप में पालघर का गठन।',
      '2009 में बलिराम जाधव पालघर से पहले बीवीए सांसद चुने गए।'
    ],
    imagePath: '/bva_story_3.png',
    imageStatusNote: 'District governance & educational outreach record (bva_story_3.png)',
    serviceLinks: [
      { labelEn: 'Palghar District Collectorate', labelMr: 'पालघर जिल्हाधिकारी पोर्टल', labelHi: 'पालघर जिला पोर्टल', url: 'https://palghar.gov.in/' }
    ]
  },
];
