import { AttributionType, VerificationState } from '../utils/cmsWorkflow';

export interface VerifiedProjectRecord {
  id: string;
  slug: string;
  titleEn: string;
  titleMr: string;
  titleHi: string;
  locationEn: string;
  locationMr: string;
  locationHi: string;
  period: string;
  category: 'water' | 'education' | 'transport' | 'healthcare' | 'sports' | 'coastal';
  attributionType: AttributionType;
  responsibleOrgEn: string;
  responsibleOrgMr: string;
  responsibleOrgHi: string;
  bvaInvolvementEn: string;
  bvaInvolvementMr: string;
  bvaInvolvementHi: string;
  backgroundEn: string;
  backgroundMr: string;
  backgroundHi: string;
  chronology: {
    date: string;
    milestoneEn: string;
    milestoneMr: string;
    milestoneHi: string;
  }[];
  imageSrc: string;
  imageAttribution: string;
  sourceTitle: string;
  sourceUrl: string;
  relatedNewsIds: string[];
  verificationState: VerificationState;
  localityId: string;
}

export interface HeritageSiteRecord {
  id: string;
  nameEn: string;
  nameMr: string;
  nameHi: string;
  eraEn: string;
  eraMr: string;
  eraHi: string;
  custodianEn: string;
  custodianMr: string;
  custodianHi: string;
  stewardshipNoteEn: string;
  stewardshipNoteMr: string;
  stewardshipNoteHi: string;
  descriptionEn: string;
  descriptionMr: string;
  descriptionHi: string;
  lat: number;
  lng: number;
  imageSrc: string | null;
  imageRightsNote: string;
  referenceUrl: string;
}

export interface MediaLibraryAsset {
  id: string;
  type: 'photo' | 'speech' | 'document' | 'video_highlight';
  year: string;
  personId: string;
  locality: string;
  titleEn: string;
  titleMr: string;
  titleHi: string;
  captionEn: string;
  captionMr: string;
  captionHi: string;
  transcriptExcerpt?: string;
  imageSrc: string;
  creator: string;
  sourceUrl: string;
  rightsStatus: 'authorized_archival' | 'public_record' | 'permission_pending';
  downloadAuthorized: boolean;
}

export interface LocalServiceEntry {
  id: string;
  category: 'municipal' | 'district' | 'railway' | 'public_office' | 'utilities';
  localityTag: 'Virar' | 'Vasai' | 'Nalasopara' | 'Palghar' | 'All';
  titleEn: string;
  titleMr: string;
  titleHi: string;
  authorityEn: string;
  authorityMr: string;
  authorityHi: string;
  detailsEn: string;
  detailsMr: string;
  detailsHi: string;
  hoursOrRef: string;
  externalUrl: string;
  directionsQuery: string;
}

export interface RegionalEventRecord {
  id: string;
  date: string;
  locality: string;
  category: 'cultural' | 'sports' | 'civic' | 'educational';
  titleEn: string;
  titleMr: string;
  titleHi: string;
  organizerEn: string;
  organizerMr: string;
  organizerHi: string;
  summaryEn: string;
  summaryMr: string;
  summaryHi: string;
  status: 'approved_archive' | 'upcoming_announced';
}

export const ATTRIBUTION_LABELS: Record<
  AttributionType,
  { en: string; mr: string; hi: string; badgeClass: string }
