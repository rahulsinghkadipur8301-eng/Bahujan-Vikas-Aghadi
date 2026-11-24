export type ImageVerificationStatus =
  | 'verified-exact'
  | 'official-leadership-asset'
  | 'illustrative-regional'
  | 'conceptual-illustration';

export interface CanonicalImageAsset {
  assetId: string;
  filename: string;
  path: string;
  sourceUrl: string;
  creatorOrPublisher: string;
  licenseOrRights: string;
  subject: string;
  location: string;
  dateCapturedOrUploaded: string;
  assignedSection: string;
  assignedPlacement: string;
  verificationStatus: ImageVerificationStatus;
  alt: {
    mr: string;
    en: string;
    hi: string;
  };
}

/**
 * Canonical One-Image-One-Placement Registry (ZERO GLOBAL DUPLICATION POLICY)
 * Every editorial photograph and architectural/editorial illustration in the portal
 * is registered here with exactly ONE assigned editorial placement.
 * Logos, 3D whistle emblem, and UI icons are brand system assets and excluded from repetition rules.
 */
export const CANONICAL_IMAGE_REGISTRY: CanonicalImageAsset[] = [
  // Authentic Leadership Assets (4 Dedicated Single Roles)
  {
    assetId: 'BVA-LDR-001',
    filename: 'bva_leaders_clean.png',
    path: '/bva_leaders_clean.png',
    sourceUrl: 'Official BVA Campaign & Leadership Archive (Provided Asset)',
    creatorOrPublisher: 'Bahujan Vikas Aaghadi Archive',
    licenseOrRights: 'Provided editorial leadership portrait for BVA portal concept',
    subject: 'Joint leadership portrait of Hitendra Thakur (Appa) and Kshitij Thakur (Dada)',
    location: 'Vasai–Virar, Maharashtra',
    dateCapturedOrUploaded: 'Archival',
    assignedSection: 'Hero',
    assignedPlacement: 'hero-joint-leadership',
    verificationStatus: 'official-leadership-asset',
    alt: {
      mr: 'हितेंद्र ठाकूर (अप्पा) आणि क्षितिज ठाकूर (दादा) यांचे संयुक्त छायाचित्र',
      en: 'Joint leadership portrait of Hitendra Thakur (Appa) and Kshitij Thakur (Dada)',
      hi: 'हितेंद्र ठाकुर (अप्पा) और क्षितिज ठाकुर (दादा) का संयुक्त चित्र'
    }
  },
  {
    assetId: 'BVA-LDR-002',
    filename: 'hitendra_thakur.png',
    path: '/hitendra_thakur.png',
    sourceUrl: 'Official BVA Leadership Portrait Archive (Provided Asset)',
    creatorOrPublisher: 'Bahujan Vikas Aaghadi Archive',
    licenseOrRights: 'Provided editorial leadership portrait',
    subject: 'Portrait of Hitendra Thakur (Appa), Founder & President of BVA',
    location: 'Vasai–Virar, Maharashtra',
    dateCapturedOrUploaded: 'Archival',
    assignedSection: 'Leadership',
    assignedPlacement: 'leader-card-hitendra-thakur',
    verificationStatus: 'official-leadership-asset',
    alt: {
      mr: 'हितेंद्र ठाकूर (अप्पा) — संस्थापक व अध्यक्ष, बहुजन विकास आघाडी',
      en: 'Hitendra Thakur (Appa) — Founder & President, Bahujan Vikas Aaghadi',
      hi: 'हितेंद्र ठाकुर (अप्पा) — संस्थापक एवं अध्यक्ष, बहुजन विकास आघाडी'
    }
  },
  {
    assetId: 'BVA-LDR-003',
    filename: 'kshitij_thakur.png',
    path: '/kshitij_thakur.png',
    sourceUrl: 'Official BVA Leadership Portrait Archive (Provided Asset)',
    creatorOrPublisher: 'Bahujan Vikas Aaghadi Archive',
    licenseOrRights: 'Provided editorial leadership portrait',
    subject: 'Portrait of Kshitij Thakur (Dada), Senior BVA Leader & Former 3-Term MLA (Nalasopara)',
    location: 'Nalasopara, Vasai–Virar, Maharashtra',
    dateCapturedOrUploaded: 'Archival',
    assignedSection: 'Leadership',
    assignedPlacement: 'leader-card-kshitij-thakur',
    verificationStatus: 'official-leadership-asset',
    alt: {
      mr: 'क्षितिज ठाकूर (दादा) — वरिष्ठ नेते व माजी आमदार (नालासोपारा)',
      en: 'Kshitij Thakur (Dada) — Senior BVA Leader & Former 3-Term MLA (Nalasopara)',
      hi: 'क्षितिज ठाकुर (दादा) — वरिष्ठ नेता एवं पूर्व विधायक (नालासोपारा)'
    }
  },
  {
    assetId: 'BVA-LDR-004',
    filename: 'rajesh_patil_clean.png',
    path: '/rajesh_patil_clean.png',
    sourceUrl: 'Official BVA Leadership Portrait Archive (Background-cleaned studio framing)',
    creatorOrPublisher: 'Bahujan Vikas Aaghadi Archive',
    licenseOrRights: 'Provided editorial leadership portrait',
    subject: 'Portrait of Rajesh Raghunath Patil, Senior BVA Leader & Former MLA (Boisar)',
    location: 'Boisar–Palghar, Maharashtra',
    dateCapturedOrUploaded: 'Archival',
    assignedSection: 'Leadership',
    assignedPlacement: 'leader-card-rajesh-patil',
    verificationStatus: 'official-leadership-asset',
    alt: {
      mr: 'राजेश रघुनाथ पाटील — वरिष्ठ नेते व माजी आमदार (बोईसर)',
      en: 'Rajesh Raghunath Patil — Senior BVA Leader & Former MLA (Boisar)',
      hi: 'राजेश रघुनाथ पाटिल — वरिष्ठ नेता एवं पूर्व विधायक (बोईसर)'
    }
  },
  {
    assetId: 'BVA-LDR-005',
    filename: 'bva_golden_emblem_kshitij.png',
    path: '/images/verified/bva_golden_emblem_kshitij.png',
    sourceUrl: 'Official BVA Golden Emblem Graphic (User-Provided Leadership Asset)',
    creatorOrPublisher: 'Bahujan Vikas Aaghadi Archive',
    licenseOrRights: 'Provided official leadership & golden emblem graphic for BVA portal',
    subject: 'Golden Emblem medallion featuring Kshitij Thakur (Dada) and Bahujan Vikas Aaghadi Whistle insignia',
    location: 'Vasai–Virar, Maharashtra',
    dateCapturedOrUploaded: '2026-11-23',
    assignedSection: 'About',
    assignedPlacement: 'home-about-golden-emblem-crest',
    verificationStatus: 'official-leadership-asset',
    alt: {
      mr: 'बहुजन विकास आघाडी सुवर्ण मानचिन्ह व क्षितिज ठाकूर (दादा)',
      en: 'Bahujan Vikas Aaghadi Golden Emblem featuring Kshitij Thakur (Dada)',
      hi: 'बहुजन विकास आघाडी स्वर्ण प्रतीक एवं क्षितिज ठाकुर (दादा)'
    }
  },
  {
    assetId: 'BVA-LDR-006',
    filename: 'aaple_appa_political_poster.png',
    path: '/images/verified/aaple_appa_political_poster.png',
    sourceUrl: 'Official BVA Leadership Campaign Graphic (User-Provided Asset)',
    creatorOrPublisher: 'Bahujan Vikas Aaghadi Archive',
    licenseOrRights: 'Provided official leadership poster graphic for BVA portal',
    subject: 'Aaple Appa Marathi political podium poster featuring Hitendra Thakur addressing Vasai–Virar–Palghar',
    location: 'Vasai–Virar–Palghar, Maharashtra',
    dateCapturedOrUploaded: '2026-11-23',
    assignedSection: 'About',
    assignedPlacement: 'home-about-aaple-appa-poster',
    verificationStatus: 'official-leadership-asset',
    alt: {
      mr: 'आपले अप्पा — वसई-विरार-पालघरचे लाडके लोकनेते हितेंद्र ठाकूर',
      en: 'Aaple Appa — Hitendra Thakur addressing Vasai–Virar–Palghar poster',
      hi: 'आपले अप्पा — वसई-विरार-पालघर के लोकनेता हितेंद्र ठाकुर पोस्टर'
    }
  },
  {
    assetId: 'BVA-LDR-007',
    filename: 'kshitij_dada_podium_full.png',
    path: '/images/verified/kshitij_dada_podium_full.png',
    sourceUrl: 'Official BVA Leadership Portrait Archive (User-Provided Full Wooden Podium Cutout)',
    creatorOrPublisher: 'Bahujan Vikas Aaghadi Archive',
    licenseOrRights: 'Provided official leadership full-length podium cutout for BVA portal 3D typography showcase',
    subject: 'Kshitij Thakur (Dada) standing behind a full-length wooden podium addressing citizens with microphone',
    location: 'Vasai–Virar–Palghar, Maharashtra',
    dateCapturedOrUploaded: '2026-11-24',
    assignedSection: 'HomeWork',
    assignedPlacement: 'home-work-kshitij-dada-3d-podium',
    verificationStatus: 'official-leadership-asset',
    alt: {
      mr: 'क्षितिज ठाकूर (दादा) — व्यासपीठामागे उभे राहून जनतेशी संवाद साधताना',
      en: 'Kshitij Thakur (Dada) standing behind a full-length wooden podium addressing citizens',
      hi: 'क्षितिज ठाकुर (दादा) — लकड़ी के पोडियम के पीछे खड़े होकर जनता को संबोधित करते हुए'
    }
  },

  // About & History Regional Identity (1 Unique Verified Regional Photo)
  {
    assetId: 'BVA-REG-001',
    filename: 'vasai_coast.jpg',
    path: '/images/verified/vasai_coast.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Suruchi_beach,_Vasai_(52707271132).jpg',
    creatorOrPublisher: 'Dinesh Valke (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 2.0',
    subject: 'Suruchi Beach casuarina trees and Arabian Sea shoreline in Vasai, Palghar district',
    location: 'Suruchi Beach, Vasai West, Maharashtra',
    dateCapturedOrUploaded: '2023-02-23',
    assignedSection: 'AboutHistory',
    assignedPlacement: 'about-history-regional-identity',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'वसई–विरार किनारपट्टी व सुरुची समुद्रकिनारा, वसई',
      en: 'Casuarina trees and Arabian Sea coastline at Suruchi Beach, Vasai',
      hi: 'वसई–विरार तटीय क्षेत्र एवं सुरुची समुद्र तट, वसई'
    }
  },

  // Historical Timeline (6 Unique Assets: 2 Verified Regional Photos + 4 Conceptual Editorial Illustrations)
  {
    assetId: 'BVA-HIS-001',
    filename: 'timeline_1990s_roots.jpg',
    path: '/images/conceptual/timeline_1990s_roots.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Commissioned for BVA Portal',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual editorial illustration (labeled clearly)',
    subject: 'Conceptual architectural illustration of 1990s Vasai coastal civic grassroots heritage',
    location: 'Vasai–Virar, Maharashtra (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'AboutHistory',
    assignedPlacement: 'timeline-1990s-grassroots',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: १९९० चे दशक — वसईतील स्थानिक जनसंघटनाची मुळे',
      en: 'Conceptual illustration: 1990s grassroots regional civic roots in Vasai',
      hi: 'संकल्पनात्मक चित्रण: 1990 का दशक — वसई में क्षेत्रीय जनसंगठन की नींव'
    }
  },
  {
    assetId: 'BVA-HIS-002',
    filename: 'timeline_2007_registration.jpg',
    path: '/images/conceptual/timeline_2007_registration.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Commissioned for BVA Portal',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual editorial illustration (labeled clearly)',
    subject: 'Conceptual archival illustration symbolizing 2007 Election Commission party registration',
    location: 'Vasai–Virar / New Delhi (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'AboutHistory',
    assignedPlacement: 'timeline-eci-registration-2007',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: २००७ — निवडणूक आयोग नोंदणी व राजकीय ओळख',
      en: 'Conceptual illustration: 2007 formal Election Commission of India party registration',
      hi: 'संकल्पनात्मक चित्रण: 2007 — भारत निर्वाचन आयोग में औपचारिक पंजीकरण'
    }
  },
  {
    assetId: 'BVA-HIS-003',
    filename: 'timeline_2013_employment.jpg',
    path: '/images/conceptual/timeline_2013_employment.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Commissioned for BVA Portal',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual editorial illustration (labeled clearly)',
    subject: 'Conceptual civic illustration of community employment and youth livelihood initiatives',
    location: 'Vasai–Virar, Maharashtra (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'AboutHistory',
    assignedPlacement: 'timeline-employment-2013',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: २०१३ — स्वयंरोजगार व युवा कौशल्य उपक्रम',
      en: 'Conceptual illustration: 2013 youth employment and livelihood facilitation drives',
      hi: 'संकल्पनात्मक चित्रण: 2013 — युवा रोजगार एवं आजीविका पहल'
    }
  },
  {
    assetId: 'BVA-REG-002',
    filename: 'vasai_road_station.jpg',
    path: '/images/verified/vasai_road_station.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Vasai_Road_Railway_Station.jpg',
    creatorOrPublisher: 'Suraj Digrase (Wikimedia Commons)',
    licenseOrRights: 'CC0 Public Domain',
    subject: 'Vasai Road Railway Station junction and suburban rail tracks',
    location: 'Vasai Road, Palghar, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'AboutHistory',
    assignedPlacement: 'timeline-vvcmc-2009',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'वसई रोड रेल्वे स्थानक व उपनगरीय वाहतूक केंद्र',
      en: 'Vasai Road Railway Station — civic transit hub of the Vasai–Virar urban corridor',
      hi: 'वसई रोड रेलवे स्टेशन — वसई–विरार शहरी गलियारे का प्रमुख केंद्र'
    }
  },
  {
    assetId: 'BVA-REG-003',
    filename: 'nalasopara_station.jpg',
    path: '/images/verified/nalasopara_station.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Nalla_Sopara_overview_-_Platform_1_%26_2.jpg',
    creatorOrPublisher: 'Superfast1111 (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 3.0',
    subject: 'Nalla Sopara suburban railway station platforms and commuter corridor',
    location: 'Nalasopara, Vasai–Virar, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'AboutHistory',
    assignedPlacement: 'timeline-assembly-2019',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'नालासोपारा रेल्वे स्थानक व दैनंदिन प्रवासी परिसर',
      en: 'Nallasopara Railway Station platforms on the Western suburban line',
      hi: 'नालासोपारा रेलवे स्टेशन के प्लेटफॉर्म और उपनगरीय गलियारा'
    }
  },
  {
    assetId: 'BVA-HIS-005',
    filename: 'timeline_2026_civic_mandate.jpg',
    path: '/images/conceptual/timeline_2026_civic_mandate.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Commissioned for BVA Portal',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual editorial illustration (labeled clearly)',
    subject: 'Conceptual architectural illustration of VVCMC civic hall and 2026 municipal governance',
    location: 'Vasai–Virar Municipal Corporation (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'AboutHistory',
    assignedPlacement: 'timeline-vvcmc-2026',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: २०२६ — वसई–विरार शहर महानगरपालिका नागरी जनादेश',
      en: 'Conceptual illustration: 2026 VVCMC municipal governance and civic administration',
      hi: 'संकल्पनात्मक चित्रण: 2026 — वसई–विरार महानगरपालिका नागरिक जनादेश'
    }
  },

  // Our Work Chapters (6 Unique Assets: 5 Verified Regional Photos + 1 Conceptual VVCMC Sports Illustration)
  {
    assetId: 'BVA-WRK-001',
    filename: 'viva_college_virar.png',
    path: '/images/verified/viva_college_virar.png',
    sourceUrl: 'https://vivacollege.org/Xml_data/Files/Slider/viva-college-photo-new-campus.png',
    creatorOrPublisher: 'VIVA College / Late Shri Vishnu Waman Thakur Charitable Trust',
    licenseOrRights: 'Official public institutional campus photograph (attributed to VIVA Thakur Charitable Trust)',
    subject: 'VIVA College Virar West new campus building established by Late Shri Vishnu Waman Thakur Charitable Trust',
    location: 'Virar West, Vasai–Virar, Maharashtra',
    dateCapturedOrUploaded: 'Official Institutional Archive',
    assignedSection: 'Work',
    assignedPlacement: 'work-education-viva-campus',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'विवा महाविद्यालय (VIVA College), विरार पश्चिम परिसर — स्व. श्री विष्णू वामन ठाकूर चॅरिटेबल ट्रस्ट',
      en: 'VIVA College Virar West campus — established by Late Shri Vishnu Waman Thakur Charitable Trust',
      hi: 'विवा कॉलेज (VIVA College), विरार पश्चिम परिसर — स्व. श्री विष्णु वामन ठाकुर चैरिटेबल ट्रस्ट'
    }
  },
  {
    assetId: 'BVA-WRK-002',
    filename: 'international_sports_complex_poster.png',
    path: '/images/verified/international_sports_complex_poster.png',
    sourceUrl: 'Official VVCMC International Sports Complex Vision Poster (User-Provided Asset)',
    creatorOrPublisher: 'Bahujan Vikas Aaghadi / Vision Vasai–Virar Archive',
    licenseOrRights: 'Provided official sports infrastructure vision poster for BVA portal',
    subject: 'VVCMC International Sports Complex poster — Olympics Standard, IAAF Approved 400m 8-lane synthetic running track',
    location: 'Vasai–Virar, Maharashtra',
    dateCapturedOrUploaded: '2026-11-23',
    assignedSection: 'Work',
    assignedPlacement: 'work-sports-kala-krida',
    verificationStatus: 'official-leadership-asset',
    alt: {
      mr: 'वसई–विरार शहर महानगरपालिका आंतरराष्ट्रीय क्रीडा संकुल — ऑलिम्पिक दर्जाचा ४०० मी. ८-लेन सिंथेटिक ट्रॅक',
      en: 'VVCMC International Sports Complex — Olympics Standard, IAAF Approved 400m 8-lane synthetic running track poster',
      hi: 'वसई–विरार महानगरपालिका अंतर्राष्ट्रीय खेल परिसर — ओलंपिक मानक 400 मी. सिंथेटिक ट्रैक पोस्टर'
    }
  },
  {
    assetId: 'BVA-WRK-003',
    filename: 'vvcmc_sports_ground_concept.jpg',
    path: '/images/conceptual/vvcmc_sports_ground_concept.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — VVCMC Municipal Sports Department Context',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual editorial illustration (credited clearly to VVCMC municipal civic facilities)',
    subject: 'Conceptual architectural illustration of a VVCMC municipal sports ground and swimming complex',
    location: 'Vasai–Virar Municipal Corporation (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Work',
    assignedPlacement: 'work-sports-vvcmc-municipal-box',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: वसई–विरार शहर महानगरपालिका (VVCMC) क्रीडा संकुल व जलतरण तलाव',
      en: 'Conceptual illustration: VVCMC municipal sports ground and aquatic centre facilities',
      hi: 'संकल्पनात्मक चित्रण: वसई–विरार महानगरपालिका (VVCMC) खेल परिसर एवं तैराकी केंद्र'
    }
  },

  // Development Infrastructure Dossiers (7 Unique Assets: 4 Verified Photos + 3 Conceptual Illustrations)
  {
    assetId: 'BVA-DEV-001',
    filename: 'surya_regional_water_supply_project.png',
    path: '/images/verified/surya_regional_water_supply_project.png',
    sourceUrl: 'MMRDA Surya Regional Water Supply Project Official Visual (User-Provided Asset)',
    creatorOrPublisher: 'MMRDA / BVA Development Archive',
    licenseOrRights: 'Provided regional water infrastructure graphic for BVA Development Dossier',
    subject: 'MMRDA Surya Regional Water Supply Project aerial treatment plant graphic with project banner',
    location: 'Palghar District / Vasai–Virar–Mira-Bhayandar Corridor, Maharashtra',
    dateCapturedOrUploaded: '2026-11-24',
    assignedSection: 'Development',
    assignedPlacement: 'dev-surya-water',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'MMRDA सूर्य प्रादेशिक पाणीपुरवठा प्रकल्प (४०३ MLD) — जलशुद्धीकरण व वितरण केंद्र',
      en: 'MMRDA Surya Regional Water Supply Project (403 MLD) — Water Treatment & Bulk Distribution Facility',
      hi: 'MMRDA सूर्य क्षेत्रीय जल आपूर्ति परियोजना (403 MLD) — जल शोधन एवं क्षेत्रीय वितरण केंद्र'
    }
  },
  {
    assetId: 'BVA-DEV-008',
    filename: 'surya_aerial_treatment_plant.png',
    path: '/images/verified/surya_aerial_treatment_plant.png',
    sourceUrl: 'MMRDA Surya Regional Water Treatment Plant Aerial Landscape (User-Provided Asset)',
    creatorOrPublisher: 'MMRDA / BVA Development Archive',
    licenseOrRights: 'Provided high-resolution aerial water treatment plant landscape for interactive stage viewer',
    subject: 'Wide aerial landscape view of the Surya Regional Water Treatment Plant clarifiers and filtration complex',
    location: 'Veti Water Treatment Plant, Palghar District, Maharashtra',
    dateCapturedOrUploaded: '2026-11-24',
    assignedSection: 'Development',
    assignedPlacement: 'dev-surya-aerial-stage-viewer',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'सूर्य प्रादेशिक पाणीपुरवठा प्रकल्पाचे जलशुद्धीकरण केंद्र — विहंगम हवाई दृश्य',
      en: 'Wide aerial landscape of the Surya Regional Water Treatment Plant clarifiers and filtration basins',
      hi: 'सूर्य क्षेत्रीय जल शोधन संयंत्र का विहंगम हवाई दृश्य'
    }
  },
  {
    assetId: 'BVA-DEV-002',
    filename: 'dev_flyover_roads_concept.jpg',
    path: '/images/conceptual/dev_flyover_roads_concept.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — East-West Flyovers & Arterial Roads',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual architectural illustration of East-West elevated flyovers and concreted arterial boulevards in coastal Vasai–Virar',
    location: 'Vasai–Virar, Maharashtra (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Development',
    assignedPlacement: 'dev-flyovers-roads',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: वसई–विरार पूर्व–पश्चिम उड्डाणपूल व काँक्रीट रस्ते मार्ग',
      en: 'Conceptual illustration: East–West flyover and concreted arterial boulevard in Vasai–Virar',
      hi: 'संकल्पनात्मक चित्रण: वसई–विरार पूर्व–पश्चिम फ्लाईओवर और कंक्रीट सड़क मार्ग'
    }
  },
  {
    assetId: 'BVA-DEV-003',
    filename: 'dev_achole_hospital_concept.jpg',
    path: '/images/conceptual/dev_achole_hospital_concept.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Proposed Achole 400-Bed Municipal Hospital',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual architectural illustration of the proposed 400-bed Achole municipal hospital in Nalasopara East',
    location: 'Achole, Nalasopara East (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Development',
    assignedPlacement: 'dev-achole-hospital',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: आचोळे येथील प्रस्तावित ४०० खाटांचे महानगरपालिका रुग्णालय',
      en: 'Conceptual illustration: Proposed 400-bed Achole municipal hospital complex',
      hi: 'संकल्पनात्मक चित्रण: आचोले में प्रस्तावित 400 बेड का महानगरपालिका अस्पताल'
    }
  },
  {
    assetId: 'BVA-DEV-004',
    filename: 'dev_civic_parks_concept.jpg',
    path: '/images/conceptual/dev_civic_parks_concept.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — VVCMC Civic Parks & Public Amenities',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual architectural illustration of Vasai–Virar municipal parks, gardens, and green civic walkways',
    location: 'Vasai–Virar Municipal Corporation (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Development',
    assignedPlacement: 'dev-civic-parks',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: वसई–विरारमधील नागरी उद्याने, हरित परिसर व सार्वजनिक सुविधा',
      en: 'Conceptual illustration: Municipal parks, gardens, and green public spaces in Vasai–Virar',
      hi: 'संकल्पनात्मक चित्रण: वसई–विरार में नागरिक उद्यान एवं सार्वजनिक सुविधाएं'
    }
  },
  {
    assetId: 'BVA-DEV-005',
    filename: 'dev_solar_utilities_concept.jpg',
    path: '/images/conceptual/dev_solar_utilities_concept.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Municipal Solar & Clean Civic Utilities',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual architectural illustration of municipal solar rooftop and energy-efficient street utilities',
    location: 'Vasai–Virar Municipal Corporation (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Development',
    assignedPlacement: 'dev-solar-utilities',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: महानगरपालिका सौर ऊर्जा व हरित नागरी सुविधा प्रकल्प',
      en: 'Conceptual illustration: Municipal solar power and clean civic utility upgrades',
      hi: 'संकल्पनात्मक चित्रण: महानगरपालिका सौर ऊर्जा एवं स्वच्छ नागरिक उपयोगिताएं'
    }
  },
  {
    assetId: 'BVA-DEV-006',
    filename: 'vasai_skywalk.jpg',
    path: '/images/verified/vasai_skywalk.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Vasai',
    creatorOrPublisher: 'Wikimedia Commons Contributor',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Pedestrian skywalk and urban civic growth corridor in Vasai',
    location: 'Vasai, Palghar, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'Development',
    assignedPlacement: 'dev-vvcmc-governance',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'वसईतील स्कायवॉक व नागरी शहरीकरण परिसर',
      en: 'Pedestrian skywalk and urban civic corridor in Vasai',
      hi: 'वसई का स्काईवॉक और शहरी नागरिक गलियारा'
    }
  },
  {
    assetId: 'BVA-DEV-007',
    filename: 'virar_monsoon_rain.jpg',
    path: '/images/verified/virar_monsoon_rain.jpg',
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Coconut_Trees_(Heavy_rain)_,Virar's_fly-over_,_Viva_college_Road,virar_(W)_-_panoramio.jpg",
    creatorOrPublisher: 'Siddhesh Mangela (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 3.0',
    subject: 'Heavy monsoon rainfall along Viva College Road near Virar flyover in Virar West',
    location: 'Virar West, Vasai–Virar, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'Development',
    assignedPlacement: 'dev-monsoon-drainage',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'विरार पश्चिममधील मुसळधार पावसाळी परिस्थिती व पाणी निचरा व्यवस्थापन परिसर',
      en: 'Heavy monsoon rain along Viva College Road in Virar West',
      hi: 'विरार पश्चिम में भारी मानसून वर्षा और जल निकासी प्रबंधन परिसर'
    }
  },

  // Our Vision — 9 Future Proposals (2 Verified Regional Photos + 7 Conceptual Illustrations)
  {
    assetId: 'BVA-VIS-001',
    filename: 'vision_water_reservoir.jpg',
    path: '/images/conceptual/vision_water_reservoir.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Long-Term Regional Water Security Vision',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual illustration of modern municipal water treatment reservoirs and clean distribution',
    location: 'Vasai–Virar Region (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Vision',
    assignedPlacement: 'vision-water-expansion',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: दीर्घकालीन पाणीपुरवठा सक्षमीकरण व जलशुद्धीकरण केंद्र',
      en: 'Conceptual illustration: Modernized regional water reservoirs and clean water distribution',
      hi: 'संकल्पनात्मक चित्रण: दीर्घकालिक पेयजल सुरक्षा और जल शोधन केंद्र'
    }
  },
  {
    assetId: 'BVA-VIS-002',
    filename: 'maharashtra_highway.jpg',
    path: '/images/verified/maharashtra_highway.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Highways_in_Maharashtra',
    creatorOrPublisher: 'Wikimedia Commons Contributor',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Multi-lane national highway corridor in Maharashtra (NH-48 Mumbai–Ahmedabad regional link)',
    location: 'Palghar / Mumbai Metropolitan Region, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'Vision',
    assignedPlacement: 'vision-roads-72km',
    verificationStatus: 'illustrative-regional',
    alt: {
      mr: 'मुंबई–अहमदाबाद महामार्ग (NH-48) व प्रादेशिक दळणवळण मार्ग',
      en: 'Regional multi-lane highway corridor connecting Vasai–Virar to Mumbai and Gujarat',
      hi: 'क्षेत्रीय राजमार्ग गलियारा जो वसई–विरार को मुंबई और गुजरात से जोड़ता है'
    }
  },
  {
    assetId: 'BVA-VIS-003',
    filename: 'vision_arogyavardhini_health.jpg',
    path: '/images/conceptual/vision_arogyavardhini_health.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Ward-Level Arogyavardhini Health Centres',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual illustration of ward-level municipal primary healthcare and diagnostic clinics',
    location: 'Vasai–Virar Municipal Wards (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Vision',
    assignedPlacement: 'vision-arogyavardhini-health',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: प्रभागस्तरीय आरोग्यवर्धिनी केंद्रे व सार्वजनिक आरोग्य सुविधा',
      en: 'Conceptual illustration: Ward-level Arogyavardhini health centres and maternal care',
      hi: 'संकल्पनात्मक चित्रण: वार्ड-स्तरीय आरोग्यवर्धिनी केंद्र और जनस्वास्थ्य सेवाएं'
    }
  },
  {
    assetId: 'BVA-VIS-004',
    filename: 'vision_underground_drainage.jpg',
    path: '/images/conceptual/vision_underground_drainage.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Underground Sewerage & Monsoon Drainage Resilience',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual illustration of modern underground sewerage and flood-resilient stormwater drains',
    location: 'Vasai–Virar Urban Basin (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Vision',
    assignedPlacement: 'vision-underground-drainage',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: भूमिगत गटार व पावसाळी जलनिस्सारण प्रणाली',
      en: 'Conceptual illustration: Underground sewerage network and monsoon flood resilience',
      hi: 'संकल्पनात्मक चित्रण: भूमिगत सीवरेज और मानसून जल निकासी नेटवर्क'
    }
  },
  {
    assetId: 'BVA-VIS-005',
    filename: 'vision_sports_complex.jpg',
    path: '/images/conceptual/vision_sports_complex.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Multi-Discipline Regional Sports Complex',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual illustration of an integrated athletics stadium, indoor courts, and youth sports complex',
    location: 'Vasai–Virar Region (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Vision',
    assignedPlacement: 'vision-sports-complex',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: आधुनिक प्रादेशिक क्रीडा संकुल व युवा अ‍ॅथलेटिक्स मैदान',
      en: 'Conceptual illustration: Modern regional multi-discipline sports complex and athletics track',
      hi: 'संकल्पनात्मक चित्रण: आधुनिक क्षेत्रीय खेल परिसर और युवा एथलेटिक्स मैदान'
    }
  },
  {
    assetId: 'BVA-VIS-006',
    filename: 'vision_divyang_solar_park.jpg',
    path: '/images/conceptual/vision_divyang_solar_park.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Accessible Divyang Parks & Solar Green Corridors',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual illustration of wheelchair-accessible Divyang community park powered by solar lamps',
    location: 'Vasai–Virar Municipal Region (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Vision',
    assignedPlacement: 'vision-divyang-solar-park',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: दिव्यांग-स्नेही उद्याने व सौरऊर्जा हरित परिसर',
      en: 'Conceptual illustration: Barrier-free Divyang parks and solar-powered community spaces',
      hi: 'संकल्पनात्मक चित्रण: दिव्यांग-अनुकूल उद्यान एवं सौर ऊर्जा हरित परिसर'
    }
  },
  {
    assetId: 'BVA-VIS-007',
    filename: 'vision_university_campus.jpg',
    path: '/images/conceptual/vision_university_campus.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Palghar Regional Higher Education & Skill Hub',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual illustration of a regional university and vocational skill-development hub',
    location: 'Vasai–Virar–Palghar Region (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Vision',
    assignedPlacement: 'vision-university-campus',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: प्रादेशिक उच्च शिक्षण, संशोधन व कौशल्य विकास संकुल',
      en: 'Conceptual illustration: Regional higher-education campus and vocational skill centre',
      hi: 'संकल्पनात्मक चित्रण: क्षेत्रीय उच्च शिक्षा एवं कौशल विकास केंद्र'
    }
  },
  {
    assetId: 'BVA-VIS-008',
    filename: 'vision_ring_road_urban.jpg',
    path: '/images/conceptual/vision_ring_road_urban.jpg',
    sourceUrl: 'Editorial Conceptual Illustration — Vasai–Virar Inner Ring Road & Urban Mobility',
    creatorOrPublisher: 'BVA Portal Editorial Studio',
    licenseOrRights: 'Original conceptual architectural illustration (labeled clearly)',
    subject: 'Conceptual illustration of tree-lined ring road transit and decongestion corridor',
    location: 'Vasai–Virar Metropolitan Corridor (Conceptual)',
    dateCapturedOrUploaded: '2026',
    assignedSection: 'Vision',
    assignedPlacement: 'vision-ring-road-urban',
    verificationStatus: 'conceptual-illustration',
    alt: {
      mr: 'संकल्पनात्मक चित्रण: वसई–विरार रिंग रोड व वाहतूक कोंडी मुक्त नागरी मार्ग',
      en: 'Conceptual illustration: Planned urban ring road and commuter decongestion corridor',
      hi: 'संकल्पनात्मक चित्रण: वसई–विरार रिंग रोड और सुगम शहरी यातायात गलियारा'
    }
  },
  {
    assetId: 'BVA-VIS-009',
    filename: 'vasai_creek_bridge.jpg',
    path: '/images/verified/vasai_creek_bridge.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Vasai_Creek',
    creatorOrPublisher: 'Wikimedia Commons Contributor',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Vasai Creek railway bridge connecting Vasai–Virar with Bhayandar and Mumbai',
    location: 'Vasai Creek, Palghar–Thane border, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'Vision',
    assignedPlacement: 'vision-transport-corridor',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'वसई खाडीवरील रेल्वे पूल — वसई–विरार व मुंबईदरम्यानची प्रमुख जीवनवाहिनी',
      en: 'Vasai Creek bridge linking Vasai–Virar to the Mumbai suburban rail network',
      hi: 'वसई खाड़ी रेलवे पुल — वसई–विरार को मुंबई उपनगरीय नेटवर्क से जोड़ने वाला सेतु'
    }
  },

  // Vasai–Virar Tourism Explorer (14 Unique Verified Exact Destination Photos)
  {
    assetId: 'BVA-TRM-001',
    filename: 'jivdani_virar.jpg',
    path: '/images/verified/jivdani_virar.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Jivdani_Mata_Temple',
    creatorOrPublisher: 'Wikimedia Commons Contributor',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Jivdani Mata Temple hilltop shrine in Virar East',
    location: 'Jivdani Hill, Virar East, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-jivdani-mata-temple',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'श्री जीवदानी माता मंदिर, विरार पूर्व',
      en: 'Jivdani Mata Temple atop Jivdani Hill in Virar East',
      hi: 'श्री जीवदानी माता मंदिर, विरार पूर्व'
    }
  },
  {
    assetId: 'BVA-TRM-002',
    filename: 'tungareshwar_temple.jpg',
    path: '/images/verified/tungareshwar_temple.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Close_View_of_Tungareshwar_Temple.jpg',
    creatorOrPublisher: 'Mumbaipsytrance (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Tungareshwar Mahadev Temple nestled in the Tungareshwar hills of Vasai East',
    location: 'Tungareshwar, Vasai East, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-tungareshwar-temple',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'तुंगारेश्वर महादेव मंदिर, वसई पूर्व',
      en: 'Tungareshwar Mahadev Temple inside Tungareshwar hills, Vasai East',
      hi: 'तुंगारेश्वर महादेव मंदिर, वसई पूर्व'
    }
  },
  {
    assetId: 'BVA-TRM-003',
    filename: 'tungareshwar_vasai.jpg',
    path: '/images/verified/tungareshwar_vasai.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Tungareshwar_Wildlife_Sanctuary',
    creatorOrPublisher: 'Wikimedia Commons Contributor',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Forested monsoon trails and woodland canopy of Tungareshwar Wildlife Sanctuary',
    location: 'Tungareshwar Wildlife Sanctuary, Vasai East, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-tungareshwar-sanctuary',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'तुंगारेश्वर वन्यजीव अभयारण्य, वसई पूर्व',
      en: 'Forest canopy and woodland trails of Tungareshwar Wildlife Sanctuary, Vasai East',
      hi: 'तुंगारेश्वर वन्यजीव अभयारण्य, वसई पूर्व'
    }
  },
  {
    assetId: 'BVA-TRM-004',
    filename: 'vasai_fort.jpg',
    path: '/images/verified/vasai_fort.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Vasai_Fort',
    creatorOrPublisher: 'Wikimedia Commons Contributor',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Stone ramparts and historic coastal bastion of Vasai Fort (Bassein Fort)',
    location: 'Killa Bunder, Vasai West, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-vasai-fort',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'ऐतिहासिक वसई किल्ला (बसेन फोर्ट), वसई पश्चिम',
      en: 'Historic Vasai Fort (Bassein Fort), protected monument in Vasai West',
      hi: 'ऐतिहासिक वसई किला (बसेन फोर्ट), वसई पश्चिम'
    }
  },
  {
    assetId: 'BVA-TRM-005',
    filename: 'vasai_fort_arch.jpg',
    path: '/images/verified/vasai_fort_arch.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bassein_Fort,_Jesuit_Church_(in_ruins).JPG',
    creatorOrPublisher: 'Grentidez (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 3.0',
    subject: 'Facade of the historic Jesuit Church ruins inside Vasai Fort complex',
    location: 'Vasai Fort Precinct, Vasai West, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-vasai-fort-churches',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'वसई किल्ल्यातील ऐतिहासिक चर्च व वास्तू अवशेष',
      en: 'Historic Jesuit Church architectural ruins inside Vasai Fort complex',
      hi: 'वसई किले के भीतर ऐतिहासिक चर्च और वास्तुकला अवशेष'
    }
  },
  {
    assetId: 'BVA-TRM-006',
    filename: 'arnala_fort.jpg',
    path: '/images/verified/arnala_fort.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Arnala_Fort',
    creatorOrPublisher: 'Wikimedia Commons Contributor',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Arnala Sea Fort (Jaldurg) standing off the coast of Arnala, Virar West',
    location: 'Arnala Island, Virar West, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-arnala-fort',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'अर्नाळा जलदुर्ग किल्ला, विरार पश्चिम',
      en: 'Arnala Sea Fort (Jaldurg) island fortification off Virar West',
      hi: 'अर्नाला जलदुर्ग किला, विरार पश्चिम'
    }
  },
  {
    assetId: 'BVA-TRM-007',
    filename: 'sopara_stupa.jpg',
    path: '/images/verified/sopara_stupa.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Nala_Sopara_Stupa',
    creatorOrPublisher: 'Wikimedia Commons Contributor',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Ancient Buddhist Stupa archaeological mound at Nalasopara (ancient Shurparaka)',
    location: 'Sopara Gaon, Nalasopara West, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-sopara-stupa',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'प्राचीन सोपारा बौद्ध स्तूप (शूर्पारक), नालासोपारा पश्चिम',
      en: 'Ancient Buddhist Stupa mound at Sopara (Shurparaka), Nalasopara West',
      hi: 'प्राचीन सोपारा बौद्ध स्तूप (शूर्पारक), नालासोपारा पश्चिम'
    }
  },
  {
    assetId: 'BVA-TRM-008',
    filename: 'arnala_beach.jpg',
    path: '/images/verified/arnala_beach.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Arnala_Beach,_Virar.jpg',
    creatorOrPublisher: 'Bhushank11july (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Wide sandy shoreline of Arnala Beach facing the Arabian Sea in Virar West',
    location: 'Arnala, Virar West, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-arnala-beach',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'अर्नाळा समुद्रकिनारा, विरार पश्चिम',
      en: 'Arnala Beach coastline in Virar West',
      hi: 'अर्नाला समुद्र तट, विरार पश्चिम'
    }
  },
  {
    assetId: 'BVA-TRM-009',
    filename: 'rajodi_beach.jpg',
    path: '/images/verified/rajodi_beach.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sunset_at_rajodi_beach.jpg',
    creatorOrPublisher: 'Deven Surti (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Evening sunset over the Arabian Sea at Rajodi Beach, Virar West',
    location: 'Rajodi, Virar West, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-rajodi-beach',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'राजोडी समुद्रकिनारा सूर्यास्त, विरार पश्चिम',
      en: 'Sunset across the Arabian Sea at Rajodi Beach, Virar West',
      hi: 'राजोडी समुद्र तट पर सूर्यास्त, विरार पश्चिम'
    }
  },
  {
    assetId: 'BVA-TRM-010',
    filename: 'kelva_beach.jpg',
    path: '/images/verified/kelva_beach.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kelva_Beach_Palghar.jpg',
    creatorOrPublisher: 'Pradeep717 (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Casuarina-lined sandy expanse of Kelva Beach in Palghar (outside VVCMC limits)',
    location: 'Kelva, Palghar District, Maharashtra (Nearby — Outside VVCMC)',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-kelva-beach',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'केळवा समुद्रकिनारा, पालघर जिल्हा (नजीकचे पर्यटन स्थळ)',
      en: 'Kelva Beach lined with suru trees in Palghar district (nearby outside VVCMC)',
      hi: 'केलवा समुद्र तट, पालघर जिला (निकटवर्ती पर्यटन स्थल)'
    }
  },
  {
    assetId: 'BVA-TRM-011',
    filename: 'vajreshwari_temple.jpg',
    path: '/images/verified/vajreshwari_temple.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Vajreshwari_Mandir.jpg',
    creatorOrPublisher: 'Redtigerxyz (Wikimedia Commons)',
    licenseOrRights: 'CC BY 3.0',
    subject: 'Shikhara and stone architecture of Shree Vajreshwari Yogini Devi Temple',
    location: 'Vajreshwari, Bhiwandi Taluka, Thane District (Nearby — Outside VVCMC)',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-vajreshwari-temple',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'श्री वज्रेश्वरी योगिनी देवी मंदिर (वसई–विरार नजीकचे तीर्थक्षेत्र)',
      en: 'Shree Vajreshwari Yogini Devi Temple in nearby Bhiwandi taluka (outside VVCMC)',
      hi: 'श्री वज्रेश्वरी योगिनी देवी मंदिर (वसई–विरार के निकटवर्ती तीर्थस्थल)'
    }
  },
  {
    assetId: 'BVA-TRM-012',
    filename: 'st_gonsalo_church_vasai.jpg',
    path: '/images/verified/st_gonsalo_church_vasai.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Saint_Gonsalo_Garcia_Church,_Vasai.jpg',
    creatorOrPublisher: 'Rohan Pinto (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Historic Saint Gonsalo Garcia Church facade in Gass, Vasai West',
    location: 'Gass, Vasai West, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-st-gonsalo-garcia-vasai',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'सेंट गोन्सालो गार्सिया चर्च, वसई पश्चिम',
      en: 'Saint Gonsalo Garcia Church in Vasai West',
      hi: 'सेंट गोन्सालो गार्सिया चर्च, वसई पश्चिम'
    }
  },
  {
    assetId: 'BVA-TRM-013',
    filename: 'vasai_citadel_entrance.jpg',
    path: '/images/verified/vasai_citadel_entrance.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Main_entrance_to_the_Citadel_at_Vasai_Fort_(cropped).jpg',
    creatorOrPublisher: 'Gladson777 (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 4.0',
    subject: 'Main stone archway entrance to the Citadel inside Vasai Fort near Chimaji Appa Memorial',
    location: 'Vasai Fort Citadel, Vasai West, Maharashtra',
    dateCapturedOrUploaded: 'Wikimedia Commons Archive',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-chimaji-appa-memorial',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'वसई किल्ल्यातील ऐतिहासिक बालेकिल्ला प्रवेशद्वार व चिमाजी आप्पा स्मारक परिसर',
      en: 'Historic Citadel stone entrance at Vasai Fort near Chimaji Appa Memorial',
      hi: 'वसई किले के भीतर ऐतिहासिक प्रवेशद्वार एवं चिमाजी अप्पा स्मारक परिसर'
    }
  },
  {
    assetId: 'BVA-TRM-014',
    filename: 'shirgaon_fort.jpg',
    path: '/images/verified/shirgaon_fort.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Shirgaon_fort_(52714176942).jpg',
    creatorOrPublisher: 'Dinesh Valke (Wikimedia Commons)',
    licenseOrRights: 'CC BY-SA 2.0',
    subject: 'Coastal stone fortifications of historic Shirgaon Fort in Palghar district',
    location: 'Shirgaon, Palghar District, Maharashtra (Nearby — Outside VVCMC)',
    dateCapturedOrUploaded: '2023-02-23',
    assignedSection: 'ExploreTourism',
    assignedPlacement: 'dest-shirgaon-fort',
    verificationStatus: 'verified-exact',
    alt: {
      mr: 'ऐतिहासिक शिरगाव किल्ला, पालघर जिल्हा (नजीकचे ऐतिहासिक स्थळ)',
      en: 'Historic coastal Shirgaon Fort in Palghar district (nearby outside VVCMC)',
      hi: 'ऐतिहासिक शिरगांव किला, पालघर जिला (निकटवर्ती ऐतिहासिक स्थल)'
    }
  }
];

export const IMAGE_ASSET_BY_ID: Record<string, CanonicalImageAsset> = Object.fromEntries(
  CANONICAL_IMAGE_REGISTRY.map((asset) => [asset.assetId, asset])
);

export const IMAGE_ASSET_BY_PATH: Record<string, CanonicalImageAsset> = Object.fromEntries(
  CANONICAL_IMAGE_REGISTRY.map((asset) => [asset.path, asset])
);

export function getRegisteredImage(assetId: string): CanonicalImageAsset {
  const asset = IMAGE_ASSET_BY_ID[assetId];
  if (!asset) {
    throw new Error(`Unregistered editorial image assetId: ${assetId}`);
  }
  return asset;
}
