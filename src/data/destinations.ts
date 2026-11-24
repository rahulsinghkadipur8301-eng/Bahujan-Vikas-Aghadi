import { Lang, LocalizedText } from './dossier/types';

export type DestinationCategory =
  | 'temples'
  | 'beaches'
  | 'heritage'
  | 'nature'
  | 'waterfalls'
  | 'entertainment'
  | 'nearby';

export type CoordinateStatus = 'verified' | 'research-pending';

export interface ConservationHistoryBlock {
  authority: LocalizedText;
  summary: LocalizedText;
  sourceNote: LocalizedText;
}

export interface TourismDestination {
  id: string;
  name: LocalizedText;
  category: DestinationCategory;
  /** Optional thematic sub-category so nearby temples/beaches/forts also appear cleanly */
  secondaryCategory?: Exclude<DestinationCategory, 'nearby'>;
  locality: LocalizedText;
  address: LocalizedText;
  summary: LocalizedText;
  highlights: LocalizedText[];
  bestTimeToVisit: LocalizedText;
  visitorAdvisory?: LocalizedText;
  outsideMunicipalLimits: boolean;
  coordinateStatus: CoordinateStatus;
  lat?: number;
  lng?: number;
  /** Optional unique verified photo from /images/verified/ (1-to-1 registry policy) */
  imageSrc?: string;
  imageCredit?: string;
  keywords: string[];
  /** Included ONLY where verified official conservation/statutory stewardship exists */
  conservationHistory?: ConservationHistoryBlock;
}

export interface DestinationCategoryMeta {
  id: DestinationCategory | 'all' | 'saved';
  label: LocalizedText;
  colorHex: string;
}

export const DESTINATION_CATEGORIES: DestinationCategoryMeta[] = [
  {
    id: 'all',
    label: { mr: 'सर्व स्थळे', en: 'All Places', hi: 'सभी स्थल' },
    colorHex: '#073997'
  },
  {
    id: 'temples',
    label: { mr: 'मंदिरे व श्रद्धास्थळे', en: 'Temples & Sacred', hi: 'मंदिर एवं तीर्थ' },
    colorHex: '#C2410C'
  },
  {
    id: 'beaches',
    label: { mr: 'समुद्रकिनारे', en: 'Beaches', hi: 'समुद्र तट' },
    colorHex: '#0284C7'
  },
  {
    id: 'heritage',
    label: { mr: 'किल्ले व वारसा', en: 'Forts & Heritage', hi: 'किले एवं विरासत' },
    colorHex: '#92400E'
  },
  {
    id: 'nature',
    label: { mr: 'निसर्ग व धरणे', en: 'Nature & Dams', hi: 'प्रकृति एवं बांध' },
    colorHex: '#15803D'
  },
  {
    id: 'waterfalls',
    label: { mr: 'धबधबे', en: 'Waterfalls', hi: 'झरने' },
    colorHex: '#0F766E'
  },
  {
    id: 'entertainment',
    label: { mr: 'उद्याने व मनोरंजन', en: 'Parks & Leisure', hi: 'पार्क एवं मनोरंजन' },
    colorHex: '#7C3AED'
  },
  {
    id: 'nearby',
    label: { mr: 'नजीकची स्थळे', en: 'Nearby Region', hi: 'निकटवर्ती स्थल' },
    colorHex: '#B59238'
  }
];

