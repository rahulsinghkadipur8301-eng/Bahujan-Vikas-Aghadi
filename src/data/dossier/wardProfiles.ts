import type { LocalizedText, OfficeZone } from './types.ts';

export interface WardGeoProfile {
  wardNumber: number;
  zone: Exclude<OfficeZone, 'Boisar & Palghar'>;
  zoneLabel: LocalizedText;
  constituency: '132-Nalasopara' | '133-Vasai';
  constituencyLabel: LocalizedText;
  areaTitle: LocalizedText;
  localities: LocalizedText[];
  pinCodes: string[];
  /** Accurate WGS84 centroid inside Vasai–Virar–Nalasopara–Naigaon */
  lat: number;
  lng: number;
  /** References exact IDs in DEVELOPMENT_PROJECTS (`developmentDossier.ts`) */
  projectIds: string[];
  /** Concise grounded ward-level infrastructure & civic priorities */
  localCivicHighlights: LocalizedText[];
}

/**
 * Geographic Ward Profiles for all 19 BVA-represented VVCMC Wards (70 Elected Nagarsevaks, Jan 2026 Mandate).
 * Coordinates represent accurate WGS84 centroids across Virar, Nalasopara, Vasai, and Naigaon
 * for browser geolocation matching and nearest Jansampark office calculation.
 */
