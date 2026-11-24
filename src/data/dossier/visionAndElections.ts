import { ElectionRecordItem, FutureProposalItem, LocalizedText } from './types';

export const VVCMC_BUDGET_2026_27 = {
  financialYear: '2026–27',
  reportedDate: 'March 2026',
  totalBudgetCrore: 4206.87,
  constructionAllocationCrore: 1792.07,
  totalLabel: {
    mr: '₹४,२०६.८७ कोटी',
    en: '₹4,206.87 Crore',
    hi: '₹4,206.87 करोड़'
  },
  constructionLabel: {
    mr: '₹१,७९२.०७ कोटी (बांधकाम व नागरी पायाभूत सुविधा)',
    en: '₹1,792.07 Crore (Construction & Civic Works)',
    hi: '₹1,792.07 करोड़ (निर्माण एवं नागरिक बुनियादी ढांचा)'
  },
  sourceNote: {
    mr: 'मार्च २०२६ मध्ये हिंदुस्तान टाइम्समध्ये प्रसिद्ध झालेल्या वसई–विरार शहर महानगरपालिका (VVCMC) २०२६–२७ अर्थसंकल्प वृत्तानुसार. हे महापालिकेचे प्रस्तावित/मंजूर अर्थसंकल्पीय नियोजन आहे—पूर्ण झालेले प्रकल्प म्हणून दर्शवलेले नाही.',
    en: 'Per March 2026 Hindustan Times coverage of the Vasai–Virar City Municipal Corporation (VVCMC) 2026–27 budget. Represents municipal budgetary proposals and allocations, not completed infrastructure.',
    hi: 'मार्च 2026 में हिंदुस्तान टाइम्स में प्रकाशित VVCMC 2026–27 बजट रिपोर्ट के अनुसार। यह नगर निगम के बजट प्रस्ताव हैं, पूर्ण परियोजनाएं नहीं।'
  },
  sourceIds: ['ht-vvcmc-budget-2026-27', 'vvcmc-portal']
};

