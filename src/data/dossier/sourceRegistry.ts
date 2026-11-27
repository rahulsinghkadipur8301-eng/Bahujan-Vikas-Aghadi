import { SourceRecord } from './types';

export const DOSSIER_SOURCES: Record<string, SourceRecord> = {
  'bva-about': {
    id: 'bva-about',
    title: 'Bahujan Vikas Aghadi — Official About & Regional History',
    publisher: 'Bahujan Vikas Aghadi (bahujanvikasaghadi.com)',
    url: 'https://www.bahujanvikasaghadi.com/about.html',
    accessedDate: '2026-07-15',
    category: 'party-account',
    label: {
      mr: 'बविआ अधिकृत परिचय पृष्ठ',
      en: 'Official BVA About Page',
      hi: 'बविआ आधिकारिक परिचय पृष्ठ'
    }
  },
  'ht-work': {
    id: 'ht-work',
    title: 'Hitendra Thakur — Official Work & Public Life Biography',
    publisher: 'hitendrathakur.com',
    url: 'https://www.hitendrathakur.com/EnglishHisWork.aspx',
    accessedDate: '2026-07-15',
    category: 'leader-biography',
    label: {
      mr: 'हितेंद्र ठाकूर अधिकृत कार्यचरित्र',
      en: 'Hitendra Thakur Official Work Profile',
      hi: 'हितेंद्र ठाकुर आधिकारिक कार्य जीवन परिचय'
    }
  },
  'ht-achievements': {
    id: 'ht-achievements',
    title: 'Hitendra Thakur — Official Achievements Account',
    publisher: 'hitendrathakur.com',
    url: 'https://hitendrathakur.com/EnglishAchivements.aspx',
    accessedDate: '2026-07-15',
    category: 'leader-biography',
    label: {
      mr: 'हितेंद्र ठाकूर अधिकृत कार्यनोंद',
      en: 'Hitendra Thakur Official Achievements',
      hi: 'हितेंद्र ठाकुर आधिकारिक उपलब्धियाँ'
    }
  },
  'eci-registration-2023-24': {
    id: 'eci-registration-2023-24',
    title: 'BVA Party Contribution Filing & Registration Record (2023–24)',
    publisher: 'Chief Electoral Officer, Maharashtra',
    url: 'https://ceoelection.maharashtra.gov.in/CandidateExpenditure/PartiesExpenditure/2023-24/Bahujan_Vikas_Aaghadi_AC2023_24.pdf',
    publicationDate: '2024',
    accessedDate: '2026-07-15',
    category: 'election-record',
    label: {
      mr: 'निवडणूक आयोग नोंदणी व विवरणपत्र (२०२३–२४ PDF)',
      en: 'ECI Party Registration Filing (2023–24 PDF)',
      hi: 'निर्वाचन आयोग पंजीकरण विवरण (2023–24 PDF)'
    }
  },
  'ceo-maharashtra': {
    id: 'ceo-maharashtra',
    title: 'Chief Electoral Officer, Maharashtra — Election Records Portal',
    publisher: 'Chief Electoral Officer, Maharashtra',
    url: 'https://ceoelection.maharashtra.gov.in/',
    accessedDate: '2026-07-15',
    category: 'election-record',
    label: {
      mr: 'मुख्य निवडणूक अधिकारी, महाराष्ट्र पोर्टल',
      en: 'CEO Maharashtra Election Portal',
      hi: 'मुख्य निर्वाचन अधिकारी, महाराष्ट्र पोर्टल'
    }
  },
  'maha-sec': {
    id: 'maha-sec',
    title: 'Maharashtra State Election Commission — Municipal Election Results',
    publisher: 'State Election Commission, Maharashtra',
    url: 'https://mahasec.maharashtra.gov.in/',
    accessedDate: '2026-07-15',
    category: 'election-record',
    label: {
      mr: 'राज्य निवडणूक आयोग, महाराष्ट्र (मनपा निकाल)',
      en: 'Maharashtra State Election Commission',
      hi: 'राज्य निर्वाचन आयोग, महाराष्ट्र'
    }
  },
  'mmrda-surya-node': {
    id: 'mmrda-surya-node',
    title: 'Surya Regional Water Supply Scheme — Official Project Record',
    publisher: 'Mumbai Metropolitan Region Development Authority (MMRDA)',
    url: 'https://mmrda.maharashtra.gov.in/en/node/3366',
    accessedDate: '2026-07-15',
    category: 'government-infrastructure',
    label: {
      mr: 'MMRDA सूर्य पाणी प्रकल्प अधिकृत नोंद',
      en: 'MMRDA Surya Project Record',
      hi: 'MMRDA सूर्य जल परियोजना अभिलेख'
    }
  },
  'mmrda-surya-details': {
    id: 'mmrda-surya-details',
    title: 'Surya Regional Water Supply Scheme — Technical Details & Status',
    publisher: 'MMRDA Environment & Water Infrastructure Division',
    url: 'https://mmrda.maharashtra.gov.in/en/projects/environment/surya-regional-water-supply-scheme/details-project',
    accessedDate: '2026-07-15',
    category: 'government-infrastructure',
    label: {
      mr: 'MMRDA तांत्रिक प्रकल्प तपशील',
      en: 'MMRDA Technical Project Details',
      hi: 'MMRDA तकनीकी परियोजना विवरण'
    }
  },
  'vvcmc-pwd': {
    id: 'vvcmc-pwd',
    title: 'Vasai–Virar City Municipal Corporation — Public Works Department',
    publisher: 'VVCMC',
    url: 'https://vvcmc.in/en/pwd-department/',
    accessedDate: '2026-07-15',
    category: 'municipal-record',
    label: {
      mr: 'वसई-विरार मनपा सार्वजनिक बांधकाम विभाग (PWD)',
      en: 'VVCMC Public Works Department',
      hi: 'वसई-विरार मनपा लोक निर्माण विभाग'
    }
  },
  'vvcmc-sports': {
    id: 'vvcmc-sports',
    title: 'VVCMC Sports Department — Municipal Grounds & Athlete Incentives',
    publisher: 'VVCMC',
    url: 'https://vvcmc.in/en/sports-department/',
    accessedDate: '2026-07-15',
    category: 'municipal-record',
    label: {
      mr: 'वसई-विरार मनपा क्रीडा विभाग',
      en: 'VVCMC Sports Department Record',
      hi: 'वसई-विरार मनपा खेल विभाग'
    }
  },
  'ht-vvcmc-budget-2026-27': {
    id: 'ht-vvcmc-budget-2026-27',
    title: 'Vasai–Virar Civic Body Unveils ₹4,206.87 Cr 2026–27 Budget Focused on Infra & Healthcare',
    publisher: 'Hindustan Times',
    url: 'https://www.hindustantimes.com/cities/mumbai-news/vasaivirar-civic-body-unveils-rs-4-206-cr-budget-focuses-on-infra-healthcare-101773147061245-amp.html',
    publicationDate: '2026-03',
    accessedDate: '2026-07-15',
    category: 'press-report',
    label: {
      mr: 'हिंदुस्तान टाइम्स — मनपा २०२६–२७ अर्थसंकल्प वृत्त',
      en: 'Hindustan Times — 2026–27 Budget Report',
      hi: 'हिंदुस्तान टाइम्स — 2026–27 बजट रिपोर्ट'
    }
  },
  'toi-roads-2025': {
    id: 'toi-roads-2025',
    title: 'VVCMC Seeks ₹2,861 Crore from MMRDA for 72 km Road Concretisation',
    publisher: 'The Times of India',
    url: 'https://timesofindia.indiatimes.com/city/mumbai/maharashtra-vvcmc-seeks-rs-2861-crore-from-mmrda-72-km-of-roads-to-be-concretised/articleshow/124147474.cms',
    publicationDate: '2025-09',
    accessedDate: '2026-07-15',
    category: 'press-report',
    label: {
      mr: 'टाइम्स ऑफ इंडिया — ₹२,८६१ कोटी रस्ते प्रस्ताव वृत्त',
      en: 'TOI — ₹2,861 Cr Road Proposal Report',
      hi: 'टाइम्स ऑफ इंडिया — ₹2,861 करोड़ सड़क प्रस्ताव रिपोर्ट'
    }
  },
  'prs-rajesh-patil': {
    id: 'prs-rajesh-patil',
    title: 'MLA Track: Rajesh Raghunath Patil (Boisar, 2019–2024)',
    publisher: 'PRS Legislative Research',
    url: 'https://prsindia.org/mlatrack/rajesh-raghunath-patil',
    accessedDate: '2026-07-15',
    category: 'legislative-tracker',
    label: {
      mr: 'PRS इंडिया — राजेश पाटील विधीमंडळ नोंद',
      en: 'PRS India — Rajesh Patil Legislative Track',
      hi: 'PRS इंडिया — राजेश पाटिल विधायी अभिलेख'
    }
  },
  'toi-employment-2013': {
    id: 'toi-employment-2013',
    title: 'BVA Employment Cell Website Launched (3 October 2013)',
    publisher: 'The Times of India',
    url: 'https://timesofindia.indiatimes.com/-the-website-of-former-vasai-mla-hitendra-thakurs-party-bahujan-vikas-aghadis-bva-employment-cell-was-launched-on-thursday-/articleshow/23469600.cms',
    publicationDate: '2013-10-03',
    accessedDate: '2026-07-15',
    category: 'press-report',
    label: {
      mr: 'टाइम्स ऑफ इंडिया (२०१३) — रोजगार कक्ष वृत्त',
      en: 'TOI (2013) — Historical Employment Cell Report',
      hi: 'टाइम्स ऑफ इंडिया (2013) — रोजगार प्रकोष्ठ रिपोर्ट'
    }
  },
  'toi-2015-vvcmc': {
    id: 'toi-2015-vvcmc',
    title: 'BVA Thwarts Opposition in Vasai–Virar Municipal Corporation (2015)',
    publisher: 'The Times of India',
    url: 'https://timesofindia.indiatimes.com/city/mumbai/bva-thwarts-senas-attempts-to-sit-in-opposition-in-vasai-virar-municipality/articleshow/48454978.cms',
    publicationDate: '2015-08',
    accessedDate: '2026-07-15',
    category: 'press-report',
    label: {
      mr: 'टाइम्स ऑफ इंडिया (२०१५) — मनपा निकाल वृत्त',
      en: 'TOI (2015) — VVCMC Election Report',
      hi: 'टाइम्स ऑफ इंडिया (2015) — मनपा चुनाव रिपोर्ट'
    }
  },
  'toi-2024-assembly': {
    id: 'toi-2024-assembly',
    title: 'Maharashtra Election Results 2024: BVA Faces Historic Loss in Vasai, Nalasopara & Boisar',
    publisher: 'The Times of India',
    url: 'https://timesofindia.indiatimes.com/city/mumbai/maharashtra-election-results-bva-faces-historic-loss-in-vasai-first-full-sweep-defeat-in-30-years/amp_articleshow/115608807.cms',
    publicationDate: '2024-11-24',
    accessedDate: '2026-07-15',
    category: 'press-report',
    label: {
      mr: 'टाइम्स ऑफ इंडिया — २०२४ विधानसभा निकाल वृत्त',
      en: 'TOI — 2024 Assembly Election Result Report',
      hi: 'टाइम्स ऑफ इंडिया — 2024 विधानसभा परिणाम रिपोर्ट'
    }
  },
  'ht-2026-vvcmc': {
    id: 'ht-2026-vvcmc',
    title: 'BVA Retains Its Bastion with 71 of 115 Seats in VVCMC (January 2026)',
    publisher: 'Hindustan Times',
    url: 'https://www.hindustantimes.com/cities/mumbai-news/bva-retains-its-bastion-with-71-of-115-seats-in-vvcmc-101768594315964.html',
    publicationDate: '2026-01-17',
    accessedDate: '2026-07-15',
    category: 'press-report',
    label: {
      mr: 'हिंदुस्तान टाइम्स — जानेवारी २०२६ मनपा निकाल (७१/११५)',
      en: 'Hindustan Times — Jan 2026 VVCMC Result (71/115)',
      hi: 'हिंदुस्तान टाइम्स — जनवरी 2026 मनपा परिणाम (71/115)'
    }
  },
  'toi-2026-drainage-probe': {
    id: 'toi-2026-drainage-probe',
    title: 'Maharashtra Government Orders Probe into Drain-Desilting Works in Vasai–Virar (July 2026)',
    publisher: 'The Times of India',
    url: 'https://timesofindia.indiatimes.com/city/mumbai/maharashtra-government-orders-probe-into-drain-desilting-works-in-vasai-virar-seeks-report-in-8-days/articleshow/132164333.cms',
    publicationDate: '2026-07',
    accessedDate: '2026-07-15',
    category: 'press-report',
    label: {
      mr: 'टाइम्स ऑफ इंडिया (जुलै २०२६) — नालेसफाई चौकशी वृत्त',
      en: 'TOI (July 2026) — Drain Desilting Inquiry Report',
      hi: 'टाइम्स ऑफ इंडिया (जुलाई 2026) — नाला सफाई जांच रिपोर्ट'
    }
  },
  'ie-kalakrida-dance': {
    id: 'ie-kalakrida-dance',
    title: 'Regional Performing Arts & Dance Talent Coverage',
    publisher: 'The Indian Express',
    url: 'https://indianexpress.com/article/lifestyle/art-and-culture/world-dance-league-hip-hop-mumbai-dancers-5220719/',
    publicationDate: '2018-06',
    accessedDate: '2026-07-15',
    category: 'press-report',
    label: {
      mr: 'इंडियन एक्सप्रेस — प्रादेशिक कला व नृत्य वृत्त',
      en: 'Indian Express — Regional Dance & Arts Feature',
      hi: 'इंडियन एक्सप्रेस — क्षेत्रीय कला एवं नृत्य रिपोर्ट'
    }
  },
  'msedcl-portal': {
    id: 'msedcl-portal',
    title: 'Maharashtra State Electricity Distribution Co. Ltd. (MSEDCL)',
    publisher: 'MSEDCL (Mahavitaran)',
    url: 'https://www.mahadiscom.in/',
    accessedDate: '2026-07-15',
    category: 'government-infrastructure',
    label: {
      mr: 'महावितरण (MSEDCL) अधिकृत पोर्टल',
      en: 'MSEDCL Official Utility Portal',
      hi: 'महावितरण (MSEDCL) आधिकारिक पोर्टल'
    }
  },
  'vvcmc-portal': {
    id: 'vvcmc-portal',
    title: 'Vasai–Virar City Municipal Corporation Official Portal',
    publisher: 'VVCMC',
    url: 'https://vvcmc.in/',
    accessedDate: '2026-07-15',
    category: 'municipal-record',
    label: {
      mr: 'वसई-विरार शहर महानगरपालिका पोर्टल',
      en: 'VVCMC Official Municipal Portal',
      hi: 'वसई-विरार शहर महानगरपालिका पोर्टल'
    }
  },
  'palghar-district': {
    id: 'palghar-district',
    title: 'Palghar District Administration Official Portal',
    publisher: 'District Administration, Palghar',
    url: 'https://palghar.gov.in/',
    accessedDate: '2026-07-15',
    category: 'government-infrastructure',
    label: {
      mr: 'पालघर जिल्हा प्रशासन अधिकृत पोर्टल',
      en: 'Palghar District Official Portal',
      hi: 'पालघर जिला प्रशासन आधिकारिक पोर्टल'
    }
  },
  'ie-surya-water': {
    id: 'ie-surya-water',
    title: 'MMRDA Surya Regional Water Supply Project — Bulk Drinking Water Report',
    publisher: 'The Indian Express',
    url: 'https://indianexpress.com/article/cities/mumbai/mmrda-surya-regional-water-supply-project-7693811/',
    publicationDate: '2021-12',
    accessedDate: '2026-11-25',
    category: 'press-report',
    label: {
      mr: 'इंडियन एक्सप्रेस — MMRDA सूर्य पाणी प्रकल्प वृत्त',
      en: 'Indian Express — MMRDA Surya Water Project',
      hi: 'इंडियन एक्सप्रेस — MMRDA सूर्य जल परियोजना रिपोर्ट'
    }
  },
  'ht-surya-water-launch': {
    id: 'ht-surya-water-launch',
    title: 'Surya Dam Begins Water Supply to Vasai–Virar',
    publisher: 'Hindustan Times',
    url: 'https://www.hindustantimes.com/cities/mumbai-news/surya-dam-begins-water-supply-to-vasai-virar-without-inauguration-mhada-hopes-to-get-buyers-for-unsold-flats-101700419149218.html',
    publicationDate: '2023-11',
    accessedDate: '2026-11-25',
    category: 'press-report',
    label: {
      mr: 'हिंदुस्तान टाइम्स — सूर्य धरणातून वसई–विरारला पाणीपुरवठा सुरू',
      en: 'Hindustan Times — Surya Dam Begins Water Supply to Vasai–Virar',
      hi: 'हिंदुस्तान टाइम्स — सूर्य बांध से वसई–विरार को जल आपूर्ति शुरू'
    }
  },
  'ht-surya-water-allocation': {
    id: 'ht-surya-water-allocation',
    title: 'Surya Water Supply Regional Allocation & Sharing Report',
    publisher: 'Hindustan Times',
    url: 'https://www.hindustantimes.com/cities/mumbai-news/thane-eyes-surya-water-mira-bhayandar-says-not-a-drop-will-be-shared-101795113810064.html',
    publicationDate: '2026',
    accessedDate: '2026-11-25',
    category: 'press-report',
    label: {
      mr: 'हिंदुस्तान टाइम्स — सूर्य पाणी वाटप वृत्त',
      en: 'Hindustan Times — Surya Water Allocation Report',
      hi: 'हिंदुस्तान टाइम्स — सूर्य जल आवंटन रिपोर्ट'
    }
  },
  'toi-achole-hospital-land': {
    id: 'toi-achole-hospital-land',
    title: 'Maharashtra Cabinet Nod for Transfer of Vasai Land to VVCMC for Hospital',
    publisher: 'The Times of India',
    url: 'https://timesofindia.indiatimes.com/city/mumbai/cabinet-nod-for-transfer-of-vasai-land-to-vvcmc-for-hospital/articleshow/124073418.cms',
    publicationDate: '2025-09',
    accessedDate: '2026-11-25',
    category: 'press-report',
    label: {
      mr: 'टाइम्स ऑफ इंडिया — आचोळे रुग्णालय जमीन हस्तांतरण वृत्त',
      en: 'Times of India — Vasai Hospital Land Transfer',
      hi: 'टाइम्स ऑफ इंडिया — वसई अस्पताल भूमि हस्तांतरण रिपोर्ट'
    }
  },
  'ht-achole-hospital-land': {
    id: 'ht-achole-hospital-land',
    title: 'VVCMC Gets Land in Achole for 400-Bed Super Speciality Hospital',
    publisher: 'Hindustan Times',
    url: 'https://www.hindustantimes.com/cities/mumbai-news/vcmc-gets-land-in-achole-for-super-speciality-hospital-101758655116264.html',
    publicationDate: '2025-09',
    accessedDate: '2026-11-25',
    category: 'press-report',
    label: {
      mr: 'हिंदुस्तान टाइम्स — आचोळे सुपर स्पेशॅलिटी रुग्णालय वृत्त',
      en: 'Hindustan Times — Achole Super Speciality Hospital',
      hi: 'हिंदुस्तान टाइम्स — आचोले सुपर स्पेशलिटी अस्पताल रिपोर्ट'
    }
  }
};

export const DOSSIER_SOURCE_LIST: SourceRecord[] = Object.values(DOSSIER_SOURCES);

export function getSourcesByIds(ids: string[]): SourceRecord[] {
  return ids.map((id) => DOSSIER_SOURCES[id]).filter((s): s is SourceRecord => Boolean(s));
}