> = {
  govt_authority: {
    en: 'Government Statutory Authority Execution',
    mr: 'शासकीय वैधानिक प्राधिकरण प्रकल्प',
    hi: 'सरकारी वैधानिक प्राधिकरण परियोजना',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  legislative_advocacy: {
    en: 'BVA Legislative & Public Advocacy',
    mr: 'बविआ विधीमंडळ व जनआंदोलन पाठपुरावा',
    hi: 'बीवीए विधायी एवं जन-वकालत',
    badgeClass: 'bg-blue-50 text-[#073997] border-blue-200',
  },
  party_activity: {
    en: 'Direct BVA Organizational Activity',
    mr: 'प्रत्यक्ष बविआ संघटनात्मक उपक्रम',
    hi: 'प्रत्यक्ष बीवीए संगठनात्मक गतिविधि',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  charitable_trust: {
    en: 'Independent Charitable Trust (VWTCT / Viva)',
    mr: 'स्वतंत्र धर्मादाय विश्वस्त संस्था (विवा ट्रस्ट)',
    hi: 'स्वतंत्र धर्मार्थ न्यास (विवा ट्रस्ट)',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  multi_institution: {
    en: 'Multi-Institutional Civic Coordination',
    mr: 'बहु-संस्थात्मक नागरी समन्वय',
    hi: 'बहु-संस्थागत नागरिक समन्वय',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  proposed: {
    en: 'Proposal / Under Regulatory Review',
    mr: 'प्रस्तावित / शासन पुनरावलोकनाधीन',
    hi: 'प्रस्तावित / समीक्षाधीन',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
  },
};

export const VERIFIED_PROJECTS: VerifiedProjectRecord[] = [
  {
    id: 'proj-surya-water',
    slug: 'surya-water',
    titleEn: 'Surya Regional Bulk Water Supply (185 MLD VVCMC Allocation)',
    titleMr: 'सूर्य प्रादेशिक पाणीपुरवठा योजना (१८५ MLD बविआ मनपा वाटप)',
    titleHi: 'सूर्य क्षेत्रीय थोक जल आपूर्ति योजना (185 MLD कोटा)',
    locationEn: 'Kawdas Intake to Kashidkopar, Pelhar & Nalasopara Reservoirs',
    locationMr: 'कवडास उद्भव ते काशीदकोपर, पेल्हार व नालासोपारा जलकुंभ',
    locationHi: 'कवडास इनटेक से काशीदकोपर और पेल्हार जलाशय',
    period: '2016 – 2024',
    category: 'water',
    attributionType: 'govt_authority',
    responsibleOrgEn: 'Mumbai Metropolitan Region Development Authority (MMRDA) & VVCMC Water Works',
    responsibleOrgMr: 'एमएमआरडीए (MMRDA) आणि वसई-विरार शहर महानगरपालिका',
    responsibleOrgHi: 'एमएमआरडीए (MMRDA) एवं वीवीसीएमसी जल विभाग',
    bvaInvolvementEn: 'Sustained Maharashtra Legislative Assembly questions, budgetary follow-up, and municipal master balancing reservoir coordination by Hitendra Thakur and Kshitij Thakur.',
    bvaInvolvementMr: 'हितेंद्र ठाकूर व क्षितिज ठाकूर यांनी विधानसभेत तारांकित प्रश्न व सातत्यपूर्ण पाठपुरावा करून १८५ दशलक्ष लिटरचा कोटा व अंतर्गत जलकुंभांची पूर्तता साधली.',
    bvaInvolvementHi: 'हितेंद्र ठाकुर और क्षितिज ठाकुर द्वारा महाराष्ट्र विधानसभा में लगातार प्रश्नों और समन्वय से 185 MLD का कोटा सुनिश्चित कराया गया।',
    backgroundEn: 'Rapid peri-urban growth in Vasai-Virar created acute drinking water deficits. MMRDA engineered the 403 MLD regional bulk water scheme from Surya Dam, allocating 185 MLD to VVCMC and 218 MLD to Mira-Bhayandar.',
    backgroundMr: 'वसई-विरारच्या वाढत्या लोकसंख्येसाठी पिण्याच्या पाण्याची समस्या सोडविण्यासाठी एमएमआरडीएने सूर्य धरणातून ४०३ दशलक्ष लिटर क्षमतेची योजना राबवली, ज्यात वसई-विरारसाठी १८५ दशलक्ष लिटर पाणी राखीव ठेवले.',
    backgroundHi: 'वसई-विरार की बढ़ती आबादी की पेयजल समस्या दूर करने हेतु एमएमआरडीए ने सूर्य बांध से 403 MLD की योजना बनाई, जिसमें 185 MLD वीवीसीएमसी को आवंटित है।',
    chronology: [
      { date: '18 Oct 2016', milestoneEn: 'MMRDA & Water Resources Dept statutory allocation of 185 MLD to VVCMC', milestoneMr: 'वसई-विरारसाठी १८५ MLD पाण्याचे वैधानिक वाटप मंजूर', milestoneHi: 'वीवीसीएमसी के लिए 185 MLD का वैधानिक आवंटन स्वीकृत' },
      { date: '28 Dec 2023', milestoneEn: 'Phase-1 185 MLD bulk treated supply commissioned at Kashidkopar MBR', milestoneMr: 'काशीदकोपर मुख्य जलकुंभात पहिल्या टप्प्याचे १८५ MLD पाणी दाखल', milestoneHi: 'काशीदकोपर मुख्य जलाशय में पहले चरण की आपूर्ति शुरू' },
      { date: '20 Aug 2024', milestoneEn: 'Assembly review pressing for secondary ESRs in Tulinj & Pelhar', milestoneMr: 'तुळींज व पेल्हार मधील अंतर्गत टाक्यांसाठी विधानसभेत पाठपुरावा', milestoneHi: 'तुलिंज और पेल्हार वितरण नेटवर्क हेतु विधानसभा में समीक्षा' },
    ],
    imageSrc: '/bva_story_2.png',
    imageAttribution: 'VVCMC Water Works Engineering Inspection Photo Archive',
    sourceTitle: 'MMRDA Surya Regional Bulk Water Scheme Charter & Assembly Debates',
    sourceUrl: 'https://mmrda.maharashtra.gov.in/',
    relatedNewsIds: ['news-1'],
    verificationState: 'verified',
    localityId: 'loc-nalasopara-east',
  },
  {
    id: 'proj-viva-education',
    slug: 'viva-education',
    titleEn: 'Decentralised Higher Education Ecosystem (Viva College Campus)',
    titleMr: 'विकेंद्रित उच्च शिक्षण संकुल (विवा महाविद्यालय संकुल)',
    titleHi: 'विकेंद्रीकृत उच्च शिक्षा परिसर (विवा कॉलेज)',
    locationEn: 'Virar West & Shirgaon, Palghar District',
    locationMr: 'विरार पश्चिम आणि शिरगाव, पालघर जिल्हा',
    locationHi: 'विरार पश्चिम एवं शिरगांव, पालघर जिला',
    period: '2000 – Present',
    category: 'education',
    attributionType: 'charitable_trust',
    responsibleOrgEn: 'Vishnu Waman Thakur Charitable Trust (VWTCT — Independent Charitable Trust)',
    responsibleOrgMr: 'विष्णू वामन ठाकूर चॅरिटेबल ट्रस्ट (स्वतंत्र शैक्षणिक ट्रस्ट)',
    responsibleOrgHi: 'विष्णु वामन ठाकुर चैरिटेबल ट्रस्ट (स्वतंत्र धर्मार्थ न्यास)',
    bvaInvolvementEn: 'Charitable educational trust chaired by the Thakur family operating independently of government departments; frequently cited in BVA’s regional social-empowerment history without conflating trust assets with party property.',
    bvaInvolvementMr: 'ठाकूर कुटुंबीयांच्या विष्णू वामन ठाकूर चॅरिटेबल ट्रस्टद्वारे संचालित स्वतंत्र शैक्षणिक उपक्रम; राजकीय पक्षाची मालमत्ता न मानता प्रादेशिक शैक्षणिक योगदान म्हणून नोंद.',
    bvaInvolvementHi: 'ठाकुर परिवार के स्वतंत्र धर्मार्थ न्यास द्वारा संचालित शैक्षणिक पहल, जिसे स्पष्ट रूप से ट्रस्ट की पहल के रूप में प्रलेखित किया गया है।',
    backgroundEn: 'Prior to 2000, students from Vasai, Virar, and rural Palghar endured 120 km daily rail commutes to South Mumbai for engineering, law, pharmacy, and degree studies.',
    backgroundMr: 'सन २००० पूर्वी वसई-विरार व पालघरमधील विद्यार्थ्यांना अभियांत्रिकी, विधी व पदवी शिक्षणासाठी दररोज दक्षिण मुंबईपर्यंत ६० किमी प्रवास करावा लागत असे.',
    backgroundHi: 'वर्ष 2000 से पहले छात्रों को इंजीनियरिंग, विधि और डिग्री शिक्षा के लिए प्रतिदिन दक्षिण मुंबई की लंबी यात्रा करनी पड़ती थी।',
    chronology: [
      { date: 'Aug 2000', milestoneEn: 'Viva College of Arts, Commerce & Science inaugurated in Virar', milestoneMr: 'विरार येथे विवा कला, वाणिज्य व विज्ञान महाविद्यालयाची सुरुवात', milestoneHi: 'विरार में विवा कला, वाणिज्य एवं विज्ञान महाविद्यालय की स्थापना' },
      { date: '2009–2015', milestoneEn: 'Expansion of AICTE-approved Viva Institute of Technology, Law & Pharmacy', milestoneMr: 'विवा अभियांत्रिकी, विधी व औषधनिर्माण महाविद्यालयांचा विस्तार', milestoneHi: 'विवा इंजीनियरिंग, लॉ और फार्मेसी संस्थानों का विस्तार' },
      { date: '2023', milestoneEn: 'Convocation ceremonies celebrating multidisciplinary district graduates', milestoneMr: 'हजारो स्थानिक विद्यार्थ्यांचा पदवी प्रदान सोहळा', milestoneHi: 'स्नातक दीक्षांत समारोह एवं छात्र सम्मान' },
    ],
    imageSrc: '/bva_story_3.png',
    imageAttribution: 'Vishnu Waman Thakur Charitable Trust Institutional Records',
    sourceTitle: 'University of Mumbai Affiliation & DTE Maharashtra Registers',
    sourceUrl: 'https://vivacollege.org/',
    relatedNewsIds: [],
    verificationState: 'verified',
    localityId: 'loc-virar-west',
  },
  {
    id: 'proj-western-rail',
    slug: 'suburban-railway',
    titleEn: 'Western Railway 15-Car EMU Halts & Dahanu Quadrupling Advocacy',
    titleMr: 'पश्चिम रेल्वे १५-डबे लोकल थांबे व डहाणू चौपदरीकरण पाठपुरावा',
    titleHi: 'पश्चिम रेलवे 15-कोच हॉल्ट और दहानू चौहरीकरण वकालत',
    locationEn: 'Naigaon, Vasai Road, Nalasopara & Virar Stations',
    locationMr: 'नायगाव, वसई रोड, नालासोपारा व विरार रेल्वे स्थानके',
    locationHi: 'नायगांव, वसई रोड, नालासोपारा एवं विरार स्टेशन',
    period: '2009 – Present',
    category: 'transport',
    attributionType: 'legislative_advocacy',
    responsibleOrgEn: 'Western Railway (Ministry of Railways) & MRVC (Execution) | BVA Delegation (Advocacy)',
    responsibleOrgMr: 'पश्चिम रेल्वे व एमआरव्हीसी (अंमलबजावणी) | बविआ शिष्टमंडळ (पाठपुरावा)',
    responsibleOrgHi: 'पश्चिम रेलवे एवं एमआरवीसी (क्रियान्वयन) | बीवीए प्रतिनिधिमंडल (वकालत)',
    bvaInvolvementEn: 'Parliamentary & Vidhan Sabha Starred Questions, DRUCC submissions, and joint delegations by Hitendra Thakur, Kshitij Thakur, and former MP Baliram Jadhav.',
    bvaInvolvementMr: 'माजी खासदार बळीराम जाधव, हितेंद्र ठाकूर व क्षितिज ठाकूर यांनी संसद व विधानसभेत तारांकित प्रश्न व रेल्वे अधिकाऱ्यांशी सातत्यपूर्ण बैठका घेतल्या.',
    bvaInvolvementHi: 'पूर्व सांसद बलिराम जाधव, हितेंद्र ठाकुर और क्षितिज ठाकुर द्वारा संसद और विधानसभा में लगातार जनप्रतिनिधित्व।',
    backgroundEn: 'Nalasopara and Virar rank among the highest daily passenger-volume stations on Western Railway suburban corridors.',
    backgroundMr: 'नालासोपारा आणि विरार ही पश्चिम रेल्वेवरील सर्वाधिक प्रवासी संख्या असलेली उपनगरीय स्थानके आहेत.',
    backgroundHi: 'नालासोपारा और विरार पश्चिम रेलवे उपनगरीय कॉरिडोर के सर्वाधिक व्यस्त स्टेशनों में से हैं।',
    chronology: [
      { date: '2014–2019', milestoneEn: 'Platform extension petitions enabling 15-coach fast local halts at Nalasopara', milestoneMr: 'नालासोपारा येथे १५ डब्यांच्या गाड्यांसाठी फलाट विस्तार मागणी', milestoneHi: 'नालासोपारा में 15-कोच गाड़ियों हेतु प्लेटफॉर्म विस्तार वकालत' },
      { date: 'Mar 2023', milestoneEn: 'Assembly Starred Question SQ-8412 on emergency trauma clinics & escalators', milestoneMr: 'विधानसभेत तारांकित प्रश्न क्रमांक ८४१२ द्वारे आपत्कालीन वैद्यकीय कक्ष मागणी', milestoneHi: 'विधानसभा तारांकित प्रश्न SQ-8412 के माध्यम से चिकित्सा कक्ष की मांग' },
      { date: 'Jun 2024', milestoneEn: 'Formal BVA delegation meeting with Western Railway DRM on MUTP-3 quadrupling', milestoneMr: 'एमयूटीपी-३ चौपदरीकरण गतीमान करण्यासाठी विभागीय रेल्वे व्यवस्थापकांशी बैठक', milestoneHi: 'एमयूटीपी-3 चौहरीकरण में तेजी लाने हेतु रेलवे अधिकारियों के साथ बैठक' },
    ],
    imageSrc: '/bva_story_4.png',
    imageAttribution: 'BVA Suburban Commuter Delegation Archive',
    sourceTitle: 'Vidhan Sabha SQ-8412 & Western Railway DRUCC Records',
    sourceUrl: 'https://wr.indianrailways.gov.in/',
    relatedNewsIds: ['news-2'],
    verificationState: 'verified',
    localityId: 'loc-virar-station',
  },
  {
    id: 'proj-vvcmc-civic',
    slug: 'vvcmc-civic',
    titleEn: 'VVCMC Establishment & Unified Municipal Civic Governance (2009–2020)',
    titleMr: 'वसई-विरार महानगरपालिका स्थापना व नागरी प्रशासन (२००९–२०२०)',
    titleHi: 'वीवीसीएमसी गठन एवं एकीकृत शहरी प्रशासन (2009-2020)',
    locationEn: 'Vasai–Virar City Municipal Corporation (All 6 Zones)',
    locationMr: 'वसई-विरार शहर महानगरपालिका क्षेत्र',
    locationHi: 'वसई-विरार शहर नगर निगम क्षेत्र',
    period: '2009 – 2020',
    category: 'healthcare',
    attributionType: 'multi_institution',
    responsibleOrgEn: 'Urban Development Dept, Govt of Maharashtra (Creation) | VVCMC Elected Council (2010–2020)',
    responsibleOrgMr: 'नगरविकास विभाग, महाराष्ट्र शासन (स्थापना) | महापालिका लोकप्रतिनिधी मंडळ (२०१०–२०२०)',
    responsibleOrgHi: 'शहरी विकास विभाग, महाराष्ट्र सरकार (गठन) | वीवीसीएमसी निर्वाचित परिषद',
    bvaInvolvementEn: 'Advocated statutory unification of four municipal councils; governed VVCMC as the elected majority party from 2010–2020 (55/89 seats in 2010, 106/115 seats in 2015). Since 2020 term expiry, VVCMC operates under State Administrator.',
    bvaInvolvementMr: 'चार नगरपालिकांच्या एकत्रीकरणाचा पाठपुरावा; २०१० (५५/८९) व २०१५ (१०६/११५) निवडणुकांत बहुमताने नागरी कारभार. २०२० नंतर प्रशासक राजवट लागू.',
    bvaInvolvementHi: 'चार नगर परिषदों के एकीकरण की वकालत; 2010–2020 तक निर्वाचित बहुमत शासन। 2020 से राज्य प्रशासक के अधीन।',
    backgroundEn: 'Unified municipal planning introduced municipal transport buses (VVMT), indoor sports facilities in Virar & Manikpur, and sub-district civic healthcare units.',
    backgroundMr: 'एकत्रित महापालिकेमुळे व्हीव्हीएमटी बससेवा, आधुनिक क्रीडा संकुले आणि नागरी आरोग्य सेवांचे विकेंद्रीकरण झाले.',
    backgroundHi: 'एकीकृत नगर निगम ने वीवीएमटी बस सेवा, इनडोर खेल संकुल और नागरिक स्वास्थ्य केंद्र स्थापित किए।',
    chronology: [
      { date: '3 Jul 2009', milestoneEn: 'State Gazette UDD-VVCMC-2009/CR-102 establishes VVCMC', milestoneMr: 'शासकीय राजपत्राद्वारे वसई-विरार महापालिकेची स्थापना', milestoneHi: 'राजकीय गजट द्वारा वीवीसीएमसी की स्थापना' },
      { date: 'Jun 2010', milestoneEn: 'Inaugural civic poll: BVA wins 55/89 wards; Rajeev Patil becomes first Mayor', milestoneMr: 'पहिली निवडणूक: बविआला ८९ पैकी ५५ जागा', milestoneHi: 'प्रथम चुनाव: बीवीए ने 89 में से 55 सीटें जीतीं' },
      { date: 'Jun 2015', milestoneEn: 'BVA secures 106/115 wards; Pravina Thakur becomes first Woman Mayor', milestoneMr: '११५ पैकी १०६ जागांवर विजय; प्रवीणा ठाकूर पहिल्या महिला महापौर', milestoneHi: '115 में से 106 सीटों पर जीत; प्रवीणा ठाकुर प्रथम महिला महापौर' },
    ],
    imageSrc: '/bva_story_6.png',
    imageAttribution: 'VVCMC Public Works Coordination Archive',
    sourceTitle: 'Government Gazette UDD-VVCMC-2009/CR-102 & SEC Returns (2010, 2015)',
    sourceUrl: 'https://vvcmc.in/en/history/',
    relatedNewsIds: [],
    verificationState: 'verified',
    localityId: 'loc-vasai-west',
  },
  {
    id: 'proj-coastal-jetties',
    slug: 'coastal-jetties',
    titleEn: 'Arnala & Vasai Artisanal Fishing Jetty & CRZ Coastal Safeguards',
    titleMr: 'अर्नाळा व वसई मच्छीमार जेटी आधुनिकीकरण व कोळीवाडा हक्क संरक्षण',
    titleHi: 'अर्नाला एवं वसई मत्स्य जेटी आधुनिकीकरण व तटीय संरक्षण',
    locationEn: 'Arnala Bunder, Vasai Coast & Rangaon Coastal Belt',
    locationMr: 'अर्नाळा बंदर, वसई किनारपट्टी व रानगाव',
    locationHi: 'अर्नाला बंदर, वसई तट एवं रानगांव',
    period: '2021 – Present',
    category: 'coastal',
    attributionType: 'govt_authority',
    responsibleOrgEn: 'Maharashtra Maritime Board (MMB) & Dept of Fisheries | BVA Coastal Representation',
    responsibleOrgMr: 'महाराष्ट्र मेरिटाइम बोर्ड व मत्स्य व्यवसाय विभाग | बविआ कोळीवाडा प्रतिनिधी',
    responsibleOrgHi: 'महाराष्ट्र मैरीटाइम बोर्ड एवं मत्स्य विभाग | बीवीए तटीय प्रतिनिधि',
    bvaInvolvementEn: 'Advocacy in coastal CRZ consultations and Maritime Board sanction follow-up defending traditional fishing boat landing zones.',
    bvaInvolvementMr: 'पारंपरिक कोळी बांधवांच्या मासेमारी नौका, सुरक्षित धक्के व सीआरझेड हक्कांच्या रक्षणासाठी पाठपुरावा.',
    bvaInvolvementHi: 'पारंपरिक मछुआरों के सीआरजेड अधिकारों और सुरक्षित जेटी निर्माण हेतु लगातार वकालत।',
    backgroundEn: 'Artisanal Koli fishing cooperatives across Arnala and Vasai face tidal erosion and high-infrastructure port zoning pressures.',
    backgroundMr: 'अर्नाळा व वसई किनारपट्टीवरील पारंपरिक कोळी बांधवांना सागरी धूप व बंदर विकास योजनांपासून संरक्षण आवश्यक आहे.',
    backgroundHi: 'अर्नाला और वसई के पारंपरिक कोली मछुआरा समुदायों को तटीय क्षरण से सुरक्षा की आवश्यकता है।',
    chronology: [
      { date: '2021', milestoneEn: 'MMB Technical Sanction MMB/CW/2021-44 issued for jetty concrete reinforcement', milestoneMr: 'जेटी मजबुतीकरणासाठी मेरिटाइम बोर्डाची तांत्रिक मंजुरी', milestoneHi: 'जेटी सुदृढ़ीकरण हेतु मैरीटाइम बोर्ड की तकनीकी स्वीकृति' },
      { date: '5 Nov 2023', milestoneEn: 'BVA formal statement defending coastal CRZ rights of Koli settlements', milestoneMr: 'पारंपरिक कोळीवाड्यांच्या हक्कांच्या रक्षणाबाबत बविआचे अधिकृत निवेदन', milestoneHi: 'पारंपरिक मछुआरा बस्तियों के संरक्षण पर बीवीए का बयान' },
    ],
    imageSrc: '/bva_story_5.png',
    imageAttribution: 'Arnala Fisherfolk Cooperative Gathering Archive',
    sourceTitle: 'Maharashtra Maritime Board Technical Sanction & BVA Press Note',
    sourceUrl: 'https://mahammb.com/',
    relatedNewsIds: ['news-4'],
    verificationState: 'verified',
    localityId: 'loc-arnala',
  },
  {
    id: 'proj-sports-culture',
    slug: 'youth-sports',
    titleEn: 'Palghar District Youth Athletics & Kala–Krida Festivals',
    titleMr: 'पालघर जिल्हा युवा क्रीडा स्पर्धा व कला-क्रीडा महोत्सव',
    titleHi: 'पालघर जिला युवा एथलेटिक्स एवं कला-क्रीड़ा महोत्सव',
    locationEn: 'Virar Indoor Sports Complex & District Playgrounds',
    locationMr: 'विरार इनडोअर क्रीडा संकुल व जिल्हा मैदाने',
    locationHi: 'विरार इनडोर खेल संकुल एवं जिला मैदान',
    period: '2014 – Present',
    category: 'sports',
    attributionType: 'party_activity',
    responsibleOrgEn: 'District Sports Council, VVCMC Facilities & BVA Youth Cultural Wing',
    responsibleOrgMr: 'जिल्हा क्रीडा परिषद, मनपा संकुल व बविआ युवा सांस्कृतिक आघाडी',
    responsibleOrgHi: 'जिला खेल परिषद, वीवीसीएमसी सुविधाएं एवं बीवीए युवा विंग',
    bvaInvolvementEn: 'Direct annual civic & youth sporting festivals encouraging athletics, kabaddi, badminton, and collegiate scholarships.',
    bvaInvolvementMr: 'तरुण खेळाडूंना व्यासपीठ व शिष्यवृत्ती देण्यासाठी दरवर्षी कला-क्रीडा महोत्सवांचे आयोजन.',
    bvaInvolvementHi: 'युवा एथलीटों को मंच और छात्रवृत्ति देने हेतु वार्षिक कला-क्रीड़ा महोत्सव का आयोजन।',
    backgroundEn: 'Provides accessible athletic coaching, indoor courts, and district-level competitions for students from semi-urban and rural schools.',
    backgroundMr: 'ग्रामीण व निमशहरी शाळांतील विद्यार्थ्यांना आधुनिक क्रीडा सुविधा व स्पर्धात्मक अनुभव देणारा उपक्रम.',
    backgroundHi: 'अर्ध-शहरी और ग्रामीण छात्रों को आधुनिक खेल सुविधाएं प्रदान करने वाली पहल।',
    chronology: [
      { date: '2018', milestoneEn: 'Commissioning of Virar wooden-court indoor badminton & aquatic facilities', milestoneMr: 'विरार आधुनिक इनडोअर बॅडमिंटन व जलतरण संकुलाचे उद्घाटन', milestoneHi: 'विरार इनडोर बैडमिंटन और तैराकी संकुल की शुरुआत' },
      { date: '18 Feb 2024', milestoneEn: 'District Youth Sports Championship & scholarship felicitation at Virar', milestoneMr: 'विरार क्रीडा संकुलात जिल्हा युवा क्रीडा स्पर्धा व गौरव सोहळा', milestoneHi: 'विरार खेल परिसर में जिला युवा खेल प्रतियोगिता संपन्न' },
    ],
    imageSrc: '/bva_story_7.png',
    imageAttribution: 'District Sports Council & BVA Cultural Archive',
    sourceTitle: 'Palghar District Sports Circular DSC/2024-02',
    sourceUrl: 'https://palghar.gov.in/',
    relatedNewsIds: ['news-3'],
    verificationState: 'verified',
    localityId: 'loc-virar-east',
  },
];

export const HERITAGE_SITES: HeritageSiteRecord[] = [
  {
    id: 'her-vasai-fort',
    nameEn: 'Vasai Fort (Bassein Citadel)',
    nameMr: 'ऐतिहासिक वसई किल्ला (जंजिरे वसई)',
    nameHi: 'ऐतिहासिक वसई किला',
    eraEn: '16th Century · Maratha Liberation 1739',
    eraMr: '१६ वे शतक · १७३९ चिमाजीअप्पा मोहीम',
    eraHi: '16वीं सदी · 1739 मराठा विजय',
    custodianEn: 'Archaeological Survey of India (ASI) — Government of India',
    custodianMr: 'भारतीय पुरातत्व सर्वेक्षण (ASI) — भारत सरकार',
    custodianHi: 'भारतीय पुरातत्व सर्वेक्षण (ASI) — भारत सरकार',
    stewardshipNoteEn: 'Public National Monument. Presented purely for regional cultural education; not affiliated with or owned by any political party.',
    stewardshipNoteMr: 'सार्वजनिक राष्ट्रीय संरक्षित स्मारक. केवळ प्रादेशिक सांस्कृतिक वारसा माहितीसाठी समाविष्ट; कोणत्याही पक्षाची मालमत्ता नाही.',
    stewardshipNoteHi: 'सार्वजनिक राष्ट्रीय संरक्षित स्मारक। यह किसी राजनीतिक दल के स्वामित्व में नहीं है।',
    descriptionEn: 'Coastal stone fortification overlooking Vasai Creek, featuring seven preserved churches/chapels, sea gates, and the historic Peshwa-Maratha siege memorial under Chimaji Appa.',
    descriptionMr: 'वसई खाडीच्या तीरावरील भव्य सागरी दुर्ग; चिमाजीअप्पांच्या नेतृत्वाखालील १७३९ च्या ऐतिहासिक विजयाचे स्मृतीस्थळ व प्राचीन वास्तू.',
    descriptionHi: 'वसई खाड़ी के तट पर स्थित विशाल समुद्री दुर्ग और 1739 के ऐतिहासिक मराठा अभियान का स्मृति स्थल।',
    lat: 19.3303,
    lng: 72.8152,
    imageSrc: null,
    imageRightsNote: 'ASI authorized photography licensing clearance pending prior to upload.',
    referenceUrl: 'https://asi.nic.in/',
  },
  {
    id: 'her-arnala-fort',
    nameEn: 'Arnala Island Sea Fort (Janjira Arnala)',
    nameMr: 'अर्नाळा जलदुर्ग',
    nameHi: 'अर्नाला समुद्री किला',
    eraEn: '1516 · Rebuilt by Peshwa Bajirao I (1737)',
    eraMr: '१५१६ · मराठा पुनर्निर्माण १७३७',
    eraHi: '1516 · 1737 मराठा पुनर्निर्माण',
    custodianEn: 'Archaeological Survey of India & Local Maritime Heritage',
    custodianMr: 'भारतीय पुरातत्व विभाग व सागरी वारसा',
    custodianHi: 'भारतीय पुरातत्व विभाग एवं स्थानीय तटीय समुदाय',
    stewardshipNoteEn: 'Public historical heritage located off Arnala coast, accessible by local ferry.',
    stewardshipNoteMr: 'अर्नाळा किनाऱ्याजवळील सार्वजनिक ऐतिहासिक जलदुर्ग.',
    stewardshipNoteHi: 'अर्नाला तट के पास सार्वजनिक ऐतिहासिक जलदुर्ग।',
    descriptionEn: 'Rectangular island fortress guarding the mouth of Vaitarna River, surrounding the sacred Padmavati Devi and Tryambakeshwar shrines and artisanal Koli settlements.',
    descriptionMr: 'वैतरणा नदीच्या मुखाचे रक्षण करणारा भक्कम जलदुर्ग; किल्ल्यावर श्री पद्मावती व त्र्यंबकेश्वर मंदिर आहे.',
    descriptionHi: 'वैतरणा नदी के मुहाने की रक्षा करने वाला समुद्री किला, जहाँ पारंपरिक मंदिर और कोली बस्तियाँ स्थित हैं।',
    lat: 19.4648,
    lng: 72.7324,
    imageSrc: '/bva_story_5.png',
    imageRightsNote: 'Contextual coastal community festival archive image (Arnala Bunder)',
    referenceUrl: 'https://palghar.gov.in/en/tourism/',
  },
  {
    id: 'her-churches',
    nameEn: 'Historic East Indian & Parish Churches of Vasai',
    nameMr: 'वसईतील ऐतिहासिक ख्रिस्ती धर्मस्थळे व ईस्ट इंडियन गावे',
    nameHi: 'वसई के ऐतिहासिक चर्च एवं ईस्ट इंडियन ग्राम',
    eraEn: '16th – 19th Century Community Heritage',
    eraMr: '१६ वे – १९ वे शतक सांस्कृतिक वारसा',
    eraHi: '16वीं – 19वीं सदी सामुदायिक विरासत',
    custodianEn: 'Diocese of Vasai & Local Gaothan Parish Communities',
    custodianMr: 'वसई धर्मप्रांत व स्थानिक गावठाण समाज',
    custodianHi: 'वसई धर्मप्रांत एवं स्थानीय गांवठाण समुदाय',
    stewardshipNoteEn: 'Community religious & architectural heritage maintained by respective parishes.',
    stewardshipNoteMr: 'संबंधित धर्मप्रांत व स्थानिक ख्रिस्ती समाजाद्वारे जतन केलेला सांस्कृतिक वारसा.',
    stewardshipNoteHi: 'संबंधित चर्च और स्थानीय समुदाय द्वारा संरक्षित विरासत।',
    descriptionEn: 'Historic parish churches across Papdy, Sandor, Nandakhal, Giriz, and Nirmal reflect centuries of Marathi-speaking East Indian heritage alongside banana and betel-vine agriculture.',
    descriptionMr: 'पापडी, सांडोर, नांदाखाल आणि गिरीज परिसरातील प्राचीन चर्चेस आणि मराठी भाषिक ईस्ट इंडियन समाजाची बागायती संस्कृती.',
    descriptionHi: 'पापड़ी, सांडोर, नांदाखाल और गिरीज के ऐतिहासिक चर्च और मराठी भाषी ईस्ट इंडियन कृषि परंपरा।',
    lat: 19.358,
    lng: 72.801,
    imageSrc: null,
    imageRightsNote: 'Parish heritage photo permission pending confirmation.',
    referenceUrl: 'https://palghar.gov.in/en/tourism/',
  },
  {
    id: 'her-temples-nirmal',
    nameEn: 'Nirmal & Jivdani Hill Temple Traditions',
    nameMr: 'निर्मळ व श्री जीवदानी माता डोंगर आध्यात्मिक परंपरा',
    nameHi: 'निर्मल और श्री जीवदानी माता पहाड़ी मंदिर परंपरा',
    eraEn: 'Ancient Tirtha & Contemporary Hill Shrine',
    eraMr: 'प्राचीन निर्मळ तीर्थ व जीवदानी गड',
    eraHi: 'प्राचीन निर्मल तीर्थ व जीवदानी धाम',
    custodianEn: 'Independent Temple Trusts & Community Pilgrims',
    custodianMr: 'स्वतंत्र देवस्थान विश्वस्त मंडळे',
    custodianHi: 'स्वतंत्र मंदिर न्यास एवं स्थानीय श्रद्धालु',
    stewardshipNoteEn: 'Public sacred heritage belonging to independent trusts and regional devotees.',
    stewardshipNoteMr: 'सार्वजनिक आध्यात्मिक वारसा — स्वतंत्र देवस्थान ट्रस्टद्वारे व्यवस्थापित.',
    stewardshipNoteHi: 'स्वतंत्र मंदिर न्यासों द्वारा संचालित सार्वजनिक आध्यात्मिक विरासत।',
    descriptionEn: 'From Nirmal (one of Maharashtra’s earliest Adi Shankaracharya-linked heritage tirthas) to Jivdani Mata Hill overlooking Virar East, pilgrimage fairs unite diverse Palghar communities.',
    descriptionMr: 'आद्य शंकराचार्य संबंधित प्राचीन निर्मळ तीर्थक्षेत्र आणि विरारच्या श्री जीवदानी माता गडाची वार्षिक यात्रा ही संपूर्ण जिल्ह्याची सांस्कृतिक ओळख आहे.',
    descriptionHi: 'प्राचीन निर्मल तीर्थ और विरार पूर्व में श्री जीवदानी माता मंदिर क्षेत्र की प्रमुख आध्यात्मिक पहचान हैं।',
    lat: 19.4614,
    lng: 72.8211,
    imageSrc: null,
    imageRightsNote: 'Temple Trust photographic clearance pending for direct shrine imagery.',
    referenceUrl: 'https://palghar.gov.in/en/tourism/',
  },
];

export const LOCAL_INFO_DIRECTORY: LocalServiceEntry[] = [
  {
    id: 'locinfo-vvcmc',
    category: 'municipal',
    localityTag: 'Virar',
    titleEn: 'Vasai–Virar City Municipal Corporation (VVCMC HQ)',
    titleMr: 'वसई-विरार शहर महानगरपालिका मुख्यालय',
    titleHi: 'वसई-विरार शहर नगर निगम मुख्यालय',
    authorityEn: 'Municipal Commissioner & Civic Departments',
    authorityMr: 'महानगरपालिका आयुक्त व नागरी विभाग',
    authorityHi: 'नगर आयुक्त एवं नागरिक विभाग',
    detailsEn: 'Official civic portal for property tax, birth/death certificates, water connection billing, and town planning notifications.',
    detailsMr: 'मालमत्ता कर, जन्म-मृत्यू नोंदणी, पाणीपट्टी व नगररचना विभागाच्या अधिकृत नागरी सेवा.',
    detailsHi: 'संपत्ति कर, जन्म/मृत्यु पंजीकरण और नगर नियोजन की आधिकारिक सेवाएं।',
    hoursOrRef: 'Mon–Fri · 10:00 AM – 5:30 PM',
    externalUrl: 'https://vvcmc.in/',
    directionsQuery: 'Vasai+Virar+City+Municipal+Corporation+Virar+East',
  },
  {
    id: 'locinfo-collector',
    category: 'district',
    localityTag: 'Palghar',
    titleEn: 'Palghar District Collectorate & Election Portal',
    titleMr: 'पालघर जिल्हाधिकारी कार्यालय व निवडणूक पोर्टल',
    titleHi: 'पालघर जिला समाहरणालय एवं निर्वाचन पोर्टल',
    authorityEn: 'District Administration, Govt of Maharashtra',
    authorityMr: 'जिल्हा प्रशासन, महाराष्ट्र शासन',
    authorityHi: 'जिला प्रशासन, महाराष्ट्र सरकार',
    detailsEn: 'Access certified Form-20 election returns, revenue records, constituency maps, and official citizen circulars.',
    detailsMr: 'प्रमाणित प्रपत्र-२० निवडणूक निकाल, महसूल नोंदी आणि शासकीय परिपत्रके.',
    detailsHi: 'प्रमाणित फॉर्म-20 चुनाव परिणाम और राजस्व अभिलेख।',
    hoursOrRef: 'District Collectorate Campus, Palghar',
    externalUrl: 'https://palghar.gov.in/',
    directionsQuery: 'District+Collectorate+Palghar+Maharashtra',
  },
  {
    id: 'locinfo-rail',
    category: 'railway',
    localityTag: 'All',
    titleEn: 'Western Railway Suburban Commuter Portal',
    titleMr: 'पश्चिम रेल्वे उपनगरीय प्रवासी पोर्टल',
    titleHi: 'पश्चिम रेलवे उपनगरीय यात्री पोर्टल',
    authorityEn: 'Western Railway · Mumbai Suburban Division',
    authorityMr: 'पश्चिम रेल्वे · मुंबई विभाग',
    authorityHi: 'पश्चिम रेलवे · मुंबई मंडल',
    detailsEn: 'Official Western Railway notices, Virar–Dahanu quadrupling updates, and suburban timetable directories.',
    detailsMr: 'पश्चिम रेल्वेची अधिकृत वेळापत्रके व प्रवासी सूचना.',
    detailsHi: 'आधिकारिक समय सारणी और यात्री सूचनाएं।',
    hoursOrRef: 'Naigaon · Vasai Rd · Nalasopara · Virar',
    externalUrl: 'https://wr.indianrailways.gov.in/',
    directionsQuery: 'Virar+Railway+Station+Maharashtra',
  },
  {
    id: 'locinfo-bva-virar',
    category: 'public_office',
    localityTag: 'Virar',
    titleEn: 'BVA Central Secretariat & Citizen Walk-In Desk',
    titleMr: 'बविआ मध्यवर्ती कार्यालय व प्रत्यक्ष जनसंवाद कक्ष',
    titleHi: 'बीवीए केंद्रीय सचिवालय एवं जन-संवाद कक्ष',
    authorityEn: 'Bahujan Vikas Aaghadi Secretariat',
    authorityMr: 'बहुजन विकास आघाडी मध्यवर्ती कार्यालय',
    authorityHi: 'बहुजन विकास आघाडी केंद्रीय सचिवालय',
    detailsEn: 'Walk-in public accessibility hub near Virar Railway Station (East). Direct personal walk-in only (no online complaint tracker).',
    detailsMr: 'विरार रेल्वे स्थानक (पूर्व) जवळील विवा कॉलेज रोडवरील कार्यालय. केवळ प्रत्यक्ष भेटीसाठी.',
    detailsHi: 'विरार रेलवे स्टेशन (पूर्व) के पास विवा कॉलेज रोड स्थित कार्यालय।',
    hoursOrRef: 'Mon–Sat · 9:00 AM – 1:30 PM',
    externalUrl: 'https://www.google.com/maps/search/?api=1&query=Viva+College+Road+Virar+East+401305',
    directionsQuery: 'Viva+College+Road+Virar+East+401305',
  },
  {
    id: 'locinfo-vasai-hospital',
    category: 'utilities',
    localityTag: 'Nalasopara',
    titleEn: 'Nalasopara West & Vasai Civic Hospitals',
    titleMr: 'नालासोपारा पश्चिम व वसई मनपा रुग्णालये',
    titleHi: 'नालासोपारा पश्चिम व वसई नागरिक अस्पताल',
    authorityEn: 'VVCMC Public Health Department',
    authorityMr: 'मनपा सार्वजनिक आरोग्य विभाग',
    authorityHi: 'वीवीसीएमसी सार्वजनिक स्वास्थ्य विभाग',
    detailsEn: 'Directory links for Sir D.M. Petit Hospital (Vasai) and Nalasopara West 200-bed maternal & child care center.',
    detailsMr: 'सर डी. एम. पेटीट रुग्णालय (वसई) आणि नालासोपारा पश्चिम २०० खाटांचे माता-बाल रुग्णालय माहिती.',
    detailsHi: 'डी.एम. पेटिट अस्पताल (वसई) और नालासोपारा पश्चिम मातृ एवं शिशु अस्पताल।',
    hoursOrRef: '24x7 Casualty & Maternity Desk',
    externalUrl: 'https://vvcmc.in/',
    directionsQuery: 'Nalasopara+West+Hospital+Palghar',
  },
];

export const MEDIA_ARCHIVE: MediaLibraryAsset[] = [
  {
    id: 'med-1',
    type: 'photo',
    year: '2024',
    personId: 'hitendra-thakur',
    locality: 'Virar East',
    titleEn: 'Grassroots Public Samvaad at Virar Central Secretariat',
    titleMr: 'विरार मध्यवर्ती कार्यालयात थेट जनसंवाद',
    titleHi: 'विरार केंद्रीय सचिवालय में प्रत्यक्ष जन-संवाद',
    captionEn: 'Hitendra Thakur interacting with community delegations during open morning hours.',
    captionMr: 'सकाळच्या सत्रात स्थानिक नागरिकांशी संवाद साधताना हितेंद्र ठाकूर.',
    captionHi: 'प्रातःकालीन जन-संवाद के दौरान स्थानीय निवासियों से बातचीत करते हुए हितेंद्र ठाकुर।',
    imageSrc: '/bva_story_1.png',
    creator: 'BVA Central Secretariat Visual Archive',
    sourceUrl: 'https://bva-vasaivirar.org/media/med-1',
    rightsStatus: 'authorized_archival',
    downloadAuthorized: true,
  },
  {
    id: 'med-2',
    type: 'video_highlight',
    year: '2024',
    personId: 'kshitij-thakur',
    locality: 'Nalasopara East',
    titleEn: 'Legislative Speech Highlight: Surya Bulk Water ESR Distribution',
    titleMr: 'विधानसभा भाषण संदर्भ: सूर्य पाणीपुरवठा अंतर्गत जलवाहिन्या',
    titleHi: 'विधानसभा भाषण संदर्भ: सूर्य जल आपूर्ति वितरण समीक्षा',
    captionEn: 'Assembly intervention transcript & documentary preview covering Kashidkopar & Pelhar ESR completion. Original video broadcast footage subject to Vidhan Sabha archival release.',
    captionMr: 'काशीदकोपर व पेल्हार टाक्या पूर्ण करण्यासाठी विधानसभेत मांडलेल्या मुद्द्यांचा दस्तऐवज. (मूळ व्हिडिओ प्रसारण विधानसभा अभिलेखागार परवानगीस अधीन)',
    captionHi: 'काशीदकोपर व पेल्हार टंकियों की पूर्ति हेतु विधानसभा में रखे गए मुद्दों का विवरण।',
    transcriptExcerpt: '"While the 185 MLD bulk allocation from Kawdas Dam has entered municipal limits, immediate capital completion of elevated storage reservoirs in Pelhar and Achole is indispensable for tail-end residents." — Recorded Assembly Debates Ref 2024/08-11.',
    imageSrc: '/bva_story_2.png',
    creator: 'Maharashtra Vidhan Sabha Hansard / BVA Documentation',
    sourceUrl: 'https://mls.org.in/',
    rightsStatus: 'public_record',
    downloadAuthorized: false,
  },
  {
    id: 'med-3',
    type: 'photo',
    year: '2023',
    personId: 'hitendra-thakur',
    locality: 'Virar West',
    titleEn: 'Viva Educational Campus Convocation Ceremony',
    titleMr: 'विवा शैक्षणिक संकुल पदवी प्रदान सोहळा',
    titleHi: 'विवा शैक्षणिक परिसर दीक्षांत समारोह',
    captionEn: 'Graduating students celebrated at Viva College Virar West.',
    captionMr: 'विरार पश्चिम येथील विवा महाविद्यालयातील पदवी प्रदान सोहळा.',
    captionHi: 'विरार पश्चिम स्थित विवा कॉलेज का दीक्षांत समारोह।',
    imageSrc: '/bva_story_3.png',
    creator: 'Vishnu Waman Thakur Charitable Trust',
    sourceUrl: 'https://vivacollege.org/',
    rightsStatus: 'authorized_archival',
    downloadAuthorized: false,
  },
  {
    id: 'med-4',
    type: 'speech',
    year: '2023',
    personId: 'kshitij-thakur',
    locality: 'Nalasopara & Virar',
    titleEn: 'Starred Question SQ-8412: Suburban Commuter Safety & Rail Quadrupling',
    titleMr: 'तारांकित प्रश्न SQ-8412: उपनगरीय रेल्वे सुरक्षा व डहाणू चौपदरीकरण',
    titleHi: 'तारांकित प्रश्न SQ-8412: उपनगरीय रेलवे सुरक्षा व चौहरीकरण',
    captionEn: 'Official legislative record demanding 15-car platform extensions and station emergency clinics.',
    captionMr: '१५ डब्यांच्या गाड्या, फलाट विस्तार आणि स्थानकांवरील आपत्कालीन आरोग्य केंद्रांबाबतची मागणी.',
    captionHi: '15-कोच गाड़ियों, प्लेटफॉर्म विस्तार और आपातकालीन चिकित्सा कक्ष की आधिकारिक मांग।',
    transcriptExcerpt: '"Over six lakh daily commuters board from Vasai Road, Nalasopara, and Virar. Completion of the 3rd and 4th tracks under MUTP-3 and dedicated railway trauma centers cannot suffer administrative delay."',
    imageSrc: '/bva_story_4.png',
    creator: 'Maharashtra Legislative Assembly Secretariat',
    sourceUrl: 'https://wr.indianrailways.gov.in/',
    rightsStatus: 'public_record',
    downloadAuthorized: true,
  },
  {
    id: 'med-5',
    type: 'photo',
    year: '2024',
    personId: 'marshal-lopis',
    locality: 'Arnala',
    titleEn: 'Arnala Fisherfolk & Coastal Cultural Gathering',
    titleMr: 'अर्नाळा कोळी बांधव व पारंपरिक सागरी पूजन सोहळा',
    titleHi: 'अर्नाला मछुआरा एवं तटीय सांस्कृतिक समारोह',
    captionEn: 'Traditional coastal heritage and jetty safeguard consultations in Arnala.',
    captionMr: 'अर्नाळा येथे कोळी बांधवांसोबत सागरी परंपरा व जेटी सुरक्षा चर्चा.',
    captionHi: 'अर्नाला में पारंपरिक तटीय विरासत व जेटी सुरक्षा पर संवाद।',
    imageSrc: '/bva_story_5.png',
    creator: 'Arnala Coastal Cooperative Archive',
    sourceUrl: 'https://mahammb.com/',
    rightsStatus: 'authorized_archival',
    downloadAuthorized: true,
  },
  {
    id: 'med-6',
    type: 'photo',
    year: '2024',
    personId: 'hitendra-thakur',
    locality: 'Vasai-Virar',
    titleEn: 'Two Generations of Grassroots Leadership',
    titleMr: 'दोन पिढ्यांचे जनसेवा नेतृत्व — हितेंद्र ठाकूर व क्षितिज ठाकूर',
    titleHi: 'जनसेवा की दो पीढ़ियाँ — हितेंद्र ठाकुर एवं क्षितिज ठाकुर',
    captionEn: 'Original joint portrait of Hitendra Thakur and Kshitij Thakur.',
    captionMr: 'हितेंद्र ठाकूर आणि क्षितिज ठाकूर यांचे अधिकृत संयुक्त छायाचित्र.',
    captionHi: 'हितेंद्र ठाकुर और क्षितिज ठाकुर का मूल संयुक्त चित्र।',
    imageSrc: '/camaraderie_leaders.png',
    creator: 'BVA Official Portrait Archive',
    sourceUrl: 'https://bva-vasaivirar.org/leadership',
    rightsStatus: 'authorized_archival',
    downloadAuthorized: false,
  },
];

export const PUBLIC_EVENTS: RegionalEventRecord[] = [
  {
    id: 'evt-sports-fest',
    date: '2026-12-18',
    locality: 'Virar West Sports Complex',
    category: 'sports',
    titleEn: 'Palghar District Winter Athletics & Kabaddi Meet (Proposed Calendar)',
    titleMr: 'पालघर जिल्हा हिवाळी क्रीडा व कबड्डी स्पर्धा (नियोजित)',
    titleHi: 'पालघर जिला शीतकालीन एथलेटिक्स एवं कबड्डी प्रतियोगिता',
    organizerEn: 'District Sports Council & BVA Youth Cultural Cell',
    organizerMr: 'जिल्हा क्रीडा परिषद व बविआ युवा सांस्कृतिक विभाग',
    organizerHi: 'जिला खेल परिषद एवं बीवीए युवा सांस्कृतिक प्रकोष्ठ',
    summaryEn: 'District inter-school athletics, badminton, and kabaddi championship. Registration coordinated strictly via recognized school sports desks (not via public website forms).',
    summaryMr: 'आंतरशालेय अ‍ॅथलेटिक्स, बॅडमिंटन व कबड्डी स्पर्धा. नोंदणी केवळ संबंधित शाळांच्या क्रीडा विभागांमार्फत.',
    summaryHi: 'अंतर-विद्यालय एथलेटिक्स, बैडमिंटन और कबड्डी चैंपियनशिप (केवल स्कूल खेल विभागों के माध्यम से भागीदारी)।',
    status: 'upcoming_announced',
  },
  {
    id: 'evt-heritage-walk',
    date: '2026-11-29',
    locality: 'Vasai Fort Public Precinct',
    category: 'cultural',
    titleEn: '1739 Bassein Campaign Historical Heritage Study Walk',
    titleMr: '१७३९ वसई मोहीम ऐतिहासिक वारसा अभ्यास फेरी',
    titleHi: '1739 वसई अभियान ऐतिहासिक विरासत अध्ययन यात्रा',
    organizerEn: 'Vasai Historical Research Circle (Civic Cultural Group)',
    organizerMr: 'वसई इतिहास संशोधन मंडळ (स्वतंत्र सांस्कृतिक उपक्रम)',
    organizerHi: 'वसई इतिहास अनुसंधान मंडल (स्वतंत्र सांस्कृतिक समूह)',
    summaryEn: 'Public educational heritage walk documenting Maratha and coastal architecture inside the ASI-protected Vasai Fort precinct.',
    summaryMr: 'वसई किल्ल्यातील मराठा व प्राचीन स्थापत्यकलेचा अभ्यास करणारी खुली सांस्कृतिक फेरी.',
    summaryHi: 'एएसआई संरक्षित वसई किले के भीतर मराठा एवं तटीय वास्तुकला का शैक्षणिक अध्ययन।',
    status: 'approved_archive',
  },
  {
    id: 'evt-coastal-samvaad',
    date: '2026-08-19',
    locality: 'Arnala Coastal Koliwada',
    category: 'civic',
    titleEn: 'Narali Purnima & Coastal Safety Consultation',
    titleMr: 'नारळी पौर्णिमा व सागरी मच्छीमार सुरक्षा बैठक',
    titleHi: 'नारली पूर्णिमा एवं तटीय मछुआरा सुरक्षा बैठक',
    organizerEn: 'Arnala Fisherfolk Cooperative & Local Representatives',
    organizerMr: 'अर्नाळा मच्छीमार सहकारी संस्था व स्थानिक लोकप्रतिनिधी',
    organizerHi: 'अर्नाला मछुआरा सहकारी समिति एवं स्थानीय प्रतिनिधि',
    summaryEn: 'Annual cultural observance followed by review of Maharashtra Maritime Board jetty repair schedules.',
    summaryMr: 'पारंपरिक सागरी पूजन आणि मच्छीमार जेटी दुरुस्ती कामांचा आढावा.',
    summaryHi: 'पारंपरिक समुद्री पूजन एवं मैरीटाइम बोर्ड जेटी मरम्मत कार्य की समीक्षा।',
    status: 'approved_archive',
  },
];
