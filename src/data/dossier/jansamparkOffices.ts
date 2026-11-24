import { JansamparkOfficeRecord, LocalizedText, OfficeZone } from './types';

export const OFFICE_ZONES: { id: OfficeZone | 'all'; label: LocalizedText }[] = [
  { id: 'all', label: { mr: 'सर्व विभाग', en: 'All Zones', hi: 'सभी क्षेत्र' } },
  { id: 'Virar West', label: { mr: 'विरार पश्चिम', en: 'Virar West', hi: 'विरार पश्चिम' } },
  { id: 'Virar East', label: { mr: 'विरार पूर्व', en: 'Virar East', hi: 'विरार पूर्व' } },
  { id: 'Nalasopara West', label: { mr: 'नालासोपारा पश्चिम', en: 'Nalasopara West', hi: 'नालासोपारा पश्चिम' } },
  { id: 'Nalasopara East', label: { mr: 'नालासोपारा पूर्व', en: 'Nalasopara East', hi: 'नालासोपारा पूर्व' } },
  { id: 'Vasai West', label: { mr: 'वसई पश्चिम', en: 'Vasai West', hi: 'वसई पश्चिम' } },
  { id: 'Vasai East', label: { mr: 'वसई पूर्व', en: 'Vasai East', hi: 'वसई पूर्व' } },
  { id: 'Naigaon', label: { mr: 'नायगाव', en: 'Naigaon', hi: 'नायगांव' } },
  { id: 'Boisar & Palghar', label: { mr: 'बोईसर व पालघर', en: 'Boisar & Palghar', hi: 'बोईसर एवं पालघर' } }
];

const UNCONFIRMED_PHONE: LocalizedText = {
  mr: 'अधिकृत पुष्टीनंतर दूरध्वनी क्रमांक प्रसिद्ध केला जाईल',
  en: 'Telephone number will be published only after official confirmation',
  hi: 'आधिकारिक पुष्टि के बाद ही दूरभाष संख्या प्रकाशित की जाएगी'
};

const UNCONFIRMED_HOURS: LocalizedText = {
  mr: 'भेटीपूर्वी कार्यालयाच्या वेळेची व उपलब्धतेची खात्री करावी',
  en: 'Opening hours not confirmed; verify availability prior to visiting',
  hi: 'कार्यालय समय की पुष्टि प्रतीक्षित; भेंट से पूर्व उपलब्धता जांच लें'
};

/**
 * Prominent separate Head Office entry using published official website and ECI 2023-24 filing records.
 */
export const BVA_HEAD_OFFICE: JansamparkOfficeRecord = {
  id: 'bva-head-office-virar',
  isHeadOffice: true,
  name: {
    mr: 'बहुजन विकास आघाडी — मध्यवर्ती मुख्य कार्यालय (विरार पश्चिम)',
    en: 'Bahujan Vikas Aaghadi — Central Head Office (Virar West)',
    hi: 'बहुजन विकास आघाडी — केंद्रीय मुख्य कार्यालय (विरार पश्चिम)'
  },
  officeType: {
    mr: 'मध्यवर्ती पक्ष मुख्यालय',
    en: 'Central Party Headquarters',
    hi: 'केंद्रीय दल मुख्यालय'
  },
  zone: 'Virar West',
  zoneLabel: { mr: 'विरार पश्चिम', en: 'Virar West', hi: 'विरार पश्चिम' },
  locality: { mr: 'दत्त मंदिर रोड / वर्तक रोड, विरार (पश्चिम)', en: 'Datta Mandir Road / Vartak Road, Virar (West)', hi: 'दत्त मंदिर रोड / वर्तक रोड, विरार (पश्चिम)' },
  address: {
    mr: 'ठाकूर निवास, दत्त मंदिर रोड, विरार (पश्चिम), तालुका वसई, जिल्हा पालघर, महाराष्ट्र — ४०१३०३',
    en: 'Thakur Niwas, Datta Mandir Road, Virar (West), Taluka Vasai, District Palghar, Maharashtra — 401303',
    hi: 'ठाकुर निवास, दत्त मंदिर रोड, विरार (पश्चिम), तालुका वसई, जिला पालघर, महाराष्ट्र — 401303'
  },
  alternateOfficialAddress: {
    mr: 'ECI २०२३–२४ विवरणपत्र नोंदणी पत्ता: ए/३०१, आरती अपार्टमेंट, वर्तक (वर्ताळ) रोड, विरार (पश्चिम), ता. वसई, जि. पालघर — ४०१३०३',
    en: 'ECI 2023–24 Statutory Filing Address: A/301, Aarti Apartment, Vartak (Vartal) Road, Virar (West), Taluka Vasai, Dist. Palghar — 401303',
    hi: 'ECI 2023–24 पंजीकरण पता: ए/301, आरती अपार्टमेंट, वर्तक रोड, विरार (पश्चिम), ता. वसई, जि. पालघर — 401303'
  },
  pinCode: '401303',
  constituency: '133-Vasai',
  verificationStatus: 'officially_verified',
  coordinatePrecision: 'verified-landmark',
  lat: 19.4559,
  lng: 72.8013,
  directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Thakur+Niwas+Datta+Mandir+Road+Virar+West+401303',
  phoneNote: {
    mr: 'अधिकृत संकेतस्थळ (bahujanvikasaghadi.com) व प्रत्यक्ष पक्ष कार्यालयाकडून सद्यस्थितीतील संपर्क क्रमांकाची खात्री करावी.',
    en: 'Confirm current operational telephone lines directly via official BVA communication channels prior to calling.',
    hi: 'संपर्क करने से पूर्व आधिकारिक दलीय माध्यम से वर्तमान दूरभाष संख्या की पुष्टि करें।'
  },
  hoursNote: UNCONFIRMED_HOURS,
  sourceLabel: {
    mr: 'अधिकृत बविआ संकेतस्थळ व मुख्य निवडणूक अधिकारी (CEO महाराष्ट्र) २०२३–२४ PDF नोंद',
    en: 'Published on Official BVA Website & CEO Maharashtra ECI 2023–24 Filing PDF',
    hi: 'आधिकारिक बविआ वेबसाइट एवं CEO महाराष्ट्र ECI 2023–24 PDF अभिलेख'
  },
  sourceUrl: 'https://ceoelection.maharashtra.gov.in/CandidateExpenditure/PartiesExpenditure/2023-24/Bahujan_Vikas_Aaghadi_AC2023_24.pdf',
  verificationNote: {
    mr: 'प्रसिद्ध अधिकृत व निवडणूक आयोग नोंदीवर आधारित. भेटीपूर्वी सद्यस्थितीतील कार्यकाळ व कार्यालयीन वेळेची खात्री करणे आवश्यक आहे.',
    en: 'Grounded in published party records and the 2023–24 ECI filing. Visitors should still confirm current office hours and availability before visiting.',
    hi: 'प्रकाशित दलीय अभिलेख एवं ECI 2023–24 विवरण पर आधारित। भेंट से पूर्व वर्तमान समय एवं उपलब्धता की पुष्टि अवश्य करें।'
  }
};