export const FUTURE_PROPOSALS: FutureProposalItem[] = [
  {
    id: 'water-amrut-surya-phase2',
    pillar: 'water',
    pillarLabel: { mr: 'पाणी सुरक्षा', en: 'Water Security', hi: 'जल सुरक्षा' },
    title: {
      mr: 'सूर्य योजना टप्पा २ (डिसेंबर २०२६ लक्ष्य) व अमृत २.० जलकुंभ विस्तार',
      en: 'Surya Scheme Phase II (Dec 2026 Target) & AMRUT 2.0 Storage Reservoirs',
      hi: 'सूर्य योजना चरण 2 (दिसंबर 2026 लक्ष्य) एवं अमृत 2.0 जलाशय विस्तार'
    },
    description: {
      mr: 'MMRDA च्या सूर्य प्रादेशिक पाणीपुरवठा योजनेचा टप्पा २ आवश्यक वीजपुरवठ्यासह डिसेंबर २०२६ अखेरपर्यंत पूर्ण करण्याचे उद्दिष्ट आहे; त्यासोबतच VVCMC च्या २०२६–२७ अर्थसंकल्पात AMRUT 2.0 अंतर्गत वितरण व साठवणूक जलकुंभांचा समावेश आहे.',
      en: 'MMRDA targets completion of Surya Regional Water Supply Scheme Phase II by end of December 2026 subject to required power supply, paired with AMRUT 2.0 water-storage and distribution reservoirs referenced in the 2026–27 VVCMC budget.',
      hi: 'MMRDA ने आवश्यक विद्युत आपूर्ति के अधीन दिसंबर 2026 के अंत तक सूर्य योजना चरण 2 पूर्ण करने का लक्ष्य रखा है, साथ ही VVCMC बजट 2026–27 में अमृत 2.0 जलाशयों का प्रावधान है।'
    },
    authority: {
      mr: 'MMRDA व वसई–विरार शहर महानगरपालिका (VVCMC)',
      en: 'MMRDA & Vasai–Virar City Municipal Corporation (VVCMC)',
      hi: 'MMRDA एवं वसई–विरार शहर महानगरपालिका (VVCMC)'
    },
    budgetContext: {
      mr: 'MMRDA प्रादेशिक निधी व VVCMC २०२६–२७ अर्थसंकल्प',
      en: 'MMRDA Regional Funding & VVCMC 2026–27 Budget Context',
      hi: 'MMRDA क्षेत्रीय निधि एवं VVCMC 2026–27 बजट'
    },
    status: 'under-construction',
    imageSrc: '/images/conceptual/vision_water_reservoir.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · अमृत २.० जलकुंभ व सूर्य टप्पा २ वितरण नियोजन',
      en: 'Conceptual Vision Illustration · AMRUT 2.0 reservoirs & Surya Phase II bulk supply plan',
      hi: 'संकल्पनात्मक चित्र · अमृत 2.0 जलाशय एवं सूर्य चरण 2 वितरण योजना'
    },
    sourceIds: ['mmrda-surya-details', 'ht-vvcmc-budget-2026-27']
  },
  {
    id: 'roads-72km-mmrda-proposal',
    pillar: 'roads',
    pillarLabel: { mr: 'रस्ते व दळणवळण', en: 'Roads & Connectivity', hi: 'सड़क एवं संपर्क' },
    title: {
      mr: '७२ किमी रस्ते काँक्रिटीकरणासाठी MMRDA कडे ₹२,८६१ कोटींचा प्रस्ताव',
      en: '₹2,861 Crore Proposal to MMRDA for 72 km Road Concretisation',
      hi: '72 किमी सड़क कंक्रीटीकरण हेतु MMRDA को ₹2,861 करोड़ का प्रस्ताव'
    },
    description: {
      mr: 'टाइम्स ऑफ इंडियाच्या सप्टेंबर २०२५ च्या वृत्तानुसार, VVCMC ने वसई–विरारमधील ७२ किमी प्रमुख रस्त्यांच्या काँक्रिटीकरणासाठी MMRDA कडे ₹२,८६१ कोटींच्या निधीची मागणी केली आहे. तसेच २०२६–२७ अर्थसंकल्पात १३ प्रमुख रस्ते आणि ३८ किमी रिंग रोडचा उल्लेख आहे.',
      en: 'As reported by The Times of India (Sept 2025), VVCMC sought ₹2,861 crore from MMRDA to concretise 72 km of arterial roads. The 2026–27 civic budget also references 13 major road corridors and a proposed 38 km ring road.',
      hi: 'टाइम्स ऑफ इंडिया (सितंबर 2025) की रिपोर्ट के अनुसार, VVCMC ने 72 किमी सड़कों के कंक्रीटीकरण हेतु MMRDA से ₹2,861 करोड़ की मांग की है। 2026–27 बजट में 13 प्रमुख सड़कों और 38 किमी रिंग रोड का भी उल्लेख है।'
    },
    authority: {
      mr: 'वसई–विरार शहर महानगरपालिका (VVCMC) / MMRDA निधी प्रस्ताव',
      en: 'VVCMC Proposal Seeking MMRDA Financial Support',
      hi: 'VVCMC प्रस्ताव (MMRDA वित्तीय सहयोग अपेक्षित)'
    },
    budgetContext: {
      mr: '₹२,८६१ कोटी निधी मागणी (अद्याप प्रस्तावित टप्प्यात)',
      en: '₹2,861 Crore Funding Request (Proposed Stage)',
      hi: '₹2,861 करोड़ निधि मांग (प्रस्तावित चरण)'
    },
    status: 'proposed',
    imageSrc: '/images/verified/maharashtra_highway.jpg',
    isConceptual: false,
    imageCaption: {
      mr: 'प्रादेशिक महामार्ग व मुख्य रस्ते कॉरिडॉर संदर्भ (महाराष्ट्र महामार्ग · प्रातिनिधिक)',
      en: 'Regional multi-lane highway corridor context in Maharashtra (illustrative regional reference)',
      hi: 'महाराष्ट्र क्षेत्रीय राजमार्ग गलियारा संदर्भ (प्रतिनिधि क्षेत्रीय चित्र)'
    },
    sourceIds: ['toi-roads-2025', 'ht-vvcmc-budget-2026-27']
  },
  {
    id: 'healthcare-achole-400bed',
    pillar: 'healthcare',
    pillarLabel: { mr: 'आरोग्य सेवा', en: 'Healthcare', hi: 'स्वास्थ्य सेवा' },
    title: {
      mr: 'आचोळे येथे ४०० खाटांचे रुग्णालय व आरोग्यवर्धिनी केंद्र विस्तार',
      en: 'Proposed 400-Bed Achole Hospital & Arogyavardhini Primary Centres',
      hi: 'आचोले में प्रस्तावित 400 बिस्तरों का अस्पताल एवं आरोग्यवर्धिनी केंद्र'
    },
    description: {
      mr: 'मार्च २०२६ मध्ये प्रसिद्ध झालेल्या VVCMC २०२६–२७ अर्थसंकल्प वृत्तामध्ये आचोळे येथील ४०० खाटांच्या रुग्णालयाची तरतूद आणि वाढीव आरोग्यवर्धिनी केंद्रांचा उल्लेख आहे. हे नियोजित नागरी आरोग्य प्रकल्प असून पूर्णत्वास गेलेले नाहीत.',
      en: 'Reported in the March 2026 coverage of the VVCMC 2026–27 civic budget: a planned 400-bed municipal hospital at Achole alongside expanded Arogyavardhini health centres. Clearly tagged as announced/planned municipal proposals.',
      hi: 'मार्च 2026 की VVCMC बजट रिपोर्ट में आचोले में 400 बिस्तरों वाले अस्पताल और आरोग्यवर्धिनी केंद्रों के विस्तार का प्रावधान है। ये घोषित/प्रस्तावित परियोजनाएं हैं।'
    },
    authority: {
      mr: 'वसई–विरार शहर महानगरपालिका (VVCMC) आरोग्य विभाग',
      en: 'Vasai–Virar City Municipal Corporation (VVCMC) Health Dept',
      hi: 'वसई–विरार शहर महानगरपालिका (VVCMC) स्वास्थ्य विभाग'
    },
    budgetContext: {
      mr: 'VVCMC २०२६–२७ अर्थसंकल्प तरतूद',
      en: 'VVCMC 2026–27 Budget Announcement',
      hi: 'VVCMC 2026–27 बजट घोषणा'
    },
    status: 'announced',
    imageSrc: '/images/conceptual/vision_arogyavardhini_health.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · आरोग्यवर्धिनी प्राथमिक आरोग्य केंद्र व रुग्णालय विस्तार योजना',
      en: 'Conceptual Vision Illustration · Planned Arogyavardhini primary health centre network',
      hi: 'संकल्पनात्मक चित्र · नियोजित आरोग्यवर्धिनी प्राथमिक स्वास्थ्य केंद्र नेटवर्क'
    },
    sourceIds: ['ht-vvcmc-budget-2026-27']
  },
  {
    id: 'drainage-sewerage-flood',
    pillar: 'drainage',
    pillarLabel: { mr: 'पाणी निचरा व पूर व्यवस्थापन', en: 'Drainage & Flood Management', hi: 'जल निकासी एवं बाढ़ प्रबंधन' },
    title: {
      mr: 'भूमिगत मलनिस्सारण (Underground Sewerage) व पारदर्शक नालेसफाई प्रणाली',
      en: 'Underground Sewerage Expansion & Transparent Monsoon Drainage Audit',
      hi: 'भूमिगत सीवरेज विस्तार एवं पारदर्शी मानसून जल निकासी सुधार'
    },
    description: {
      mr: 'वसई–विरारमधील पावसाळी जलसाचण्याची दीर्घकालीन समस्या सोडवण्यासाठी भूमिगत मलनिस्सारण जाळे आणि जलनिचरा सुधारणा २०२६–२७ च्या अर्थसंकल्पात प्राधान्यस्थानी आहेत; जुलै २०२६ मधील राज्यस्तरीय नालेसफाई चौकशीच्या पार्श्वभूमीवर काटेकोर उत्तरदायित्व महत्त्वाचे मानले जात आहे.',
      en: 'Addressing persistent monsoon waterlogging through underground sewerage expansion in the 2026–27 civic budget, alongside strict drainage accountability highlighted by the July 2026 Maharashtra government desilting inquiry.',
      hi: 'मानसून जलभराव की समस्या के समाधान हेतु 2026–27 बजट में भूमिगत सीवरेज और जल निकासी सुधार प्रमुख हैं, साथ ही जुलाई 2026 की राज्य-स्तरीय नाला सफाई जांच ने पारदर्शिता की आवश्यकता रेखांकित की है।'
    },
    authority: {
      mr: 'VVCMC व महाराष्ट्र शासन नगरविकास विभाग',
      en: 'VVCMC & Maharashtra Urban Development Oversight',
      hi: 'VVCMC एवं महाराष्ट्र नगर विकास विभाग'
    },
    status: 'announced',
    imageSrc: '/images/conceptual/vision_underground_drainage.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · भूमिगत मलनिस्सारण व पावसाळी जलनिचरा सुधारणा आराखडा',
      en: 'Conceptual Engineering Illustration · Planned underground sewerage & stormwater drainage network',
      hi: 'संकल्पनात्मक चित्र · भूमिगत सीवरेज एवं मानसून जल निकासी सुधार योजना'
    },
    sourceIds: ['ht-vvcmc-budget-2026-27', 'toi-2026-drainage-probe']
  },
  {
    id: 'sports-chandansar-bolinj',
    pillar: 'sports',
    pillarLabel: { mr: 'क्रीडा व मनोरंजन', en: 'Sports & Recreation', hi: 'खेल एवं मनोरंजन' },
    title: {
      mr: 'चंदनसार क्रिकेट प्रशिक्षण केंद्र, बोळींज क्रीडा संकुल व ४ प्रगतीपथावरील मैदाने',
      en: 'Chandansar Cricket Training Centre, Bolinj Sports Complex & 4 In-Progress Grounds',
      hi: 'चंदनसार क्रिकेट प्रशिक्षण केंद्र, बोलिंज खेल परिसर एवं 4 निर्माणाधीन मैदान'
    },
    description: {
      mr: 'VVCMC क्रीडा विभागाच्या नोंदीनुसार १२ मैदानांपैकी ४ मैदानांचे काम प्रगतीपथावर आहे; तसेच २०२६–२७ अर्थसंकल्प वृत्तात चंदनसार येथील क्रिकेट प्रशिक्षण केंद्र आणि बोळींज क्रीडा संकुलाचा उल्लेख आहे.',
      en: 'VVCMC Sports Department lists 4 of 12 municipal grounds currently in progress, while March 2026 budget reporting cites proposals for a Chandansar cricket training centre and a Bolinj sports complex.',
      hi: 'VVCMC खेल विभाग के अनुसार 12 में से 4 मैदान निर्माणाधीन हैं, तथा 2026–27 बजट रिपोर्ट में चंदनसार क्रिकेट प्रशिक्षण केंद्र और बोलिंज खेल परिसर के प्रस्ताव शामिल हैं।'
    },
    authority: {
      mr: 'वसई–विरार शहर महानगरपालिका (VVCMC) क्रीडा विभाग',
      en: 'VVCMC Sports Department',
      hi: 'VVCMC खेल विभाग'
    },
    status: 'announced',
    imageSrc: '/images/conceptual/vision_sports_complex.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · चंदनसार क्रिकेट प्रशिक्षण केंद्र व बोळींज क्रीडा संकुल प्रस्ताव (VVCMC)',
      en: 'Conceptual Vision Illustration · Planned Chandansar cricket centre & Bolinj sports complex (VVCMC)',
      hi: 'संकल्पनात्मक चित्र · चंदनसार क्रिकेट केंद्र एवं बोलिंज खेल परिसर प्रस्ताव (VVCMC)'
    },
    sourceIds: ['vvcmc-sports', 'ht-vvcmc-budget-2026-27']
  },
  {
    id: 'environment-parks-solar',
    pillar: 'environment',
    pillarLabel: { mr: 'पर्यावरण व शाश्वत विकास', en: 'Environment & Sustainability', hi: 'पर्यावरण एवं सतत विकास' },
    title: {
      mr: 'दिव्यांग उद्यान, संविधान उद्यान, मनपा इमारतींवर सौरऊर्जा व पर्जन्यजल संकलन',
      en: 'Divyang Park, Constitution Park, Municipal Rooftop Solar & Rainwater Harvesting',
      hi: 'दिव्यांग उद्यान, संविधान उद्यान, नगर निगम सौर ऊर्जा एवं वर्षा जल संचयन'
    },
    description: {
      mr: '२०२६–२७ अर्थसंकल्पात समावेशक नागरी उद्याने (दिव्यांग व संविधान उद्यान), महापालिकेच्या इमारतींवर सौरऊर्जा संच आणि पर्जन्यजल संकलन (Rainwater Harvesting) प्रस्तावित केले आहे. हे भविष्यातील प्रस्ताव म्हणून नोंदवले आहेत.',
      en: 'Civic budget proposals for 2026–27 include an accessible Divyang Park, Constitution Park, rooftop solar installations across municipal buildings, and rainwater harvesting—strictly presented as announced proposals, not completed works.',
      hi: '2026–27 के बजट में दिव्यांग उद्यान, संविधान उद्यान, नगर निगम भवनों पर सौर पैनल और वर्षा जल संचयन प्रस्तावित हैं। इन्हें घोषित प्रस्ताव के रूप में प्रस्तुत किया गया है।'
    },
    authority: {
      mr: 'वसई–विरार शहर महानगरपालिका (VVCMC)',
      en: 'Vasai–Virar City Municipal Corporation (VVCMC)',
      hi: 'वसई–विरार शहर महानगरपालिका (VVCMC)'
    },
    status: 'proposed',
    imageSrc: '/images/conceptual/vision_divyang_solar_park.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · समावेशक दिव्यांग उद्यान, संविधान उद्यान व सौरऊर्जा प्रस्ताव',
      en: 'Conceptual Vision Illustration · Proposed Divyang Park, Constitution Park & solar canopy',
      hi: 'संकल्पनात्मक चित्र · प्रस्तावित दिव्यांग उद्यान, संविधान उद्यान एवं सौर पहल'
    },
    sourceIds: ['ht-vvcmc-budget-2026-27']
  },
  {
    id: 'education-deemed-university-vision',
    pillar: 'education',
    pillarLabel: { mr: 'शिक्षण व कौशल्य', en: 'Education & Skills', hi: 'शिक्षा एवं कौशल' },
    title: {
      mr: 'उच्च शिक्षण विस्तार व अभिमत विद्यापीठ (Deemed University) ऐतिहासिक आकांक्षा',
      en: 'Higher Education Expansion & Long-Term Deemed University Aspiration',
      hi: 'उच्च शिक्षा विस्तार एवं डीम्ड यूनिवर्सिटी की दीर्घकालिक आकांक्षा'
    },
    description: {
      mr: 'संलग्न शैक्षणिक ट्रस्टच्या ऐतिहासिक चरित्रांमध्ये वसई–विरारमध्ये तांत्रिक व उच्च शिक्षणाचा विस्तार करून अभिमत विद्यापीठाची दीर्घकालीन आकांक्षा मांडली आहे. ही स्वतंत्र ट्रस्टची आकांक्षा आहे—मान्यताप्राप्त कार्यरत विद्यापीठ नाही.',
      en: 'Historical biographies of associated educational trusts express a long-term institutional aspiration toward a deemed university in the Vasai–Virar belt—distinct from party ownership and not an accredited operating university.',
      hi: 'संबद्ध शैक्षणिक न्यासों की ऐतिहासिक जीवनियों में वसई–विरार में डीम्ड यूनिवर्सिटी की दीर्घकालिक आकांक्षा व्यक्त की गई है—यह एक भविष्य का लक्ष्य है, वर्तमान मान्यता प्राप्त विश्वविद्यालय नहीं।'
    },
    authority: {
      mr: 'संलग्न स्वतंत्र शैक्षणिक ट्रस्ट (अधिकृत चरित्रानुसार आकांक्षा)',
      en: 'Associated Educational Trusts (Long-Term Aspiration)',
      hi: 'संबद्ध स्वतंत्र शैक्षणिक न्यास (दीर्घकालिक आकांक्षा)'
    },
    status: 'proposed',
    imageSrc: '/images/conceptual/vision_university_campus.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · स्वतंत्र ट्रस्टची दीर्घकालीन अभिमत विद्यापीठ आकांक्षा (कार्यरत विद्यापीठ नाही)',
      en: 'Conceptual Vision Illustration · Long-term Deemed University aspiration (independent trust goal, not yet accredited)',
      hi: 'संकल्पनात्मक चित्र · स्वतंत्र न्यास की दीर्घकालिक डीम्ड यूनिवर्सिटी आकांक्षा'
    },
    sourceIds: ['ht-work', 'ht-achievements']
  },
  {
    id: 'urban-ring-road-growth',
    pillar: 'urban',
    pillarLabel: { mr: 'नियोजित शहरी विकास', en: 'Planned Urban Growth', hi: 'नियोजित शहरी विकास' },
    title: {
      mr: '३८ किमी रिंग रोड संकल्पना व १३ प्रमुख नागरी मार्ग जोडणी',
      en: '38 km Ring Road Concept & 13 Arterial Corridor Links',
      hi: '38 किमी रिंग रोड अवधारणा एवं 13 प्रमुख शहरी मार्ग संपर्क'
    },
    description: {
      mr: 'वेगाने वाढणाऱ्या वसई–विरार महानगर क्षेत्रातील वाहतूक कोंडी कमी करण्यासाठी २०२६–२७ च्या अर्थसंकल्प वृत्तात ३८ किमी रिंग रोड आणि १३ प्रमुख रस्त्यांच्या विकासाचा प्रस्ताव नमूद आहे.',
      en: 'Proposed in March 2026 civic budget reporting to relieve intra-city congestion across Vasai, Nalasopara and Virar via a 38 km ring road concept and 13 key arterial corridors.',
      hi: 'वसई, नालासोपारा और विरार के भीतर यातायात दबाव कम करने हेतु मार्च 2026 की बजट रिपोर्ट में 38 किमी रिंग रोड और 13 प्रमुख मार्गों का प्रस्ताव है।'
    },
    authority: {
      mr: 'वसई–विरार शहर महानगरपालिका (VVCMC) नगररचना व PWD',
      en: 'VVCMC Town Planning & Public Works',
      hi: 'VVCMC नगर नियोजन एवं लोक निर्माण'
    },
    status: 'proposed',
    imageSrc: '/images/conceptual/vision_ring_road_urban.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्र · नियोजित ३८ किमी रिंग रोड व १३ प्रमुख नागरी मार्ग जोडणी',
      en: 'Conceptual Urban Plan Illustration · Proposed 38 km ring road & 13 arterial corridors',
      hi: 'संकल्पनात्मक चित्र · प्रस्तावित 38 किमी रिंग रोड एवं 13 प्रमुख शहरी मार्ग'
    },
    sourceIds: ['ht-vvcmc-budget-2026-27', 'vvcmc-pwd']
  },
  {
    id: 'transport-regional-corridor',
    pillar: 'transport',
    pillarLabel: { mr: 'प्रादेशिक वाहतूक', en: 'Regional Transport', hi: 'क्षेत्रीय परिवहन' },
    title: {
      mr: 'पूर्व-पश्चिम रेल्वे जोडणी, उड्डाणपूल व मुंबई महानगर वाहतूक समन्वय',
      en: 'East–West Rail Overbridges, Feeder Transit & MMR Transport Coordination',
      hi: 'पूर्व-पश्चिम रेल फ्लाईओवर, फीडर परिवहन एवं MMR समन्वय'
    },
    description: {
      mr: 'पश्चिम रेल्वे मार्गामुळे विभागलेल्या वसई, नालासोपारा आणि विरारच्या पूर्व-पश्चिम भागांना अधिक सक्षम उड्डाणपूल व सार्वजनिक बस सेवेने जोडणे हे क्षेत्रीय विकास नियोजनातील सातत्यपूर्ण प्राधान्य राहिले आहे.',
      en: 'Strengthening East–West connectivity across the Western Railway corridor through rail overbridges, station approaches, and feeder public transit remains a core regional planning priority coordinated across VVCMC, MMRDA, and Indian Railways.',
      hi: 'पश्चिम रेलवे लाइन के पूर्व-पश्चिम हिस्सों को बेहतर फ्लाईओवर और फीडर परिवहन से जोड़ना VVCMC, MMRDA और भारतीय रेलवे के समन्वय की प्रमुख प्राथमिकता है।'
    },
    authority: {
      mr: 'VVCMC, MMRDA व भारतीय रेल्वे (संयुक्त प्रादेशिक समन्वय)',
      en: 'VVCMC, MMRDA & Indian Railways (Multi-Agency Coordination)',
      hi: 'VVCMC, MMRDA एवं भारतीय रेलवे (संयुक्त समन्वय)'
    },
    status: 'unknown',
    imageSrc: '/images/verified/vasai_creek_bridge.jpg',
    isConceptual: false,
    imageCaption: {
      mr: 'वसई खाडी रेल्वे पूल — वसई–विरार व मुंबई महानगर यांना जोडणारा मुख्य वाहतूक कॉरिडॉर (प्रमाणित छायाचित्र)',
      en: 'Vasai Creek Railway Bridge — vital suburban rail artery linking Vasai–Virar with Mumbai (verified regional photograph)',
      hi: 'वसई खाड़ी रेलवे पुल — वसई–विरार और मुंबई को जोड़ने वाला प्रमुख परिवहन गलियारा (सत्यापित चित्र)'
    },
    sourceIds: ['vvcmc-pwd', 'ht-achievements']
  }
];