export const WARD_GEO_PROFILES: readonly WardGeoProfile[] = [
  {
    wardNumber: 1,
    zone: 'Virar West',
    zoneLabel: { mr: 'विरार पश्चिम (उत्तर व किनारपट्टी)', en: 'Virar West (North & Coastal Belt)', hi: 'विरार पश्चिम (उत्तर एवं तटीय क्षेत्र)' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'अर्नाळा, आगाशी व विरार पश्चिम उत्तर', en: 'Arnala, Agashi & North Virar West', hi: 'अर्नाला, आगाशी एवं उत्तर विरार पश्चिम' },
    localities: [
      { mr: 'अर्नाळा', en: 'Arnala', hi: 'अर्नाला' },
      { mr: 'आगाशी', en: 'Agashi', hi: 'आगाशी' },
      { mr: 'नवापूर', en: 'Navapur', hi: 'नवापुर' },
      { mr: 'वाटार', en: 'Vatar', hi: 'वाटार' },
      { mr: 'राजोडी रोड', en: 'Rajodi Road', hi: 'राजोडी रोड' }
    ],
    pinCodes: ['401301', '401302', '401303'],
    lat: 19.4685,
    lng: 72.7645,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'public-amenities-environment', 'drainage-flooding-challenges'],
    localCivicHighlights: [
      {
        mr: 'सूर्य प्रादेशिक पाणीपुरवठा (१७० MLD VVCMC वाटप) वितरण जाळे विस्तार',
        en: 'Surya Regional Water Supply (170 MLD VVCMC share) distribution expansion toward coastal wards',
        hi: 'सूर्य क्षेत्रीय जल आपूर्ति (170 MLD VVCMC हिस्सा) का तटीय वार्डों में वितरण विस्तार'
      },
      {
        mr: 'आगाशी–अर्नाळा किनारपट्टी रस्ते सुधारणा व पावसाळी निचरा व्यवस्था',
        en: 'Agashi–Arnala coastal road strengthening and monsoon stormwater drainage upgrades',
        hi: 'आगाशी–अर्नाला तटीय सड़क सुदृढ़ीकरण एवं मानसून जल निकासी सुधार'
      }
    ]
  },
  {
    wardNumber: 3,
    zone: 'Virar West',
    zoneLabel: { mr: 'विरार पश्चिम', en: 'Virar West', hi: 'विरार पश्चिम' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'ग्लोबल सिटी, चिखलडोंगरे व डोंगरपाडा', en: 'Global City, Chikhaldongre & Dongarpada', hi: 'ग्लोबल सिटी, चिखलडोंगरे एवं डोंगरपाडा' },
    localities: [
      { mr: 'ग्लोबल सिटी', en: 'Global City', hi: 'ग्लोबल सिटी' },
      { mr: 'चिखलडोंगरे', en: 'Chikhaldongre', hi: 'चिखलडोंगरे' },
      { mr: 'डोंगरपाडा', en: 'Dongarpada', hi: 'डोंगरपाडा' },
      { mr: 'याझू पार्क परिसर', en: 'Yazoo Park Area', hi: 'याज़ू पार्क क्षेत्र' },
      { mr: 'नारिंगी बायपास (प.)', en: 'Naringi Bypass West', hi: 'नारिंगी बाईपास पश्चिम' }
    ],
    pinCodes: ['401303'],
    lat: 19.4648,
    lng: 72.7968,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'public-amenities-environment', 'vvcmc-municipal-governance'],
    localCivicHighlights: [
      {
        mr: 'ग्लोबल सिटी व विरार पश्चिम उच्च घनता संकुलांसाठी नियमित सूर्य पाणीपुरवठा',
        en: 'Bulk Surya drinking-water supply serving Global City and high-density Virar West townships',
        hi: 'ग्लोबल सिटी एवं विरार पश्चिम की बड़ी आवासीय कॉलोनियों के लिए सूर्य पेयजल आपूर्ति'
      },
      {
        mr: 'प्रमुख अंतर्गत रस्ते काँक्रिटीकरण व उद्यान-क्रीडा सुविधा विकास',
        en: 'Arterial internal road concretisation proposals and civic park amenities',
        hi: 'प्रमुख आंतरिक सड़कों का कंक्रीटीकरण प्रस्ताव एवं नागरिक उद्यान सुविधाएं'
      }
    ]
  },
  {
    wardNumber: 4,
    zone: 'Virar East',
    zoneLabel: { mr: 'विरार पूर्व', en: 'Virar East', hi: 'विरार पूर्व' },
    constituency: '132-Nalasopara',
    constituencyLabel: { mr: '१३२ — नालासोपारा विधानसभा मतदारसंघ', en: '132 — Nalasopara Assembly Constituency', hi: '132 — नालासोपारा विधानसभा क्षेत्र' },
    areaTitle: { mr: 'मनवेलपाडा, फुलपाडा, जीवदानी रोड व चंदनसार', en: 'Manvelpada, Phoolpada, Jivdani Road & Chandansar', hi: 'मनवेलपाडा, फुलपाडा, जीवदानी रोड एवं चंदनसार' },
    localities: [
      { mr: 'मनवेलपाडा', en: 'Manvelpada', hi: 'मनवेलपाडा' },
      { mr: 'फुलपाडा', en: 'Phoolpada', hi: 'फुलपाडा' },
      { mr: 'जीवदानी रोड', en: 'Jivdani Road', hi: 'जीवदानी रोड' },
      { mr: 'चंदनसार', en: 'Chandansar', hi: 'चंदनसार' },
      { mr: 'नारिंगी फाटा', en: 'Naringi Phata', hi: 'नारिंगी फाटा' }
    ],
    pinCodes: ['401305'],
    lat: 19.4622,
    lng: 72.8195,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'healthcare-infrastructure', 'drainage-flooding-challenges'],
    localCivicHighlights: [
      {
        mr: 'विरार पूर्व–पश्चिम उड्डाणपूल व स्टेशन जोडमार्ग वाहतूक सुधारणा',
        en: 'Virar East–West rail overbridge connectivity and arterial station feeder road improvements',
        hi: 'विरार पूर्व–पश्चिम फ्लाईओवर संपर्क एवं स्टेशन फीडर रोड सुधार'
      },
      {
        mr: 'मनवेलपाडा–जीवदानी परिसरातील नालेसफाई व पावसाळी पाणी निचरा प्रकल्प',
        en: 'Monsoon nallah clearance and drainage works across Manvelpada and Jivdani foothill belt',
        hi: 'मनवेलपाडा और जीवदानी तलहटी क्षेत्र में मानसून नाला सुधार व जल निकासी'
      }
    ]
  },
  {
    wardNumber: 6,
    zone: 'Virar East',
    zoneLabel: { mr: 'विरार पूर्व', en: 'Virar East', hi: 'विरार पूर्व' },
    constituency: '132-Nalasopara',
    constituencyLabel: { mr: '१३२ — नालासोपारा विधानसभा मतदारसंघ', en: '132 — Nalasopara Assembly Constituency', hi: '132 — नालासोपारा विधानसभा क्षेत्र' },
    areaTitle: { mr: 'कोपरी, सहकार नगर व विरार पूर्व स्थानक परिसर', en: 'Kopri, Sahakar Nagar & Virar East Station Belt', hi: 'कोपरी, सहकार नगर एवं विरार पूर्व स्टेशन क्षेत्र' },
    localities: [
      { mr: 'कोपरी (विरार पूर्व)', en: 'Kopri Virar East', hi: 'कोपरी (विरार पूर्व)' },
      { mr: 'सहकार नगर', en: 'Sahakar Nagar', hi: 'सहकार नगर' },
      { mr: 'विरार पूर्व स्टेशन रोड', en: 'Virar East Station Road', hi: 'विरार पूर्व स्टेशन रोड' },
      { mr: 'कारगिल नगर', en: 'Kargil Nagar', hi: 'कारगिल नगर' }
    ],
    pinCodes: ['401305'],
    lat: 19.4508,
    lng: 72.8164,
    projectIds: ['roads-bridges-connectivity', 'surya-water-supply', 'healthcare-infrastructure', 'electricity-utilities'],
    localCivicHighlights: [
      {
        mr: 'विरार पूर्व स्थानक परिसर रस्ते काँक्रिटीकरण व प्रवासी सुविधा',
        en: 'Virar East station-area road concretisation and commuter access improvements',
        hi: 'विरार पूर्व स्टेशन क्षेत्र सड़क कंक्रीटीकरण एवं यात्री सुविधा सुधार'
      },
      {
        mr: 'प्राथमिक आरोग्य केंद्रे व महापालिका नागरी सेवा बळकटीकरण',
        en: 'Municipal urban health clinic access and civic utility upgrades',
        hi: 'नगर निगम शहरी स्वास्थ्य केंद्र एवं नागरिक उपयोगिता उन्नयन'
      }
    ]
  },
  {
    wardNumber: 7,
    zone: 'Virar West',
    zoneLabel: { mr: 'विरार पश्चिम', en: 'Virar West', hi: 'विरार पश्चिम' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'बोळींज नाका, विवा कॉलेज रोड व म्हाडा कॉलनी', en: 'Bolinj Naka, VIVA College Road & MHADA Colony', hi: 'बोलिंज नाका, विवा कॉलेज रोड एवं म्हाडा कॉलोनी' },
    localities: [
      { mr: 'बोळींज नाका', en: 'Bolinj Naka', hi: 'बोलिंज नाका' },
      { mr: 'बोळींज', en: 'Bolinj', hi: 'बोलिंज' },
      { mr: 'विवा कॉलेज रोड', en: 'VIVA College Road', hi: 'विवा कॉलेज रोड' },
      { mr: 'म्हाडा कॉलनी (विरार)', en: 'MHADA Colony Virar', hi: 'म्हाडा कॉलोनी (विरार)' },
      { mr: 'खरोडी', en: 'Kharodi', hi: 'खरोडी' }
    ],
    pinCodes: ['401303'],
    lat: 19.4525,
    lng: 72.7945,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'public-amenities-environment', 'vvcmc-municipal-governance'],
    localCivicHighlights: [
      {
        mr: 'म्हाडा व बोळींज संकुलांसाठी १५ नोव्हेंबर २०२३ पासून सूर्य पाणीपुरवठा',
        en: 'Regular Surya water distribution benefiting MHADA and Bolinj residential sectors since Nov 2023',
        hi: 'नवंबर 2023 से म्हाडा एवं बोलिंज आवासीय क्षेत्रों के लिए नियमित सूर्य जल आपूर्ति'
      },
      {
        mr: 'बोळींज महापालिका प्रभाग कार्यालय परिसर व शैक्षणिक-क्रीडा केंद्र जोडमार्ग',
        en: 'Municipal ward office precinct connectivity and VIVA educational/sports hub roads',
        hi: 'नगर निगम प्रभाग कार्यालय परिसर संपर्क एवं विवा शैक्षणिक-क्रीड़ा केंद्र मार्ग'
      }
    ]
  },
  {
    wardNumber: 8,
    zone: 'Virar West',
    zoneLabel: { mr: 'विरार पश्चिम', en: 'Virar West', hi: 'विरार पश्चिम' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'दत्त मंदिर रोड, वर्तक रोड, गोकुळ टाऊनशिप व यशवंत नगर', en: 'Datta Mandir Road, Vartak Road, Gokul Township & Yashwant Nagar', hi: 'दत्त मंदिर रोड, वर्तक रोड, गोकुल टाउनशिप एवं यशवंत नगर' },
    localities: [
      { mr: 'दत्त मंदिर रोड', en: 'Datta Mandir Road', hi: 'दत्त मंदिर रोड' },
      { mr: 'वर्तक रोड', en: 'Vartak Road', hi: 'वर्तक रोड' },
      { mr: 'गोकुळ टाऊनशिप', en: 'Gokul Township', hi: 'गोकुल टाउनशिप' },
      { mr: 'यशवंत नगर (विरार)', en: 'Yashwant Nagar Virar', hi: 'यशवंत नगर (विरार)' },
      { mr: 'विरार पश्चिम स्टेशन', en: 'Virar West Station', hi: 'विरार पश्चिम स्टेशन' }
    ],
    pinCodes: ['401303'],
    lat: 19.4559,
    lng: 72.8058,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'public-amenities-environment', 'healthcare-infrastructure'],
    localCivicHighlights: [
      {
        mr: 'बविआ मध्यवर्ती मुख्यालय परिसर, नागरी उद्याने व विरार कला–क्रीडा व्यासपीठ',
        en: 'Central Virar West civic core, parks, and Kala-Krida sports & cultural venues',
        hi: 'मध्य विरार पश्चिम नागरिक केंद्र, उद्यान एवं कला-क्रीड़ा खेल-सांस्कृतिक स्थल'
      },
      {
        mr: 'विरार पश्चिम स्टेशन रोड काँक्रिटीकरण व भूमीगत वीजवाहिन्या सुधारणा',
        en: 'Station-road concretisation plans and urban utility modernisation',
        hi: 'स्टेशन रोड कंक्रीटीकरण योजना एवं शहरी उपयोगिता आधुनिकीकरण'
      }
    ]
  },
  {
    wardNumber: 9,
    zone: 'Nalasopara West',
    zoneLabel: { mr: 'विरार–नालासोपारा पश्चिम सीमारेषा', en: 'Virar–Nalasopara West Corridor', hi: 'विरार–नालासोपारा पश्चिम कॉरिडोर' },
    constituency: '132-Nalasopara',
    constituencyLabel: { mr: '१३२ — नालासोपारा विधानसभा मतदारसंघ', en: '132 — Nalasopara Assembly Constituency', hi: '132 — नालासोपारा विधानसभा क्षेत्र' },
    areaTitle: { mr: 'निळेमोरे, पाटणकर पार्क व सोपारा गाव', en: 'Nilemore, Patankar Park & Sopara Gaon', hi: 'निलेमोरे, पाटणकर पार्क एवं सोपारा गांव' },
    localities: [
      { mr: 'निळेमोरे', en: 'Nilemore', hi: 'निलेमोरे' },
      { mr: 'पाटणकर पार्क', en: 'Patankar Park', hi: 'पाटणकर पार्क' },
      { mr: 'सोपारा गाव', en: 'Sopara Gaon', hi: 'सोपारा गांव' },
      { mr: 'श्रीप्रस्थ', en: 'Shreeprastha', hi: 'श्रीप्रस्थ' },
      { mr: 'हनुमान नगर (प.)', en: 'Hanuman Nagar West', hi: 'हनुमान नगर पश्चिम' }
    ],
    pinCodes: ['401203'],
    lat: 19.4315,
    lng: 72.8012,
    projectIds: ['surya-water-supply', 'drainage-flooding-challenges', 'roads-bridges-connectivity', 'vvcmc-municipal-governance'],
    localCivicHighlights: [
      {
        mr: 'निळेमोरे व पाटणकर पार्क सखल भागातील पावसाळी पाणी निचरा प्रकल्प',
        en: 'Monsoon flood-mitigation and stormwater drainage upgrades for Nilemore & Patankar Park',
        hi: 'निलेमोरे और पाटणकर पार्क के निचले क्षेत्रों हेतु मानसून जल निकासी सुधार'
      },
      {
        mr: 'प्राचीन सोपारा स्तूप वारसा परिसर व विरार–नालासोपारा लिंक रोड',
        en: 'Sopara heritage precinct access and Virar–Nalasopara West link corridor',
        hi: 'प्राचीन सोपारा विरासत क्षेत्र एवं विरार–नालासोपारा पश्चिम लिंक मार्ग'
      }
    ]
  },
  {
    wardNumber: 12,
    zone: 'Nalasopara West',
    zoneLabel: { mr: 'नालासोपारा पश्चिम', en: 'Nalasopara West', hi: 'नालासोपारा पश्चिम' },
    constituency: '132-Nalasopara',
    constituencyLabel: { mr: '१३२ — नालासोपारा विधानसभा मतदारसंघ', en: '132 — Nalasopara Assembly Constituency', hi: '132 — नालासोपारा विधानसभा क्षेत्र' },
    areaTitle: { mr: 'फन फिएस्टा, चक्रधर नगर, समेळपाडा व स्टेशन रोड (प.)', en: 'Fun Fiesta Belt, Chakradhar Nagar & Samel Pada', hi: 'फन फिएस्टा, चक्रधर नगर एवं समेलपाडा' },
    localities: [
      { mr: 'चक्रधर नगर', en: 'Chakradhar Nagar', hi: 'चक्रधर नगर' },
      { mr: 'समेळपाडा', en: 'Samel Pada', hi: 'समेलपाडा' },
      { mr: 'फन फिएस्टा रोड', en: 'Fun Fiesta Road', hi: 'फन फिएस्टा रोड' },
      { mr: 'यशवंत गौरव', en: 'Yashwant Gaurav', hi: 'यशवंत गौरव' },
      { mr: 'नालासोपारा पश्चिम स्टेशन', en: 'Nalasopara West Station', hi: 'नालासोपारा पश्चिम स्टेशन' }
    ],
    pinCodes: ['401203'],
    lat: 19.4178,
    lng: 72.8112,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'drainage-flooding-challenges', 'healthcare-infrastructure'],
    localCivicHighlights: [
      {
        mr: 'नालासोपारा पश्चिम मुख्य रस्ते काँक्रिटीकरण व पूर्व–पश्चिम जोडणी',
        en: 'Nalasopara West main arterial road concretisation and East–West rail-bridge access',
        hi: 'नालासोपारा पश्चिम मुख्य सड़क कंक्रीटीकरण एवं पूर्व–पश्चिम संपर्क सुधार'
      },
      {
        mr: 'सूर्य पाणीपुरवठा वितरण वाढ व पावसाळी निचरा नलिका दुरुस्ती',
        en: 'Expanded Surya drinking-water supply and monsoon stormwater drainage improvements',
        hi: 'सूर्य पेयजल वितरण विस्तार एवं मानसून नाला निकासी सुदृढ़ीकरण'
      }
    ]
  },
  {
    wardNumber: 13,
    zone: 'Nalasopara West',
    zoneLabel: { mr: 'नालासोपारा पश्चिम (हरित व किनारी पट्टा)', en: 'Nalasopara West (Green & Coastal Belt)', hi: 'नालासोपारा पश्चिम (हरित एवं तटीय पट्टी)' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'गास, उमराळे, कळंब व राजोडी किनारी परिसर', en: 'Gass, Umrale, Kalamb & Rajodi Coastal Belt', hi: 'गास, उमराले, कलंब एवं राजोडी तटीय क्षेत्र' },
    localities: [
      { mr: 'गास गाव', en: 'Gass Village', hi: 'गास गांव' },
      { mr: 'उमराळे', en: 'Umrale', hi: 'उमराले' },
      { mr: 'कळंब बीच', en: 'Kalamb Beach', hi: 'कलंब बीच' },
      { mr: 'राजोडी', en: 'Rajodi', hi: 'राजोडी' },
      { mr: 'वाघोली (वसई)', en: 'Wagholi Vasai', hi: 'वाघोली (वसई)' }
    ],
    pinCodes: ['401203', '401301'],
    lat: 19.4135,
    lng: 72.7745,
    projectIds: ['surya-water-supply', 'public-amenities-environment', 'roads-bridges-connectivity', 'electricity-utilities'],
    localCivicHighlights: [
      {
        mr: 'हरित वसई गावठाण व किनारी पर्यटन मार्ग संवर्धन',
        en: 'Green belt village road conservation and Rajodi–Kalamb coastal access corridors',
        hi: 'हरित वसई गांवठाण मार्ग संरक्षण एवं राजोडी–कलंब तटीय संपर्क'
      },
      {
        mr: 'ग्रामीण–शहरी पाणीपुरवठा व वीज पायाभूत सुविधा सुधारणा',
        en: 'Drinking-water pipeline reach and reliable coastal electricity feeder upgrades',
        hi: 'पेयजल पाइपलाइन विस्तार एवं तटीय विद्युत आपूर्ति सुधार'
      }
    ]
  },
  {
    wardNumber: 14,
    zone: 'Nalasopara East',
    zoneLabel: { mr: 'नालासोपारा पूर्व', en: 'Nalasopara East', hi: 'नालासोपारा पूर्व' },
    constituency: '132-Nalasopara',
    constituencyLabel: { mr: '१३२ — नालासोपारा विधानसभा मतदारसंघ', en: '132 — Nalasopara Assembly Constituency', hi: '132 — नालासोपारा विधानसभा क्षेत्र' },
    areaTitle: { mr: 'आचोळे रोड, प्रगती नगर व तुळींज', en: 'Achole Road, Pragati Nagar & Tulinj', hi: 'आचोले रोड, प्रगति नगर एवं तुलिंज' },
    localities: [
      { mr: 'आचोळे रोड', en: 'Achole Road', hi: 'आचोले रोड' },
      { mr: 'प्रगती नगर', en: 'Pragati Nagar', hi: 'प्रगति नगर' },
      { mr: 'तुळींज', en: 'Tulinj', hi: 'तुलिंज' },
      { mr: 'नागिनदास पाडा', en: 'Nagindas Pada', hi: 'नागिनदास पाडा' },
      { mr: 'नालासोपारा पूर्व स्थानक', en: 'Nalasopara East Station', hi: 'नालासोपारा पूर्व स्टेशन' }
    ],
    pinCodes: ['401209'],
    lat: 19.4192,
    lng: 72.8255,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'drainage-flooding-challenges', 'healthcare-infrastructure'],
    localCivicHighlights: [
      {
        mr: 'आचोळे रोड व तुळींज परिसरात काँक्रीट रस्ते व पावसाळी निचरा प्राधान्य',
        en: 'Priority road concretisation and stormwater drainage works across Achole & Tulinj',
        hi: 'आचोले रोड और तुलिंज में सड़क कंक्रीटीकरण एवं मानसून जल निकासी प्राथमिकता'
      },
      {
        mr: 'नालासोपारा पूर्व दाट लोकवस्तीसाठी सूर्य पाणीपुरवठा व आरोग्य सुविधा',
        en: 'Surya water augmentation and municipal health-center coverage for Nalasopara East',
        hi: 'नालासोपारा पूर्व की घनी आबादी हेतु सूर्य जल आपूर्ति एवं शहरी स्वास्थ्य सेवा'
      }
    ]
  },
  {
    wardNumber: 19,
    zone: 'Nalasopara East',
    zoneLabel: { mr: 'नालासोपारा पूर्व', en: 'Nalasopara East', hi: 'नालासोपारा पूर्व' },
    constituency: '132-Nalasopara',
    constituencyLabel: { mr: '१३२ — नालासोपारा विधानसभा मतदारसंघ', en: '132 — Nalasopara Assembly Constituency', hi: '132 — नालासोपारा विधानसभा क्षेत्र' },
    areaTitle: { mr: 'ओसवाल नगरी, सेंट्रल पार्क, विजय नगर व मोरेगाव', en: 'Oswal Nagari, Central Park, Vijay Nagar & Moregaon', hi: 'ओसवाल नगरी, सेंट्रल पार्क, विजय नगर एवं मोरेगांव' },
    localities: [
      { mr: 'ओसवाल नगरी', en: 'Oswal Nagari', hi: 'ओसवाल नगरी' },
      { mr: 'सेंट्रल पार्क', en: 'Central Park', hi: 'सेंट्रल पार्क' },
      { mr: 'विजय नगर', en: 'Vijay Nagar', hi: 'विजय नगर' },
      { mr: 'मोरेगाव', en: 'Moregaon', hi: 'मोरेगांव' },
      { mr: 'संकेश्वर नगर', en: 'Sankheshwar Nagar', hi: 'संकेश्वर नगर' }
    ],
    pinCodes: ['401209'],
    lat: 19.4272,
    lng: 72.8282,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'public-amenities-environment', 'drainage-flooding-challenges'],
    localCivicHighlights: [
      {
        mr: 'ओसवाल नगरी–सेंट्रल पार्क अंतर्गत मुख्य रस्ते व महापालिका उद्याने',
        en: 'Oswal Nagari & Central Park main road concretisation and public green spaces',
        hi: 'ओसवाल नगरी और सेंट्रल पार्क प्रमुख सड़कों का कंक्रीटीकरण एवं नागरिक उद्यान'
      },
      {
        mr: 'मोरेगाव तलाव संवर्धन व उच्च दाब पाणीपुरवठा सुधारणा',
        en: 'Moregaon lakefront environment care and boosted drinking-water distribution',
        hi: 'मोरेगांव झील संरक्षण एवं उन्नत पेयजल वितरण व्यवस्था'
      }
    ]
  },
  {
    wardNumber: 20,
    zone: 'Nalasopara East',
    zoneLabel: { mr: 'नालासोपारा पूर्व (महामार्ग पट्टा)', en: 'Nalasopara East (Highway Belt)', hi: 'नालासोपारा पूर्व (हाईवे पट्टी)' },
    constituency: '132-Nalasopara',
    constituencyLabel: { mr: '१३२ — नालासोपारा विधानसभा मतदारसंघ', en: '132 — Nalasopara Assembly Constituency', hi: '132 — नालासोपारा विधानसभा क्षेत्र' },
    areaTitle: { mr: 'पेल्हार, धनीव बाग, बिलालपाडा व संतोष भुवन', en: 'Pelhar, Dhaniv Baug, Bilalpada & Santosh Bhuvan', hi: 'पेल्हार, धनीव बाग, बिलालपाडा एवं संतोष भुवन' },
    localities: [
      { mr: 'पेल्हार', en: 'Pelhar', hi: 'पेल्हार' },
      { mr: 'धनीव बाग', en: 'Dhaniv Baug', hi: 'धनीव बाग' },
      { mr: 'बिलालपाडा', en: 'Bilalpada', hi: 'बिलालपाडा' },
      { mr: 'संतोष भुवन', en: 'Santosh Bhuvan', hi: 'संतोष भुवन' },
      { mr: 'अलबेला नगर', en: 'Albela Nagar', hi: 'अलबेला नगर' }
    ],
    pinCodes: ['401208', '401209'],
    lat: 19.4235,
    lng: 72.8515,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'healthcare-infrastructure', 'electricity-utilities'],
    localCivicHighlights: [
      {
        mr: 'पेल्हार धरण परिसर व मुंबई–अहमदाबाद महामार्ग (NH-48) जोडणी कॉरिडॉर',
        en: 'Pelhar reservoir belt and Mumbai–Ahmedabad Highway (NH-48) connector corridors',
        hi: 'पेल्हार जलाशय क्षेत्र एवं मुंबई–अहमदाबाद हाईवे (NH-48) संपर्क कॉरिडोर'
      },
      {
        mr: 'धनीव बाग व बिलालपाडा भागातील वीजपुरवठा व पाणीवितरण बळकटीकरण',
        en: 'Utility infrastructure and drinking-water network expansion for Dhaniv Baug & Bilalpada',
        hi: 'धनीव बाग एवं बिलालपाडा में विद्युत और पेयजल नेटवर्क सुदृढ़ीकरण'
      }
    ]
  },
  {
    wardNumber: 21,
    zone: 'Vasai East',
    zoneLabel: { mr: 'वसई पूर्व', en: 'Vasai East', hi: 'वसई पूर्व' },
    constituency: '132-Nalasopara',
    constituencyLabel: { mr: '१३२ — नालासोपारा विधानसभा मतदारसंघ', en: '132 — Nalasopara Assembly Constituency', hi: '132 — नालासोपारा विधानसभा क्षेत्र' },
    areaTitle: { mr: 'वालीव, सातीवली, गोखिवरे व एव्हरशाईन पूर्व', en: 'Waliv, Sativali, Gokhivare & Vasai East Industrial Belt', hi: 'वालीव, सातीवली, गोखिवरे एवं वसई पूर्व औद्योगिक क्षेत्र' },
    localities: [
      { mr: 'वालीव', en: 'Waliv', hi: 'वालीव' },
      { mr: 'सातीवली', en: 'Sativali', hi: 'सातीवली' },
      { mr: 'गोखिवरे', en: 'Gokhivare', hi: 'गोखिवरे' },
      { mr: 'तुंगारेश्वर फाटा', en: 'Tungareshwar Phata', hi: 'तुंगारेश्वर फाटा' },
      { mr: 'फादरवाडी', en: 'Fatherwadi', hi: 'फादरवाडी' }
    ],
    pinCodes: ['401208'],
    lat: 19.3995,
    lng: 72.8565,
    projectIds: ['roads-bridges-connectivity', 'surya-water-supply', 'electricity-utilities', 'drainage-flooding-challenges'],
    localCivicHighlights: [
      {
        mr: 'वालीव–सातीवली औद्योगिक व रहिवासी भागासाठी ३८ किमी रिंग रोड व काँक्रीट रस्ते योजना',
        en: 'Industrial-residential road concretisation and 38 km ring-road connectivity plan',
        hi: 'वालीव–सातीवली औद्योगिक व आवासीय क्षेत्रों हेतु कंक्रीट सड़क व 38 किमी रिंग रोड योजना'
      },
      {
        mr: 'तुंगारेश्वर नाला निचरा सुधारणा व सूर्य जलवाहिनी वितरण',
        en: 'Tungareshwar foothill drainage mitigation and bulk water connectivity',
        hi: 'तुंगारेश्वर तलहटी नाला सुधार एवं सूर्य जल पाइपलाइन वितरण'
      }
    ]
  },
  {
    wardNumber: 24,
    zone: 'Vasai West',
    zoneLabel: { mr: 'वसई पश्चिम (पूर्व–मध्य क्षेत्र)', en: 'Vasai West (Central–East)', hi: 'वसई पश्चिम (मध्य-पूर्व क्षेत्र)' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'एव्हरशाईन सिटी, वसंत नगरी, आंबाडी रोड व मधूबन', en: 'Evershine City, Vasant Nagari, Ambadi Road & Madhuban', hi: 'एवरशाइन सिटी, वसंत नगरी, अंबाडी रोड एवं मधुबन' },
    localities: [
      { mr: 'एव्हरशाईन सिटी', en: 'Evershine City', hi: 'एवरशाइन सिटी' },
      { mr: 'वसंत नगरी', en: 'Vasant Nagari', hi: 'वसंत नगरी' },
      { mr: 'आंबाडी रोड', en: 'Ambadi Road', hi: 'अंबाडी रोड' },
      { mr: 'मधूबन टाऊनशिप', en: 'Madhuban Township', hi: 'मधुबन टाउनशिप' },
      { mr: 'वसई पूर्व–पश्चिम लिंक', en: 'Vasai East–West Link', hi: 'वसई पूर्व–पश्चिम लिंक' }
    ],
    pinCodes: ['401208', '401202'],
    lat: 19.3868,
    lng: 72.8335,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'public-amenities-environment', 'vvcmc-municipal-governance'],
    localCivicHighlights: [
      {
        mr: 'एव्हरशाईन सिटी व वसंत नगरी संकुलांसाठी सूर्य पाणीपुरवठा व नागरी उद्याने',
        en: 'Surya drinking-water supply and landscaped civic parks for Evershine City & Vasant Nagari',
        hi: 'एवरशाइन सिटी व वसंत नगरी हेतु सूर्य पेयजल आपूर्ति एवं नागरिक उद्यान'
      },
      {
        mr: 'आंबाडी रोड व स्टेशन जोडमार्गांचे काँक्रिटीकरण व पावसाळी निचरा',
        en: 'Ambadi Road arterial concretisation and monsoon stormwater upgrades',
        hi: 'अंबाडी रोड मुख्य मार्ग कंक्रीटीकरण एवं मानसून जल निकासी उन्नयन'
      }
    ]
  },
  {
    wardNumber: 25,
    zone: 'Vasai West',
    zoneLabel: { mr: 'वसई पश्चिम (मध्य)', en: 'Vasai West (Central)', hi: 'वसई पश्चिम (मध्य)' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'माणिकपूर, नवघर, चुळणा व सुयोग नगर', en: 'Manickpur, Navghar, Chulna & Suyog Nagar', hi: 'माणिकपुर, नवघर, चुलना एवं सुयोग नगर' },
    localities: [
      { mr: 'माणिकपूर', en: 'Manickpur', hi: 'माणिकपुर' },
      { mr: 'नवघर (वसई)', en: 'Navghar Vasai', hi: 'नवघर (वसई)' },
      { mr: 'चुळणा', en: 'Chulna', hi: 'चुलना' },
      { mr: 'सुयोग नगर', en: 'Suyog Nagar', hi: 'सुयोग नगर' },
      { mr: 'वसई रोड स्थानक (प.)', en: 'Vasai Road Station West', hi: 'वसई रोड स्टेशन पश्चिम' }
    ],
    pinCodes: ['401202'],
    lat: 19.3765,
    lng: 72.8255,
    projectIds: ['roads-bridges-connectivity', 'surya-water-supply', 'healthcare-infrastructure', 'public-amenities-environment'],
    localCivicHighlights: [
      {
        mr: 'वसई रोड स्थानक (पश्चिम) व माणिकपूर मुख्य बाजारपेठ रस्ते सुधारणा',
        en: 'Vasai Road Station West commuter corridor and Manickpur arterial road upgrades',
        hi: 'वसई रोड स्टेशन पश्चिम यात्री कॉरिडोर एवं माणिकपुर मुख्य सड़क सुधार'
      },
      {
        mr: 'शासकीय–महापालिका आरोग्य केंद्रे व वसई कला–क्रीडा सांस्कृतिक व्यासपीठ',
        en: 'Municipal healthcare facilities and Vasai Kala-Krida cultural/sports grounds',
        hi: 'नगर निगम स्वास्थ्य सुविधाएँ एवं वसई कला–क्रीड़ा सांस्कृतिक-खेल मैदान'
      }
    ]
  },
  {
    wardNumber: 26,
    zone: 'Vasai West',
    zoneLabel: { mr: 'वसई पश्चिम', en: 'Vasai West', hi: 'वसई पश्चिम' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'आनंद नगर, बारामपूर, पापडी व बंगली', en: 'Anand Nagar, Barampur, Papdy & Bangli', hi: 'आनंद नगर, बारामपुर, पापडी एवं बंगली' },
    localities: [
      { mr: 'आनंद नगर (वसई)', en: 'Anand Nagar Vasai', hi: 'आनंद नगर (वसई)' },
      { mr: 'बारामपूर', en: 'Barampur', hi: 'बारामपुर' },
      { mr: 'पापडी', en: 'Papdy', hi: 'पापडी' },
      { mr: 'बंगली', en: 'Bangli', hi: 'बंगली' },
      { mr: 'अंबाडी नाका', en: 'Ambadi Naka', hi: 'अंबाडी नाका' }
    ],
    pinCodes: ['401202', '401207'],
    lat: 19.3652,
    lng: 72.8165,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'public-amenities-environment', 'vvcmc-municipal-governance'],
    localCivicHighlights: [
      {
        mr: 'पापडी–बंगली रस्ते काँक्रिटीकरण व तलाव संवर्धन उपक्रम',
        en: 'Papdy–Bangli internal road concretisation and historic pond conservation',
        hi: 'पापडी–बंगली आंतरिक सड़क कंक्रीटीकरण एवं ऐतिहासिक तालाब संरक्षण'
      },
      {
        mr: 'सूर्य पाणीपुरवठा नियमितीकरण व महापालिका नागरी सेवा केंद्र',
        en: 'Surya water-pressure balancing and municipal citizen service delivery',
        hi: 'सूर्य पेयजल दाब संतुलन एवं नगर निगम नागरिक सेवा केंद्र'
      }
    ]
  },
  {
    wardNumber: 27,
    zone: 'Vasai West',
    zoneLabel: { mr: 'वसई पश्चिम (ऐतिहासिक किल्ला परिसर)', en: 'Vasai West (Historic Fort Belt)', hi: 'वसई पश्चिम (ऐतिहासिक किला क्षेत्र)' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'सांडोर, पारनाका, वसई गाव व किल्ला बंदर (वसई किल्ला)', en: 'Sandor, Parnaka, Vasai Gaon & Killa Bunder (Vasai Fort)', hi: 'सांडोर, पारनाका, वसई गांव एवं किला बंदर (वसई किला)' },
    localities: [
      { mr: 'सांडोर', en: 'Sandor', hi: 'सांडोर' },
      { mr: 'पारनाका', en: 'Parnaka', hi: 'पारनाका' },
      { mr: 'वसई गाव', en: 'Vasai Gaon', hi: 'वसई गांव' },
      { mr: 'किल्ला बंदर (वसई किल्ला)', en: 'Killa Bunder Vasai Fort', hi: 'किला बंदर (वसई किला)' },
      { mr: 'पाचूबंदर', en: 'Pachubunder', hi: 'पाचूबंदर' }
    ],
    pinCodes: ['401201'],
    lat: 19.3425,
    lng: 72.8118,
    projectIds: ['public-amenities-environment', 'surya-water-supply', 'roads-bridges-connectivity', 'healthcare-infrastructure'],
    localCivicHighlights: [
      {
        mr: 'वसई किल्ला व चिमाजी अप्पा स्मारक वारसा परिसर नागरी सुविधा व पर्यटन मार्ग',
        en: 'Vasai Fort & Chimaji Appa Memorial heritage precinct access roads and civic upkeep',
        hi: 'वसई किला एवं चिमाजी अप्पा स्मारक विरासत क्षेत्र संपर्क मार्ग व नागरिक सुविधाएँ'
      },
      {
        mr: 'पाचूबंदर–पारनाका किनारी वस्ती पाणीपुरवठा व आरोग्य सेवा विस्तार',
        en: 'Coastal fishing-community drinking water and municipal healthcare access',
        hi: 'पाचूबंदर–पारनाका तटीय बस्ती पेयजल एवं नगर निगम स्वास्थ्य सेवा विस्तार'
      }
    ]
  },
  {
    wardNumber: 28,
    zone: 'Naigaon',
    zoneLabel: { mr: 'वसई पूर्व / नायगाव पश्चिम', en: 'Vasai East & Naigaon West', hi: 'वसई पूर्व एवं नायगांव पश्चिम' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'उमेळमान, दिवाणमान, नायगाव पश्चिम व पाणजू', en: 'Umelman, Diwanman, Naigaon West & Panju', hi: 'उमेलमान, दिवानमान, नायगांव पश्चिम एवं पानजू' },
    localities: [
      { mr: 'नायगाव पश्चिम', en: 'Naigaon West', hi: 'नायगांव पश्चिम' },
      { mr: 'उमेळमान', en: 'Umelman', hi: 'उमेलमान' },
      { mr: 'दिवाणमान', en: 'Diwanman', hi: 'दिवानमान' },
      { mr: 'कोळीवाडा (नायगाव)', en: 'Naigaon Koliwada', hi: 'कोलीवाडा (नायगांव)' },
      { mr: 'पाणजू बेट', en: 'Panju Island', hi: 'पानजू द्वीप' }
    ],
    pinCodes: ['401207', '401202'],
    lat: 19.3545,
    lng: 72.8425,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'drainage-flooding-challenges', 'vvcmc-municipal-governance'],
    localCivicHighlights: [
      {
        mr: 'नायगाव पश्चिम–वसई पूर्व रस्ते काँक्रिटीकरण व खाडी किनारी संरक्षण',
        en: 'Naigaon West & Vasai East road concretisation and creekside drainage resilience',
        hi: 'नायगांव पश्चिम व वसई पूर्व सड़क कंक्रीटीकरण एवं खाड़ी तटीय जल निकासी सुधार'
      },
      {
        mr: 'सूर्य पाणीपुरवठा वितरण जाळे व महापालिका प्राथमिक सुविधा विकास',
        en: 'Surya regional water network reach and municipal public utility expansion',
        hi: 'सूर्य क्षेत्रीय जल नेटवर्क विस्तार एवं नगर निगम नागरिक सुविधा विकास'
      }
    ]
  },
  {
    wardNumber: 29,
    zone: 'Naigaon',
    zoneLabel: { mr: 'नायगाव पूर्व', en: 'Naigaon East', hi: 'नायगांव पूर्व' },
    constituency: '133-Vasai',
    constituencyLabel: { mr: '१३३ — वसई विधानसभा मतदारसंघ', en: '133 — Vasai Assembly Constituency', hi: '133 — वसई विधानसभा क्षेत्र' },
    areaTitle: { mr: 'जुचंद्र, कामण, तिवरी व नायगाव पूर्व टाऊनशिप', en: 'Juchandra, Kaman, Tivri & Naigaon East Townships', hi: 'जुचंद्र, कामन, तिवरी एवं नायगांव पूर्व टाउनशिप' },
    localities: [
      { mr: 'नायगाव पूर्व', en: 'Naigaon East', hi: 'नायगांव पूर्व' },
      { mr: 'जुचंद्र', en: 'Juchandra', hi: 'जुचंद्र' },
      { mr: 'कामण', en: 'Kaman', hi: 'कामन' },
      { mr: 'तिवरी', en: 'Tivri', hi: 'तिवरी' },
      { mr: 'सनटेक / नायगाव पूर्व संकुल', en: 'Naigaon East Residential Sector', hi: 'नायगांव पूर्व आवासीय क्षेत्र' }
    ],
    pinCodes: ['401208'],
    lat: 19.3532,
    lng: 72.8632,
    projectIds: ['surya-water-supply', 'roads-bridges-connectivity', 'healthcare-infrastructure', 'electricity-utilities'],
    localCivicHighlights: [
      {
        mr: 'नायगाव पूर्व वेगाने वाढणाऱ्या टाऊनशिपसाठी सूर्य पाणीपुरवठा व काँक्रीट रस्ते',
        en: 'Surya water-supply expansion and arterial road concretisation for rapidly growing Naigaon East',
        hi: 'तेजी से बढ़ते नायगांव पूर्व क्षेत्र के लिए सूर्य जल आपूर्ति व मुख्य कंक्रीट सड़कें'
      },
      {
        mr: 'जुचंद्र–कामण रस्ता सुधारणा, वीज उपकेंद्र व महापालिका आरोग्य सेवा',
        en: 'Juchandra–Kaman highway connector upgrades, power utilities, and healthcare centers',
        hi: 'जुचंद्र–कामन संपर्क मार्ग उन्नयन, विद्युत सुविधा एवं नगर निगम स्वास्थ्य केंद्र'
      }
    ]
  }
];