/**
 * 17 Researched Regional Jansampark Karyalay & Ward Coordination Listings
 * Organized geographically across Virar, Nalasopara, Vasai, Naigaon, Coastal belt, and Boisar–Palghar.
 * Strictly avoids fabricating phone numbers, opening hours, or active/open claims.
 */
export const JANSAMPARK_OFFICES: JansamparkOfficeRecord[] = [
  // --- VIRAR WEST (3) ---
  {
    id: 'virar-w-aarti-eci',
    name: {
      mr: 'बविआ नोंदणीकृत कार्यालय संदर्भ — वर्तक रोड, विरार (प.)',
      en: 'BVA Registered Filing Office Reference — Vartak Road, Virar West',
      hi: 'बविआ पंजीकृत कार्यालय संदर्भ — वर्तक रोड, विरार (प.)'
    },
    officeType: { mr: 'निवडणूक आयोग नोंदणी पत्ता', en: 'ECI Statutory Filing Reference', hi: 'निर्वाचन आयोग पंजीकरण संदर्भ' },
    zone: 'Virar West',
    zoneLabel: { mr: 'विरार पश्चिम', en: 'Virar West', hi: 'विरार पश्चिम' },
    locality: { mr: 'वर्तक रोड, विरार (पश्चिम)', en: 'Vartak Road, Virar West', hi: 'वर्तक रोड, विरार (पश्चिम)' },
    address: {
      mr: 'ए/३०१, आरती अपार्टमेंट, वर्तक (वर्ताळ) रोड, विरार (पश्चिम), ता. वसई, जि. पालघर — ४०१३०३',
      en: 'A/301, Aarti Apartment, Vartak (Vartal) Road, Virar (West), Taluka Vasai, Dist. Palghar — 401303',
      hi: 'ए/301, आरती अपार्टमेंट, वर्तक रोड, विरार (पश्चिम), ता. वसई, जि. पालघर — 401303'
    },
    pinCode: '401303',
    constituency: '133-Vasai',
    verificationStatus: 'officially_verified',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.4542,
    lng: 72.8062,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Aarti+Apartment+Vartak+Road+Virar+West+401303',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'मुख्य निवडणूक अधिकारी, महाराष्ट्र २०२३–२४ विवरणपत्र PDF',
      en: 'CEO Maharashtra ECI 2023–24 Party Contribution Filing PDF',
      hi: 'CEO महाराष्ट्र निर्वाचन आयोग 2023–24 PDF विवरण'
    },
    sourceUrl: 'https://ceoelection.maharashtra.gov.in/CandidateExpenditure/PartiesExpenditure/2023-24/Bahujan_Vikas_Aaghadi_AC2023_24.pdf',
    verificationNote: {
      mr: '२०२३–२४ च्या अधिकृत निवडणूक आयोग विवरणपत्रात नमूद पत्ता; दैनंदिन जनसंपर्क उपस्थितीची प्रत्यक्ष खात्री आवश्यक.',
      en: 'Address recorded in the 2023–24 ECI filing; confirm whether daily public walk-in hours are held at this address.',
      hi: '2023–24 निर्वाचन आयोग दस्तावेज़ में दर्ज पता; दैनिक जनसंपर्क उपस्थिति की पुष्टि करें।'
    }
  },
  {
    id: 'virar-w-bolinj-naka',
    name: {
      mr: 'बविआ जनसंपर्क कार्यालय — बोळींज नाका, विरार (प.)',
      en: 'BVA Jansampark Karyalay — Bolinj Naka, Virar West',
      hi: 'बविआ जनसंपर्क कार्यालय — बोलिंज नाका, विरार (प.)'
    },
    officeType: { mr: 'स्थानिक जनसंपर्क कार्यालय', en: 'Local Jansampark Office', hi: 'स्थानीय जनसंपर्क कार्यालय' },
    zone: 'Virar West',
    zoneLabel: { mr: 'विरार पश्चिम', en: 'Virar West', hi: 'विरार पश्चिम' },
    locality: { mr: 'बोळींज नाका, विरार (पश्चिम)', en: 'Bolinj Naka, Virar West', hi: 'बोलिंज नाका, विरार (पश्चिम)' },
    address: {
      mr: 'बोळींज नाका परिसर, महापालिका प्रभाग कार्यालय लगत, विरार (पश्चिम), पालघर — ४०१३०३',
      en: 'Bolinj Naka Precinct, Near Municipal Ward Office Road, Virar (West), Palghar — 401303',
      hi: 'बोलिंज नाका परिसर, नगर निगम प्रभाग कार्यालय के पास, विरार (पश्चिम), पालघर — 401303'
    },
    pinCode: '401303',
    constituency: '133-Vasai',
    verificationStatus: 'publicly_listed',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.4525,
    lng: 72.7945,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Bolinj+Naka+Virar+West+401303',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'सार्वजनिक स्थानिक निर्देशिका व क्षेत्रीय संदर्भ नोंद',
      en: 'Public local directory & municipal precinct reference',
      hi: 'सार्वजनिक स्थानीय निर्देशिका एवं क्षेत्रीय संदर्भ'
    },
    verificationNote: {
      mr: 'सार्वजनिक संदर्भानुसार बोळींज नाका परिसरातील नोंद; नेमका गाळा क्रमांक व वेळेची भेटीपूर्वी खात्री करावी.',
      en: 'Publicly referenced in the Bolinj Naka precinct; exact shop/unit number and staffed hours require confirmation.',
      hi: 'बोलिंज नाका क्षेत्र में सार्वजनिक संदर्भ; सटीक इकाई संख्या एवं समय की पुष्टि आवश्यक।'
    }
  },
  {
    id: 'virar-w-global-city',
    name: {
      mr: 'बविआ प्रभाग संपर्क केंद्र — ग्लोबल सिटी व विवा परिसर, विरार (प.)',
      en: 'BVA Ward Contact Point — Global City & VIVA Zone, Virar West',
      hi: 'बविआ प्रभाग संपर्क केंद्र — ग्लोबल सिटी एवं विवा क्षेत्र, विरार (प.)'
    },
    officeType: { mr: 'प्रभाग समन्वय कक्ष', en: 'Ward Coordination Node', hi: 'प्रभाग समन्वय केंद्र' },
    zone: 'Virar West',
    zoneLabel: { mr: 'विरार पश्चिम', en: 'Virar West', hi: 'विरार पश्चिम' },
    locality: { mr: 'ग्लोबल सिटी / चिकूवाडी, विरार (पश्चिम)', en: 'Global City / Chikhaldongre–Viva Road, Virar West', hi: 'ग्लोबल सिटी, विरार (पश्चिम)' },
    address: {
      mr: 'ग्लोबल सिटी नागरी क्षेत्र व विवा कॉलेज रोड परिसर, विरार (पश्चिम), पालघर — ४०१३०३',
      en: 'Global City Township & VIVA College Road Precinct, Virar (West), Palghar — 401303',
      hi: 'ग्लोबल सिटी टाउनशिप एवं विवा कॉलेज रोड क्षेत्र, विरार (पश्चिम), पालघर — 401303'
    },
    pinCode: '401303',
    constituency: '133-Vasai',
    verificationStatus: 'verification_required',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.4628,
    lng: 72.7968,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Global+City+Virar+West+401303',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'क्षेत्रीय प्रभाग नकाशा संदर्भ (पत्ता पडताळणी प्रलंबित)',
      en: 'Regional ward reference (street-level confirmation pending)',
      hi: 'क्षेत्रीय प्रभाग संदर्भ (सटीक पता सत्यापन प्रतीक्षित)'
    },
    verificationNote: {
      mr: 'विरार पश्चिम प्रभाग समन्वयासाठी नोंदवलेला परिसर; अधिकृत पक्ष यादीतून नेमका पत्ता प्रमाणित होणे बाकी आहे.',
      en: 'Ward-level regional node awaiting verified street address and operational schedule from the BVA Virar West unit.',
      hi: 'विरार पश्चिम प्रभाग स्तर का संदर्भ; आधिकारिक पार्टी सूची से सटीक पता एवं समय सत्यापन प्रतीक्षित।'
    }
  },

  // --- VIRAR EAST (2) ---
  {
    id: 'virar-e-sahakar-nagar',
    name: {
      mr: 'बविआ जनसंपर्क कार्यालय — सहकार नगर, जीवदानी क्रॉस रोड, विरार (पू.)',
      en: 'BVA Jansampark Office — Sahakar Nagar, Jivdani Cross Road, Virar East',
      hi: 'बविआ जनसंपर्क कार्यालय — सहकार नगर, जीवदानी क्रॉस रोड, विरार (पू.)'
    },
    officeType: { mr: 'विभागीय जनसंपर्क कार्यालय', en: 'Divisional Public Office', hi: 'विभागीय जनसंपर्क कार्यालय' },
    zone: 'Virar East',
    zoneLabel: { mr: 'विरार पूर्व', en: 'Virar East', hi: 'विरार पूर्व' },
    locality: { mr: 'सहकार नगर, विरार (पूर्व)', en: 'Sahakar Nagar, Virar East', hi: 'सहकार नगर, विरार (पूर्व)' },
    address: {
      mr: 'कार्यालय क्र. ३, दीक्षित निवास, मथुरा डेअरी समोर, सहकार नगर, जीवदानी क्रॉस रोड, विरार (पूर्व), पालघर — ४०१३०५',
      en: 'Office No. 3, Dixit Niwas, Opposite Mathura Dairy, Sahakar Nagar, Jivdani Cross Road, Virar (East), Palghar — 401305',
      hi: 'कार्यालय क्र. 3, दीक्षित निवास, मथुरा डेयरी के सामने, सहकार नगर, जीवदानी क्रॉस रोड, विरार (पूर्व), पालघर — 401305'
    },
    pinCode: '401305',
    constituency: '132-Nalasopara',
    verificationStatus: 'publicly_listed',
    coordinatePrecision: 'verified-landmark',
    lat: 19.4578,
    lng: 72.8165,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Sahakar+Nagar+Jivdani+Cross+Road+Virar+East+401305',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'सार्वजनिक स्थानिक निर्देशिका (Magicpin / स्थानिक नकाशा नोंद)',
      en: 'Public local directory listing (Magicpin / Local Maps)',
      hi: 'सार्वजनिक स्थानीय निर्देशिका (Magicpin / स्थानीय मानचित्र)'
    },
    verificationNote: {
      mr: 'तृतीय-पक्ष स्थानिक निर्देशिकेत प्रसिद्ध पत्ता; प्रत्यक्ष कार्यरत वेळ व पक्षीय पुष्टी भेटीपूर्वी तपासून घ्यावी.',
      en: 'Published in third-party local business listings; verify current active status and hours directly before visiting.',
      hi: 'तृतीय-पक्ष निर्देशिका में सूचीबद्ध पता; भेंट से पूर्व सक्रिय स्थिति एवं समय की पुष्टि करें।'
    }
  },
  {
    id: 'virar-e-chandansar-station',
    name: {
      mr: 'बविआ संपर्क कक्ष — विरार पूर्व स्थानक व चंदनसार पट्टा',
      en: 'BVA Contact Node — Virar East Station & Chandansar Belt',
      hi: 'बविआ संपर्क कक्ष — विरार पूर्व स्टेशन एवं चंदनसार क्षेत्र'
    },
    officeType: { mr: 'प्रभाग समन्वय कक्ष', en: 'Ward Coordination Node', hi: 'प्रभाग समन्वय कक्ष' },
    zone: 'Virar East',
    zoneLabel: { mr: 'विरार पूर्व', en: 'Virar East', hi: 'विरार पूर्व' },
    locality: { mr: 'चंदनसार / फूलपाडा, विरार (पूर्व)', en: 'Chandansar / Phoolpada, Virar East', hi: 'चंदनसार / फूलपाडा, विरार (पूर्व)' },
    address: {
      mr: 'विरार पूर्व रेल्वे स्थानक व चंदनसार प्रभाग कार्यालय परिसर, विरार (पूर्व), पालघर — ४०१३०५',
      en: 'Virar East Railway Station & Chandansar Ward Office Precinct, Virar (East), Palghar — 401305',
      hi: 'विरार पूर्व रेलवे स्टेशन एवं चंदनसार प्रभाग कार्यालय परिसर, विरार (पूर्व), पालघर — 401305'
    },
    pinCode: '401305',
    constituency: '132-Nalasopara',
    verificationStatus: 'verification_required',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.4682,
    lng: 72.8248,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Chandansar+Virar+East+401305',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'प्रादेशिक प्रभाग संदर्भ (अधिकृत पत्ता पडताळणी आवश्यक)',
      en: 'Regional ward reference (official verification required)',
      hi: 'क्षेत्रीय प्रभाग संदर्भ (आधिकारिक सत्यापन आवश्यक)'
    },
    verificationNote: {
      mr: 'चंदनसार व फूलपाडा क्षेत्रातील स्थानिक संपर्क बिंदू; अधिकृत पक्षीय पत्ता व वेळेची पुष्टी प्रतीक्षेत आहे.',
      en: 'Chandansar–Phoolpada locality reference; exact office street address and hours require formal verification.',
      hi: 'चंदनसार–फूलपाडा क्षेत्र का संदर्भ; सटीक पता एवं कार्यालय समय की पुष्टि प्रतीक्षित।'
    }
  },

  // --- NALASOPARA WEST (2) ---
  {
    id: 'nalasopara-w-sriprastha',
    name: {
      mr: 'बहुजन विकास आघाडी कार्यालय — श्रीप्रस्थ, मोर्या नगर, नालासोपारा (प.)',
      en: 'Bahujan Vikas Aghadi Karyalay — Sriprastha, Morya Nagar, Nalasopara West',
      hi: 'बहुजन विकास आघाडी कार्यालय — श्रीप्रस्थ, मोर्या नगर, नालासोपारा (प.)'
    },
    officeType: { mr: 'प्रमुख विभागीय जनसंपर्क कार्यालय', en: 'Major Divisional Jansampark Office', hi: 'प्रमुख विभागीय जनसंपर्क कार्यालय' },
    zone: 'Nalasopara West',
    zoneLabel: { mr: 'नालासोपारा पश्चिम', en: 'Nalasopara West', hi: 'नालासोपारा पश्चिम' },
    locality: { mr: 'श्रीप्रस्थ / मोर्या नगर, नालासोपारा (पश्चिम)', en: 'Sriprastha / Morya Nagar, Nalasopara West', hi: 'श्रीप्रस्थ / मोर्या नगर, नालासोपारा (पश्चिम)' },
    address: {
      mr: 'श्रीप्रस्थ संकुल लगत, मोर्या नगर, निळेमोरे रोड, नालासोपारा (पश्चिम), ता. वसई, जि. पालघर — ४०१२०३',
      en: 'Near Sriprastha Complex, Morya Nagar, Nilemore Road, Nalasopara (West), Taluka Vasai, Dist. Palghar — 401203',
      hi: 'श्रीप्रस्थ कॉम्प्लेक्स के पास, मोर्या नगर, निलेमोरे रोड, नालासोपारा (पश्चिम), ता. वसई, जि. पालघर — 401203'
    },
    pinCode: '401203',
    constituency: '132-Nalasopara',
    verificationStatus: 'publicly_listed',
    coordinatePrecision: 'verified-landmark',
    lat: 19.4192,
    lng: 72.8048,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Bahujan+Vikas+Aghadi+Karyalay+Sriprastha+Morya+Nagar+Nalasopara+West+401203',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'सार्वजनिक निर्देशिका (Justdial व Magicpin नालासोपारा पश्चिम नोंद)',
      en: 'Public directory listings (Justdial & Magicpin Nalasopara West)',
      hi: 'सार्वजनिक निर्देशिका (Justdial एवं Magicpin नालासोपारा पश्चिम)'
    },
    verificationNote: {
      mr: 'नालासोपारा पश्चिममधील सुप्रसिद्ध सार्वजनिकरीत्या नोंदवलेले कार्यालय; भेटीपूर्वी सद्यस्थितीतील वेळेची खात्री करावी.',
      en: 'Widely listed in local directories for Nalasopara West; verify present operating status and hours before visiting.',
      hi: 'नालासोपारा पश्चिम में सार्वजनिक निर्देशिकाओं में सूचीबद्ध; भेंट से पूर्व वर्तमान समय की पुष्टि करें।'
    }
  },
  {
    id: 'nalasopara-w-link-road',
    name: {
      mr: 'बविआ संपर्क कक्ष — लिंक रोड व सोपारा गाव परिसर, नालासोपारा (प.)',
      en: 'BVA Local Node — Link Road & Sopara Gaon Precinct, Nalasopara West',
      hi: 'बविआ संपर्क कक्ष — लिंक रोड एवं सोपारा गांव क्षेत्र, नालासोपारा (प.)'
    },
    officeType: { mr: 'प्रभाग समन्वय कक्ष', en: 'Ward Coordination Node', hi: 'प्रभाग समन्वय कक्ष' },
    zone: 'Nalasopara West',
    zoneLabel: { mr: 'नालासोपारा पश्चिम', en: 'Nalasopara West', hi: 'नालासोपारा पश्चिम' },
    locality: { mr: 'लिंक रोड / सोपारा, नालासोपारा (पश्चिम)', en: 'Link Road / Sopara, Nalasopara West', hi: 'लिंक रोड / सोपारा, नालासोपारा (पश्चिम)' },
    address: {
      mr: 'लिंक रोड व निळेमोरे–सोपारा प्रभाग परिसर, नालासोपारा (पश्चिम), पालघर — ४०१२०३',
      en: 'Link Road & Nilemore–Sopara Ward Precinct, Nalasopara (West), Palghar — 401203',
      hi: 'लिंक रोड एवं निलेमोरे–सोपारा प्रभाग परिसर, नालासोपारा (पश्चिम), पालघर — 401203'
    },
    pinCode: '401203',
    constituency: '132-Nalasopara',
    verificationStatus: 'verification_required',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.4138,
    lng: 72.7985,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Nilemore+Link+Road+Nalasopara+West+401203',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'प्रादेशिक प्रभाग संदर्भ (पत्ता व वेळ पडताळणी प्रलंबित)',
      en: 'Regional ward reference (address & schedule verification required)',
      hi: 'क्षेत्रीय प्रभाग संदर्भ (पता एवं समय सत्यापन प्रतीक्षित)'
    },
    verificationNote: {
      mr: 'सोपारा व लिंक रोड परिसरासाठी प्रभाग संदर्भ नोंद; अधिकृत पक्ष कार्यालयाकडून सविस्तर पत्ता प्रमाणित होणे आवश्यक.',
      en: 'Locality-level reference for the Sopara/Link Road belt; exact door address and active status pending confirmation.',
      hi: 'सोपारा/लिंक रोड क्षेत्र हेतु प्रभाग संदर्भ; सटीक पता एवं सक्रिय स्थिति की पुष्टि प्रतीक्षित।'
    }
  },

  // --- NALASOPARA EAST (2) ---
  {
    id: 'nalasopara-e-achole-jadhavpada',
    name: {
      mr: 'बविआ जनसंपर्क कार्यालय — जाधवपाडा, आचोळे रोड, नालासोपारा (पू.)',
      en: 'BVA Jansampark Karyalay — Jadhavpada, Achole Road, Nalasopara East',
      hi: 'बविआ जनसंपर्क कार्यालय — जाधवपाडा, आचोले रोड, नालासोपारा (पू.)'
    },
    officeType: { mr: 'विभागीय जनसंपर्क कार्यालय', en: 'Divisional Public Office', hi: 'विभागीय जनसंपर्क कार्यालय' },
    zone: 'Nalasopara East',
    zoneLabel: { mr: 'नालासोपारा पूर्व', en: 'Nalasopara East', hi: 'नालासोपारा पूर्व' },
    locality: { mr: 'जाधवपाडा / आचोळे रोड, नालासोपारा (पूर्व)', en: 'Jadhavpada / Achole Road, Nalasopara East', hi: 'जाधवपाडा / आचोले रोड, नालासोपारा (पूर्व)' },
    address: {
      mr: 'जाधवपाडा, आचोळे रोड परिसर, नालासोपारा (पूर्व), वसई–विरार, जि. पालघर — ४०१२०९',
      en: 'Jadhavpada, Achole Road Precinct, Nalasopara (East), Vasai–Virar, Dist. Palghar — 401209',
      hi: 'जाधवपाडा, आचोले रोड परिसर, नालासोपारा (पूर्व), वसई–विरार, जि. पालघर — 401209'
    },
    pinCode: '401209',
    constituency: '132-Nalasopara',
    verificationStatus: 'publicly_listed',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.4154,
    lng: 72.8318,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Achole+Road+Nalasopara+East+401209',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'सार्वजनिक स्थानिक निर्देशिका (Justdial / Magicpin आचोळे रोड नोंद)',
      en: 'Public local directory listing (Justdial / Magicpin Achole Road)',
      hi: 'सार्वजनिक स्थानीय निर्देशिका (Justdial / Magicpin आचोले रोड)'
    },
    verificationNote: {
      mr: 'आचोळे रोडवरील सार्वजनिक नोंद; सद्यस्थितीतील कार्यालयीन उपस्थिती व नेमक्या पत्त्याची भेटीपूर्वी खात्री करावी.',
      en: 'Listed along Achole Road in public local directories; confirm current operating schedule and exact unit before visiting.',
      hi: 'आचोले रोड पर सार्वजनिक निर्देशिका में सूचीबद्ध; भेंट से पूर्व सटीक इकाई एवं समय की पुष्टि करें।'
    }
  },
  {
    id: 'nalasopara-e-sankeshwar-tulinj',
    name: {
      mr: 'बविआ शाखा कार्यालय — संकेश्वर नगर व तुळिंज, नालासोपारा (पू.)',
      en: 'BVA Branch Listing — Sankeshwar Nagar & Tulinj, Nalasopara East',
      hi: 'बविआ शाखा कार्यालय — संकेश्वर नगर एवं तुलिंज, नालासोपारा (पू.)'
    },
    officeType: { mr: 'स्थानिक शाखा कार्यालय', en: 'Local Branch Listing', hi: 'स्थानीय शाखा कार्यालय' },
    zone: 'Nalasopara East',
    zoneLabel: { mr: 'नालासोपारा पूर्व', en: 'Nalasopara East', hi: 'नालासोपारा पूर्व' },
    locality: { mr: 'संकेश्वर नगर / तुळिंज, नालासोपारा (पूर्व)', en: 'Sankeshwar Nagar / Tulinj, Nalasopara East', hi: 'संकेश्वर नगर / तुलिंज, नालासोपारा (पूर्व)' },
    address: {
      mr: 'संकेश्वर नगर, तुळिंज–सेंट्रल पार्क परिसर, नालासोपारा (पूर्व), पालघर — ४०१२०९',
      en: 'Sankeshwar Nagar, Tulinj–Central Park Corridor, Nalasopara (East), Palghar — 401209',
      hi: 'संकेश्वर नगर, तुलिंज–सेंट्रल पार्क क्षेत्र, नालासोपारा (पूर्व), पालघर — 401209'
    },
    pinCode: '401209',
    constituency: '132-Nalasopara',
    verificationStatus: 'publicly_listed',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.4215,
    lng: 72.8264,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Sankeshwar+Nagar+Tulinj+Nalasopara+East+401209',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'सार्वजनिक स्थानिक निर्देशिका (Justdial नालासोपारा पूर्व नोंद)',
      en: 'Public local directory listing (Justdial Nalasopara East)',
      hi: 'सार्वजनिक स्थानीय निर्देशिका (Justdial नालासोपारा पूर्व)'
    },
    verificationNote: {
      mr: 'संकेश्वर नगर–तुळिंज परिसरातील सार्वजनिक नोंद; भेटीपूर्वी स्थानिक कार्यकर्त्यांकडून वेळेची खात्री आवश्यक.',
      en: 'Publicly listed around Sankeshwar Nagar / Tulinj; exact operating hours and staffing are not confirmed.',
      hi: 'संकेश्वर नगर–तुलिंज क्षेत्र में सार्वजनिक प्रविष्टि; कार्यालय समय की पुष्टि प्रतीक्षित।'
    }
  },

  // --- VASAI WEST (4 including Agashi–Arnala coastal belt) ---
  {
    id: 'vasai-w-bhuigaon',
    name: {
      mr: 'बविआ जनसंपर्क कार्यालय — भुईगाव रोड, वसई (पश्चिम)',
      en: 'BVA Jansampark Karyalay — Bhuigaon Road, Vasai West',
      hi: 'बविआ जनसंपर्क कार्यालय — भुईगांव रोड, वसई (पश्चिम)'
    },
    officeType: { mr: 'जनसंपर्क कार्यालय', en: 'Jansampark Office', hi: 'जनसंपर्क कार्यालय' },
    zone: 'Vasai West',
    zoneLabel: { mr: 'वसई पश्चिम', en: 'Vasai West', hi: 'वसई पश्चिम' },
    locality: { mr: 'भुईगाव रोड, वसई (पश्चिम)', en: 'Bhuigaon Road, Vasai West', hi: 'भुईगांव रोड, वसई (पश्चिम)' },
    address: {
      mr: 'भुईगाव रोड परिसर, वसई (पश्चिम), तालुका वसई, जिल्हा पालघर — ४०१२०१',
      en: 'Bhuigaon Road Precinct, Vasai (West), Taluka Vasai, District Palghar — 401201',
      hi: 'भुईगांव रोड परिसर, वसई (पश्चिम), तालुका वसई, जिला पालघर — 401201'
    },
    pinCode: '401201',
    constituency: '133-Vasai',
    verificationStatus: 'publicly_listed',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.3765,
    lng: 72.7852,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Bhuigaon+Road+Vasai+West+401201',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'सार्वजनिक वाहतूक व स्थानिक नकाशा संदर्भ (Moovit / स्थानिक नोंद)',
      en: 'Public transit & local map landmark listing (Moovit / Local Maps)',
      hi: 'सार्वजनिक मानचित्र एवं स्थानीय संदर्भ (Moovit / स्थानीय प्रविष्टि)'
    },
    verificationNote: {
      mr: 'भुईगाव रोड परिसरातील सार्वजनिक नकाशा संदर्भ; सद्यस्थितीतील कार्यालयीन वेळ व प्रत्यक्ष कार्यरत स्थितीची खात्री करावी.',
      en: 'Referenced in public transit/location directories along Bhuigaon Road; confirm exact door address and hours before visiting.',
      hi: 'भुईगांव रोड पर सार्वजनिक मानचित्र संदर्भ; भेंट से पूर्व सटीक पता एवं समय की पुष्टि करें।'
    }
  },
  {
    id: 'vasai-w-sai-nagar',
    name: {
      mr: 'बहुजन विकास आघाडी विभागीय कार्यालय — साई नगर, वसई (पश्चिम)',
      en: 'Bahujan Vikas Aaghadi Vibhagiya Karyalay — Sai Nagar, Vasai West',
      hi: 'बहुजन विकास आघाडी विभागीय कार्यालय — साईं नगर, वसई (पश्चिम)'
    },
    officeType: { mr: 'विभागीय कार्यालय', en: 'Divisional Office (Vibhagiya)', hi: 'विभागीय कार्यालय' },
    zone: 'Vasai West',
    zoneLabel: { mr: 'वसई पश्चिम', en: 'Vasai West', hi: 'वसई पश्चिम' },
    locality: { mr: 'साई नगर / आनंद नगर, वसई (पश्चिम)', en: 'Sai Nagar / Anand Nagar, Vasai West', hi: 'साईं नगर, वसई (पश्चिम)' },
    address: {
      mr: 'साई नगर परिसर, वसई रोड रेल्वे स्थानक पश्चिम मार्ग, वसई (पश्चिम), जि. पालघर — ४०१२०२',
      en: 'Sai Nagar Precinct, Vasai Road Station West Corridor, Vasai (West), Dist. Palghar — 401202',
      hi: 'साईं नगर परिसर, वसई रोड स्टेशन पश्चिम मार्ग, वसई (पश्चिम), जि. पालघर — 401202'
    },
    pinCode: '401202',
    constituency: '133-Vasai',
    verificationStatus: 'publicly_listed',
    coordinatePrecision: 'verified-landmark',
    lat: 19.3812,
    lng: 72.8256,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Sai+Nagar+Vasai+West+401202',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'सार्वजनिक निर्देशिका (Justdial वसई पश्चिम विभागीय कार्यालय नोंद)',
      en: 'Public local directory listing (Justdial Vasai West Vibhagiya Karyalay)',
      hi: 'सार्वजनिक निर्देशिका (Justdial वसई पश्चिम विभागीय कार्यालय)'
    },
    verificationNote: {
      mr: 'वसई पश्चिम विभागीय कार्यालय म्हणून सार्वजनिक निर्देशिकेत नोंद; भेटीपूर्वी कार्यरत वेळेची खात्री करावी.',
      en: 'Listed as Vibhagiya Karyalay in Vasai West local directories; confirm current open timings before visiting.',
      hi: 'वसई पश्चिम में विभागीय कार्यालय के रूप में सूचीबद्ध; भेंट से पूर्व समय की पुष्टि अवश्य करें।'
    }
  },
  {
    id: 'vasai-w-parnaka-manickpur',
    name: {
      mr: 'बविआ संपर्क कक्ष — पारनाका व माणिकपूर, वसई (पश्चिम)',
      en: 'BVA Contact Node — Parnaka & Manickpur, Vasai West',
      hi: 'बविआ संपर्क कक्ष — पारनाका एवं माणिकपुर, वसई (पश्चिम)'
    },
    officeType: { mr: 'प्रभाग समन्वय कक्ष', en: 'Ward Coordination Node', hi: 'प्रभाग समन्वय कक्ष' },
    zone: 'Vasai West',
    zoneLabel: { mr: 'वसई पश्चिम', en: 'Vasai West', hi: 'वसई पश्चिम' },
    locality: { mr: 'पारनाका / माणिकपूर, वसई (पश्चिम)', en: 'Parnaka / Manickpur, Vasai West', hi: 'पारनाका / माणिकपुर, वसई (पश्चिम)' },
    address: {
      mr: 'पारनाका–माणिकपूर रोड, पापडी नागरी परिसर, वसई (पश्चिम), जि. पालघर — ४०१२०२',
      en: 'Parnaka–Manickpur Road, Papdy Civic Precinct, Vasai (West), Dist. Palghar — 401202',
      hi: 'पारनाका–माणिकपुर रोड, पापडी क्षेत्र, वसई (पश्चिम), जि. पालघर — 401202'
    },
    pinCode: '401202',
    constituency: '133-Vasai',
    verificationStatus: 'verification_required',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.3645,
    lng: 72.8095,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Parnaka+Manickpur+Vasai+West+401202',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'प्रादेशिक प्रभाग संदर्भ (अधिकृत पत्ता पडताळणी आवश्यक)',
      en: 'Regional ward reference (official verification required)',
      hi: 'क्षेत्रीय प्रभाग संदर्भ (आधिकारिक सत्यापन आवश्यक)'
    },
    verificationNote: {
      mr: 'पारनाका–माणिकपूर परिसरातील स्थानिक प्रभाग संपर्क नोंद; नेमका इमारत पत्ता व संपर्क क्रमांक अधिकृत पुष्टीनंतर अद्ययावत होईल.',
      en: 'Ward-level reference for Parnaka–Manickpur; exact street address and operational details await formal party confirmation.',
      hi: 'पारनाका–माणिकपुर क्षेत्र का संदर्भ; सटीक पता एवं समय आधिकारिक पुष्टि के बाद अद्यतन किया जाएगा।'
    }
  },

  // --- VASAI EAST (2) ---
  {
    id: 'vasai-e-shriram-nagar',
    name: {
      mr: 'बहुजन विकास आघाडी कार्यालय — श्रीराम नगर, वसई (पूर्व)',
      en: 'Bahujan Vikas Aghadi Office — Shriram Nagar, Vasai East',
      hi: 'बहुजन विकास आघाडी कार्यालय — श्रीराम नगर, वसई (पूर्व)'
    },
    officeType: { mr: 'विभागीय जनसंपर्क कार्यालय', en: 'Divisional Jansampark Office', hi: 'विभागीय जनसंपर्क कार्यालय' },
    zone: 'Vasai East',
    zoneLabel: { mr: 'वसई पूर्व', en: 'Vasai East', hi: 'वसई पूर्व' },
    locality: { mr: 'श्रीराम नगर, वसई (पूर्व)', en: 'Shriram Nagar, Vasai East', hi: 'श्रीराम नगर, वसई (पूर्व)' },
    address: {
      mr: 'श्रीराम नगर परिसर, एव्हरशाईन सिटी रोड, वसई (पूर्व), ता. वसई, जि. पालघर — ४०१२०८',
      en: 'Shriram Nagar Precinct, Evershine City Road, Vasai (East), Taluka Vasai, Dist. Palghar — 401208',
      hi: 'श्रीराम नगर परिसर, एवरशाइन सिटी रोड, वसई (पूर्व), ता. वसई, जि. पालघर — 401208'
    },
    pinCode: '401208',
    constituency: '133-Vasai',
    verificationStatus: 'publicly_listed',
    coordinatePrecision: 'verified-landmark',
    lat: 19.3936,
    lng: 72.8384,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Shriram+Nagar+Vasai+East+401208',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'सार्वजनिक निर्देशिका (Justdial वसई पूर्व कार्यालय नोंद)',
      en: 'Public local directory listing (Justdial Vasai East Office)',
      hi: 'सार्वजनिक निर्देशिका (Justdial वसई पूर्व कार्यालय)'
    },
    verificationNote: {
      mr: 'श्रीराम नगर, वसई पूर्व येथे सार्वजनिक निर्देशिकेत नोंदवलेले कार्यालय; भेटीपूर्वी कार्यरत स्थिती व वेळेची खात्री करावी.',
      en: 'Listed in public directories under Shriram Nagar, Vasai East; confirm operating timings and exact entrance prior to visiting.',
      hi: 'श्रीराम नगर, वसई पूर्व में सार्वजनिक रूप से सूचीबद्ध; भेंट से पूर्व समय एवं सक्रिय स्थिति की पुष्टि करें।'
    }
  },
  {
    id: 'vasai-e-golani-waliv',
    name: {
      mr: 'बविआ संपर्क कक्ष — गोलानी नाका व वालीव औद्योगिक पट्टा, वसई (पूर्व)',
      en: 'BVA Contact Node — Golani Naka & Waliv Industrial Belt, Vasai East',
      hi: 'बविआ संपर्क कक्ष — गोलानी नाका एवं वालीव औद्योगिक क्षेत्र, वसई (पूर्व)'
    },
    officeType: { mr: 'औद्योगिक व प्रभाग समन्वय कक्ष', en: 'Industrial & Ward Node', hi: 'औद्योगिक एवं प्रभाग समन्वय' },
    zone: 'Vasai East',
    zoneLabel: { mr: 'वसई पूर्व', en: 'Vasai East', hi: 'वसई पूर्व' },
    locality: { mr: 'गोलानी नाका / वालीव, वसई (पूर्व)', en: 'Golani Naka / Waliv, Vasai East', hi: 'गोलानी नाका / वालीव, वसई (पूर्व)' },
    address: {
      mr: 'गोलानी नाका व वालीव फाटा परिसर, वसई (पूर्व), जि. पालघर — ४०१२०८',
      en: 'Golani Naka & Waliv Phata Precinct, Vasai (East), Dist. Palghar — 401208',
      hi: 'गोलानी नाका एवं वालीव फाटा क्षेत्र, वसई (पूर्व), जि. पालघर — 401208'
    },
    pinCode: '401208',
    constituency: '132-Nalasopara',
    verificationStatus: 'verification_required',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.4018,
    lng: 72.8615,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Golani+Naka+Waliv+Vasai+East+401208',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'प्रादेशिक औद्योगिक व प्रभाग संदर्भ (पडताळणी आवश्यक)',
      en: 'Regional industrial & ward reference (verification required)',
      hi: 'क्षेत्रीय औद्योगिक एवं प्रभाग संदर्भ (सत्यापन आवश्यक)'
    },
    verificationNote: {
      mr: 'गोलानी नाका व वालीव परिसरातील स्थानिक समन्वय संदर्भ; सविस्तर कार्यालयीन पत्ता अधिकृत पुष्टीच्या अधीन आहे.',
      en: 'Locality-level reference for Golani Naka and Waliv; exact office address and hours await formal party verification.',
      hi: 'गोलानी नाका–वालीव क्षेत्र का संदर्भ; सटीक पता एवं कार्यालय समय की पुष्टि प्रतीक्षित।'
    }
  },

  // --- NAIGAON (2) ---
  {
    id: 'naigaon-e-station-corridor',
    name: {
      mr: 'बविआ जनसंपर्क कार्यालय — नायगाव (पूर्व)',
      en: 'BVA Jansampark Office — Naigaon East',
      hi: 'बविआ जनसंपर्क कार्यालय — नायगांव (पूर्व)'
    },
    officeType: { mr: 'स्थानिक जनसंपर्क कार्यालय', en: 'Local Public Office', hi: 'स्थानीय जनसंपर्क कार्यालय' },
    zone: 'Naigaon',
    zoneLabel: { mr: 'नायगाव', en: 'Naigaon', hi: 'नायगांव' },
    locality: { mr: 'नायगाव पूर्व स्थानक परिसर', en: 'Naigaon East Station Corridor', hi: 'नायगांव पूर्व स्टेशन परिसर' },
    address: {
      mr: 'नायगाव (पूर्व) रेल्वे स्थानक व नवकार सिटी मार्ग परिसर, ता. वसई, जि. पालघर — ४०१२०८',
      en: 'Naigaon (East) Railway Station & Navkar City Road Precinct, Taluka Vasai, Dist. Palghar — 401208',
      hi: 'नायगांव (पूर्व) रेलवे स्टेशन एवं नवकार सिटी मार्ग क्षेत्र, ता. वसई, जि. पालघर — 401208'
    },
    pinCode: '401208',
    constituency: '133-Vasai',
    verificationStatus: 'publicly_listed',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.3522,
    lng: 72.8515,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Naigaon+East+Railway+Station+401208',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'सार्वजनिक निर्देशिका (Justdial नायगाव पूर्व राजकीय कार्यालय नोंद)',
      en: 'Public directory reference (Justdial Naigaon East political office listing)',
      hi: 'सार्वजनिक निर्देशिका (Justdial नायगांव पूर्व कार्यालय प्रविष्टि)'
    },
    verificationNote: {
      mr: 'नायगाव पूर्वमधील सार्वजनिक निर्देशिका नोंद; नेमके ठिकाण व कार्यरत वेळेची भेटीपूर्वी खात्री करावी.',
      en: 'Publicly listed in the Naigaon East station area; confirm exact room number and availability before visiting.',
      hi: 'नायगांव पूर्व स्टेशन क्षेत्र में सार्वजनिक प्रविष्टि; भेंट से पूर्व सटीक पता एवं समय की पुष्टि करें।'
    }
  },
  {
    id: 'naigaon-w-juchandra',
    name: {
      mr: 'बविआ संपर्क कक्ष — नायगाव (पश्चिम) व जुचंद्र परिसर',
      en: 'BVA Contact Node — Naigaon West & Juchandra Precinct',
      hi: 'बविआ संपर्क कक्ष — नायगांव (पश्चिम) एवं जुचंद्र क्षेत्र'
    },
    officeType: { mr: 'प्रभाग समन्वय कक्ष', en: 'Ward Coordination Node', hi: 'प्रभाग समन्वय कक्ष' },
    zone: 'Naigaon',
    zoneLabel: { mr: 'नायगाव', en: 'Naigaon', hi: 'नायगांव' },
    locality: { mr: 'नायगाव पश्चिम / जुचंद्र', en: 'Naigaon West / Juchandra', hi: 'नायगांव पश्चिम / जुचंद्र' },
    address: {
      mr: 'नायगाव (पश्चिम) व जुचंद्र नागरी परिसर, ता. वसई, जि. पालघर — ४०१२०७',
      en: 'Naigaon (West) & Juchandra Civic Precinct, Taluka Vasai, Dist. Palghar — 401207',
      hi: 'नायगांव (पश्चिम) एवं जुचंद्र क्षेत्र, ता. वसई, जि. पालघर — 401207'
    },
    pinCode: '401207',
    constituency: '133-Vasai',
    verificationStatus: 'verification_required',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.3485,
    lng: 72.8388,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Naigaon+West+Juchandra+401207',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'प्रादेशिक प्रभाग संदर्भ (अधिकृत पत्ता पडताळणी प्रलंबित)',
      en: 'Regional ward reference (verification required)',
      hi: 'क्षेत्रीय प्रभाग संदर्भ (सत्यापन प्रतीक्षित)'
    },
    verificationNote: {
      mr: 'नायगाव पश्चिम–जुचंद्र क्षेत्रासाठी प्रभाग संदर्भ नोंद; अधिकृत पक्ष कार्यालयाकडून पत्ता व वेळ प्रमाणित होणे बाकी.',
      en: 'Locality-level reference for Naigaon West / Juchandra; exact address and operating schedule require verification.',
      hi: 'नायगांव पश्चिम–जुचंद्र क्षेत्र संदर्भ; सटीक पता एवं समय की आधिकारिक पुष्टि प्रतीक्षित।'
    }
  },

  // --- BOISAR & PALGHAR (1) ---
  {
    id: 'boisar-palghar-constituency',
    name: {
      mr: 'बविआ प्रादेशिक समन्वय केंद्र — बोईसर व पालघर मतदारसंघ पट्टा',
      en: 'BVA Regional Coordination Node — Boisar & Palghar Belt',
      hi: 'बविआ क्षेत्रीय समन्वय केंद्र — बोईसर एवं पालघर क्षेत्र'
    },
    officeType: { mr: 'मतदारसंघ समन्वय संदर्भ', en: 'Constituency Coordination Reference', hi: 'निर्वाचन क्षेत्र समन्वय संदर्भ' },
    zone: 'Boisar & Palghar',
    zoneLabel: { mr: 'बोईसर व पालघर', en: 'Boisar & Palghar', hi: 'बोईसर एवं पालघर' },
    locality: { mr: 'बोईसर / पालघर', en: 'Boisar / Palghar District Belt', hi: 'बोईसर / पालघर जिला क्षेत्र' },
    address: {
      mr: 'बोईसर (पश्चिम) रेल्वे स्थानक व नवापूर रोड परिसर, ता. व जि. पालघर — ४०१५०१',
      en: 'Boisar (West) Railway Station & Nawapur Road Precinct, Taluka & Dist. Palghar — 401501',
      hi: 'बोईसर (पश्चिम) रेलवे स्टेशन एवं नवापुर रोड क्षेत्र, ता. एवं जि. पालघर — 401501'
    },
    pinCode: '401501',
    constituency: '131-Boisar',
    verificationStatus: 'verification_required',
    coordinatePrecision: 'locality-geocoded',
    lat: 19.5032,
    lng: 72.7625,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Boisar+West+Nawapur+Road+401501',
    phoneNote: UNCONFIRMED_PHONE,
    hoursNote: UNCONFIRMED_HOURS,
    sourceLabel: {
      mr: 'बोईसर विधानसभा क्षेत्र प्रादेशिक संदर्भ (पडताळणी प्रलंबित)',
      en: '131-Boisar constituency regional reference (verification required)',
      hi: '131-बोईसर निर्वाचन क्षेत्र क्षेत्रीय संदर्भ (सत्यापन आवश्यक)'
    },
    verificationNote: {
      mr: '१३१-बोईसर विधानसभा क्षेत्रासाठी प्रादेशिक संदर्भ; सद्यस्थितीतील अधिकृत कार्यालयीन पत्ता व दूरध्वनी पुष्टी प्रलंबित आहे.',
      en: 'Regional coordination entry for 131-Boisar constituency; current street address, active status, and phone require official confirmation.',
      hi: '131-बोईसर क्षेत्र हेतु क्षेत्रीय प्रविष्टि; वर्तमान सटीक पता एवं दूरभाष की आधिकारिक पुष्टि प्रतीक्षित।'
    }
  }
];