export const VASAI_VIRAR_DESTINATIONS: TourismDestination[] = [
  // =========================================================================
  // A. TEMPLES, CHURCHES & SACRED HERITAGE
  // =========================================================================
  {
    id: 'jivdani-mata-temple',
    name: {
      mr: 'श्री जीवदानी माता मंदिर, विरार',
      en: 'Jivdani Mata Temple, Virar',
      hi: 'श्री जीवदानी माता मंदिर, विरार'
    },
    category: 'temples',
    locality: { mr: 'विरार पूर्व', en: 'Virar East', hi: 'विरार पूर्व' },
    address: {
      mr: 'जीवदानी डोंगर, विरार पूर्व, पालघर ४०१३०५',
      en: 'Jivdani Hill, Virar East, Palghar 401305',
      hi: 'जीवदानी पहाड़ी, विरार पूर्व, पालघर 401305'
    },
    summary: {
      mr: 'विरार पूर्वेकडील उंच टेकडीवर वसलेले प्रसिद्ध शक्तीपीठ. नवरात्रोत्सवात राज्यभरातून लाखो भाविक दर्शनासाठी येतात. टेकडीवरून विरार शहर व सागरी किनारपट्टीचे विहंगम दृश्य दिसते.',
      en: 'Revered hilltop shrine of Goddess Jivdani overlooking Virar East. Accessible by stone steps and hillside ropeway/funicular facilities, offering panoramic views across the Vasai–Virar plain.',
      hi: 'विरार पूर्व की पहाड़ी पर स्थित प्रसिद्ध शक्तिपीठ, जहाँ से पूरे वसई–विरार क्षेत्र का मनोरम दृश्य दिखाई देता है।'
    },
    highlights: [
      { mr: 'जीवदानी डोंगरावरील ऐतिहासिक देवस्थान', en: 'Hilltop Devi shrine with panoramic valley views', hi: 'पहाड़ी शिखर पर स्थित प्रमुख देवी मंदिर' },
      { mr: 'पायऱ्या व रोपवे सुविधा (वेळ तपासून जावे)', en: 'Stairway climb and ropeway access (verify timings locally)', hi: 'सीढ़ियां और रोपवे सुविधा (समय की पुष्टि करें)' }
    ],
    bestTimeToVisit: {
      mr: 'सकाळची वेळ · ऑक्टोबर ते मार्च (नवरात्रोत्सवात गर्दी असते)',
      en: 'Early mornings · October to March (Navratri sees heavy footfall)',
      hi: 'प्रातःकाल · अक्टूबर से मार्च'
    },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4559,
    lng: 72.8256,
    imageSrc: '/images/verified/jivdani_virar.jpg',
    imageCredit: 'Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['jivdani', 'virar east', 'devi', 'temple', 'hill', 'ropeway', 'जीवदानी']
  },
  {
    id: 'tungareshwar-temple',
    name: {
      mr: 'तुंगारेश्वर महादेव मंदिर, वसई पूर्व',
      en: 'Tungareshwar Mahadev Temple, Vasai East',
      hi: 'तुंगारेश्वर महादेव मंदिर, वसई पूर्व'
    },
    category: 'temples',
    locality: { mr: 'वसई पूर्व', en: 'Vasai East', hi: 'वसई पूर्व' },
    address: {
      mr: 'तुंगारेश्वर डोंगर मार्ग, सातीवली, वसई पूर्व, पालघर ४०१२०८',
      en: 'Tungareshwar Hill Trail, Sativali, Vasai East, Palghar 401208',
      hi: 'तुंगारेश्वर पहाड़ी मार्ग, सातीवली, वसई पूर्व, पालघर 401208'
    },
    summary: {
      mr: 'तुंगारेश्वर वन्यजीव अभयारण्याच्या हिरव्यागार कुशीत वसलेले प्राचीन शिवमंदिर. महाशिवरात्र व श्रावण सोमवारी मोठ्या संख्येने भाविक आणि निसर्गप्रेमी येथे भेट देतात.',
      en: 'Ancient forest shrine dedicated to Lord Shiva nestled inside the Tungareshwar mountain plateau. Popular among devotees during Shravan and Mahashivratri as well as morning trekkers.',
      hi: 'तुंगारेश्वर वन्यजीव अभयारण्य की हरियाली के बीच स्थित प्राचीन शिव मंदिर।'
    },
    highlights: [
      { mr: 'अभयारण्यातील शांत शिवमंदिर परिसर', en: 'Serene forest-canopy Shiva temple plateau', hi: 'वन क्षेत्र के भीतर शांत शिव मंदिर परिसर' },
      { mr: 'वनविभाग प्रवेश नियमांचे पालन आवश्यक', en: 'Subject to Maharashtra Forest Department entry hours & rules', hi: 'वन विभाग के प्रवेश समय व नियमों के अधीन' }
    ],
    bestTimeToVisit: {
      mr: 'श्रावण महिना व हिवाळा (सकाळी ७ ते संध्याकाळी ५ दरम्यान)',
      en: 'Post-monsoon & Winter mornings (respect Forest Dept timings)',
      hi: 'मानसून पश्चात एवं शीतकाल'
    },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4192,
    lng: 72.9056,
    imageSrc: '/images/verified/tungareshwar_temple.jpg',
    imageCredit: 'Mumbaipsytrance · Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['tungareshwar', 'shiva', 'mahadev', 'vasai east', 'forest temple', 'तुंगारेश्वर']
  },
  {
    id: 'hedavde-mahalaxmi-temple',
    name: {
      mr: 'हेदवडे महालक्ष्मी मंदिर',
      en: 'Hedavde Mahalaxmi Temple',
      hi: 'हेदवडे महालक्ष्मी मंदिर'
    },
    category: 'temples',
    locality: { mr: 'हेदवडे, विरार पूर्व (NH-48 लगत)', en: 'Hedavde, Virar East (off NH-48)', hi: 'हेदवडे, विरार पूर्व' },
    address: {
      mr: 'हेदवडे गाव, मुंबई–अहमदाबाद महामार्ग (NH-48) लगत, विरार पूर्व, पालघर ४०१३०३',
      en: 'Hedavde Village, off Mumbai–Ahmedabad Highway (NH-48), Virar East 401303',
      hi: 'हेदवडे गांव, एनएच-48 के पास, विरार पूर्व 401303'
    },
    summary: {
      mr: 'विरार पूर्वेकडील शांत ग्रामीण परिसरात वसलेले महालक्ष्मी देवीचे प्रसिद्ध देवस्थान. महामार्गावरून सहज पोहोचता येणारे हे मंदिर कौटुंबिक दर्शनासाठी लोकप्रिय आहे.',
      en: 'Peaceful countryside temple dedicated to Goddess Mahalaxmi located just off NH-48 near Virar East, admired for its tranquil rural surroundings and community festivals.',
      hi: 'विरार पूर्व के शांत ग्रामीण परिवेश में स्थित प्रसिद्ध महालक्ष्मी मंदिर।'
    },
    highlights: [
      { mr: 'NH-48 महामार्गावरून सुलभ पोहोच', en: 'Easy highway access off NH-48 corridor', hi: 'एनएच-48 राजमार्ग से सहज पहुंच' },
      { mr: 'सभोवताली हिरवा ग्रामीण परिसर', en: 'Green rural precinct suited for morning visits', hi: 'हरा-भरा ग्रामीण परिवेश' }
    ],
    bestTimeToVisit: {
      mr: 'वर्षभर सकाळची वेळ · नवरात्र व मार्गशीर्ष',
      en: 'Year-round mornings · Navratri & Margashirsha',
      hi: 'वर्ष भर प्रातःकाल'
    },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4935,
    lng: 72.8856,
    keywords: ['hedavde', 'mahalaxmi', 'virar east', 'nh48', 'temple', 'हेदवडे']
  },
  {
    id: 'chandika-devi-juchandra',
    name: {
      mr: 'श्री चंडिका देवी मंदिर, जुचंद्र',
      en: 'Chandika Devi Temple, Juchandra',
      hi: 'श्री चंडिका देवी मंदिर, जुचंद्र'
    },
    category: 'temples',
    locality: { mr: 'जुचंद्र, नायगाव पूर्व', en: 'Juchandra, Naigaon East', hi: 'जुचंद्र, नायगांव पूर्व' },
    address: {
      mr: 'चंडिका टेकडी, जुचंद्र, नायगाव पूर्व, पालघर ४०१२०८',
      en: 'Chandika Hill, Juchandra, Naigaon East, Palghar 401208',
      hi: 'चंडिका पहाड़ी, जुचंद्र, नायगांव पूर्व, पालघर 401208'
    },
    summary: {
      mr: 'नायगाव पूर्वेकडील जुचंद्र टेकडीवरील पारंपरिक चंडिका देवी देवस्थान. वसई–नायगाव परिसरातील ग्रामस्थांचे श्रद्धास्थान व ऐतिहासिक यात्रास्थळ.',
      en: 'Traditional hillside temple of Goddess Chandika atop Juchandra hill in Naigaon East, deeply rooted in local Konkan coastal community heritage.',
      hi: 'नायगांव पूर्व में जुचंद्र पहाड़ी पर स्थित पारंपरिक चंडिका देवी मंदिर।'
    },
    highlights: [
      { mr: 'जुचंद्र टेकडीवरील प्राचीन स्थानिक देवस्थान', en: 'Historic local hill shrine overlooking Naigaon', hi: 'जुचंद्र पहाड़ी पर स्थित ऐतिहासिक मंदिर' },
      { mr: 'वार्षिक जत्रा व नवरात्रोत्सव', en: 'Traditional village fair and Navratri celebrations', hi: 'वार्षिक मेला और नवरात्रि उत्सव' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मार्च · सकाळ व संध्याकाळ', en: 'October to March · Mornings & evenings', hi: 'अक्टूबर से मार्च' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3547,
    lng: 72.8634,
    keywords: ['chandika', 'juchandra', 'naigaon', 'devi', 'hill temple', 'जुचंद्र']
  },
  {
    id: 'chakreshwar-mahadev-nalasopara',
    name: {
      mr: 'चक्रेश्वर महादेव मंदिर व तलाव, नालासोपारा',
      en: 'Chakreshwar Mahadev Temple & Lake, Nalasopara',
      hi: 'चक्रेश्वर महादेव मंदिर एवं तालाब, नालासोपारा'
    },
    category: 'temples',
    locality: { mr: 'सोपारा गाव, नालासोपारा पश्चिम', en: 'Sopara Gaon, Nalasopara West', hi: 'सोपारा गांव, नालासोपारा पश्चिम' },
    address: {
      mr: 'चक्रेश्वर तलाव, सोपारा गाव, नालासोपारा पश्चिम, पालघर ४०१२०३',
      en: 'Chakreshwar Lake, Sopara Gaon, Nalasopara West, Palghar 401203',
      hi: 'चक्रेश्वर तालाब, सोपारा गांव, नालासोपारा पश्चिम 401203'
    },
    summary: {
      mr: 'प्राचीन शूर्पारक (सोपारा) गावातील ऐतिहासिक चक्रेश्वर तलाव आणि महादेव मंदिर परिसर. शतकानुशतके जुन्या शिल्पपरंपरेची साक्ष देणारे शांत धार्मिक स्थळ.',
      en: 'Historic lakeside Shiva temple set beside the ancient Chakreshwar Lake in old Sopara village, linked with the centuries-old cultural memory of ancient Shurparaka.',
      hi: 'प्राचीन सोपारा (शूर्पारक) गांव में ऐतिहासिक चक्रेश्वर तालाब के किनारे स्थित शिव मंदिर।'
    },
    highlights: [
      { mr: 'प्राचीन सोपारा गावातील ऐतिहासिक तलाव परिसर', en: 'Historic lakeside precinct in ancient Sopara', hi: 'प्राचीन सोपारा का ऐतिहासिक तालाब परिसर' },
      { mr: 'सोपारा बौद्ध स्तूपाजवळील वारसा पट्टा', en: 'Close to Sopara Buddhist Stupa heritage zone', hi: 'सोपारा बौद्ध स्तूप विरासत क्षेत्र के निकट' }
    ],
    bestTimeToVisit: { mr: 'सकाळ व संध्याकाळ · वर्षभर', en: 'Mornings & evenings · Year-round', hi: 'सुबह और शाम · वर्ष भर' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4137,
    lng: 72.8012,
    keywords: ['chakreshwar', 'mahadev', 'nalasopara', 'sopara', 'lake', 'चक्रेश्वर']
  },
  {
    id: 'ram-temple-sopara',
    name: {
      mr: 'श्री राम मंदिर, सोपारा गाव',
      en: 'Ram Temple, Sopara Gaon',
      hi: 'श्री राम मंदिर, सोपारा गांव'
    },
    category: 'temples',
    locality: { mr: 'सोपारा गाव, नालासोपारा पश्चिम', en: 'Sopara Gaon, Nalasopara West', hi: 'सोपारा गांव, नालासोपारा पश्चिम' },
    address: {
      mr: 'जुने सोपारा गाव, नालासोपारा पश्चिम, पालघर ४०१२०३',
      en: 'Old Sopara Gaon, Nalasopara West, Palghar 401203',
      hi: 'पुराना सोपारा गांव, नालासोपारा पश्चिम 401203'
    },
    summary: {
      mr: 'प्राचीन सोपारा गावातील पारंपरिक श्री राम मंदिर. रामनवमी व धार्मिक उत्सवांमध्ये स्थानिक समाज मोठ्या भक्तिभावाने एकत्र येतो.',
      en: 'Traditional village Ram Mandir situated inside historic Sopara Gaon, known for serene daily prayers and traditional Ram Navami observances.',
      hi: 'ऐतिहासिक सोपारा गांव में स्थित पारंपरिक श्री राम मंदिर।'
    },
    highlights: [
      { mr: 'जुने सोपारा गावातील सांस्कृतिक वारसा', en: 'Part of the old Sopara village cultural walk', hi: 'पुराने सोपारा गांव की सांस्कृतिक विरासत' }
    ],
    bestTimeToVisit: { mr: 'सकाळ व संध्याकाळ · रामनवमी', en: 'Mornings & evenings · Ram Navami', hi: 'सुबह और शाम' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4126,
    lng: 72.7995,
    keywords: ['ram temple', 'sopara', 'nalasopara west', 'राम मंदिर']
  },
  {
    id: 'shankar-mandir-agashi',
    name: {
      mr: 'प्राचीन शंकर मंदिर, आगाशी',
      en: 'Shankar Mandir, Agashi',
      hi: 'प्राचीन शंकर मंदिर, आगाशी'
    },
    category: 'temples',
    locality: { mr: 'आगाशी, विरार पश्चिम', en: 'Agashi, Virar West', hi: 'आगाशी, विरार पश्चिम' },
    address: {
      mr: 'आगाशी गाव, विरार पश्चिम, पालघर ४०१३०१',
      en: 'Agashi Village, Virar West, Palghar 401301',
      hi: 'आगाशी गांव, विरार पश्चिम, पालघर 401301'
    },
    summary: {
      mr: 'ऐतिहासिक आगाशी गावातील पारंपरिक शिवमंदिर. आगाशीचा समृद्ध बागायती व ऐतिहासिक वारसा जपणारे हे स्थानिक श्रद्धास्थान आहे.',
      en: 'Traditional Shiva shrine in historic Agashi village, one of Virar West’s oldest coastal orchard settlements.',
      hi: 'विरार पश्चिम के ऐतिहासिक आगाशी गांव में स्थित पारंपरिक शिव मंदिर।'
    },
    highlights: [
      { mr: 'आगाशीच्या ऐतिहासिक बागायती गावातील मंदिर', en: 'Set within historic orchard-lined Agashi village', hi: 'ऐतिहासिक आगाशी गांव का मंदिर' }
    ],
    bestTimeToVisit: { mr: 'वर्षभर सकाळची वेळ', en: 'Year-round mornings', hi: 'वर्ष भर प्रातःकाल' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4622,
    lng: 72.7798,
    keywords: ['shankar mandir', 'agashi', 'virar west', 'shiva', 'आगाशी']
  },
  {
    id: 'gaodevi-temple-virar',
    name: {
      mr: 'श्री गावदेवी मंदिर, विरार',
      en: 'Shree Gaodevi Temple, Virar',
      hi: 'श्री गांवदेवी मंदिर, विरार'
    },
    category: 'temples',
    locality: { mr: 'विरार गावठाण परिसर', en: 'Virar Gaothan Precinct', hi: 'विरार गांवठाण परिसर' },
    address: {
      mr: 'विरार गावठाण परिसर, विरार, पालघर ४०१३०३ (प्रवेशद्वाराचे अचूक निर्देशांक पडताळणी प्रलंबित)',
      en: 'Virar Gaothan area, Virar, Palghar 401303 (exact gate pin verification pending)',
      hi: 'विरार गांवठाण क्षेत्र, विरार 401303 (सटीक पिन सत्यापन लंबित)'
    },
    summary: {
      mr: 'विरारच्या स्थानिक ग्रामदेवता श्री गावदेवी मंदिर. अनेक स्थानिक वाड्यांमध्ये गावदेवीची मंदिरे असल्याने अचूक मुख्य मंदिर प्रवेश पिन प्रत्यक्ष पडताळणीसाठी राखीव ठेवला आहे.',
      en: 'Traditional patron village goddess shrine in Virar. Because multiple neighborhood Gaodevi shrines exist across Virar gaothans, exact pin placement awaits direct local entrance verification.',
      hi: 'विरार की स्थानीय ग्रामदेवी का पारंपरिक मंदिर। सटीक प्रवेश स्थान सत्यापन के बाद मानचित्र पर पिन किया जाएगा।'
    },
    highlights: [
      { mr: 'विरार गावठाणातील पारंपरिक ग्रामदैवत', en: 'Traditional Virar gaothan community shrine', hi: 'विरार का पारंपरिक ग्रामदेवी स्थल' }
    ],
    bestTimeToVisit: { mr: 'सकाळची वेळ · स्थानिक उत्सव', en: 'Mornings · Local festivals', hi: 'प्रातःकाल' },
    visitorAdvisory: {
      mr: 'अचूक प्रवेशद्वार निर्देशांक पडताळणी प्रलंबित — भेट देण्यापूर्वी स्थानिक पत्ता तपासावा.',
      en: 'Exact entrance pin verification pending — confirm specific gaothan shrine before visiting.',
      hi: 'सटीक प्रवेश स्थान सत्यापन लंबित है — जाने से पहले स्थानीय पता पुष्टि करें।'
    },
    outsideMunicipalLimits: false,
    coordinateStatus: 'research-pending',
    keywords: ['gaodevi', 'virar', 'temple', 'gramdevta', 'गावदेवी']
  },
  {
    id: 'mahakali-temple-arnala',
    name: {
      mr: 'श्री महाकाली मंदिर, अर्नाळा',
      en: 'Mahakali Temple, Arnala',
      hi: 'श्री महाकाली मंदिर, अर्नाला'
    },
    category: 'temples',
    locality: { mr: 'अर्नाळा, विरार पश्चिम', en: 'Arnala, Virar West', hi: 'अर्नाला, विरार पश्चिम' },
    address: {
      mr: 'अर्नाळा किनारपट्टी गाव परिसर, विरार पश्चिम, पालघर ४०१३०२ (अचूक प्रवेश पिन पडताळणी प्रलंबित)',
      en: 'Arnala coastal village precinct, Virar West 401302 (exact gate pin verification pending)',
      hi: 'अर्नाला तटीय गांव क्षेत्र, विरार पश्चिम 401302 (सटीक पिन सत्यापन लंबित)'
    },
    summary: {
      mr: 'अर्नाळा किनारपट्टी भागातील स्थानिक महाकाली देवस्थान. अर्नाळा किल्ला व किनारा परिसरातील पारंपरिक लोकपरंपरेशी जोडलेले स्थळ.',
      en: 'Local Mahakali shrine associated with the coastal community of Arnala in Virar West. Exact map pin is held pending direct entrance coordinate verification.',
      hi: 'विरार पश्चिम के अर्नाला तटीय समुदाय से जुड़ा पारंपरिक महाकाली मंदिर।'
    },
    highlights: [
      { mr: 'अर्नाळा किनारपट्टीतील स्थानिक श्रद्धास्थान', en: 'Coastal community shrine near Arnala', hi: 'अर्नाला तट के पास स्थानीय श्रद्धास्थल' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मार्च · सकाळी', en: 'October to March · Mornings', hi: 'अक्टूबर से मार्च' },
    visitorAdvisory: {
      mr: 'अचूक निर्देशांक पडताळणी प्रलंबित आहे.',
      en: 'Exact coordinates held pending field verification.',
      hi: 'सटीक निर्देशांक सत्यापन लंबित है।'
    },
    outsideMunicipalLimits: false,
    coordinateStatus: 'research-pending',
    keywords: ['mahakali', 'arnala', 'virar west', 'temple', 'महाकाली']
  },
  {
    id: 'st-thomas-church-sandor',
    name: {
      mr: 'सेंट थॉमस चर्च, सांडोर (वसई)',
      en: 'St. Thomas Church, Sandor (Vasai)',
      hi: 'सेंट थॉमस चर्च, सांडोर (वसई)'
    },
    category: 'temples',
    secondaryCategory: 'heritage',
    locality: { mr: 'सांडोर, वसई पश्चिम', en: 'Sandor, Vasai West', hi: 'सांडोर, वसई पश्चिम' },
    address: {
      mr: 'सांडोर गाव, वसई पश्चिम, पालघर ४०१२०१',
      en: 'Sandor Village, Vasai West, Palghar 401201',
      hi: 'सांडोर गांव, वसई पश्चिम, पालघर 401201'
    },
    summary: {
      mr: 'वसई पश्चिमेतील ऐतिहासिक ईस्ट इंडियन ख्रिश्चन वारसा जपणारे सेंट थॉमस चर्च. जुन्या वसईच्या शांत वाड्या आणि वास्तुशिल्प परंपरेचे सुंदर दर्शन येथे घडते.',
      en: 'Historic parish church in Sandor representing the centuries-old East Indian Christian architectural and cultural heritage of Vasai West.',
      hi: 'वसई पश्चिम के सांडोर में स्थित ऐतिहासिक चर्च, जो वसई की सदियों पुरानी सांस्कृतिक विरासत का प्रतीक है।'
    },
    highlights: [
      { mr: 'वसईच्या ईस्ट इंडियन वारशाचे प्रमुख केंद्र', en: 'Landmark of Vasai’s historic parish heritage', hi: 'वसई की ऐतिहासिक चर्च परंपरा का प्रमुख केंद्र' }
    ],
    bestTimeToVisit: { mr: 'सकाळी व संध्याकाळी · नाताळ व स्थानिक सण', en: 'Mornings & evenings · Respect prayer timings', hi: 'सुबह और शाम (प्रार्थना समय का सम्मान करें)' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3597,
    lng: 72.8111,
    keywords: ['st thomas', 'church', 'sandor', 'vasai west', 'heritage', 'चर्च']
  },
  {
    id: 'our-lady-of-grace-papdy',
    name: {
      mr: 'अवर लेडी ऑफ ग्रेस कॅथेड्रल, पापडी (वसई)',
      en: 'Our Lady of Grace Cathedral, Papdy (Vasai)',
      hi: 'अवर लेडी ऑफ ग्रेस कैथेड्रल, पापड़ी (वसई)'
    },
    category: 'temples',
    secondaryCategory: 'heritage',
    locality: { mr: 'पापडी, वसई पश्चिम', en: 'Papdy, Vasai West', hi: 'पापड़ी, वसई पश्चिम' },
    address: {
      mr: 'पापडी, वसई गाव, वसई पश्चिम, पालघर ४०१२०७',
      en: 'Papdy, Vasai Gaon, Vasai West, Palghar 401207',
      hi: 'पापड़ी, वसई गांव, वसई पश्चिम, पालघर 401207'
    },
    summary: {
      mr: 'वसई धर्मप्रांताचे मुख्य कॅथेड्रल चर्च. भव्य पांढरी वास्तुशैली, शांत आवार आणि ऐतिहासिक धार्मिक वारसा यामुळे वसई पश्चिमेतील प्रमुख सांस्कृतिक ओळख.',
      en: 'Cathedral church of the Diocese of Vasai located in Papdy, distinguished by its dignified white masonry facade and tranquil tree-shaded compound.',
      hi: 'वसई धर्मप्रांत का प्रमुख कैथेड्रल चर्च, अपनी भव्य वास्तुकला और शांत प्रांगण के लिए प्रसिद्ध।'
    },
    highlights: [
      { mr: 'वसई धर्मप्रांताचे ऐतिहासिक मुख्य कॅथेड्रल', en: 'Cathedral seat of the Diocese of Vasai', hi: 'वसई धर्मप्रांत का ऐतिहासिक मुख्य कैथेड्रल' }
    ],
    bestTimeToVisit: { mr: 'सकाळी व संध्याकाळी · प्रार्थनेच्या वेळांचे पालन करावे', en: 'Mornings & evenings · Observe church etiquette', hi: 'सुबह और शाम' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3549,
    lng: 72.8132,
    keywords: ['cathedral', 'our lady of grace', 'papdy', 'vasai', 'church', 'पापडी']
  },
  {
    id: 'st-gonsalo-garcia-vasai',
    name: {
      mr: 'सेंट गोन्सालो गार्सिया चर्च, गास (वसई)',
      en: 'St. Gonsalo Garcia Church, Gass (Vasai)',
      hi: 'सेंट गोन्सालो गार्सिया चर्च, गास (वसई)'
    },
    category: 'temples',
    secondaryCategory: 'heritage',
    locality: { mr: 'गास, वसई पश्चिम', en: 'Gass, Vasai West', hi: 'गास, वसई पश्चिम' },
    address: {
      mr: 'गास गाव, वसई पश्चिम, पालघर ४०१२०३',
      en: 'Gass Village, Vasai West, Palghar 401203',
      hi: 'गास गांव, वसई पश्चिम, पालघर 401203'
    },
    summary: {
      mr: 'भारतातील पहिले कॅथोलिक संत — वसईत जन्मलेले सेंट गोन्सालो गार्सिया यांच्या नावाने ओळखले जाणारे ऐतिहासिक चर्च. हिरव्या बागायती परिसरात वसलेले.',
      en: 'Dedicated to St. Gonsalo Garcia—India’s first canonized Catholic saint, born in Vasai in 1556—set amid traditional green orchards of Gass village.',
      hi: 'वसई में जन्मे भारत के पहले कैथोलिक संत सेंट गोन्सालो गार्सिया को समर्पित ऐतिहासिक चर्च।'
    },
    highlights: [
      { mr: 'वसईत जन्मलेल्या सेंट गोन्सालो गार्सिया यांचा ऐतिहासिक वारसा', en: 'Honors Vasai-born St. Gonsalo Garcia (1556–1597)', hi: 'वसई में जन्मे संत गोन्सालो गार्सिया की ऐतिहासिक विरासत' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते फेब्रुवारी · सकाळची वेळ', en: 'November to February · Morning visits', hi: 'नवंबर से फरवरी' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3933,
    lng: 72.7852,
    imageSrc: '/images/verified/st_gonsalo_church_vasai.jpg',
    imageCredit: 'Rohan Pinto · Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['gonsalo garcia', 'gass', 'vasai', 'church', 'saint', 'गोन्सालो']
  },
  {
    id: 'jain-temple-agashi',
    name: {
      mr: 'श्री जैन देरासर, आगाशी (विरार पश्चिम)',
      en: 'Shree Jain Temple (Derasar), Agashi',
      hi: 'श्री जैन देरासर, आगाशी (विरार पश्चिम)'
    },
    category: 'temples',
    locality: { mr: 'आगाशी, विरार पश्चिम', en: 'Agashi, Virar West', hi: 'आगाशी, विरार पश्चिम' },
    address: {
      mr: 'आगाशी, विरार पश्चिम, पालघर ४०१३०१',
      en: 'Agashi, Virar West, Palghar 401301',
      hi: 'आगाशी, विरार पश्चिम, पालघर 401301'
    },
    summary: {
      mr: 'आगाशी येथील शांत व कोरीव वास्तुशिल्प असलेले जैन मंदिर. विरार पश्चिम व अर्नाळा मार्गावर जाणाऱ्या भाविक व अभ्यासकांसाठी प्रमुख तीर्थस्थान.',
      en: 'Tranquil carved Jain Derasar situated in Agashi on the Virar West–Arnala coastal road, admired for its serene sanctum and devotional atmosphere.',
      hi: 'आगाशी (विरार पश्चिम) में स्थित शांत एवं सुंदर नक्काशीदार जैन देरासर।'
    },
    highlights: [
      { mr: 'शांत व स्वच्छ देरासर परिसर', en: 'Peaceful carved marble sanctum in Agashi', hi: 'शांत और स्वच्छ देरासर परिसर' }
    ],
    bestTimeToVisit: { mr: 'सकाळी ६ ते दुपारी १२ · वर्षभर', en: 'Morning hours · Year-round', hi: 'प्रातःकाल · वर्ष भर' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4628,
    lng: 72.7815,
    keywords: ['jain temple', 'derasar', 'agashi', 'virar west', 'जैन मंदिर']
  },

  // =========================================================================
  // B. BEACHES & COASTAL BELT
  // =========================================================================
  {
    id: 'arnala-beach',
    name: {
      mr: 'अर्नाळा समुद्रकिनारा, विरार पश्चिम',
      en: 'Arnala Beach, Virar West',
      hi: 'अर्नाला समुद्र तट, विरार पश्चिम'
    },
    category: 'beaches',
    locality: { mr: 'अर्नाळा, विरार पश्चिम', en: 'Arnala, Virar West', hi: 'अर्नाला, विरार पश्चिम' },
    address: {
      mr: 'अर्नाळा किनारा, विरार पश्चिम, पालघर ४०१३०२',
      en: 'Arnala Beachfront, Virar West, Palghar 401302',
      hi: 'अर्नाला बीच, विरार पश्चिम, पालघर 401302'
    },
    summary: {
      mr: 'विरार पश्चिमेतील विस्तीर्ण अरबी समुद्रकिनारा. समोरच दिसणारा ऐतिहासिक अर्नाळा जलदुर्ग किल्ला, सूर्यास्त दर्शन आणि किनारपट्टीतील शांत वाऱ्यांसाठी प्रसिद्ध.',
      en: 'Expansive Arabian Sea coastline in Virar West looking out toward the island silhouette of Arnala Sea Fort. Popular for sunset walks and weekend coastal getaways.',
      hi: 'विरार पश्चिम का विस्तृत अरब सागर तट, जहाँ से अर्नाला जलदुर्ग और सुंदर सूर्यास्त दिखाई देता है।'
    },
    highlights: [
      { mr: 'अर्नाळा जलदुर्ग किल्ल्याचे समोरून दर्शन', en: 'Direct shoreline view of Arnala Island Fort', hi: 'अर्नाला जलदुर्ग किले का सीधा दृश्य' },
      { mr: 'लांबलचक वाळूचा किनारा व सूर्यास्त', en: 'Long flat sandy shore for evening sunset walks', hi: 'सूर्यास्त की सैर के लिए लंबा रेतीला तट' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मे · संध्याकाळी ४ ते ७', en: 'October to May · 4 PM – 7 PM (check tide conditions)', hi: 'अक्टूबर से मई · शाम का समय' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4573,
    lng: 72.7385,
    imageSrc: '/images/verified/arnala_beach.jpg',
    imageCredit: 'Bhushank11july · Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['arnala beach', 'virar west', 'sea', 'sunset', 'coast', 'अर्नाळा']
  },
  {
    id: 'rajodi-beach',
    name: {
      mr: 'राजोडी समुद्रकिनारा, विरार पश्चिम',
      en: 'Rajodi Beach, Virar West',
      hi: 'राजोडी समुद्र तट, विरार पश्चिम'
    },
    category: 'beaches',
    locality: { mr: 'राजोडी, विरार पश्चिम', en: 'Rajodi, Virar West', hi: 'राजोडी, विरार पश्चिम' },
    address: {
      mr: 'राजोडी गाव किनारा, नालासोपारा–विरार पश्चिम, पालघर ४०१३०१',
      en: 'Rajodi Village Shore, Virar West, Palghar 401301',
      hi: 'राजोडी गांव तट, विरार पश्चिम, पालघर 401301'
    },
    summary: {
      mr: 'वसई–विरारमधील सर्वात स्वच्छ, शांत व निसर्गरम्य समुद्रकिनाऱ्यांपैकी एक. सुरुच्या झाडांची रांग आणि रंगीत सूर्यास्तासाठी पर्यटकांची पहिली पसंती.',
      en: 'One of the cleanest, calmest stretches along the Vasai–Virar coast, bordered by casuarina trees and cherished for golden Arabian Sea sunsets.',
      hi: 'वसई–विरार के सबसे शांत और स्वच्छ समुद्र तटों में से एक, सुनहरे सूर्यास्त के लिए प्रसिद्ध।'
    },
    highlights: [
      { mr: 'सुरुच्या झाडांनी वेढलेला शांत किनारा', en: 'Casuarina-lined shoreline with gentle evening breeze', hi: 'सुरू के पेड़ों से घिरा शांत तट' },
      { mr: 'फोटोग्राफी व कौटुंबिक सूर्यास्त सहलीसाठी उत्तम', en: 'Ideal for sunset photography & family walks', hi: 'सूर्यास्त फोटोग्राफी के लिए उपयुक्त' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मे · संध्याकाळची वेळ', en: 'October to May · Late afternoons', hi: 'अक्टूबर से मई · शाम' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4316,
    lng: 72.7522,
    imageSrc: '/images/verified/rajodi_beach.jpg',
    imageCredit: 'Deven Surti · Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['rajodi', 'beach', 'sunset', 'virar west', 'clean beach', 'राजोडी']
  },
  {
    id: 'bhuigaon-beach',
    name: {
      mr: 'भुईगाव समुद्रकिनारा, वसई पश्चिम',
      en: 'Bhuigaon Beach, Vasai West',
      hi: 'भुईगांव समुद्र तट, वसई पश्चिम'
    },
    category: 'beaches',
    locality: { mr: 'भुईगाव, वसई पश्चिम', en: 'Bhuigaon, Vasai West', hi: 'भुईगांव, वसई पश्चिम' },
    address: {
      mr: 'भुईगाव किनारा, वसई पश्चिम, पालघर ४०१२०१',
      en: 'Bhuigaon Coastal Road, Vasai West, Palghar 401201',
      hi: 'भुईगांव तट, वसई पश्चिम, पालघर 401201'
    },
    summary: {
      mr: 'वसई पश्चिमेतील शांत, कमी गर्दीचा आणि सुरुच्या बनांनी वेढलेला समुद्रकिनारा. सकाळच्या फेरफटक्यासाठी आणि निसर्गप्रेमींसाठी अत्यंत रमणीय ठिकाण.',
      en: 'Uncrowded, peaceful sandy shoreline in Vasai West backed by dense casuarina groves and green Vasai village orchards.',
      hi: 'वसई पश्चिम का शांत और कम भीड़भाड़ वाला हरा-भरा समुद्र तट।'
    },
    highlights: [
      { mr: 'कमी गर्दीचा स्वच्छ व शांत किनारा', en: 'Quiet shoreline favored by morning walkers', hi: 'कम भीड़ वाला स्वच्छ तट' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मार्च · सकाळी व सूर्यास्तापूर्वी', en: 'October to March · Early morning & sunset', hi: 'अक्टूबर से मार्च' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3792,
    lng: 72.7689,
    keywords: ['bhuigaon', 'beach', 'vasai west', 'quiet', 'भुईगाव']
  },
  {
    id: 'kalamb-beach',
    name: {
      mr: 'कळंब समुद्रकिनारा, नालासोपारा पश्चिम',
      en: 'Kalamb Beach, Nalasopara West',
      hi: 'कलंब समुद्र तट, नालासोपारा पश्चिम'
    },
    category: 'beaches',
    locality: { mr: 'कळंब, नालासोपारा पश्चिम', en: 'Kalamb, Nalasopara West', hi: 'कलंब, नालासोपारा पश्चिम' },
    address: {
      mr: 'कळंब गाव किनारा, नालासोपारा पश्चिम, पालघर ४०१३०४',
      en: 'Kalamb Village Beach, Nalasopara West, Palghar 401304',
      hi: 'कलंब गांव तट, नालासोपारा पश्चिम, पालघर 401304'
    },
    summary: {
      mr: 'नालासोपारा पश्चिमेकडील विस्तीर्ण, शांत व निसर्गसंपन्न समुद्रकिनारा. राजोडी आणि भुईगावच्या मध्ये वसलेला हा किनारा शांततेसाठी ओळखला जातो.',
      en: 'Wide, unhurried sandy shoreline sitting between Rajodi and Bhuigaon in Nalasopara West, offering open sea horizons and quiet coastal breezes.',
      hi: 'नालासोपारा पश्चिम में राजोडी और भुईगांव के बीच स्थित शांत एवं विस्तृत समुद्र तट।'
    },
    highlights: [
      { mr: 'नालासोपारा पश्चिमेतील विस्तीर्ण किनारा', en: 'Open flat coast suited for quiet sunset strolls', hi: 'नालासोपारा पश्चिम का खुला तटीय क्षेत्र' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मे · संध्याकाळी', en: 'October to May · Evenings', hi: 'अक्टूबर से मई' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4138,
    lng: 72.7574,
    keywords: ['kalamb', 'beach', 'nalasopara west', 'coast', 'कळंब']
  },
  {
    id: 'navapur-beach',
    name: {
      mr: 'नवापूर समुद्रकिनारा, विरार पश्चिम',
      en: 'Navapur Beach, Virar West',
      hi: 'नवापुर समुद्र तट, विरार पश्चिम'
    },
    category: 'beaches',
    locality: { mr: 'नवापूर, विरार पश्चिम', en: 'Navapur, Virar West', hi: 'नवापुर, विरार पश्चिम' },
    address: {
      mr: 'नवापूर गाव किनारा, विरार पश्चिम, पालघर ४०१३०१',
      en: 'Navapur Village Shore, Virar West, Palghar 401301',
      hi: 'नवापुर गांव तट, विरार पश्चिम 401301'
    },
    summary: {
      mr: 'अर्नाळा आणि राजोडीदरम्यानचा शांत, स्वच्छ व पारंपरिक कोकणी गावच्या लगत असलेला समुद्रकिनारा.',
      en: 'Peaceful coastal stretch tucked between Arnala and Rajodi, bordered by traditional coastal orchards and village lanes.',
      hi: 'अर्नाला और राजोडी के बीच स्थित शांत एवं स्वच्छ ग्रामीण समुद्र तट।'
    },
    highlights: [
      { mr: 'पारंपरिक बागायती व शांत किनारा', en: 'Tranquil beach next to coastal Virar orchards', hi: 'पारंपरिक बागानों से सटा शांत तट' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते मार्च · संध्याकाळी', en: 'November to March · Late afternoons', hi: 'नवंबर से मार्च' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4426,
    lng: 72.7478,
    keywords: ['navapur', 'beach', 'virar west', 'नवापूर']
  },
  {
    id: 'suruchi-beach',
    name: {
      mr: 'सुरुची समुद्रकिनारा, वसई पश्चिम',
      en: 'Suruchi Beach, Vasai West',
      hi: 'सुरुची समुद्र तट, वसई पश्चिम'
    },
    category: 'beaches',
    locality: { mr: 'वसई गाव, वसई पश्चिम', en: 'Vasai Gaon, Vasai West', hi: 'वसई गांव, वसई पश्चिम' },
    address: {
      mr: 'सुरुची बाग किनारा, वसई पश्चिम, पालघर ४०१२०१',
      en: 'Suruchi Baug Shoreline, Vasai West, Palghar 401201',
      hi: 'सुरुची बाग तट, वसई पश्चिम 401201'
    },
    summary: {
      mr: 'दाट सुरुच्या झाडांमुळे (Casuarina) ओळखला जाणारा वसई पश्चिमेतील लोकप्रिय किनारा. वसई किल्ल्याजवळ असल्याने अनेक पर्यटक दोन्ही स्थळांना एकत्र भेट देतात.',
      en: 'Named after its signature suru (casuarina) tree belt, this scenic Vasai West beach lies close to Vasai Fort and makes an ideal sunset pairing.',
      hi: 'सुरू के पेड़ों के लिए प्रसिद्ध वसई पश्चिम का रमणीय समुद्र तट, जो वसई किले के निकट स्थित है।'
    },
    highlights: [
      { mr: 'वसई किल्ल्याजवळील दाट सुरुची बाग', en: 'Shaded suru grove near Vasai Fort precinct', hi: 'वसई किले के पास छायादार सुरू वन' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मे · संध्याकाळी ४ ते ६:३०', en: 'October to May · 4 PM – 6:30 PM', hi: 'अक्टूबर से मई' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3498,
    lng: 72.7875,
    keywords: ['suruchi', 'beach', 'vasai west', 'casuarina', 'सुरुची']
  },
  {
    id: 'rangaon-beach',
    name: {
      mr: 'राणगाव समुद्रकिनारा, वसई पश्चिम',
      en: 'Rangaon Beach, Vasai West',
      hi: 'राणगांव समुद्र तट, वसई पश्चिम'
    },
    category: 'beaches',
    locality: { mr: 'राणगाव, वसई पश्चिम', en: 'Rangaon, Vasai West', hi: 'राणगांव, वसई पश्चिम' },
    address: {
      mr: 'राणगाव किनारा, वसई पश्चिम, पालघर ४०१२०१',
      en: 'Rangaon Village Shore, Vasai West, Palghar 401201',
      hi: 'राणगांव तट, वसई पश्चिम 401201'
    },
    summary: {
      mr: 'वसई पश्चिमेतील हिरव्यागार वाड्यांमधून पोहोचणारा अत्यंत शांत व नैसर्गिक समुद्रकिनारा.',
      en: 'Serene, minimally commercialized beach reached through traditional Vasai green lanes between Suruchi and Bhuigaon.',
      hi: 'वसई पश्चिम के हरे-भरे रास्तों से पहुंचने वाला शांत और प्राकृतिक समुद्र तट।'
    },
    highlights: [
      { mr: 'शांत व अनघड नैसर्गिक किनारपट्टी', en: 'Unspoiled quiet coastline near Vasai village lanes', hi: 'शांत और प्राकृतिक समुद्र तट' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते मार्च', en: 'November to March', hi: 'नवंबर से मार्च' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3652,
    lng: 72.7764,
    keywords: ['rangaon', 'beach', 'vasai west', 'राणगाव']
  },

  // =========================================================================
  // C. FORTS & HISTORIC MONUMENTS
  // =========================================================================
  {
    id: 'vasai-fort',
    name: {
      mr: 'ऐतिहासिक वसई किल्ला (बसेन फोर्ट)',
      en: 'Vasai Fort (Bassein Fort)',
      hi: 'ऐतिहासिक वसई किला (बसेन फोर्ट)'
    },
    category: 'heritage',
    locality: { mr: 'किल्ला बंदर, वसई पश्चिम', en: 'Killa Bunder, Vasai West', hi: 'किला बंदर, वसई पश्चिम' },
    address: {
      mr: 'किल्ला बंदर, वसई गाव, वसई पश्चिम, पालघर ४०१२०१',
      en: 'Killa Bunder, Vasai Gaon, Vasai West, Palghar 401201',
      hi: 'किला बंदर, वसई गांव, वसई पश्चिम, पालघर 401201'
    },
    summary: {
      mr: 'वसई खाडीच्या काठावर उभा असलेला भव्य सागरी भुईकोट किल्ला. सोळाव्या शतकातील पोर्तुगीज काळातील तटबंदी व १७३९ मधील चिमाजीअप्पांच्या नेतृत्वाखालील मराठा विजयाचा ऐतिहासिक साक्षीदार.',
      en: 'Monumental 16th-century coastal fortress overlooking Vasai Creek. Famous for its stone bastions, archival church ruins, and the historic 1739 Maratha victory led by Chimaji Appa.',
      hi: 'वसई खाड़ी के किनारे स्थित 16वीं सदी का भव्य तटीय किला, जो 1739 में चिमाजीअप्पा के नेतृत्व में मराठा विजय का ऐतिहासिक साक्षी है।'
    },
    highlights: [
      { mr: 'भारतीय पुरातत्त्व सर्वेक्षण (ASI) संरक्षित राष्ट्रीय स्मारक', en: 'ASI-protected Monument of National Importance', hi: 'भारतीय पुरातत्व सर्वेक्षण (ASI) संरक्षित राष्ट्रीय स्मारक' },
      { mr: '१७३९ च्या वसई मोहिमेचा गौरवशाली मराठा इतिहास', en: 'Site of the landmark 1739 Maratha campaign', hi: '1739 के ऐतिहासिक मराठा अभियान का स्थल' },
      { mr: 'तटबंदी, बुरुज व प्राचीन सागरी बंदर परिसर', en: 'Extensive ramparts, bastions & sea gate overlooking Vasai Creek', hi: 'विशाल प्राचीर, बुर्ज और सागरी द्वार' }
    ],
    bestTimeToVisit: { mr: 'सकाळी ७ ते ११ किंवा संध्याकाळी ४ ते ६ · ऑक्टोबर ते मार्च', en: '7 AM – 11 AM or 4 PM – 6 PM · October to March', hi: 'सुबह 7–11 या शाम 4–6 · अक्टूबर से मार्च' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3304,
    lng: 72.8152,
    imageSrc: '/images/verified/vasai_fort.jpg',
    imageCredit: 'Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['vasai fort', 'bassein fort', 'chimaji appa', 'maratha', 'asi', 'heritage', 'वसई किल्ला'],
    conservationHistory: {
      authority: {
        mr: 'भारतीय पुरातत्त्व सर्वेक्षण (ASI — मुंबई मंडळ)',
        en: 'Archaeological Survey of India (ASI — Mumbai Circle)',
        hi: 'भारतीय पुरातत्व सर्वेक्षण (ASI — मुंबई मंडल)'
      },
      summary: {
        mr: 'वसई किल्ला हे केंद्र सरकारच्या प्राचीन स्मारके व पुरातत्त्व स्थळे कायद्यांतर्गत ASI संरक्षित राष्ट्रीय स्मारक आहे. दगडी तटबंदीचे संवर्धन, वनस्पती निर्मूलन व हेरिटेज जतन कामे ASI मार्फत केली जातात; परिसर प्रवेश व स्वच्छता याबाबत VVCMC सहकार्य करते.',
        en: 'Protected as a Monument of National Importance under the Archaeological Survey of India (ASI, Mumbai Circle). Structural masonry conservation and vegetation clearance are statutorily executed by ASI, alongside local civic access upkeep.',
        hi: 'यह किला भारतीय पुरातत्व सर्वेक्षण (ASI) के अंतर्गत राष्ट्रीय महत्व का संरक्षित स्मारक है, जहाँ संरचनात्मक संरक्षण कार्य ASI द्वारा किया जाता है।'
      },
      sourceNote: {
        mr: 'स्रोत: ASI राष्ट्रीय संरक्षित स्मारक सूची (महाराष्ट्र).',
        en: 'Source: Archaeological Survey of India Protected Monuments Register (Maharashtra).',
        hi: 'स्रोत: भारतीय पुरातत्व सर्वेक्षण संरक्षित स्मारक सूची।'
      }
    }
  },
  {
    id: 'arnala-fort',
    name: {
      mr: 'अर्नाळा जलदुर्ग किल्ला, विरार पश्चिम',
      en: 'Arnala Sea Fort (Jaldurg), Virar West',
      hi: 'अर्नाला जलदुर्ग किला, विरार पश्चिम'
    },
    category: 'heritage',
    locality: { mr: 'अर्नाळा बेट, विरार पश्चिम', en: 'Arnala Island, Virar West', hi: 'अर्नाला द्वीप, विरार पश्चिम' },
    address: {
      mr: 'अर्नाळा बेट (फेरी बोट सेवा अर्नाळा बंदर येथून), विरार पश्चिम, पालघर ४०१३०२',
      en: 'Arnala Island (reached by local ferry from Arnala jetty), Virar West 401302',
      hi: 'अर्नाला द्वीप (अर्नाला जेटी से नौका द्वारा), विरार पश्चिम 401302'
    },
    summary: {
      mr: 'वैतरणा नदीच्या मुखाशी अरबी समुद्रात उभा असलेला अभेद्य जलदुर्ग. १७३७ मध्ये मराठ्यांनी जिंकून घेतलेला हा किल्ला आजही आपल्या भक्कम तटबंदी, बुरुज व त्र्यंबकेश्वर मंदिरासाठी प्रसिद्ध आहे.',
      en: 'Formidable island sea fort standing off the mouth of the Vaitarna River. Captured by the Marathas in 1737, featuring intact bastions, freshwater reservoirs, and inner shrines.',
      hi: 'वैतरणा नदी के मुहाने पर अरब सागर में स्थित ऐतिहासिक जलदुर्ग, जिसे 1737 में मराठों ने जीता था।'
    },
    highlights: [
      { mr: 'अर्नाळा बंदरापासून स्थानिक फेरी बोटीने प्रवेश', en: 'Short local boat crossing from Arnala jetty (weather/tide dependent)', hi: 'अर्नाला जेटी से स्थानीय नाव द्वारा पहुंच' },
      { mr: 'ASI संरक्षित सागरी किल्ला व ऐतिहासिक शिलालेख', en: 'ASI-protected island fort with Maratha inscriptions', hi: 'ASI संरक्षित समुद्री किला और शिलालेख' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते मे · भरती-ओहोटी व फेरी वेळा तपासाव्यात', en: 'November to May · Verify ferry timings & tides', hi: 'नवंबर से मई (नौका समय की पुष्टि करें)' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4658,
    lng: 72.7322,
    imageSrc: '/images/verified/arnala_fort.jpg',
    imageCredit: 'Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['arnala fort', 'jaldurg', 'island fort', 'maratha', 'virar west', 'अर्नाळा किल्ला'],
    conservationHistory: {
      authority: {
        mr: 'भारतीय पुरातत्त्व सर्वेक्षण (ASI)',
        en: 'Archaeological Survey of India (ASI)',
        hi: 'भारतीय पुरातत्व सर्वेक्षण (ASI)'
      },
      summary: {
        mr: 'अर्नाळा किल्ला ASI च्या संरक्षित राष्ट्रीय स्मारक यादीत समाविष्ट असून सागरी क्षारतेपासून तटबंदी जतनाची जबाबदारी ASI कडे आहे.',
        en: 'Listed as an ASI-protected monument in Maharashtra; statutory structural preservation of its maritime walls falls under ASI jurisdiction.',
        hi: 'अर्नाला किला ASI के राष्ट्रीय संरक्षित स्मारकों की सूची में शामिल है।'
      },
      sourceNote: {
        mr: 'स्रोत: ASI संरक्षित स्मारक नोंदणी.',
        en: 'Source: ASI Protected Monuments Registry.',
        hi: 'स्रोत: ASI संरक्षित स्मारक पंजी।'
      }
    }
  },
  {
    id: 'sopara-stupa',
    name: {
      mr: 'प्राचीन सोपारा बौद्ध स्तूप (शूर्पारक)',
      en: 'Sopara Buddhist Stupa (Ancient Shurparaka)',
      hi: 'प्राचीन सोपारा बौद्ध स्तूप (शूर्पारक)'
    },
    category: 'heritage',
    locality: { mr: 'सोपारा गाव, नालासोपारा पश्चिम', en: 'Sopara Gaon, Nalasopara West', hi: 'सोपारा गांव, नालासोपारा पश्चिम' },
    address: {
      mr: 'बुरुड राज्याचा कोट, सोपारा गाव, नालासोपारा पश्चिम, पालघर ४०१२०३',
      en: 'Burud Raja cha Kot, Sopara Gaon, Nalasopara West, Palghar 401203',
      hi: 'बुरुड राजा चा कोट, सोपारा गांव, नालासोपारा पश्चिम 401203'
    },
    summary: {
      mr: 'प्राचीन कोकणची राजधानी व आंतरराष्ट्रीय बंदर असलेल्या ‘शूर्पारक’ येथील सम्राट अशोककालीन बौद्ध स्तूप स्थळ. १८८२ मध्ये येथे आठव्या व नवव्या शिलालेखाचे अवशेष सापडले होते.',
      en: 'Archaeological mound of ancient Shurparaka—an illustrious ancient western port city where Mauryan Ashokan Rock Edict fragments and Buddhist relic caskets were excavated in 1882.',
      hi: 'प्राचीन बंदरगाह नगर शूर्पारक में स्थित मौर्यकालीन बौद्ध स्तूप स्थल, जहाँ 1882 में अशोक के शिलालेख के अवशेष मिले थे।'
    },
    highlights: [
      { mr: 'मौर्यकालीन शूर्पारक व अशोक शिलालेख इतिहास', en: 'Connected to Ashokan Rock Edicts VIII & IX', hi: 'सम्राट अशोक के शिलालेखों से जुड़ा प्राचीन स्थल' },
      { mr: 'भारतीय पुरातत्त्व सर्वेक्षण (ASI) संरक्षित स्थळ', en: 'ASI-protected archaeological monument', hi: 'भारतीय पुरातत्व सर्वेक्षण (ASI) संरक्षित पुरातत्व स्थल' }
    ],
    bestTimeToVisit: { mr: 'सकाळी ८ ते संध्याकाळी ५ · ऑक्टोबर ते मार्च', en: '8 AM – 5 PM · October to March', hi: 'सुबह 8 से शाम 5 · अक्टूबर से मार्च' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4121,
    lng: 72.7972,
    imageSrc: '/images/verified/sopara_stupa.jpg',
    imageCredit: 'Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['sopara', 'stupa', 'buddhist', 'ashoka', 'shurparaka', 'nalasopara', 'स्तूप'],
    conservationHistory: {
      authority: {
        mr: 'भारतीय पुरातत्त्व सर्वेक्षण (ASI)',
        en: 'Archaeological Survey of India (ASI)',
        hi: 'भारतीय पुरातत्व सर्वेक्षण (ASI)'
      },
      summary: {
        mr: 'सोपारा बौद्ध स्तूप हे राष्ट्रीय महत्त्वाचे संरक्षित पुरातत्त्व स्थळ असून कुंपण, संवर्धन व पुरातत्त्व संरक्षण भारतीय पुरातत्त्व सर्वेक्षणाच्या (ASI) अखत्यारीत आहे.',
        en: 'Protected under the Ancient Monuments and Archaeological Sites and Remains Act by the Archaeological Survey of India (ASI), which oversees site fencing and preservation.',
        hi: 'सोपारा बौद्ध स्तूप ASI द्वारा संरक्षित राष्ट्रीय महत्व का पुरातत्व स्थल है।'
      },
      sourceNote: {
        mr: 'स्रोत: ASI महाराष्ट्र संरक्षित पुरातत्त्व स्थळ सूची.',
        en: 'Source: ASI Protected Archaeological Sites Register.',
        hi: 'स्रोत: ASI संरक्षित पुरातत्व स्थल सूची।'
      }
    }
  },
  {
    id: 'vasai-fort-churches',
    name: {
      mr: 'वसई किल्ल्यातील ऐतिहासिक चर्च व वास्तू अवशेष',
      en: 'Historic Churches inside Vasai Fort',
      hi: 'वसई किले के भीतर ऐतिहासिक चर्च अवशेष'
    },
    category: 'heritage',
    locality: { mr: 'वसई किल्ला परिसर, वसई पश्चिम', en: 'Vasai Fort Precinct, Vasai West', hi: 'वसई किला परिसर, वसई पश्चिम' },
    address: {
      mr: 'सेंट जोसेफ व जेसुईट चर्च अवशेष, वसई किल्ला, वसई पश्चिम ४०१२०१',
      en: 'St. Joseph & Jesuit Church Ruins, Vasai Fort, Vasai West 401201',
      hi: 'ऐतिहासिक चर्च अवशेष, वसई किला, वसई पश्चिम 401201'
    },
    summary: {
      mr: 'वसई किल्ल्याच्या आतील भागात असलेले सोळाव्या व सतराव्या शतकातील भव्य कमानदार चर्च व मठांचे दगडी अवशेष — वास्तुशिल्प व वारसा फोटोग्राफीसाठी अद्वितीय स्थळ.',
      en: '16th–17th century arched masonry facades of St. Joseph’s Cathedral, Jesuit College, and Franciscan monastery ruins standing within the Vasai Fort walls.',
      hi: 'वसई किले के भीतर 16वीं–17वीं सदी की भव्य मेहराबदार चर्च व मठ वास्तुकला के ऐतिहासिक अवशेष।'
    },
    highlights: [
      { mr: 'इंडो-पोर्तुगीज दगडी कमानी व स्थापत्यकला', en: 'Iconic vaulted stone arches & heritage facade ruins', hi: 'भव्य पत्थर की मेहराबें और वास्तुशिल्प' },
      { mr: 'ASI संरक्षित वारसा परिसर — स्वच्छता राखावी', en: 'Part of ASI-protected monument — preserve stone structures', hi: 'ASI संरक्षित विरासत परिसर' }
    ],
    bestTimeToVisit: { mr: 'सकाळचा सौम्य प्रकाश किंवा सूर्यास्तापूर्वी', en: 'Morning light or late afternoon', hi: 'सुबह या शाम का समय' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3316,
    lng: 72.8136,
    imageSrc: '/images/verified/vasai_fort_arch.jpg',
    imageCredit: 'Grentidez · Wikimedia Commons · CC BY-SA 3.0',
    keywords: ['vasai fort churches', 'jesuit', 'ruins', 'architecture', 'arches', 'वसई चर्च']
  },
  {
    id: 'chimaji-appa-memorial',
    name: {
      mr: 'नरवीर चिमाजीअप्पा स्मारक, वसई किल्ला',
      en: 'Chimaji Appa Memorial, Vasai Fort',
      hi: 'नरवीर चिमाजीअप्पा स्मारक, वसई किला'
    },
    category: 'heritage',
    locality: { mr: 'वसई किल्ला प्रवेशद्वार, वसई पश्चिम', en: 'Vasai Fort Entrance, Vasai West', hi: 'वसई किला प्रवेशद्वार, वसई पश्चिम' },
    address: {
      mr: 'नरवीर चिमाजीअप्पा स्मारक व नागेश महादेव मंदिर परिसर, वसई किल्ला ४०१२०१',
      en: 'Narveer Chimaji Appa Memorial, Vasai Fort Precinct, Vasai West 401201',
      hi: 'नरवीर चिमाजीअप्पा स्मारक, वसई किला परिसर 401201'
    },
    summary: {
      mr: '१७३९ मध्ये वसई किल्ल्यावर भगवा फडकवणाऱ्या नरवीर चिमाजीअप्पा व शूर मराठा सैनिकांच्या स्मरणार्थ उभारलेले स्मारक. दरवर्षी मे महिन्यात वसई विजयदिन येथे साजरा होतो.',
      en: 'Equestrian memorial honoring Maratha commander Narveer Chimaji Appa and the warriors of the 1739 Bassein campaign, situated at the Vasai Fort precinct.',
      hi: '1739 के वसई अभियान के महानायक नरवीर चिमाजीअप्पा की स्मृति में वसई किले में स्थापित स्मारक।'
    },
    highlights: [
      { mr: '१७३९ वसई विजयदिनाचे ऐतिहासिक प्रेरणास्थळ', en: 'Commemorates the historic May 1739 Maratha victory', hi: 'मई 1739 की ऐतिहासिक मराठा विजय का स्मारक' }
    ],
    bestTimeToVisit: { mr: 'वर्षभर सकाळी व संध्याकाळी', en: 'Year-round mornings & evenings', hi: 'वर्ष भर सुबह और शाम' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3311,
    lng: 72.8165,
    imageSrc: '/images/verified/vasai_citadel_entrance.jpg',
    imageCredit: 'Gladson777 · Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['chimaji appa', 'memorial', 'vasai fort', 'maratha', '1739', 'चिमाजीअप्पा']
  },
  {
    id: 'vasai-gaon-killa-bunder',
    name: {
      mr: 'जुने वसई गाव व किल्ला बंदर जेटी',
      en: 'Historic Vasai Gaon & Killa Bunder Jetty',
      hi: 'पुराना वसई गांव एवं किला बंदर जेटी'
    },
    category: 'heritage',
    locality: { mr: 'वसई गाव, वसई पश्चिम', en: 'Vasai Gaon, Vasai West', hi: 'वसई गांव, वसई पश्चिम' },
    address: {
      mr: 'किल्ला बंदर जेटी, वसई गाव, वसई पश्चिम ४०१२०१',
      en: 'Killa Bunder Jetty, Vasai Gaon, Vasai West 401201',
      hi: 'किला बंदर जेटी, वसई गांव, वसई पश्चिम 401201'
    },
    summary: {
      mr: 'वसई किल्ल्यालगत असलेले पारंपरिक मच्छीमार बंदर व जुन्या वसई गावातील वारसा वाडे. येथून वसई खाडीपलीकडील भाईंदर व धारावी बेटाचे मनोहारी दृश्य दिसते.',
      en: 'Traditional fishing jetty and old Vasai Gaon coastal settlement bordering Vasai Fort, offering creek views across to Bhayandar and authentic Konkan coastal life.',
      hi: 'वसई किले से सटा पारंपरिक मत्स्य बंदरगाह और पुराना वसई गांव, जहाँ से वसई खाड़ी का सुंदर दृश्य दिखता है।'
    },
    highlights: [
      { mr: 'वसई खाडीवरील सूर्यास्त व पारंपरिक बंदर जीवन', en: 'Working coastal jetty with panoramic creek views', hi: 'वसई खाड़ी का दृश्य और पारंपरिक बंदरगाह' }
    ],
    bestTimeToVisit: { mr: 'सकाळ व सूर्यास्ताची वेळ', en: 'Early mornings & sunset', hi: 'सुबह और सूर्यास्त' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3278,
    lng: 72.8148,
    keywords: ['killa bunder', 'vasai gaon', 'jetty', 'creek', 'fishing', 'किल्ला बंदर']
  },

  // =========================================================================
  // D. NATURE, HILLS, DAMS & WATERFALLS
  // =========================================================================
  {
    id: 'tungareshwar-sanctuary',
    name: {
      mr: 'तुंगारेश्वर वन्यजीव अभयारण्य, वसई पूर्व',
      en: 'Tungareshwar Wildlife Sanctuary, Vasai East',
      hi: 'तुंगारेश्वर वन्यजीव अभयारण्य, वसई पूर्व'
    },
    category: 'nature',
    locality: { mr: 'सातीवली, वसई पूर्व', en: 'Sativali, Vasai East', hi: 'सातीवली, वसई पूर्व' },
    address: {
      mr: 'तुंगारेश्वर वन्यजीव अभयारण्य प्रवेशद्वार, NH-48 लगत, वसई पूर्व ४०१२०८',
      en: 'Tungareshwar Wildlife Sanctuary Gate, off NH-48, Vasai East 401208',
      hi: 'तुंगारेश्वर वन्यजीव अभयारण्य प्रवेशद्वार, एनएच-48, वसई पूर्व 401208'
    },
    summary: {
      mr: 'संजय गांधी राष्ट्रीय उद्यान आणि तानसा अभयारण्य यांना जोडणारा सुमारे ८५ चौ.कि.मी.चा समृद्ध हरित वनपट्टा. पक्षीनिरीक्षण, फुलपाखरे, निसर्ग भ्रमंती व पावसाळी निसर्गसौंदर्यासाठी प्रसिद्ध.',
      en: 'Approximately 85 sq km protected forest corridor linking Sanjay Gandhi National Park and Tansa Sanctuary. Rich in native flora, birdlife, butterflies, and woodland walking trails.',
      hi: 'संजय गांधी राष्ट्रीय उद्यान और तानसा अभयारण्य को जोड़ने वाला लगभग 85 वर्ग किमी का समृद्ध वन्यजीव अभयारण्य।'
    },
    highlights: [
      { mr: 'महाराष्ट्र वनविभाग संरक्षित अभयारण्य (२००३ मध्ये अधिसूचित)', en: 'Notified Maharashtra Forest Dept Wildlife Sanctuary (2003)', hi: 'महाराष्ट्र वन विभाग द्वारा संरक्षित अभयारण्य' },
      { mr: 'पक्षीनिरीक्षण व नैसर्गिक जंगल पायवाट', en: 'Biodiverse birding, butterfly trails & hill canopy', hi: 'पक्षी अवलोकन और जंगल ट्रेकिंग मार्ग' }
    ],
    bestTimeToVisit: { mr: 'जुलै ते फेब्रुवारी · वनविभाग प्रवेश तिकीट व वेळा पाळाव्यात', en: 'July to February · Follow Forest Dept gate rules & plastics ban', hi: 'जुलाई से फरवरी (वन विभाग नियमों का पालन करें)' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4126,
    lng: 72.8858,
    imageSrc: '/images/verified/tungareshwar_vasai.jpg',
    imageCredit: 'Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['tungareshwar', 'wildlife sanctuary', 'forest', 'nature', 'trek', 'vasai east', 'अभयारण्य'],
    conservationHistory: {
      authority: {
        mr: 'महाराष्ट्र शासन — वनविभाग (संजय गांधी राष्ट्रीय उद्यान / ठाणे वन्यजीव विभाग)',
        en: 'Maharashtra Forest Department (Wildlife Division)',
        hi: 'महाराष्ट्र वन विभाग (वन्यजीव प्रभाग)'
      },
      summary: {
        mr: 'ऑक्टोबर २००३ मध्ये अधिसूचित तुंगारेश्वर वन्यजीव अभयारण्याचे संपूर्ण संवर्धन, वन्यजीव संरक्षण व इको-सेन्सिटिव्ह झोन नियमन महाराष्ट्र वनविभागाकडे आहे.',
        en: 'Notified as a Wildlife Sanctuary in October 2003; habitat conservation, eco-sensitive zone regulation, and visitor entry controls are governed statutorily by the Maharashtra Forest Department.',
        hi: 'अक्टूबर 2003 में अधिसूचित इस अभयारण्य का संरक्षण और प्रवेश विनियमन महाराष्ट्र वन विभाग द्वारा किया जाता है।'
      },
      sourceNote: {
        mr: 'स्रोत: महाराष्ट्र वनविभाग संरक्षित क्षेत्र अधिसूचना (२००३).',
        en: 'Source: Maharashtra Forest Department Protected Area Notification (2003).',
        hi: 'स्रोत: महाराष्ट्र वन विभाग अधिसूचना।'
      }
    }
  },
  {
    id: 'pelhar-dam',
    name: {
      mr: 'पेल्हार धरण, वसई पूर्व',
      en: 'Pelhar Dam, Vasai East',
      hi: 'पेल्हार बांध, वसई पूर्व'
    },
    category: 'nature',
    locality: { mr: 'पेल्हार, वसई पूर्व', en: 'Pelhar, Vasai East', hi: 'पेल्हार, वसई पूर्व' },
    address: {
      mr: 'पेल्हार धरण परिसर, मुंबई–अहमदाबाद महामार्ग (NH-48) लगत, वसई पूर्व ४०१२०८',
      en: 'Pelhar Dam Precinct, off NH-48, Vasai East, Palghar 401208',
      hi: 'पेल्हार बांध परिसर, एनएच-48, वसई पूर्व 401208'
    },
    summary: {
      mr: 'तुंगारेश्वरच्या डोंगररांगांलगत असलेला पेल्हार जलाशय वसई–विरारच्या पिण्याच्या पाण्याचा महत्त्वाचा स्थानिक स्रोत असून पावसाळ्यात व हिवाळ्यात निसर्गरम्य दिसतो.',
      en: 'Scenic local drinking-water reservoir nestled beside the Tungareshwar foothills along NH-48. Visitors should observe restricted water-edge safety norms.',
      hi: 'तुंगारेश्वर पहाड़ियों के पास स्थित पेल्हार जलाशय वसई–विरार का एक प्रमुख जल स्रोत एवं सुंदर प्राकृतिक स्थल है।'
    },
    highlights: [
      { mr: 'डोंगररांगांनी वेढलेला शांत जलाशय', en: 'Foothill reservoir framed by green Sahyadri spurs', hi: 'पहाड़ियों से घिरा शांत जलाशय' },
      { mr: 'पिण्याचे पाणी साठा असल्याने पाण्यात उतरू नये', en: 'Civic water reservoir — viewing only, no swimming', hi: 'पेयजल स्रोत — केवल दर्शन, पानी में प्रवेश वर्जित' }
    ],
    bestTimeToVisit: { mr: 'ऑगस्ट ते जानेवारी · सकाळची वेळ', en: 'August to January · Morning views', hi: 'अगस्त से जनवरी' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4408,
    lng: 72.8781,
    keywords: ['pelhar dam', 'reservoir', 'vasai east', 'nature', 'water', 'पेल्हार']
  },
  {
    id: 'usgaon-dam',
    name: {
      mr: 'उसगाव धरण, विरार पूर्व',
      en: 'Usgaon Dam, Virar East',
      hi: 'उसगांव बांध, विरार पूर्व'
    },
    category: 'nature',
    locality: { mr: 'उसगाव, विरार पूर्व', en: 'Usgaon, Virar East', hi: 'उसगांव, विरार पूर्व' },
    address: {
      mr: 'उसगाव डोंगरी गाव, विरार पूर्व, पालघर ४०१३०३',
      en: 'Usgaon Village, Virar East, Palghar 401303',
      hi: 'उसगांव, विरार पूर्व, पालघर 401303'
    },
    summary: {
      mr: 'विरार पूर्वेतील हिरव्या टेकड्यांच्या कुशीत असलेला शांत उसगाव जलाशय. वसई–विरारच्या स्थानिक पाणीपुरवठा व्यवस्थेतील महत्त्वाचा साठा आणि निसर्गदृश्य.',
      en: 'Tranquil municipal water reservoir surrounded by rolling hills east of Virar. Valued both as a regional water source and a quiet green landscape.',
      hi: 'विरार पूर्व की हरी पहाड़ियों के बीच स्थित शांत उसगांव जलाशय।'
    },
    highlights: [
      { mr: 'हिरव्या टेकड्या व शांत ग्रामीण निसर्ग', en: 'Scenic hill-rimmed reservoir east of Virar', hi: 'हरी पहाड़ियों से घिरा जलाशय' },
      { mr: 'संरक्षित जलसाठा — सुरक्षा नियमांचे पालन करावे', en: 'Protected drinking-water source — observe safety rules', hi: 'सुरक्षित पेयजल स्रोत' }
    ],
    bestTimeToVisit: { mr: 'ऑगस्ट ते फेब्रुवारी', en: 'August to February', hi: 'अगस्त से फरवरी' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4829,
    lng: 72.9052,
    keywords: ['usgaon dam', 'virar east', 'reservoir', 'nature', 'उसगाव']
  },
  {
    id: 'papadkhind-dam',
    name: {
      mr: 'पापडखिंड धरण, विरार पूर्व',
      en: 'Papadkhind Dam, Virar East',
      hi: 'पापड़खिंड बांध, विरार पूर्व'
    },
    category: 'nature',
    locality: { mr: 'फुलपाडा / पापडखिंड, विरार पूर्व', en: 'Phulpada / Papadkhind, Virar East', hi: 'पापड़खिंड, विरार पूर्व' },
    address: {
      mr: 'पापडखिंड जलाशय, जीवदानी डोंगर पायथा, विरार पूर्व ४०१३०५',
      en: 'Papadkhind Reservoir, Jivdani Foothills, Virar East 401305',
      hi: 'पापड़खिंड जलाशय, जीवदानी तलहटी, विरार पूर्व 401305'
    },
    summary: {
      mr: 'जीवदानी टेकडीच्या पायथ्याशी वसलेले विरारचे ऐतिहासिक लहान धरण. सकाळच्या व्यायामासाठी व पावसाळ्यात हिरव्यागार निसर्गाचा आनंद घेण्यासाठी स्थानिक नागरिक येथे येतात.',
      en: 'Historic foothills reservoir at the base of Jivdani Hill in Virar East, popular with morning walkers and monsoon nature enthusiasts.',
      hi: 'विरार पूर्व में जीवदानी पहाड़ी की तलहटी में स्थित सुंदर स्थानीय बांध।'
    },
    highlights: [
      { mr: 'जीवदानी डोंगराच्या पायथ्याशी निसर्गसंपन्न परिसर', en: 'Footpath views against the Jivdani Hill backdrop', hi: 'जीवदानी पहाड़ी की पृष्ठभूमि में शांत जलाशय' }
    ],
    bestTimeToVisit: { mr: 'जुलै ते जानेवारी · सकाळी', en: 'July to January · Morning walks', hi: 'जुलाई से जनवरी' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4596,
    lng: 72.8337,
    keywords: ['papadkhind', 'dam', 'virar east', 'jivdani', 'पापडखिंड']
  },
  {
    id: 'vasai-creek-mangroves',
    name: {
      mr: 'वसई खाडी व कांदळवन (मॅन्ग्रोव्ह) परिसर',
      en: 'Vasai Creek & Coastal Mangroves',
      hi: 'वसई खाड़ी एवं तटीय मैंग्रोव क्षेत्र'
    },
    category: 'nature',
    locality: { mr: 'नायगाव–वसई खाडी किनारा', en: 'Naigaon–Vasai Creek Belt', hi: 'नायगांव–वसई खाड़ी क्षेत्र' },
    address: {
      mr: 'वसई खाडी किनारा, नायगाव पश्चिम व वसई बंदर परिसर, पालघर ४०१२०७',
      en: 'Vasai Creek Shoreline, Naigaon West & Vasai Bunder, Palghar 401207',
      hi: 'वसई खाड़ी तट, नायगांव पश्चिम व वसई 401207'
    },
    summary: {
      mr: 'उल्हास नदीच्या मुखाशी पसरलेली वसई खाडी आणि तिचे कांदळवन (मॅन्ग्रोव्ह) पर्यावरणदृष्ट्या अत्यंत महत्त्वाचे आहे. हिवाळ्यात येथे अनेक स्थलांतरित पक्ष्यांचे दर्शन घडते.',
      en: 'Estuarine wetland belt along the mouth of the Ulhas River supporting vital mangrove ecosystems, coastal fishing livelihoods, and seasonal migratory wading birds.',
      hi: 'उल्हास नदी के मुहाने पर फैला वसई खाड़ी मैंग्रोव पारिस्थितिकी तंत्र, जो प्रवासी पक्षियों का प्रमुख आश्रय स्थल है।'
    },
    highlights: [
      { mr: 'कांदळवन परिसंस्था व हिवाळी स्थलांतरित पक्षी', en: 'Vital coastal mangrove belt & winter birding views', hi: 'मैंग्रोव पारिस्थितिकी और प्रवासी पक्षी' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते फेब्रुवारी · सकाळची वेळ', en: 'November to February · Early mornings', hi: 'नवंबर से फरवरी' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3389,
    lng: 72.8456,
    keywords: ['vasai creek', 'mangroves', 'birds', 'wetland', 'naigaon', 'खाडी', 'कांदळवन']
  },
  {
    id: 'chinchoti-waterfall',
    name: {
      mr: 'चिंचोटी धबधबा, वसई पूर्व',
      en: 'Chinchoti Waterfall, Vasai East',
      hi: 'चिंचोटी झरना, वसई पूर्व'
    },
    category: 'waterfalls',
    locality: { mr: 'कामण–चिंचोटी, वसई पूर्व', en: 'Kaman–Chinchoti, Vasai East', hi: 'चिंचोटी, वसई पूर्व' },
    address: {
      mr: 'चिंचोटी वनमार्ग, मुंबई–अहमदाबाद महामार्ग (NH-48) लगत, वसई पूर्व ४०१२०८',
      en: 'Chinchoti Forest Trail, off NH-48, Vasai East, Palghar 401208',
      hi: 'चिंचोटी वन मार्ग, एनएच-48, वसई पूर्व 401208'
    },
    summary: {
      mr: 'वसई पूर्वेकडील जंगल पायवाटेने पोहोचणारा पावसाळी धबधबा. दाट हिरवाई व खळखळणारे झरे पाहण्यासाठी पावसाळ्यात गिर्यारोहक येतात. मुसळधार पावसात सुरक्षा सूचनांचे कटाक्षाने पालन करावे.',
      en: 'Seasonal monsoon cascade reached by a forested trail off NH-48 in Vasai East. Visitors must check local Police/Forest advisories and avoid deep pools during heavy rain.',
      hi: 'वसई पूर्व में जंगल के रास्ते से पहुंचने वाला मानसूनी झरना। भारी बारिश में सुरक्षा निर्देशों का पालन अनिवार्य है।'
    },
    highlights: [
      { mr: 'पावसाळी जंगल ट्रेक व निसर्गसौंदर्य', en: 'Monsoon forest trail & seasonal cascade', hi: 'मानसून जंगल ट्रेक और मौसमी झरना' },
      { mr: 'अतिवृष्टीत पाण्याचा प्रवाह वाढतो — सावधगिरी आवश्यक', en: 'Seasonal flow only — verify local safety advisories in monsoon', hi: 'केवल मानसून में सक्रिय — सुरक्षा सावधानी आवश्यक' }
    ],
    bestTimeToVisit: { mr: 'जुलै ते सप्टेंबर (फक्त सुरक्षित हवामानात)', en: 'July to September (safe weather days only)', hi: 'जुलाई से सितंबर' },
    visitorAdvisory: {
      mr: 'हा हंगामी पावसाळी धबधबा आहे. मुसळधार पावसात प्रवेश टाळावा व स्थानिक वनविभाग/पोलीस सूचना पाळाव्यात.',
      en: 'Seasonal monsoon site only. Observe Forest/Police advisories and avoid slippery rocks during heavy downpours.',
      hi: 'मौसमी मानसून स्थल — भारी वर्षा में जाने से बचें।'
    },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3712,
    lng: 72.9094,
    keywords: ['chinchoti', 'waterfall', 'monsoon', 'trek', 'vasai east', 'धबधबा']
  },
  {
    id: 'tungareshwar-waterfall',
    name: {
      mr: 'तुंगारेश्वर पावसाळी धबधबे व ओढे',
      en: 'Tungareshwar Seasonal Waterfalls',
      hi: 'तुंगारेश्वर मौसमी झरने'
    },
    category: 'waterfalls',
    locality: { mr: 'तुंगारेश्वर अभयारण्य, वसई पूर्व', en: 'Tungareshwar Sanctuary, Vasai East', hi: 'तुंगारेश्वर, वसई पूर्व' },
    address: {
      mr: 'तुंगारेश्वर अभयारण्य मार्ग, सातीवली, वसई पूर्व ४०१२०८',
      en: 'Tungareshwar Sanctuary Trail, Sativali, Vasai East 401208',
      hi: 'तुंगारेश्वर अभयारण्य मार्ग, वसई पूर्व 401208'
    },
    summary: {
      mr: 'पावसाळ्यात तुंगारेश्वर डोंगरावरून वाहणारे नैसर्गिक झरे व छोटे धबधबे अभयारण्य मार्गाला अत्यंत रमणीय बनवतात. वनविभागाच्या सुरक्षित नियमांतर्गतच निसर्ग आनंद घ्यावा.',
      en: 'Seasonal hillside streams and monsoon cascades flowing along the Tungareshwar Sanctuary trail between July and September under Maharashtra Forest Department rules.',
      hi: 'मानसून के दौरान तुंगारेश्वर पहाड़ी पर बहने वाले प्राकृतिक झरने एवं धाराएं।'
    },
    highlights: [
      { mr: 'पावसाळ्यात दाट धुके व नैसर्गिक झरे', en: 'Misty woodland cascades along the sanctuary road', hi: 'मानसून में घना कोहरा और प्राकृतिक झरने' }
    ],
    bestTimeToVisit: { mr: 'जुलै ते सप्टेंबर · वनविभाग वेळेनुसार', en: 'July to September · Per Forest Dept timings', hi: 'जुलाई से सितंबर' },
    visitorAdvisory: {
      mr: 'अभयारण्यात प्लास्टिक बंदी व पाण्यात उतरण्यास बंदी लागू असू शकते.',
      en: 'Strict no-plastic rules and monsoon water-entry restrictions apply inside the sanctuary.',
      hi: 'अभयारण्य में प्लास्टिक प्रतिबंध व मानसून सुरक्षा नियम लागू हैं।'
    },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4165,
    lng: 72.8982,
    keywords: ['tungareshwar waterfall', 'monsoon', 'streams', 'vasai east', 'धबधबा']
  },

  // =========================================================================
  // E. ENTERTAINMENT, PARKS & RECREATION
  // =========================================================================
  {
    id: 'yazoo-park-virar',
    name: {
      mr: 'याझू पार्क, विरार पश्चिम',
      en: 'Yazoo Park, Virar West',
      hi: 'याज़ू पार्क, विरार पश्चिम'
    },
    category: 'entertainment',
    locality: { mr: 'ग्लोबल सिटी, विरार पश्चिम', en: 'Global City, Virar West', hi: 'ग्लोबल सिटी, विरार पश्चिम' },
    address: {
      mr: 'नारंगी बायपास रोड, ग्लोबल सिटी, विरार पश्चिम, पालघर ४०१३०३',
      en: 'Narangi Bypass Road, Global City, Virar West, Palghar 401303',
      hi: 'नारंगी बाईपास रोड, ग्लोबल सिटी, विरार पश्चिम 401303'
    },
    summary: {
      mr: 'विरार पश्चिमेतील प्रसिद्ध मनोरंजन व कौटुंबिक उद्यान परिसर. भेट देण्यापूर्वी चालू तिकीट व वेळेची अद्ययावत माहिती स्थानिक पातळीवर तपासून घ्यावी.',
      en: 'Well-known family amusement and recreation landmark in Virar West’s Global City precinct. Visitors are advised to confirm current operating status and timings before visiting.',
      hi: 'विरार पश्चिम के ग्लोबल सिटी क्षेत्र में स्थित प्रसिद्ध पारिवारिक मनोरंजन पार्क।'
    },
    highlights: [
      { mr: 'विरार पश्चिमेतील ओळखले जाणारे मनोरंजन केंद्र', en: 'Prominent leisure landmark in Virar West', hi: 'विरार पश्चिम का प्रमुख मनोरंजन स्थल' }
    ],
    bestTimeToVisit: { mr: 'संध्याकाळी · चालू वेळा आधी तपासाव्यात', en: 'Evenings · Verify current opening hours before visiting', hi: 'शाम · जाने से पहले समय की पुष्टि करें' },
    visitorAdvisory: {
      mr: 'सद्यस्थितीतील कामकाजाच्या वेळा व प्रवेश शुल्क प्रत्यक्ष तपासूनच प्रवासाचे नियोजन करावे.',
      en: 'Confirm current operational status, rides availability, and hours directly before traveling.',
      hi: 'यात्रा से पहले वर्तमान संचालन स्थिति व समय की पुष्टि करें।'
    },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4682,
    lng: 72.8017,
    keywords: ['yazoo park', 'amusement', 'virar west', 'global city', 'family', 'याझू']
  },
  {
    id: 'great-escape-waterpark',
    name: {
      mr: 'द ग्रेट एस्केप वॉटर पार्क, विरार पूर्व',
      en: 'The Great Escape Water Park, Virar East',
      hi: 'द ग्रेट एस्केप वॉटर पार्क, विरार पूर्व'
    },
    category: 'entertainment',
    locality: { mr: 'पारोळ–भिवंडी रोड, विरार पूर्व', en: 'Parol–Bhiwandi Road, Virar East', hi: 'पारोल रोड, विरार पूर्व' },
    address: {
      mr: 'पारोळ–भिवंडी रोड, वज्रेश्वरीकडे जाणाऱ्या मार्गावर, विरार पूर्व, पालघर ४०१३०३',
      en: 'Parol–Bhiwandi Road, off NH-48 toward Vajreshwari, Virar East 401303',
      hi: 'पारोल–भिवंडी रोड, विरार पूर्व, पालघर 401303'
    },
    summary: {
      mr: 'विरार पूर्वेकडील हिरव्यागार डोंगराळ परिसरात वसलेले लोकप्रिय वॉटर पार्क. उन्हाळी सुट्ट्या व कौटुंबिक सहलीसाठी प्रसिद्ध.',
      en: 'Popular family water park set amidst the green foothills east of Virar along the Parol road corridor.',
      hi: 'विरार पूर्व के हरे-भरे पहाड़ी क्षेत्र में स्थित लोकप्रिय फैमिली वॉटर पार्क।'
    },
    highlights: [
      { mr: 'कुटुंब व शाळा-महाविद्यालयीन सहलींसाठी लोकप्रिय वॉटर पार्क', en: 'Family water slides & pools in foothill surroundings', hi: 'पारिवारिक वॉटर स्लाइड्स और पूल' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मे · अधिकृत वेळा आधी तपासाव्यात', en: 'October to May · Check official entry timings', hi: 'अक्टूबर से मई' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4864,
    lng: 72.9293,
    keywords: ['great escape', 'water park', 'virar east', 'parol', 'family', 'वॉटर पार्क']
  },
  {
    id: 'central-park-civic-gardens',
    name: {
      mr: 'सेंट्रल पार्क (नालासोपारा) व नागरी उद्याने',
      en: 'Central Park Nalasopara & Civic Gardens',
      hi: 'सेंट्रल पार्क नालासोपारा एवं नागरिक उद्यान'
    },
    category: 'entertainment',
    locality: { mr: 'नालासोपारा व विरार नागरी उद्यान पट्टा', en: 'Nalasopara & Virar Civic Parks', hi: 'नालासोपारा एवं विरार उद्यान' },
    address: {
      mr: 'नालासोपारा पूर्व व विरार पश्चिम नागरी उद्यान परिसर (अचूक प्रवेशद्वार पिन पडताळणी प्रलंबित)',
      en: 'Civic neighborhood parks across Nalasopara & Virar (exact park gate pin verification pending)',
      hi: 'नालासोपारा एवं विरार नागरिक उद्यान क्षेत्र (सटीक पिन सत्यापन लंबित)'
    },
    summary: {
      mr: 'वसई–विरार महानगरपालिका क्षेत्रातील सकाळच्या फेरफटक्यासाठी व बालकांच्या खेळासाठीची प्रमुख नागरी उद्याने व जॉगिंग ट्रॅक्स.',
      en: 'Neighborhood civic gardens and morning walking parks across Nalasopara and Virar. Held pending single-gate coordinate verification so no imprecise pin is plotted.',
      hi: 'नालासोपारा और विरार में सुबह की सैर व बच्चों के लिए प्रमुख नागरिक उद्यान।'
    },
    highlights: [
      { mr: 'नागरिकांसाठी मोकळी हरित जागा व जॉगिंग ट्रॅक', en: 'Community open green spaces & walking tracks', hi: 'नागरिकों के लिए हरित उद्यान और वॉकिंग ट्रैक' }
    ],
    bestTimeToVisit: { mr: 'सकाळी ६ ते ९ व संध्याकाळी ५ ते ८', en: 'Early mornings & evenings', hi: 'सुबह और शाम' },
    visitorAdvisory: {
      mr: 'अनेक नागरी उद्याने असल्याने अचूक प्रवेशद्वार पिन पडताळणी प्रलंबित आहे.',
      en: 'Multiple civic parks exist; specific entrance pin verification pending.',
      hi: 'अनेक नागरिक उद्यान होने के कारण सटीक पिन सत्यापन लंबित है।'
    },
    outsideMunicipalLimits: false,
    coordinateStatus: 'research-pending',
    keywords: ['central park', 'civic park', 'garden', 'nalasopara', 'virar', 'उद्यान']
  },
  {
    id: 'vasai-virar-kala-krida-grounds',
    name: {
      mr: 'वसई–विरार कला-क्रीडा महोत्सव व सांस्कृतिक मैदाने',
      en: 'Vasai–Virar Cultural & Kala-Krida Venues',
      hi: 'वसई–विरार कला-क्रीड़ा एवं सांस्कृतिक मैदान'
    },
    category: 'entertainment',
    locality: { mr: 'विरार पश्चिम (चिमणीपाडा / ग्लोबल सिटी परिसर)', en: 'Virar West Civic Grounds', hi: 'विरार पश्चिम मैदान परिसर' },
    address: {
      mr: 'न्यू विवा कॉलेज व वसई–विरार कला-क्रीडा महोत्सव परिसर, विरार पश्चिम ४०१३०३',
      en: 'New VIVA College & Kala-Krida Mahotsav Grounds Precinct, Virar West 401303',
      hi: 'न्यू विवा कॉलेज एवं कला-क्रीड़ा महोत्सव परिसर, विरार पश्चिम 401303'
    },
    summary: {
      mr: 'वसई–विरारमधील प्रसिद्ध वार्षिक कला-क्रीडा महोत्सव, सांस्कृतिक संमेलने आणि क्रीडा स्पर्धांचे केंद्रबिंदू असलेला सार्वजनिक परिसर.',
      en: 'Civic and cultural gathering hub in Virar West hosting seasonal Vasai–Virar Kala-Krida Mahotsav tournaments, folk arts showcases, and community exhibitions.',
      hi: 'वसई–विरार के वार्षिक कला-क्रीड़ा महोत्सव, खेल प्रतियोगिताओं और सांस्कृतिक आयोजनों का प्रमुख परिसर।'
    },
    highlights: [
      { mr: 'डिसेंबरमधील वार्षिक कला-क्रीडा महोत्सव परंपरा', en: 'Annual December Kala-Krida & regional sports calendar', hi: 'वार्षिक दिसंबर कला-क्रीड़ा महोत्सव परंपरा' }
    ],
    bestTimeToVisit: { mr: 'महोत्सव व स्पर्धा कालावधी (डिसेंबर–जानेवारी)', en: 'Festival & tournament season (Dec–Jan)', hi: 'दिसंबर–जनवरी उत्सव अवधि' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4591,
    lng: 72.8045,
    keywords: ['kala krida', 'cultural', 'sports', 'virar west', 'mahotsav', 'कला क्रीडा']
  },
  {
    id: 'arnala-beach-resorts-zone',
    name: {
      mr: 'अर्नाळा–राजोडी किनारपट्टी रिसॉर्ट परिसर',
      en: 'Arnala Coastal Resort Belt, Virar West',
      hi: 'अर्नाला तटीय रिसॉर्ट क्षेत्र, विरार पश्चिम'
    },
    category: 'entertainment',
    locality: { mr: 'अर्नाळा किनारपट्टी, विरार पश्चिम', en: 'Arnala Coast, Virar West', hi: 'अर्नाला तट, विरार पश्चिम' },
    address: {
      mr: 'अर्नाळा–नवापूर बीच रोड, विरार पश्चिम, पालघर ४०१३०२',
      en: 'Arnala–Navapur Beach Road, Virar West, Palghar 401302',
      hi: 'अर्नाला–नवापुर बीच रोड, विरार पश्चिम 401302'
    },
    summary: {
      mr: 'विरार पश्चिमेतील अर्नाळा व नवापूर बीच रोडवरील अनेक कौटुंबिक बीच रिसॉर्ट्स, फार्महाऊस आणि एकदिवसीय सहल केंद्रे.',
      en: 'Coastal hospitality corridor along Arnala–Navapur Beach Road featuring day-picnic gardens, seaside stays, and local Konkan seafood eateries.',
      hi: 'अर्नाला–नवापुर बीच रोड पर स्थित पारिवारिक बीच रिसॉर्ट्स और डे-पिकनिक क्षेत्र।'
    },
    highlights: [
      { mr: 'वीकेंड सहली व स्थानिक कोकणी खाद्यसंस्कृती', en: 'Weekend seaside stays & local coastal dining', hi: 'वीकेंड प्रवास और स्थानीय तटीय व्यंजन' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मे', en: 'October to May', hi: 'अक्टूबर से मई' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4519,
    lng: 72.7429,
    keywords: ['arnala resorts', 'picnic', 'beach stay', 'virar west', 'रिसॉर्ट']
  },

  // =========================================================================
  // F. NEARBY REGIONAL ATTRACTIONS (OUTSIDE VVCMC MUNICIPAL LIMITS)
  // =========================================================================
  {
    id: 'vajreshwari-devi-temple',
    name: {
      mr: 'श्री वज्रेश्वरी योगिनी देवी मंदिर (नजीकचे स्थळ)',
      en: 'Vajreshwari Yogini Devi Temple (Nearby)',
      hi: 'श्री वज्रेश्वरी योगिनी देवी मंदिर (निकटवर्ती)'
    },
    category: 'nearby',
    secondaryCategory: 'temples',
    locality: { mr: 'वज्रेश्वरी, भिवंडी तालुका (ठाणे जिल्हा)', en: 'Vajreshwari, Bhiwandi Taluka (Outside VVCMC)', hi: 'वज्रेश्वरी, भिवंडी तालुका (VVCMC से बाहर)' },
    address: {
      mr: 'वज्रेश्वरी गाव, तानसा नदीकाठी, भिवंडी तालुका, ठाणे ४०१२०४ (VVCMC क्षेत्राबाहेर)',
      en: 'Vajreshwari Village, Tansa River Bank, Bhiwandi Taluka, Thane 401204 (Outside VVCMC)',
      hi: 'वज्रेश्वरी गांव, भिवंडी तालुका, ठाणे 401204 (VVCMC सीमा के बाहर)'
    },
    summary: {
      mr: 'वसई–विरारपासून जवळच असलेले ऐतिहासिक शक्तीपीठ. १७३९ च्या वसई मोहिमेतील विजयानंतर चिमाजीअप्पांनी बांधलेले किल्ल्यासारखे भव्य दगडी मंदिर.',
      en: 'Historic fortress-style stone temple dedicated to Goddess Vajreshwari Yogini along the Tansa River, built by Chimaji Appa following the 1739 Bassein victory. Located in neighboring Thane district.',
      hi: 'तानसा नदी के किनारे स्थित ऐतिहासिक शक्तिपीठ, जिसका निर्माण 1739 के वसई विजय के बाद चिमाजीअप्पा ने कराया था।'
    },
    highlights: [
      { mr: '१७३९ च्या वसई विजयाशी ऐतिहासिक संबंध', en: 'Built by Chimaji Appa after the 1739 Vasai campaign', hi: '1739 की वसई विजय से ऐतिहासिक संबंध' },
      { mr: 'वसई–विरार महानगरपालिका हद्दीबाहेरील नजीकचे तीर्थक्षेत्र', en: 'Nearby pilgrimage destination outside VVCMC municipal limits', hi: 'VVCMC सीमा से बाहर निकटवर्ती प्रमुख तीर्थस्थल' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मार्च · सकाळची वेळ', en: 'October to March · Morning darshan', hi: 'अक्टूबर से मार्च' },
    outsideMunicipalLimits: true,
    coordinateStatus: 'verified',
    lat: 19.4867,
    lng: 73.0258,
    imageSrc: '/images/verified/vajreshwari_temple.jpg',
    imageCredit: 'Redtigerxyz · Wikimedia Commons · CC BY 3.0',
    keywords: ['vajreshwari', 'temple', 'yogini', 'chimaji appa', 'nearby', 'वज्रेश्वरी']
  },
  {
    id: 'vajreshwari-hot-springs',
    name: {
      mr: 'वज्रेश्वरी व गणेशपुरी गरम पाण्याची कुंडे',
      en: 'Vajreshwari & Ganeshpuri Hot Springs (Nearby)',
      hi: 'वज्रेश्वरी एवं गणेशपुरी गर्म जल कुंड (निकटवर्ती)'
    },
    category: 'nearby',
    secondaryCategory: 'nature',
    locality: { mr: 'अकलोली–गणेशपुरी, ठाणे जिल्हा', en: 'Akloli–Ganeshpuri, Thane (Outside VVCMC)', hi: 'अकलोली–गणेशपुरी (VVCMC से बाहर)' },
    address: {
      mr: 'अकलोली व गणेशपुरी कुंड परिसर, तानसा नदीकाठी, भिवंडी तालुका ४०१२०४ (VVCMC क्षेत्राबाहेर)',
      en: 'Akloli & Ganeshpuri Thermal Springs, Tansa Valley, Thane 401204 (Outside VVCMC)',
      hi: 'अकलोली एवं गणेशपुरी कुंड, ठाणे 401204 (VVCMC सीमा के बाहर)'
    },
    summary: {
      mr: 'वज्रेश्वरी मंदिराजवळच तानसा नदीखोऱ्यात नैसर्गिक गंधकयुक्त गरम पाण्याची कुंडे (अकलोली व गणेशपुरी) आहेत. वसई–विरारमधून एकदिवसीय धार्मिक-निसर्ग सहलीसाठी लोकप्रिय.',
      en: 'Natural geothermal sulfur hot-water kunds at Akloli and Ganeshpuri in the Tansa river valley near Vajreshwari Temple. Outside VVCMC municipal boundaries.',
      hi: 'वज्रेश्वरी के पास तानसा घाटी में स्थित प्राकृतिक गर्म जल के कुंड।'
    },
    highlights: [
      { mr: 'नैसर्गिक गरम पाण्याची ऐतिहासिक कुंडे', en: 'Natural geothermal springs along the Tansa River', hi: 'प्राकृतिक भू-तापीय गर्म जल कुंड' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते फेब्रुवारी · हिवाळ्यातील सकाळ', en: 'November to February · Cool winter mornings', hi: 'नवंबर से फरवरी' },
    outsideMunicipalLimits: true,
    coordinateStatus: 'verified',
    lat: 19.4922,
    lng: 73.0211,
    keywords: ['hot springs', 'akloli', 'ganeshpuri', 'vajreshwari', 'nearby', 'गरम पाण्याचे कुंड']
  },
  {
    id: 'kelva-beach',
    name: {
      mr: 'केळवा समुद्रकिनारा व किल्ला (पालघर)',
      en: 'Kelva Beach & Fort, Palghar (Nearby)',
      hi: 'केलवा समुद्र तट एवं किला, पालघर (निकटवर्ती)'
    },
    category: 'nearby',
    secondaryCategory: 'beaches',
    locality: { mr: 'केळवा, पालघर तालुका (VVCMC बाहेर)', en: 'Kelva, Palghar District (Outside VVCMC)', hi: 'केलवा, पालघर जिला (VVCMC से बाहर)' },
    address: {
      mr: 'केळवा बीच, पालघर तालुका, पालघर ४०१४०१ (VVCMC क्षेत्राबाहेर)',
      en: 'Kelva Beach, Palghar Taluka, Palghar 401401 (Outside VVCMC)',
      hi: 'केलवा बीच, पालघर 401401 (VVCMC सीमा के बाहर)'
    },
    summary: {
      mr: 'सुरुच्या विस्तीर्ण बागांनी वेढलेला सुमारे ८ किमी लांबीचा शांत समुद्रकिनारा व किनाऱ्यावरील ऐतिहासिक केळवा किल्ला. पालघर जिल्ह्यातील प्रमुख पर्यटन स्थळ.',
      en: 'Sweeping ~8 km casuarina-fringed shoreline in Palghar district accompanied by the small historic Kelva Fort and Shitala Devi temple. Located north of VVCMC limits.',
      hi: 'पालघर जिले में लगभग 8 किमी लंबा सुरू के पेड़ों से घिरा शांत समुद्र तट और ऐतिहासिक केलवा किला।'
    },
    highlights: [
      { mr: 'लांबलचक स्वच्छ वाळूचा किनारा व केळवा किल्ला', en: 'Wide suru-shaded beach paired with Kelva Fort', hi: 'विस्तृत रेतीला तट और केलवा किला' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मे', en: 'October to May', hi: 'अक्टूबर से मई' },
    outsideMunicipalLimits: true,
    coordinateStatus: 'verified',
    lat: 19.6079,
    lng: 72.7318,
    imageSrc: '/images/verified/kelva_beach.jpg',
    imageCredit: 'Pradeep717 · Wikimedia Commons · CC BY-SA 4.0',
    keywords: ['kelva beach', 'kelve', 'palghar', 'nearby', 'beach', 'केळवा']
  },
  {
    id: 'shirgaon-fort',
    name: {
      mr: 'शिरगाव किल्ला, पालघर (नजीकचे स्थळ)',
      en: 'Shirgaon Fort, Palghar (Nearby)',
      hi: 'शिरगांव किला, पालघर (निकटवर्ती)'
    },
    category: 'nearby',
    secondaryCategory: 'heritage',
    locality: { mr: 'शिरगाव, पालघर (VVCMC बाहेर)', en: 'Shirgaon, Palghar (Outside VVCMC)', hi: 'शिरगांव, पालघर (VVCMC से बाहर)' },
    address: {
      mr: 'शिरगाव गाव, साटपाटी–पालघर रोड, पालघर ४०१४०४ (VVCMC क्षेत्राबाहेर)',
      en: 'Shirgaon Village, Satpati–Palghar Road, Palghar 401404 (Outside VVCMC)',
      hi: 'शिरगांव, पालघर 401404 (VVCMC सीमा के बाहर)'
    },
    summary: {
      mr: 'पालघर किनारपट्टीवरील ऐतिहासिक भुईकोट किल्ला. १७३९ च्या वसई मोहिमेदरम्यान मराठ्यांनी जिंकून घेतलेल्या उत्तर कोकणातील प्रमुख किल्ल्यांपैकी एक.',
      en: 'Historic coastal land fort in Palghar captured during the 1739 Maratha North Konkan campaign, situated close to Shirgaon Beach outside VVCMC limits.',
      hi: 'पालघर में स्थित ऐतिहासिक किला, जो 1739 के उत्तर कोंकण मराठा अभियान से जुड़ा है।'
    },
    highlights: [
      { mr: 'उंच तटबंदी व ऐतिहासिक दरवाजे', en: 'High stone ramparts near Shirgaon Beach', hi: 'ऊंची पत्थर की प्राचीर और ऐतिहासिक द्वार' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते मार्च · सकाळ व संध्याकाळ', en: 'November to March · Morning & late afternoon', hi: 'नवंबर से मार्च' },
    outsideMunicipalLimits: true,
    coordinateStatus: 'verified',
    lat: 19.6901,
    lng: 72.7124,
    imageSrc: '/images/verified/shirgaon_fort.jpg',
    imageCredit: 'Dinesh Valke · Wikimedia Commons · CC BY-SA 2.0',
    keywords: ['shirgaon fort', 'palghar', 'maratha', 'nearby', 'fort', 'शिरगाव']
  },
  {
    id: 'shangrila-resort-waterpark',
    name: {
      mr: 'शांग्रीला रिसॉर्ट अँड वॉटरपार्क (नजीकचे स्थळ)',
      en: 'Shangrila Resort & Waterpark (Nearby)',
      hi: 'शांग्रीला रिसॉर्ट एवं वॉटरपार्क (निकटवर्ती)'
    },
    category: 'nearby',
    secondaryCategory: 'entertainment',
    locality: { mr: 'भिवंडी–कल्याण रोड, ठाणे (VVCMC बाहेर)', en: 'Mumbai–Nashik Hwy, Thane (Outside VVCMC)', hi: 'ठाणे जिला (VVCMC से बाहर)' },
    address: {
      mr: 'मुंबई–नाशिक महामार्ग, वडपे, भिवंडी, ठाणे ४२१३०२ (VVCMC क्षेत्राबाहेर)',
      en: 'Mumbai–Nashik Highway, Vadpe, Bhiwandi, Thane 421302 (Outside VVCMC)',
      hi: 'मुंबई–नासिक राजमार्ग, भिवंडी, ठाणे 421302 (VVCMC सीमा के बाहर)'
    },
    summary: {
      mr: 'वसई–विरार व ठाणे परिसरातील कुटुंबांसाठी लोकप्रिय एकदिवसीय रिसॉर्ट व वॉटरपार्क.',
      en: 'Regional resort and waterpark located in neighboring Thane district, frequently visited for day excursions from the wider MMR belt.',
      hi: 'ठाणे जिले में स्थित लोकप्रिय पारिवारिक रिसॉर्ट एवं वॉटरपार्क।'
    },
    highlights: [
      { mr: 'वॉटरपार्क व रिसॉर्ट सुविधा (वेळा आधी तपासाव्यात)', en: 'Waterpark & resort complex outside VVCMC', hi: 'वॉटरपार्क एवं रिसॉर्ट परिसर' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मे', en: 'October to May', hi: 'अक्टूबर से मई' },
    outsideMunicipalLimits: true,
    coordinateStatus: 'verified',
    lat: 19.3274,
    lng: 73.1128,
    keywords: ['shangrila', 'waterpark', 'resort', 'nearby', 'thane', 'शांग्रीला']
  },
  {
    id: 'suraj-water-park',
    name: {
      mr: 'सूरज वॉटर पार्क, घोडबंदर रोड (नजीकचे स्थळ)',
      en: 'Suraj Water Park, Ghodbunder Road (Nearby)',
      hi: 'सूरज वॉटर पार्क, घोडबंदर रोड (निकटवर्ती)'
    },
    category: 'nearby',
    secondaryCategory: 'entertainment',
    locality: { mr: 'वाघबीळ, ठाणे पश्चिम (VVCMC बाहेर)', en: 'Waghbil, Thane West (Outside VVCMC)', hi: 'ठाणे पश्चिम (VVCMC से बाहर)' },
    address: {
      mr: 'घोडबंदर रोड, वाघबीळ नाका, ठाणे पश्चिम ४००६१५ (VVCMC क्षेत्राबाहेर)',
      en: 'Ghodbunder Road, Waghbil Naka, Thane West 400615 (Outside VVCMC)',
      hi: 'घोडबंदर रोड, ठाणे पश्चिम 400615 (VVCMC सीमा के बाहर)'
    },
    summary: {
      mr: 'वसई खाडीपलीकडे घोडबंदर रोडवरील प्रसिद्ध वॉटर पार्क. तिकीट व वेळा अधिकृत स्रोतावरून तपासून घ्याव्यात.',
      en: 'Long-established water theme park located across Vasai Creek on Ghodbunder Road in Thane West (outside VVCMC limits).',
      hi: 'वसई खाड़ी के पार घोडबंदर रोड (ठाणे) पर स्थित प्रसिद्ध वॉटर पार्क।'
    },
    highlights: [
      { mr: 'घोडबंदर रोडवरील प्रमुख वॉटरपार्क', en: 'Regional waterpark across Vasai Creek in Thane', hi: 'ठाणे स्थित प्रमुख वॉटरपार्क' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मे · वेळा आधी तपासाव्यात', en: 'October to May · Verify timings directly', hi: 'अक्टूबर से मई' },
    outsideMunicipalLimits: true,
    coordinateStatus: 'verified',
    lat: 19.2612,
    lng: 72.9718,
    keywords: ['suraj water park', 'ghodbunder', 'thane', 'nearby', 'सूरज वॉटर पार्क']
  },
  {
    id: 'dahanu-bordi-beach',
    name: {
      mr: 'डहाणू–बोर्डी समुद्रकिनारा व चिकू बागा (पालघर)',
      en: 'Dahanu–Bordi Beach & Chikoo Orchards (Nearby)',
      hi: 'दहानू–बोर्डी समुद्र तट (निकटवर्ती)'
    },
    category: 'nearby',
    secondaryCategory: 'beaches',
    locality: { mr: 'डहाणू–बोर्डी, पालघर जिल्हा (VVCMC बाहेर)', en: 'Dahanu–Bordi, Palghar (Outside VVCMC)', hi: 'दहानू–बोर्डी, पालघर (VVCMC से बाहर)' },
    address: {
      mr: 'बोर्डी बीच, डहाणू तालुका, पालघर ४०१७०१ (VVCMC क्षेत्राबाहेर)',
      en: 'Bordi Beach, Dahanu Taluka, Palghar 401701 (Outside VVCMC)',
      hi: 'बोर्डी बीच, दहानू, पालघर 401701 (VVCMC सीमा के बाहर)'
    },
    summary: {
      mr: 'पालघर जिल्ह्यातील प्रसिद्ध शांत समुद्रकिनारा आणि GI-टॅग डहाणू–घोलवड चिकू बागांसाठी ओळखला जाणारा हरित किनारपट्टी भाग.',
      en: 'Tranquil coastal stretch in northern Palghar district renowned for calm tidal beaches and GI-tagged Dahanu–Gholvad chikoo (sapota) orchards.',
      hi: 'पालघर जिले का शांत समुद्र तट और जीआई-टैग दहानू–घोलवड चीकू बागानों का क्षेत्र।'
    },
    highlights: [
      { mr: 'डहाणू–घोलवड चिकू बागा व शांत किनारपट्टी', en: 'GI-tagged chikoo orchards & uncrowded seafront', hi: 'चीकू बागान और शांत समुद्र तट' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते मार्च', en: 'November to March', hi: 'नवंबर से मार्च' },
    outsideMunicipalLimits: true,
    coordinateStatus: 'verified',
    lat: 20.1189,
    lng: 72.7351,
    keywords: ['dahanu', 'bordi', 'beach', 'chikoo', 'palghar', 'nearby', 'बोर्डी']
  },
  {
    id: 'mahalaxmi-temple-dahanu',
    name: {
      mr: 'श्री महालक्ष्मी मंदिर, डहाणू (पालघर)',
      en: 'Shree Mahalaxmi Temple, Dahanu (Nearby)',
      hi: 'श्री महालक्ष्मी मंदिर, दहानू (निकटवर्ती)'
    },
    category: 'nearby',
    secondaryCategory: 'temples',
    locality: { mr: 'विवळवेढे, डहाणू, पालघर (VVCMC बाहेर)', en: 'Vivalvedhe, Dahanu (Outside VVCMC)', hi: 'विवलवेढे, दहानू (VVCMC से बाहर)' },
    address: {
      mr: 'विवळवेढे, मुंबई–अहमदाबाद महामार्ग (NH-48), डहाणू, पालघर ४०१६०६ (VVCMC क्षेत्राबाहेर)',
      en: 'Vivalvedhe, NH-48, Dahanu Taluka, Palghar 401606 (Outside VVCMC)',
      hi: 'विवलवेढे, एनएच-48, दहानू, पालघर 401606 (VVCMC सीमा के बाहर)'
    },
    summary: {
      mr: 'पालघर जिल्ह्यातील अत्यंत जागृत व प्रसिद्ध श्री महालक्ष्मी देवस्थान. महामार्गावरून महाराष्ट्रासह गुजरात राज्यातूनही मोठ्या संख्येने भाविक दर्शनासाठी येतात.',
      en: 'Major regional pilgrimage temple of Goddess Mahalaxmi located beside NH-48 in Dahanu taluka of Palghar district, drawing devotees from across Maharashtra and Gujarat.',
      hi: 'पालघर जिले में एनएच-48 के किनारे स्थित अत्यंत प्रसिद्ध महालक्ष्मी तीर्थस्थल।'
    },
    highlights: [
      { mr: 'पालघर जिल्ह्यातील प्रमुख शक्तिपीठ व वार्षिक चैत्र जत्रा', en: 'Major Palghar pilgrimage shrine with annual Chaitra fair', hi: 'पालघर जिले का प्रमुख शक्तिपीठ' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मार्च · सकाळी', en: 'October to March · Morning darshan', hi: 'अक्टूबर से मार्च' },
    outsideMunicipalLimits: true,
    coordinateStatus: 'verified',
    lat: 20.0085,
    lng: 72.9041,
    keywords: ['mahalaxmi', 'dahanu', 'vivalvedhe', 'palghar', 'temple', 'nearby', 'डहाणू']
  },
  {
    id: 'kaldurg-fort-palghar',
    name: {
      mr: 'काळदुर्ग किल्ला, पालघर (नजीकचे स्थळ)',
      en: 'Kaldurg Hill Fort, Palghar (Nearby)',
      hi: 'कालदुर्ग पहाड़ी किला, पालघर (निकटवर्ती)'
    },
    category: 'nearby',
    secondaryCategory: 'heritage',
    locality: { mr: 'वाघोबा खिंड, पालघर (VVCMC बाहेर)', en: 'Waghoba Khind, Palghar (Outside VVCMC)', hi: 'पालघर (VVCMC से बाहर)' },
    address: {
      mr: 'वाघोबा खिंड मार्ग, पालघर पूर्व ४०१४०४ (VVCMC क्षेत्राबाहेर)',
      en: 'Waghoba Khind Trail, Palghar East 401404 (Outside VVCMC)',
      hi: 'वाघोबा खिंड मार्ग, पालघर पूर्व 401404 (VVCMC सीमा के बाहर)'
    },
    summary: {
      mr: 'पालघर पूर्वेकडील चौकोनी शिखरासाठी प्रसिद्ध गिरीदुर्ग. ट्रेकिंग प्रेमींसाठी सुंदर जंगल वाट व शिखरावरून सूर्या नदी खोरे आणि पालघरचे विहंगम दृश्य.',
      en: 'Distinctive flat-topped rectangular hill fort rising east of Palghar, favored by day-trekkers for forested approaches and sweeping views across the Surya river valley.',
      hi: 'पालघर पूर्व में अपने विशिष्ट आयताकार शिखर के लिए प्रसिद्ध पहाड़ी किला एवं ट्रेकिंग स्थल।'
    },
    highlights: [
      { mr: 'गिर्यारोहणासाठी लोकप्रिय किल्ला व सूर्या खोऱ्याचे दृश्य', en: 'Popular day-trek overlooking Surya river valley', hi: 'ट्रेकिंग स्थल और सूर्या घाटी का विहंगम दृश्य' }
    ],
    bestTimeToVisit: { mr: 'ऑगस्ट ते फेब्रुवारी · सकाळची वेळ', en: 'August to February · Early morning climb', hi: 'अगस्त से फरवरी' },
    outsideMunicipalLimits: true,
    coordinateStatus: 'verified',
    lat: 19.6764,
    lng: 72.8112,
    keywords: ['kaldurg', 'fort', 'palghar', 'trek', 'nearby', 'काळदुर्ग']
  },

  // =========================================================================
  // ADDITIONAL VERIFIED VASAI–VIRAR HERITAGE, CULTURAL & COASTAL GEMS (to complete 47)
  // =========================================================================
  {
    id: 'nirmal-tirth-vasai',
    name: {
      mr: 'श्री निर्मळ तीर्थ व जगद्गुरू शंकराचार्य समाधी, वसई',
      en: 'Nirmal Tirth & Adi Shankaracharya Heritage Shrine, Vasai',
      hi: 'श्री निर्मल तीर्थ, वसई पश्चिम'
    },
    category: 'temples',
    locality: { mr: 'निर्मळ गाव, वसई पश्चिम', en: 'Nirmal Gaon, Vasai West', hi: 'निर्मल गांव, वसई पश्चिम' },
    address: {
      mr: 'निर्मळ गाव, नालासोपारा–वसई पश्चिम, पालघर ४०१३०४',
      en: 'Nirmal Gaon, Vasai West, Palghar 401304',
      hi: 'निर्मल गांव, वसई पश्चिम, पालघर 401304'
    },
    summary: {
      mr: 'वसईतील अत्यंत प्राचीन तीर्थक्षेत्र निर्मळ. दरवर्षी कार्तिक एकादशीला येथे भव्य ऐतिहासिक निर्मळ यात्रा भरते.',
      en: 'Ancient sacred village of Nirmal in Vasai West, celebrated for its historic lakeside shrines and the traditional annual Kartik Ekadashi Nirmal Yatra.',
      hi: 'वसई पश्चिम का प्राचीन तीर्थस्थल निर्मल, जहाँ प्रतिवर्ष कार्तिक एकादशी पर ऐतिहासिक मेला लगता है।'
    },
    highlights: [
      { mr: 'पारंपरिक निर्मळ यात्रा व प्राचीन तलाव परिसर', en: 'Historic Kartik Ekadashi pilgrimage & sacred lake', hi: 'ऐतिहासिक निर्मल यात्रा और पावन सरोवर' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते मार्च · कार्तिक एकादशी', en: 'November to March · Kartik Ekadashi', hi: 'नवंबर से मार्च' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3991,
    lng: 72.7798,
    keywords: ['nirmal', 'tirth', 'vasai west', 'yatra', 'temple', 'निर्मळ']
  },
  {
    id: 'vajreshwari-maratha-cannon-vasai',
    name: {
      mr: 'नागेश महादेव मंदिर, वसई किल्ला',
      en: 'Nagesh Mahadev Temple, Vasai Fort',
      hi: 'नागेश महादेव मंदिर, वसई किला'
    },
    category: 'temples',
    secondaryCategory: 'heritage',
    locality: { mr: 'वसई किल्ला, वसई पश्चिम', en: 'Vasai Fort, Vasai West', hi: 'वसई किला, वसई पश्चिम' },
    address: {
      mr: 'वसई किल्ला परिसर, वसई पश्चिम, पालघर ४०१२०१',
      en: 'Vasai Fort Complex, Vasai West, Palghar 401201',
      hi: 'वसई किला परिसर, वसई पश्चिम 401201'
    },
    summary: {
      mr: 'वसई किल्ल्याच्या आत स्थित ऐतिहासिक नागेश महादेव मंदिर — चिमाजीअप्पांच्या विजयानंतर येथे मराठा परंपरेतील पूजा सुरू झाली.',
      en: 'Historic Shiva temple inside the Vasai Fort precinct associated with the post-1739 Maratha era of Vasai.',
      hi: 'वसई किले के भीतर स्थित ऐतिहासिक नागेश महादेव मंदिर।'
    },
    highlights: [
      { mr: 'वसई किल्ल्यातील मराठाकालीन मंदिर', en: 'Maratha-era temple inside the fort walls', hi: 'किले के भीतर मराठाकालीन मंदिर' }
    ],
    bestTimeToVisit: { mr: 'वर्षभर सकाळची वेळ', en: 'Year-round mornings', hi: 'वर्ष भर प्रातःकाल' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3309,
    lng: 72.8159,
    keywords: ['nagesh mahadev', 'vasai fort', 'temple', 'maratha', 'नागेश']
  },
  {
    id: 'holy-cross-church-nirmal',
    name: {
      mr: 'होली क्रॉस चर्च, निर्मळ (वसई)',
      en: 'Holy Cross Church, Nirmal (Vasai)',
      hi: 'होली क्रॉस चर्च, निर्मल (वसई)'
    },
    category: 'temples',
    secondaryCategory: 'heritage',
    locality: { mr: 'निर्मळ, वसई पश्चिम', en: 'Nirmal, Vasai West', hi: 'निर्मल, वसई पश्चिम' },
    address: {
      mr: 'निर्मळ, वसई पश्चिम, पालघर ४०१३०४',
      en: 'Nirmal, Vasai West, Palghar 401304',
      hi: 'निर्मल, वसई पश्चिम 401304'
    },
    summary: {
      mr: 'वसईतील जुन्या व सुंदर चर्च वास्तूंपैकी एक असलेले निर्मळ येथील होली क्रॉस चर्च.',
      en: 'Historic parish church in Nirmal known for its classic Vasai ecclesiastical architecture and serene courtyard.',
      hi: 'वसई पश्चिम के निर्मल में स्थित ऐतिहासिक होली क्रॉस चर्च।'
    },
    highlights: [
      { mr: 'निर्मळ गावातील ऐतिहासिक चर्च वास्तू', en: 'Historic Vasai coastal parish church', hi: 'निर्मल गांव की ऐतिहासिक चर्च वास्तुकला' }
    ],
    bestTimeToVisit: { mr: 'सकाळी व संध्याकाळी', en: 'Mornings & evenings', hi: 'सुबह और शाम' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3976,
    lng: 72.7824,
    keywords: ['holy cross', 'nirmal', 'church', 'vasai', 'होली क्रॉस']
  },
  {
    id: 'st-michaels-church-manickpur',
    name: {
      mr: 'सेंट मायकेल चर्च, माणिकपूर (वसई)',
      en: 'St. Michael’s Church, Manickpur (Vasai)',
      hi: 'सेंट माइकल चर्च, माणिकपुर (वसई)'
    },
    category: 'temples',
    secondaryCategory: 'heritage',
    locality: { mr: 'माणिकपूर, वसई पश्चिम', en: 'Manickpur, Vasai West', hi: 'माणिकपुर, वसई पश्चिम' },
    address: {
      mr: 'माणिकपूर, वसई रोड पश्चिम, पालघर ४०१२०२',
      en: 'Manickpur, Vasai Road West, Palghar 401202',
      hi: 'माणिकपुर, वसई रोड पश्चिम 401202'
    },
    summary: {
      mr: 'वसई रोड रेल्वे स्थानकाजवळील माणिकपूर परिसरातील सुप्रसिद्ध ऐतिहासिक सेंट मायकेल चर्च.',
      en: 'Prominent parish church near Vasai Road West station, part of the long-standing social and heritage fabric of Manickpur.',
      hi: 'वसई रोड पश्चिम के माणिकपुर में स्थित प्रसिद्ध ऐतिहासिक चर्च।'
    },
    highlights: [
      { mr: 'वसई रोड पश्चिमेतील मध्यवर्ती वारसा चर्च', en: 'Accessible heritage church in Manickpur', hi: 'माणिकपुर का प्रमुख चर्च' }
    ],
    bestTimeToVisit: { mr: 'वर्षभर सकाळची वेळ', en: 'Year-round mornings', hi: 'वर्ष भर प्रातःकाल' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3797,
    lng: 72.8266,
    keywords: ['st michael', 'manickpur', 'church', 'vasai road', 'माणिकपूर']
  },
  {
    id: 'remedios-church-vasai',
    name: {
      mr: 'अवर लेडी ऑफ रेमेडीज चर्च, रेमेडी (वसई)',
      en: 'Our Lady of Remedies Church, Remedy (Vasai)',
      hi: 'अवर लेडी ऑफ रेमेडीज चर्च, वसई'
    },
    category: 'temples',
    secondaryCategory: 'heritage',
    locality: { mr: 'रेमेडी, वसई पश्चिम', en: 'Remedy, Vasai West', hi: 'रेमेडी, वसई पश्चिम' },
    address: {
      mr: 'रेमेडी गाव, वसई पश्चिम, पालघर ४०१२०१',
      en: 'Remedy Village, Vasai West, Palghar 401201',
      hi: 'रेमेडी गांव, वसई पश्चिम 401201'
    },
    summary: {
      mr: 'वसई पश्चिमेतील शतकानुशतके जुन्या चर्च परंपरेतील रेमेडी चर्च — पारंपरिक स्थापत्य व शांत हरित परिसरासाठी ओळखले जाते.',
      en: 'Historic centuries-old parish church in Remedy village of Vasai West surrounded by traditional gardens and coastal village lanes.',
      hi: 'वसई पश्चिम के रेमेडी गांव में स्थित सदियों पुराना ऐतिहासिक चर्च।'
    },
    highlights: [
      { mr: 'वसईतील प्राचीन चर्च स्थापत्यकला', en: 'Century-old masonry architecture & heritage parish', hi: 'प्राचीन चर्च वास्तुकला' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते मार्च', en: 'November to March', hi: 'नवंबर से मार्च' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3585,
    lng: 72.8012,
    keywords: ['remedy', 'remedios', 'church', 'vasai west', 'रेमेडी']
  },
  {
    id: 'benapatti-beach-vasai',
    name: {
      mr: 'बेनापट्टी किनारा, वसई पश्चिम',
      en: 'Benapatti Coastal Stretch, Vasai West',
      hi: 'बेनापट्टी तटीय क्षेत्र, वसई पश्चिम'
    },
    category: 'beaches',
    locality: { mr: 'भुईगाव–गिरिज, वसई पश्चिम', en: 'Giriz–Bhuigaon, Vasai West', hi: 'वसई पश्चिम' },
    address: {
      mr: 'बेनापट्टी किनारपट्टी मार्ग, वसई पश्चिम, पालघर ४०१२०१',
      en: 'Benapatti Coastal Lane, Vasai West, Palghar 401201',
      hi: 'बेनापट्टी तटीय मार्ग, वसई पश्चिम 401201'
    },
    summary: {
      mr: 'वसई पश्चिमेतील शांत व कमी परिचित समुद्रकिनारी पट्टा. हिरव्या केळी-नारळाच्या बागांच्या पलीकडे पसरलेली स्वच्छ वाळू.',
      en: 'Quiet coastal stretch along Vasai West’s orchard belt offering peaceful sea breezes away from weekend crowds.',
      hi: 'वसई पश्चिम के केले व नारियल बागानों के पास स्थित शांत समुद्र तट।'
    },
    highlights: [
      { mr: 'शांत व गर्दीरहित कोकण किनारपट्टी', en: 'Low-crowd serene coastal walk', hi: 'कम भीड़ वाला शांत तट' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मार्च · सूर्यास्त', en: 'October to March · Sunset', hi: 'अक्टूबर से मार्च' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3898,
    lng: 72.7641,
    keywords: ['benapatti', 'beach', 'vasai west', 'orchards', 'बेनापट्टी']
  },
  {
    id: 'arnala-lighthouse-point',
    name: {
      mr: 'अर्नाळा बंदर व दीपगृह परिसर',
      en: 'Arnala Bunder & Coastal Lighthouse Point',
      hi: 'अर्नाला बंदरगाह एवं लाइटहाउस क्षेत्र'
    },
    category: 'heritage',
    locality: { mr: 'अर्नाळा बंदर, विरार पश्चिम', en: 'Arnala Bunder, Virar West', hi: 'अर्नाला बंदर, विरार पश्चिम' },
    address: {
      mr: 'अर्नाळा मच्छीमार बंदर व जेटी, विरार पश्चिम, पालघर ४०१३०२',
      en: 'Arnala Fishing Jetty & Bunder Point, Virar West 401302',
      hi: 'अर्नाला फिशिंग जेटी, विरार पश्चिम 401302'
    },
    summary: {
      mr: 'अर्नाळा जलदुर्ग किल्ल्याकडे जाणाऱ्या बोटींचे ऐतिहासिक बंदर व पारंपरिक कोळी मच्छीमार संस्कृतीचे जीवंत केंद्र.',
      en: 'Historic coastal embarkation point for boats to Arnala Sea Fort and an authentic hub of North Konkan Koli maritime traditions.',
      hi: 'अर्नाला जलदुर्ग जाने वाली नौकाओं का प्रमुख बंदरगाह और पारंपरिक कोली मत्स्य संस्कृति का केंद्र।'
    },
    highlights: [
      { mr: 'अर्नाळा किल्ला फेरी प्रारंभ स्थळ व मच्छीमार बंदर', en: 'Boat embarkation point for Arnala Island Fort', hi: 'अर्नाला किला नौका प्रस्थान बिंदु' }
    ],
    bestTimeToVisit: { mr: 'सकाळी व संध्याकाळी · भरती वेळा तपासाव्यात', en: 'Mornings & sunset · Check tide timings', hi: 'सुबह और शाम' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4614,
    lng: 72.7392,
    keywords: ['arnala bunder', 'jetty', 'ferry', 'koli', 'virar west', 'अर्नाळा बंदर']
  },
  {
    id: 'kamandurg-fort-trail',
    name: {
      mr: 'कामणदुर्ग किल्ला पायवाट (वसई पूर्व)',
      en: 'Kamandurg Hill Fort Trail, Vasai East',
      hi: 'कामनदुर्ग पहाड़ी किला मार्ग, वसई पूर्व'
    },
    category: 'nature',
    secondaryCategory: 'heritage',
    locality: { mr: 'कामण–देवकुंडी, वसई पूर्व', en: 'Kaman–Devkundi, Vasai East', hi: 'कामन, वसई पूर्व' },
    address: {
      mr: 'कामण–बेलकुंडी पायथा, वसई पूर्व, पालघर ४०१२०८',
      en: 'Kaman–Belkundi Base, Vasai East, Palghar 401208',
      hi: 'कामन–बेलकुंडी तलहटी, वसई पूर्व 401208'
    },
    summary: {
      mr: 'वसई–भिवंडी परिसरातील सर्वात उंच ऐतिहासिक टेहळणी किल्ल्यांपैकी एक (कामणदुर्ग). अनुभवी गिर्यारोहकांसाठी आव्हानात्मक वनवाट व विस्तीर्ण दरीचे दृश्य.',
      en: 'High historic watchtower peak rising above Kaman in Vasai East. Suited for experienced trekkers with a local guide during cool post-monsoon and winter months.',
      hi: 'वसई पूर्व के कामन क्षेत्र के ऊपर स्थित ऊंचा ऐतिहासिक गिरीदुर्ग, अनुभवी ट्रेकर्स के लिए उपयुक्त।'
    },
    highlights: [
      { mr: 'अनुभवी गिर्यारोहकांसाठी ऐतिहासिक गिरीदुर्ग ट्रेक', en: 'Challenging hill-fort ascent for experienced trekkers', hi: 'अनुभवी ट्रेकर्स के लिए पहाड़ी किला ट्रेक' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते फेब्रुवारी · स्थानिक वाटाड्यासोबत जावे', en: 'November to February · Go with local guide', hi: 'नवंबर से फरवरी' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3795,
    lng: 72.9362,
    keywords: ['kamandurg', 'fort', 'trek', 'kaman', 'vasai east', 'कामणदुर्ग']
  },
  {
    id: 'chinchoti-birding-greenbelt',
    name: {
      mr: 'कामण–नायगाव हरित पक्षीनिरीक्षण पट्टा',
      en: 'Kaman–Naigaon Green Wetland Belt',
      hi: 'कामन–नायगांव हरित पक्षी अवलोकन क्षेत्र'
    },
    category: 'nature',
    locality: { mr: 'नायगाव पूर्व–कामण', en: 'Naigaon East–Kaman', hi: 'नायगांव पूर्व–कामन' },
    address: {
      mr: 'नायगाव–कामण खाडी व मिठागरे परिसर, पालघर ४०१२०८',
      en: 'Naigaon–Kaman Creek & Saltpan Belt, Palghar 401208',
      hi: 'नायगांव–कामन खाड़ी क्षेत्र, पालघर 401208'
    },
    summary: {
      mr: 'नायगाव पूर्व व कामण दरम्यानचा शांत खाडी व मिठागरांचा परिसर — हिवाळ्यात बगळे, खंड्या व स्थलांतरित पक्षी पाहण्यासाठी निसर्गप्रेमी येथे येतात.',
      en: 'Open tidal creek and saltpan corridor along Naigaon East–Kaman attracting winter waders, kingfishers, and coastal wetland birdlife.',
      hi: 'नायगांव पूर्व और कामन के बीच स्थित खाड़ी एवं आर्द्रभूमि क्षेत्र, शीतकालीन पक्षी अवलोकन के लिए उपयुक्त।'
    },
    highlights: [
      { mr: 'हिवाळी पक्षीनिरीक्षण व शांत निसर्ग छायाचित्रण', en: 'Seasonal wetland birding & sunrise vistas', hi: 'शीतकालीन पक्षी अवलोकन स्थल' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते फेब्रुवारी · सकाळी ६ ते ९', en: 'November to February · 6 AM – 9 AM', hi: 'नवंबर से फरवरी' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3578,
    lng: 72.8806,
    keywords: ['naigaon', 'wetland', 'birds', 'saltpan', 'nature', 'पक्षीनिरीक्षण']
  },
  {
    id: 'pelhar-monsoon-streams',
    name: {
      mr: 'पेल्हार डोंगरी पावसाळी झरे (वसई पूर्व)',
      en: 'Pelhar Foothill Seasonal Cascades, Vasai East',
      hi: 'पेल्हार पहाड़ी मौसमी झरने, वसई पूर्व'
    },
    category: 'waterfalls',
    locality: { mr: 'पेल्हार डोंगर पायथा, वसई पूर्व', en: 'Pelhar Foothills, Vasai East', hi: 'पेल्हार, वसई पूर्व' },
    address: {
      mr: 'पेल्हार डोंगर पायथा, वसई पूर्व, पालघर ४०१२०८',
      en: 'Pelhar Foothills, Vasai East, Palghar 401208',
      hi: 'पेल्हार तलहटी, वसई पूर्व 401208'
    },
    summary: {
      mr: 'पावसाळ्यात पेल्हार धरणामागील डोंगरावरून वाहणारे नैसर्गिक ओढे व लहान धबधबे. जलाशय व वनक्षेत्रातील सुरक्षा नियमांचे पालन करूनच दर्शन घ्यावे.',
      en: 'Seasonal monsoon hill streams descending behind the Pelhar Dam foothills between July and September. Strictly a monsoon-season viewpoint.',
      hi: 'मानसून में पेल्हार बांध के पीछे की पहाड़ियों से बहने वाले प्राकृतिक झरने।'
    },
    highlights: [
      { mr: 'पावसाळी हिरवाई व डोंगरी झरे', en: 'Lush monsoon hillside vistas near Pelhar', hi: 'मानसूनी हरियाली और पहाड़ी झरने' }
    ],
    bestTimeToVisit: { mr: 'जुलै ते सप्टेंबर · सुरक्षित हवामानात', en: 'July to September · Safe weather days', hi: 'जुलाई से सितंबर' },
    visitorAdvisory: {
      mr: 'पावसाळी निसरड्या खडकांपासून व धरणाच्या खोल पाण्यापासून दूर राहावे.',
      en: 'Avoid slippery slopes and deep dam waters during heavy rains.',
      hi: 'फिसलन भरी चट्टानों और गहरे पानी से दूर रहें।'
    },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4441,
    lng: 72.8842,
    keywords: ['pelhar', 'waterfall', 'streams', 'monsoon', 'vasai east', 'पेल्हार धबधबा']
  },
  {
    id: 'chinchoti-eco-trail-viewpoint',
    name: {
      mr: 'वसई पूर्व–वाघोबा निसर्ग टेकडी मार्ग',
      en: 'Sativali–Kaman Sahyadri Viewpoint',
      hi: 'सातीवली–कामन सह्याद्रि दृश्य बिंदु'
    },
    category: 'nature',
    locality: { mr: 'सातीवली–कामण, वसई पूर्व', en: 'Sativali–Kaman, Vasai East', hi: 'सातीवली–कामन, वसई पूर्व' },
    address: {
      mr: 'तुंगारेश्वर पायथा रस्ता, सातीवली, वसई पूर्व ४०१२०८',
      en: 'Tungareshwar Foothill Road, Sativali, Vasai East 401208',
      hi: 'तुंगारेश्वर तलहटी मार्ग, सातीवली, वसई पूर्व 401208'
    },
    summary: {
      mr: 'वसई पूर्वेकडील सह्याद्रीच्या उपरांगांचे दर्शन घडवणारा हिरवागार निसर्ग मार्ग. सकाळच्या सायकलिंग व निसर्ग छायाचित्रणासाठी लोकप्रिय.',
      en: 'Green foothill road beneath the Tungareshwar escarpment frequented by morning cyclists and nature photographers.',
      hi: 'वसई पूर्व में तुंगारेश्वर पहाड़ियों के नीचे स्थित हरा-भरा साइकिलिंग व प्रकृति मार्ग।'
    },
    highlights: [
      { mr: 'सकाळची सायकलिंग व निसर्ग दर्शन', en: 'Morning cycling corridor beneath forested hills', hi: 'सुबह की साइकिलिंग और प्रकृति दर्शन' }
    ],
    bestTimeToVisit: { mr: 'ऑगस्ट ते फेब्रुवारी · सकाळी', en: 'August to February · Mornings', hi: 'अगस्त से फरवरी' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3945,
    lng: 72.8831,
    keywords: ['sativali', 'cycling', 'hills', 'nature', 'vasai east', 'सातीवली']
  },
  {
    id: 'mahim-fort-palghar',
    name: {
      mr: 'माहीम किल्ला व किनारा, पालघर (नजीकचे स्थळ)',
      en: 'Mahim Fort & Beach, Palghar (Nearby)',
      hi: 'माहीम किला एवं तट, पालघर (निकटवर्ती)'
    },
    category: 'nearby',
    secondaryCategory: 'heritage',
    locality: { mr: 'माहीम, पालघर तालुका (VVCMC बाहेर)', en: 'Mahim, Palghar (Outside VVCMC)', hi: 'माहीम, पालघर (VVCMC से बाहर)' },
    address: {
      mr: 'माहीम गाव, केळवा–पालघर किनारपट्टी, पालघर ४०१४०२ (VVCMC क्षेत्राबाहेर)',
      en: 'Mahim Village, Palghar Coast, Palghar 401402 (Outside VVCMC)',
      hi: 'माहीम गांव, पालघर 401402 (VVCMC सीमा के बाहर)'
    },
    summary: {
      mr: 'केळवा किनाऱ्याच्या उत्तरेस पालघर तालुक्यातील ऐतिहासिक माहीम किल्ला व शांत समुद्रकिनारा. केळवा–शिरगाव वारसा सहलीचा अविभाज्य भाग.',
      en: 'Coastal village fort and tranquil shore just north of Kelva in Palghar district, often combined with Kelva and Shirgaon heritage tours.',
      hi: 'केलवा के उत्तर में पालघर जिले का ऐतिहासिक माहीम किला और शांत समुद्र तट।'
    },
    highlights: [
      { mr: 'उत्तर कोकणातील सागरी किल्ला साखळीचा भाग', en: 'Part of North Konkan’s coastal fortification chain', hi: 'उत्तर कोंकण तटीय किलों की शृंखला का भाग' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते मार्च', en: 'November to March', hi: 'नवंबर से मार्च' },
    outsideMunicipalLimits: true,
    coordinateStatus: 'verified',
    lat: 19.6542,
    lng: 72.7191,
    keywords: ['mahim fort', 'palghar', 'nearby', 'coast', 'fort', 'माहीम किल्ला']
  },
  {
    id: 'chinchoti-nature-park-vasai',
    name: {
      mr: 'वसई–विरार सागरी सनसेट पॉइंट, भुईगाव–कळंब',
      en: 'Kalamb–Bhuigaon Coastal Sunset Point',
      hi: 'कलंब–भुईगांव तटीय सूर्यास्त बिंदु'
    },
    category: 'beaches',
    locality: { mr: 'कळंब–भुईगाव मार्ग, वसई–नालासोपारा पश्चिम', en: 'Kalamb–Bhuigaon Coast', hi: 'कलंब–भुईगांव तट' },
    address: {
      mr: 'कळंब–भुईगाव किनारपट्टी मार्ग, पालघर ४०१३०४',
      en: 'Kalamb–Bhuigaon Coastal Road, Palghar 401304',
      hi: 'कलंब–भुईगांव तटीय मार्ग, पालघर 401304'
    },
    summary: {
      mr: 'कळंब आणि भुईगाव समुद्रकिनाऱ्यांना जोडणारा निसर्गरम्य किनारी रस्ता, जेथून अरबी समुद्रावरील विस्तीर्ण सूर्यास्ताचे शांत दर्शन घडते.',
      en: 'Scenic coastal stretch connecting Kalamb and Bhuigaon beaches with uninterrupted Arabian Sea sunset horizons.',
      hi: 'कलंब और भुईगांव तटों को जोड़ने वाला सुंदर तटीय मार्ग, जहाँ से अबाधित सूर्यास्त दिखता है।'
    },
    highlights: [
      { mr: 'सूर्यास्त दर्शन व शांत किनारपट्टी प्रवास', en: 'Uninterrupted sunset horizon & breezy coastal drive', hi: 'शांत तटीय सूर्यास्त दृश्य' }
    ],
    bestTimeToVisit: { mr: 'ऑक्टोबर ते मे · संध्याकाळी ५ ते ६:४५', en: 'October to May · 5 PM – 6:45 PM', hi: 'अक्टूबर से मई · शाम' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3982,
    lng: 72.7621,
    keywords: ['sunset point', 'kalamb', 'bhuigaon', 'beach', 'coast', 'सूर्यास्त']
  },
  {
    id: 'virar-agashi-orchards-walk',
    name: {
      mr: 'आगाशी–बोलिंज पारंपरिक केळी व पानमळे परिसर',
      en: 'Agashi–Bolinj Traditional Orchard Belt',
      hi: 'आगाशी–बोलिंज पारंपरिक बागान क्षेत्र'
    },
    category: 'nature',
    locality: { mr: 'आगाशी–बोलिंज, विरार पश्चिम', en: 'Agashi–Bolinj, Virar West', hi: 'आगाशी–बोलिंज, विरार पश्चिम' },
    address: {
      mr: 'आगाशी–बोलिंज ग्रामीण मार्ग, विरार पश्चिम, पालघर ४०१३०१',
      en: 'Agashi–Bolinj Village Lanes, Virar West, Palghar 401301',
      hi: 'आगाशी–बोलिंज ग्रामीण मार्ग, विरार पश्चिम 401301'
    },
    summary: {
      mr: 'वसई–विरारच्या प्रसिद्ध सुकेळी (वेलची केळी), पानमळे आणि नारळ-सुपारीच्या वाड्यांचे जिवंत सांस्कृतिक दर्शन घडवणारा हरित पट्टा.',
      en: 'Living agrarian heritage belt of Virar West famed for Vasai–Agashi banana groves, traditional sukelis, betel-leaf gardens, and shaded village lanes.',
      hi: 'विरार पश्चिम का पारंपरिक कृषि बागान क्षेत्र, जो केले, पान और नारियल के बागों के लिए प्रसिद्ध है।'
    },
    highlights: [
      { mr: 'वसई–आगाशीच्या पारंपरिक सुकेळी व बागायती संस्कृतीची ओळख', en: 'Traditional Vasai–Agashi orchard & agricultural heritage', hi: 'पारंपरिक बागवानी संस्कृति' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते मार्च · सकाळची वेळ', en: 'November to March · Morning visits', hi: 'नवंबर से मार्च' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4552,
    lng: 72.7852,
    keywords: ['agashi', 'bolinj', 'orchards', 'banana', 'sukeli', 'virar west', 'बागायती']
  },
  {
    id: 'vasai-west-civic-promenade',
    name: {
      mr: 'सुरुची–वसई गाव सांस्कृतिक सायकलिंग मार्ग',
      en: 'Vasai Gaon–Suruchi Heritage Cycling Trail',
      hi: 'वसई गांव–सुरुची विरासत साइकिलिंग मार्ग'
    },
    category: 'entertainment',
    locality: { mr: 'वसई गाव ते सुरुची, वसई पश्चिम', en: 'Vasai Gaon to Suruchi, Vasai West', hi: 'वसई पश्चिम' },
    address: {
      mr: 'पापडी–सुरुची–वसई किल्ला रस्ता, वसई पश्चिम ४०१२०१',
      en: 'Papdy–Suruchi–Vasai Fort Corridor, Vasai West 401201',
      hi: 'पापड़ी–सुरुची–वसई किला मार्ग, वसई पश्चिम 401201'
    },
    summary: {
      mr: 'वसई गावातील जुनी चर्च, हिरव्या वाड्या, सुरुची किनारा आणि वसई किल्ला यांना जोडणारा अत्यंत लोकप्रिय सकाळचा सायकलिंग व हेरिटेज वॉक मार्ग.',
      en: 'Beloved weekend morning cycling and heritage-walk circuit linking Vasai Gaon’s historic churches, shaded orchard lanes, Suruchi Beach, and Vasai Fort.',
      hi: 'वसई गांव के चर्च, बागानों, सुरुची तट और वसई किले को जोड़ने वाला लोकप्रिय सुबह का साइकिलिंग और हेरिटेज वॉक मार्ग।'
    },
    highlights: [
      { mr: 'सकाळच्या हेरिटेज वॉक व सायकलिंगसाठी सर्वोत्तम', en: 'Shaded heritage-walk & weekend cycling loop', hi: 'हेरिटेज वॉक और साइकिलिंग के लिए आदर्श' }
    ],
    bestTimeToVisit: { mr: 'नोव्हेंबर ते फेब्रुवारी · सकाळी ६ ते ९', en: 'November to February · 6 AM – 9 AM', hi: 'नवंबर से फरवरी · सुबह' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.3522,
    lng: 72.7998,
    keywords: ['cycling', 'heritage walk', 'vasai gaon', 'suruchi', 'recreation', 'सायकलिंग']
  },
  {
    id: 'virar-global-city-recreation',
    name: {
      mr: 'ग्लोबल सिटी–विरार पश्चिम नागरी उद्यान व सरोवर परिसर',
      en: 'Virar West Global City Avenue & Civic Square',
      hi: 'ग्लोबल सिटी विरार पश्चिम नागरिक परिसर'
    },
    category: 'entertainment',
    locality: { mr: 'ग्लोबल सिटी, विरार पश्चिम', en: 'Global City, Virar West', hi: 'ग्लोबल सिटी, विरार पश्चिम' },
    address: {
      mr: 'ग्लोबल सिटी एवेन्यू, विरार पश्चिम, पालघर ४०१३०३',
      en: 'Global City Avenue, Virar West, Palghar 401303',
      hi: 'ग्लोबल सिटी, विरार पश्चिम 401303'
    },
    summary: {
      mr: 'विरार पश्चिमेतील आधुनिक नियोजित नागरी परिसर, रुंद पदपथ, संध्याकाळच्या कौटुंबिक फेरफटक्यासाठी व कॅफे संस्कृतीसाठी ओळखला जाणारा भाग.',
      en: 'Planned residential-leisure avenue in Virar West popular for evening family walks, open plazas, and local dining.',
      hi: 'विरार पश्चिम का सुव्यवस्थित आधुनिक नागरिक क्षेत्र, शाम की पारिवारिक सैर के लिए लोकप्रिय।'
    },
    highlights: [
      { mr: 'रुंद पदपथ व संध्याकाळचा कौटुंबिक परिसर', en: 'Wide avenues & evening community promenade', hi: 'चौड़े पैदल मार्ग और पारिवारिक परिसर' }
    ],
    bestTimeToVisit: { mr: 'संध्याकाळी ५ ते ९ · वर्षभर', en: '5 PM – 9 PM · Year-round', hi: 'शाम 5 से 9 · वर्ष भर' },
    outsideMunicipalLimits: false,
    coordinateStatus: 'verified',
    lat: 19.4651,
    lng: 72.8035,
    keywords: ['global city', 'virar west', 'promenade', 'leisure', 'ग्लोबल सिटी']
  }
];

// =========================================================================
// PURE, UNIT-TESTABLE TOURISM EXPLORER HELPERS
// =========================================================================

export interface DestinationFilterOptions {
  category?: DestinationCategory | 'all' | 'saved';
  query?: string;
  onlyVerified?: boolean;
  savedIds?: Set<string> | string[];
}

export function filterDestinations(
  destinations: TourismDestination[],
  options: DestinationFilterOptions
): TourismDestination[] {
  const { category = 'all', query = '', onlyVerified = false, savedIds } = options;
  const savedSet = savedIds ? new Set(savedIds) : null;
  const normalizedQuery = query.trim().toLowerCase();

  return destinations.filter((dest) => {
    if (onlyVerified && dest.coordinateStatus !== 'verified') return false;

    if (category === 'saved') {
      if (!savedSet || !savedSet.has(dest.id)) return false;
    } else if (category !== 'all') {
      const matchesPrimary = dest.category === category;
      const matchesSecondary = dest.secondaryCategory === category;
      if (!matchesPrimary && !matchesSecondary) return false;
    }

    if (!normalizedQuery) return true;

    const haystack = [
      dest.name.mr,
      dest.name.en,
      dest.name.hi,
      dest.locality.mr,
      dest.locality.en,
      dest.locality.hi,
      dest.address.mr,
      dest.address.en,
      dest.address.hi,
      dest.summary.mr,
      dest.summary.en,
      dest.summary.hi,
      dest.category,
      dest.secondaryCategory || '',
      ...dest.keywords
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

/**
 * Great-circle Haversine distance in kilometers (rounded to 1 decimal place).
 * Never invents driving time — purely geometric distance between verified coordinates.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export interface NearbyDestinationResult {
  destination: TourismDestination;
  distanceKm: number;
}

export function getNearbyDestinations(
  target: TourismDestination,
  allDestinations: TourismDestination[],
  limit = 4
): NearbyDestinationResult[] {
  if (
    target.coordinateStatus !== 'verified' ||
    typeof target.lat !== 'number' ||
    typeof target.lng !== 'number'
  ) {
    return [];
  }

  return allDestinations
    .filter(
      (d) =>
        d.id !== target.id &&
        d.coordinateStatus === 'verified' &&
        typeof d.lat === 'number' &&
        typeof d.lng === 'number'
    )
    .map((d) => ({
      destination: d,
      distanceKm: haversineDistanceKm(target.lat!, target.lng!, d.lat!, d.lng!)
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export function getDirectionsUrl(dest: TourismDestination, lang: Lang = 'en'): string {
  if (
    dest.coordinateStatus === 'verified' &&
    typeof dest.lat === 'number' &&
    typeof dest.lng === 'number'
  ) {
    return `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}`;
  }
  const q = encodeURIComponent(`${dest.name[lang]}, ${dest.locality.en}, Palghar, Maharashtra`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function getCategoryColor(category: DestinationCategory): string {
  const found = DESTINATION_CATEGORIES.find((c) => c.id === category);
  return found ? found.colorHex : '#073997';
}