export const ELECTION_RECORDS: ElectionRecordItem[] = [
  {
    id: 'eci-2007-registration',
    year: 2007,
    dateLabel: '6 March 2007',
    type: 'registration',
    constituencyOrBody: {
      mr: 'भारत निवडणूक आयोग (ECI) अधिकृत नोंदणी',
      en: 'Election Commission of India — Formal Party Registration',
      hi: 'भारत निर्वाचन आयोग — औपचारिक दल पंजीकरण'
    },
    summary: {
      mr: 'बहुजन विकास आघाडी (BVA) ची ६ मार्च २००७ रोजी नोंदणीकृत अमान्यताप्राप्त राजकीय पक्ष म्हणून औपचारिक नोंद झाली (२०२३–२४ च्या ECI विवरणपत्रानुसार).',
      en: 'Bahujan Vikas Aaghadi (BVA) formally recorded its registration date as 6 March 2007 as a registered unrecognised political party (per cited 2023–24 ECI filing).',
      hi: 'बहुजन विकास आघाडी (BVA) की औपचारिक पंजीकरण तिथि 6 मार्च 2007 (पंजीकृत गैर-मान्यता प्राप्त दल) के रूप में दर्ज है।'
    },
    candidatesNote: {
      mr: 'निवडणूक चिन्ह: शिट्टी (Whistle) · नोंदणीपूर्व १९९० पासून प्रादेशिक राजकीय पार्श्वभूमी स्वतंत्रपणे नमूद.',
      en: 'Associated Symbol: Whistle (शिट्टी) · Pre-2007 regional political activity documented separately.',
      hi: 'चुनाव चिह्न: सीटी (Whistle) · 2007 से पूर्व की क्षेत्रीय राजनीतिक पृष्ठभूमि अलग से दर्ज।'
    },
    outcome: 'milestone',
    contentStatus: 'verified',
    sourceIds: ['eci-registration-2023-24', 'ceo-maharashtra']
  },
  {
    id: 'vvcmc-2015-municipal',
    year: 2015,
    dateLabel: 'June–August 2015',
    type: 'municipal',
    constituencyOrBody: {
      mr: 'वसई–विरार शहर महानगरपालिका (VVCMC) सार्वत्रिक निवडणूक २०१५',
      en: 'Vasai–Virar City Municipal Corporation (VVCMC) Election 2015',
      hi: 'वसई–विरार शहर महानगरपालिका (VVCMC) चुनाव 2015'
    },
    summary: {
      mr: '११५ सदस्यांच्या वसई–विरार महानगरपालिकेत बविआने स्पष्ट व निर्णायक बहुमत प्राप्त केले आणि सलग दुसऱ्या कार्यकाळात महापालिकेचे नेतृत्व कायम राखले.',
      en: 'BVA secured a decisive commanding majority in the 115-member Vasai–Virar City Municipal Corporation, consolidating civic leadership across Vasai, Virar and Nalasopara.',
      hi: '115 सदस्यीय वसई–विरार महानगरपालिका में बविआ ने निर्णायक बहुमत प्राप्त किया।'
    },
    seatsWon: 106,
    totalSeats: 115,
    candidatesNote: {
      mr: 'सभागृहाची एकूण सदस्यसंख्या: ११५ प्रभाग',
      en: 'House strength: 115 municipal seats',
      hi: 'कुल सदन संख्या: 115 पार्षद सीटें'
    },
    reconciliationNote: {
      mr: 'संख्यात्मक ताळमेळ टीप: टाइम्स ऑफ इंडियाच्या ऑगस्ट २०१५ च्या वृत्तात ११५ पैकी १०८ जागांचा उल्लेख आहे, तर नंतरच्या काही वृत्तांमध्ये (हिंदुस्तान टाइम्स जानेवारी २०२६ संदर्भ) १०६ जागांचा उल्लेख आढळतो. अंतिम प्रमाणित आकडेवारीसाठी महाराष्ट्र राज्य निवडणूक आयोगाच्या (SEC) राजपत्राशी ताळमेळ आवश्यक आहे.',
      en: 'Reconciliation Note: An August 2015 Times of India report cites 108 of 115 seats, whereas later retrospective reporting (e.g., Jan 2026 Hindustan Times) cites 106 seats. Reconcile directly against Maharashtra State Election Commission (SEC) gazettes before final official publication.',
      hi: 'मिलान नोट: अगस्त 2015 की टाइम्स ऑफ इंडिया रिपोर्ट में 115 में से 108 सीटें दर्ज हैं, जबकि जनवरी 2026 की हिंदुस्तान टाइम्स रिपोर्ट में 106 सीटें उल्लिखित हैं। राज्य निर्वाचन आयोग (SEC) के राजपत्र से अंतिम मिलान अपेक्षित है।'
    },
    outcome: 'majority',
    contentStatus: 'disputed',
    sourceIds: ['toi-2015-vvcmc', 'ht-2026-vvcmc', 'maha-sec']
  },
  {
    id: 'assembly-2019-maharashtra',
    year: 2019,
    dateLabel: 'October 2019',
    type: 'assembly',
    constituencyOrBody: {
      mr: 'महाराष्ट्र विधानसभा निवडणूक २०१९ (३ जागा — वसई, नालासोपारा, बोईसर)',
      en: 'Maharashtra Legislative Assembly Election 2019 (3 Seats Won)',
      hi: 'महाराष्ट्र विधानसभा चुनाव 2019 (3 सीटें विजयी)'
    },
    summary: {
      mr: '२०१९ च्या महाराष्ट्र विधानसभा निवडणुकीत बविआने पालघर जिल्ह्यातील तीनही प्रमुख मतदारसंघांवर विजय मिळवला: वसई (हितेंद्र ठाकूर), नालासोपारा (क्षितिज ठाकूर) आणि बोईसर (राजेश रघुनाथ पाटील).',
      en: 'BVA won three Legislative Assembly constituencies in Palghar district: 133-Vasai (Hitendra Thakur), 132-Nalasopara (Kshitij Thakur), and 131-Boisar (Rajesh Raghunath Patil).',
      hi: '2019 के महाराष्ट्र विधानसभा चुनाव में बविआ ने पालघर जिले की तीन सीटें जीतीं: वसई (हितेंद्र ठाकुर), नालासोपारा (क्षितिज ठाकुर) और बोईसर (राजेश रघुनाथ पाटिल)।'
    },
    seatsWon: 3,
    totalSeats: 3,
    candidatesNote: {
      mr: '१३३-वसई: हितेंद्र ठाकूर · १३२-नालासोपारा: क्षितिज ठाकूर · १३१-बोईसर (अ.ज.): राजेश पाटील (PRS नोंद उपलब्ध)',
      en: '133-Vasai: Hitendra Thakur · 132-Nalasopara: Kshitij Thakur · 131-Boisar (ST): Rajesh Patil (PRS India legislative track available)',
      hi: '133-वसई: हितेंद्र ठाकुर · 132-नालासोपारा: क्षितिज ठाकुर · 131-बोईसर: राजेश पाटिल'
    },
    outcome: 'mandate',
    contentStatus: 'verified',
    sourceIds: ['ceo-maharashtra', 'prs-rajesh-patil', 'toi-2024-assembly']
  },
  {
    id: 'assembly-2024-maharashtra',
    year: 2024,
    dateLabel: '24 November 2024',
    type: 'assembly',
    constituencyOrBody: {
      mr: 'महाराष्ट्र विधानसभा निवडणूक २०२४ — मतदारसंघ निकाल (वसई, नालासोपारा, बोईसर)',
      en: 'Maharashtra Legislative Assembly Election 2024 — Constituency Results',
      hi: 'महाराष्ट्र विधानसभा चुनाव 2024 — निर्वाचन क्षेत्र परिणाम'
    },
    summary: {
      mr: '२४ नोव्हेंबर २०२४ च्या विधानसभा निकालात बविआला पालघर जिल्ह्यातील तीन विधानसभा जागा जिंकता आल्या नाहीत: १३३-वसई (स्नेहा दुबे विजयी; अंतर ३,१५३ मते), १३२-नालासोपारा (भाजपचे राजन नाईक विजयी; अंतर ३६,८७५ मते), आणि १३१-बोईसर (विलास तरे विजयी; अंतर ४४,४५५ मते).',
      en: 'In the 24 November 2024 Maharashtra Assembly results, BVA did not retain its three Palghar-district seats: 133-Vasai (won by Sneha Dube, margin 3,153 votes), 132-Nalasopara (won by BJP’s Rajan Naik, margin 36,875 votes), and 131-Boisar (won by Vilas Tare, margin 44,455 votes).',
      hi: '24 नवंबर 2024 के महाराष्ट्र विधानसभा परिणामों में बविआ तीनों सीटें नहीं जीत सकी: 133-वसई (स्नेहा दुबे विजयी; अंतर 3,153 मत), 132-नालासोपारा (भाजपा के राजन नाईक विजयी; अंतर 36,875 मत) और 131-बोईसर (विलास तरे विजयी; अंतर 44,455 मत)।'
    },
    seatsWon: 0,
    totalSeats: 3,
    candidatesNote: {
      mr: 'तथ्यात्मक अभिलेख नोंद: निकाल आकडेवारी द टाइम्स ऑफ इंडिया (२४ नोव्हेंबर २०२४) व CEO महाराष्ट्र नोंदींवर आधारित.',
      en: 'Factual archive record: margins reported by The Times of India (24 Nov 2024); consult CEO Maharashtra Form-20 sheets for final postal-ballot breakdowns.',
      hi: 'तथ्यात्मक अभिलेख: अंतर के आंकड़े टाइम्स ऑफ इंडिया (24 नवंबर 2024) व CEO महाराष्ट्र अभिलेख पर आधारित हैं।'
    },
    reconciliationNote: {
      mr: 'वसई–नालासोपारा मतदानातील टपाली मते व अंतिम फॉर्म-२० आकडेवारीसाठी मुख्य निवडणूक अधिकारी (CEO Maharashtra) राजपत्राचा संदर्भ घ्यावा.',
      en: 'For exact booth-level and postal-ballot counts, consult official CEO Maharashtra Form-20 final result sheets.',
      hi: 'सटीक बूथ-स्तरीय और डाक मत गणना हेतु CEO महाराष्ट्र के फॉर्म-20 परिणाम देखें।'
    },
    outcome: 'setback',
    contentStatus: 'verified',
    sourceIds: ['toi-2024-assembly', 'ceo-maharashtra']
  },
  {
    id: 'vvcmc-2026-comeback',
    year: 2026,
    dateLabel: '17 January 2026',
    type: 'municipal',
    constituencyOrBody: {
      mr: 'वसई–विरार शहर महानगरपालिका (VVCMC) सार्वत्रिक निवडणूक जानेवारी २०२६',
      en: 'Vasai–Virar City Municipal Corporation (VVCMC) Election — January 2026',
      hi: 'वसई–विरार शहर महानगरपालिका (VVCMC) चुनाव — जनवरी 2026'
    },
    summary: {
      mr: 'जानेवारी २०२६ च्या महानगरपालिका निवडणुकीत बविआने ११५ पैकी ७१ जागा जिंकून (६१.७% बहुमत) महापालिकेवरील आपले वर्चस्व पुन्हा प्रस्थापित केले, तर भाजप–शिवसेना युतीने ४४ जागा जिंकल्या.',
      en: 'In January 2026, BVA achieved a decisive municipal comeback in VVCMC, retaining control by winning 71 of 115 seats (61.7% seat share) against the BJP–Shiv Sena alliance’s 44 seats.',
      hi: 'जनवरी 2026 के नगर निगम चुनाव में बविआ ने 115 में से 71 सीटें (61.7%) जीतकर महापालिका में निर्णायक वापसी की, जबकि भाजपा–शिवसेना गठबंधन को 44 सीटें मिलीं।'
    },
    seatsWon: 71,
    totalSeats: 115,
    candidatesNote: {
      mr: 'बविआ: ७१ जागा · भाजप–शिवसेना युती: ४४ जागा · एकूण प्रभाग: ११५ (हिंदुस्तान टाइम्स १७ जानेवारी २०२६ वृत्त)',
      en: 'BVA: 71 seats · BJP–Shiv Sena alliance: 44 seats · Total seats: 115 (Hindustan Times, 17 Jan 2026)',
      hi: 'बविआ: 71 सीटें · भाजपा–शिवसेना गठबंधन: 44 सीटें · कुल सीटें: 115'
    },
    outcome: 'majority',
    contentStatus: 'verified',
    sourceIds: ['ht-2026-vvcmc', 'maha-sec']
  },
  {
    id: 'lok-sabha-palghar-context',
    year: 2024,
    dateLabel: '2009–2024 Archive',
    type: 'lok-sabha',
    constituencyOrBody: {
      mr: '२२ — पालघर (अ.ज.) लोकसभा मतदारसंघ ऐतिहासिक संदर्भ',
      en: '22 — Palghar (ST) Lok Sabha Constituency — Historical Context',
      hi: '22 — पालघर (अ.ज.) लोकसभा क्षेत्र — ऐतिहासिक संदर्भ'
    },
    summary: {
      mr: 'वसई (१३३) आणि नालासोपारा (१३२) हे विधानसभा मतदारसंघ २२-पालघर (अनुसूचित जमाती) लोकसभा मतदारसंघाचा भाग आहेत. बविआने यापूर्वी २००९ मध्ये पालघर लोकसभा मतदारसंघ जिंकला होता (बळीराम जाधव); त्यानंतरच्या सार्वत्रिक व पोटनिवडणुकांची सविस्तर मतमोजणी CEO महाराष्ट्र पोर्टलवरून प्रमाणित करता येते.',
      en: 'Both 132-Nalasopara and 133-Vasai form part of the 22-Palghar (ST) Parliamentary constituency. BVA historically contested Palghar Lok Sabha elections; complete candidate-wise tallies across 2009–2024 are linked directly to official CEO Maharashtra statistical returns.',
      hi: '132-नालासोपारा और 133-वसई विधानसभा क्षेत्र 22-पालघर (अ.ज.) लोकसभा क्षेत्र के अंतर्गत आते हैं। 2009–2024 के विस्तृत संसदीय आंकड़े CEO महाराष्ट्र के आधिकारिक अभिलेखों से जुड़े हैं।'
    },
    candidatesNote: {
      mr: 'संसदीय मतदारसंघ आकडेवारीसाठी भारत निवडणूक आयोग (ECI) सांख्यिकी अहवाल प्रमाण मानावेत.',
      en: 'Consult ECI / CEO Maharashtra statistical returns for full parliamentary vote-share sheets.',
      hi: 'संपूर्ण संसदीय मत-प्रतिशत विवरण हेतु ECI / CEO महाराष्ट्र सांख्यिकी अभिलेख देखें।'
    },
    outcome: 'milestone',
    contentStatus: 'verified',
    sourceIds: ['ceo-maharashtra']
  }
];

export const ELECTION_CHART_SERIES: {
  label: LocalizedText;
  year: string;
  body: 'VVCMC' | 'Assembly';
  bvaSeats: number;
  totalSeats: number;
  note: LocalizedText;
}[] = [
  {
    label: { mr: 'VVCMC २०१५', en: 'VVCMC 2015', hi: 'VVCMC 2015' },
    year: '2015',
    body: 'VVCMC',
    bvaSeats: 106,
    totalSeats: 115,
    note: {
      mr: '१०६/११५ (किंवा १०८/११५ — SEC ताळमेळ टीप पहा)',
      en: '106/115 (108 cited in Aug 2015 TOI; SEC reconciliation noted)',
      hi: '106/115 (अगस्त 2015 TOI में 108 उल्लिखित)'
    }
  },
  {
    label: { mr: 'विधानसभा २०१९', en: 'Assembly 2019', hi: 'विधानसभा 2019' },
    year: '2019',
    body: 'Assembly',
    bvaSeats: 3,
    totalSeats: 3,
    note: {
      mr: 'वसई, नालासोपारा, बोईसर — ३/३ प्रमुख जागा',
      en: 'Vasai, Nalasopara & Boisar — 3/3 held seats',
      hi: 'वसई, नालासोपारा, बोईसर — 3/3 सीटें'
    }
  },
  {
    label: { mr: 'विधानसभा २०२४', en: 'Assembly 2024', hi: 'विधानसभा 2024' },
    year: '2024',
    body: 'Assembly',
    bvaSeats: 0,
    totalSeats: 3,
    note: {
      mr: '०/३ जागा (२४ नोव्हें २०२४ निवडणूक आयोग निकाल)',
      en: '0/3 seats (24 Nov 2024 ECI Assembly result)',
      hi: '0/3 सीटें (24 नवंबर 2024 ECI परिणाम)'
    }
  },
  {
    label: { mr: 'VVCMC २०२६', en: 'VVCMC 2026', hi: 'VVCMC 2026' },
    year: '2026',
    body: 'VVCMC',
    bvaSeats: 71,
    totalSeats: 115,
    note: {
      mr: '७१/११५ जागा — ६१.७% स्पष्ट बहुमत (१७ जानेवारी २०२६)',
      en: '71/115 seats — 61.7% decisive majority (17 Jan 2026)',
      hi: '71/115 सीटें — 61.7% स्पष्ट बहुमत (17 जनवरी 2026)'
    }
  }
];
