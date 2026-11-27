import { DevelopmentProjectRecord } from './types';

export const SURYA_ALLOCATION_DATA = {
  totalMld: 403,
  vvcmcMld: 170,
  mbmcMld: 218,
  enRouteVillagesMld: 15,
  enRouteVillagesCount: 44,
  phaseOneStartDate: '15 November 2023',
  phaseOneCurrentRangeMld: '160–170 MLD',
  phaseOnePopulationServed: '~14 lakh (Vasai–Virar region, per MMRDA)',
  phaseTwoTarget: 'End of December 2026 (subject to required power supply, per MMRDA)'
};

export const DEVELOPMENT_PROJECTS: DevelopmentProjectRecord[] = [
  {
    id: 'surya-water-supply',
    slug: 'surya-regional-water-supply-scheme',
    sector: 'water',
    sectorLabel: {
      mr: 'पाणीपुरवठा पायाभूत सुविधा',
      en: 'Water Supply Infrastructure',
      hi: 'जल आपूर्ति बुनियादी ढांचा'
    },
    title: {
      mr: 'सूर्य प्रादेशिक पाणीपुरवठा योजना (४०३ MLD — MMRDA प्रकल्प)',
      en: 'Surya Regional Water Supply Scheme (403 MLD — MMRDA Project)',
      hi: 'सूर्य क्षेत्रीय जल आपूर्ति योजना (403 MLD — MMRDA परियोजना)'
    },
    shortSummary: {
      mr: 'मुंबई महानगर प्रदेश विकास प्राधिकरण (MMRDA) द्वारे राबवलेला ४०३ दशलक्ष लिटर (MLD) क्षमतेचा प्रादेशिक पाणीपुरवठा प्रकल्प; ज्यातून VVCMC ला १७० MLD, मीरा-भाईंदरला २१८ MLD आणि मार्गावरील ४४ गावांना १५ MLD पाणी वाटप आहे.',
      en: 'A 403 MLD drinking-water project built by MMRDA: 170 MLD for Vasai–Virar, 218 MLD for Mira–Bhayandar, and 15 MLD for 44 nearby Palghar villages.',
      hi: 'MMRDA द्वारा कार्यान्वित 403 MLD कुल क्षमता की क्षेत्रीय पेयजल परियोजना: VVCMC के लिए 170 MLD, मीरा-भाईंदर के लिए 218 MLD और मार्ग के 44 गांवों के लिए 15 MLD आवंटन।'
    },
    location: {
      mr: 'सूर्य धरण → वेती जलशुद्धीकरण केंद्र → काशिदकोपर मास्टर बॅलन्सिंग रिझर्व्हॉयर → वसई–विरार, मीरा-भाईंदर व ४४ गावे (पालघर जिल्हा)',
      en: 'Surya Dam → Veti Treatment Plant → Kashidkopar Master Balancing Reservoir → Vasai–Virar, Mira-Bhayandar & 44 Villages (Palghar District)',
      hi: 'सूर्य बांध → वेती जल शोधन संयंत्र → काशिदकोपर मास्टर बैलेंसिंग जलाशय → वसई–विरार, मीरा-भाईंदर एवं 44 गांव (पालघर)'
    },
    historicalBackground: {
      mr: 'पाणीटंचाई ही वसई–विरारमधील दशकांपासूनची गंभीर समस्या होती. बविआचे अधिकृत परिचय पृष्ठ आणि हितेंद्र ठाकूर यांच्या कार्यचरित्रात उसगाव पाणीपुरवठा प्रयत्न व सूर्य योजनेसाठीच्या राजकीय पाठपुराव्याचा उल्लेख आहे. प्रत्यक्ष अभियांत्रिकी उभारणी व कार्यान्वयन MMRDA मार्फत करण्यात आले.',
      en: 'Chronic drinking-water scarcity shaped regional politics for decades. Official BVA and Hitendra Thakur accounts document earlier Usgaon efforts and long-standing political advocacy for Surya water, while engineering design, financing and execution belong to MMRDA.',
      hi: 'पेयजल संकट वसई–विरार की दशकों पुरानी चुनौती रही है। बविआ और हितेंद्र ठाकुर के अभिलेखों में उसगांव तथा सूर्य परियोजना के लिए ऐतिहासिक प्रयासों का उल्लेख है, जबकि तकनीकी कार्यान्वयन MMRDA द्वारा किया गया।'
    },
    implementingAuthority: {
      mr: 'मुंबई महानगर प्रदेश विकास प्राधिकरण (MMRDA) — प्रादेशिक शासकीय प्रकल्प',
      en: 'Mumbai Metropolitan Region Development Authority (MMRDA) — Regional Government Infrastructure Project',
      hi: 'मुंबई महानगर क्षेत्र विकास प्राधिकरण (MMRDA) — क्षेत्रीय सरकारी बुनियादी ढांचा परियोजना'
    },
    fundingAuthority: {
      mr: 'MMRDA व महाराष्ट्र शासन प्रादेशिक पायाभूत निधी',
      en: 'MMRDA & Government of Maharashtra Regional Infrastructure Funding',
      hi: 'MMRDA एवं महाराष्ट्र शासन क्षेत्रीय अवसंरचना निधि'
    },
    politicalAssociation: {
      mr: 'बविआ व हितेंद्र ठाकूर यांच्या अधिकृत नोंदींनुसार पाणीप्रश्नावरील ऐतिहासिक राजकीय पाठपुरावा (MMRDA च्या अभियांत्रिकी कार्यान्वयनापेक्षा स्वतंत्र).',
      en: 'Historical water-supply advocacy recorded in BVA and Hitendra Thakur accounts—explicitly separated from MMRDA’s engineering implementation.',
      hi: 'बविआ एवं हितेंद्र ठाकुर के अभिलेखों में दर्ज ऐतिहासिक जल-आपूर्ति अभियान (MMRDA के अभियांत्रिकी कार्यान्वयन से पृथक)।'
    },
    period: 'Phase I Regular Supply: 15 Nov 2023 | Phase II Target: Dec 2026',
    projectStatus: 'under-construction',
    contentStatus: 'verified',
    keyFacts: [
      {
        label: { mr: 'एकूण योजना क्षमता', en: 'Total Scheme Capacity', hi: 'कुल योजना क्षमता' },
        value: { mr: '४०३ MLD (एकूण प्रादेशिक योजना)', en: '403 MLD (Overall Regional Scheme)', hi: '403 MLD (समग्र क्षेत्रीय योजना)' }
      },
      {
        label: { mr: 'VVCMC वाटप', en: 'VVCMC Allocation', hi: 'VVCMC आवंटन' },
        value: { mr: '१७० MLD (सध्या काशिदकोपर MBR मधून १६०–१७० MLD)', en: '170 MLD (160–170 MLD regular supply via Kashidkopar MBR)', hi: '170 MLD (काशिदकोपर MBR से 160–170 MLD आपूर्ति)' }
      },
      {
        label: { mr: 'मीरा-भाईंदर व ४४ गावे वाटप', en: 'Mira-Bhayandar & 44 Villages', hi: 'मीरा-भाईंदर एवं 44 गांव' },
        value: { mr: '२१८ MLD (MBMC) + १५ MLD (४४ गावे)', en: '218 MLD (MBMC) + 15 MLD (44 en-route villages)', hi: '218 MLD (MBMC) + 15 MLD (44 मार्गस्थ गांव)' }
      },
      {
        label: { mr: 'टप्पा १ प्रारंभ व लाभार्थी', en: 'Phase I Supply & Reach', hi: 'चरण 1 प्रारंभ एवं लाभार्थी' },
        value: { mr: '१५ नोव्हेंबर २०२३ पासून (~१४ लाख लोकसंख्या, MMRDA)', en: 'Regular supply since 15 Nov 2023 (~14 lakh population, MMRDA)', hi: '15 नवंबर 2023 से नियमित आपूर्ति (~14 लाख आबादी, MMRDA)' }
      }
    ],
    cautionNote: {
      mr: 'महत्त्वाची स्पष्टीकरण टीप: ४०३ MLD ही संपूर्ण प्रादेशिक योजनेची क्षमता आहे—ती एकट्या वसई–विरारची नाही (VVCMC चा वाटा १७० MLD आहे). वेगवेगळ्या काळातील दस्तऐवजांमधील १७० MLD व १८५ MLD आकडे एकत्र मिसळलेले नाहीत. टप्पा २ (मीरा-भाईंदर व गावे) MMRDA च्या नोंदीनुसार डिसेंबर २०२६ पर्यंत (वीजपुरवठ्याच्या अधीन) पूर्ण होण्याचे नियोजन असून अद्याप पूर्ण म्हणून दर्शवलेला नाही.',
      en: 'Accuracy Notice: 403 MLD is the total regional capacity, not Vasai–Virar’s sole share (VVCMC allocation is 170 MLD per MMRDA). Earlier 185 MLD references are not silently merged with MMRDA’s 170 MLD allocation. Phase II works are reported in progress toward end-December 2026 (subject to required power supply) and are not marked completed.',
      hi: 'सटीकता नोट: 403 MLD समग्र क्षेत्रीय क्षमता है, केवल वसई–विरार का हिस्सा नहीं (VVCMC आवंटन 170 MLD है)। विभिन्न दस्तावेजों के 170 और 185 MLD आंकड़ों को मिलाया नहीं गया है। चरण 2 अभी निर्माणाधीन है।'
    },
    imageSrc: '/images/verified/surya_regional_water_supply_project.png',
    imageCaption: {
      mr: 'MMRDA सूर्य प्रादेशिक पाणीपुरवठा प्रकल्प (४०३ MLD) — जलशुद्धीकरण व प्रादेशिक वितरण केंद्र',
      en: 'MMRDA Surya Regional Water Supply Project (403 MLD) — Water Treatment & Bulk Distribution Facility',
      hi: 'MMRDA सूर्य क्षेत्रीय जल आपूर्ति परियोजना (403 MLD) — जल शोधन एवं क्षेत्रीय वितरण केंद्र'
    },
    has3DViewer: true,
    sourceIds: ['mmrda-surya-node', 'mmrda-surya-details', 'ht-surya-water-launch', 'ie-surya-water', 'ht-work'],
    newsLinks: [
      {
        outlet: 'Hindustan Times',
        headline: {
          mr: 'सूर्य धरणातून वसई–विरारला पाणीपुरवठा सुरू',
          en: 'Surya Dam begins water supply to Vasai–Virar',
          hi: 'सूर्य बांध से वसई–विरार को जल आपूर्ति शुरू'
        },
        url: 'https://www.hindustantimes.com/cities/mumbai-news/surya-dam-begins-water-supply-to-vasai-virar-without-inauguration-mhada-hopes-to-get-buyers-for-unsold-flats-101700419149218.html',
        publishedDate: 'Nov 2023'
      },
      {
        outlet: 'Indian Express',
        headline: {
          mr: 'MMRDA सूर्य प्रादेशिक पाणीपुरवठा प्रकल्प वृत्त',
          en: 'MMRDA Surya Regional Water Supply Project report',
          hi: 'MMRDA सूर्य क्षेत्रीय जल आपूर्ति परियोजना रिपोर्ट'
        },
        url: 'https://indianexpress.com/article/cities/mumbai/mmrda-surya-regional-water-supply-project-7693811/',
        publishedDate: 'Dec 2021'
      },
      {
        outlet: 'Hindustan Times',
        headline: {
          mr: 'सूर्य पाणीपुरवठा प्रादेशिक वाटप वृत्त',
          en: 'Surya regional water sharing & allocation update',
          hi: 'सूर्य जल आपूर्ति क्षेत्रीय आवंटन रिपोर्ट'
        },
        url: 'https://www.hindustantimes.com/cities/mumbai-news/thane-eyes-surya-water-mira-bhayandar-says-not-a-drop-will-be-shared-101795113810064.html',
        publishedDate: '2026'
      }
    ]
  },
  {
    id: 'roads-bridges-connectivity',
    slug: 'roads-bridges-and-connectivity',
    sector: 'roads',
    sectorLabel: {
      mr: 'रस्ते, पूल व दळणवळण',
      en: 'Roads, Bridges & Connectivity',
      hi: 'सड़कें, पुल एवं संपर्क'
    },
    title: {
      mr: 'रस्ते काँक्रिटीकरण प्रस्ताव, पूर्व-पश्चिम उड्डाणपूल व ३८ किमी रिंग रोड योजना',
      en: 'Road Concretisation Proposals, East–West Connectivity & 38 km Ring Road Plan',
      hi: 'सड़क कंक्रीटीकरण प्रस्ताव, पूर्व-पश्चिम संपर्क एवं 38 किमी रिंग रोड योजना'
    },
    shortSummary: {
      mr: 'ऐतिहासिक आमदार निधी कामे व विरार पूर्व-पश्चिम उड्डाणपूल पाठपुराव्यासह, सप्टेंबर २०२५ मध्ये VVCMC ने MMRDA कडे ₹२,८६१ कोटींचा ७२ किमी रस्ते काँक्रिटीकरण प्रस्ताव व २०२६–२७ अर्थसंकल्पातील १३ मुख्य रस्ते आणि ३८ किमी रिंग रोड योजना.',
      en: 'Covers local road works, Virar East–West flyover efforts, VVCMC’s ₹2,861 crore request to MMRDA for 72 km of concrete roads, and plans for 13 major roads plus a 38 km ring road.',
      hi: 'ऐतिहासिक विधायक निधि कार्यों व विरार पूर्व-पश्चिम फ्लाईओवर प्रयासों के साथ सितंबर 2025 में VVCMC द्वारा MMRDA से 72 किमी सड़कों हेतु ₹2,861 करोड़ का प्रस्ताव तथा 2026–27 बजट में 13 प्रमुख सड़कों व 38 किमी रिंग रोड की घोषणा।'
    },
    location: {
      mr: 'वसई, विरार, नालासोपारा — ७ प्रमुख कॉरिडॉर व पूर्व-पश्चिम रेल्वे जोडमार्ग',
      en: 'Vasai, Virar & Nalasopara — 7 Major Road Corridors & East–West Rail Links',
      hi: 'वसई, विरार एवं नालासोपारा — 7 प्रमुख कॉरिडोर व पूर्व-पश्चिम रेल संपर्क'
    },
    historicalBackground: {
      mr: 'हितेंद्र ठाकूर यांच्या अधिकृत कार्यचरित्रात आमदार निधीतून रस्ते, शाळा, सार्वजनिक इमारती व विरार रेल्वे स्थानक पूर्व-पश्चिम उड्डाणपुलासाठी MMRDA निधी मिळवण्याच्या प्रयत्नांचा उल्लेख आहे. आधुनिक टप्प्यात VVCMC आणि MMRDA कडून मोठ्या कॉरिडॉरचे प्रस्ताव पुढे आले आहेत.',
      en: 'Hitendra Thakur’s biography notes MLA-fund allocations for local roads, schools and public buildings plus efforts to secure MMRDA funding for the Virar station East–West flyover. Recent corridor proposals are driven through VVCMC and MMRDA submissions.',
      hi: 'हितेंद्र ठाकुर की जीवनी में विधायक निधि से सड़कों व विरार पूर्व-पश्चिम फ्लाईओवर हेतु MMRDA निधि प्रयासों का उल्लेख है; वर्तमान कॉरिडोर प्रस्ताव VVCMC और MMRDA स्तर पर हैं।'
    },
    implementingAuthority: {
      mr: 'वसई-विरार शहर महानगरपालिका (VVCMC PWD) व प्रस्तावित MMRDA निधी भागीदारी',
      en: 'Vasai–Virar City Municipal Corporation (VVCMC PWD) & Proposed MMRDA Funding',
      hi: 'वसई-विरार शहर महानगरपालिका (VVCMC PWD) एवं प्रस्तावित MMRDA निधि'
    },
    fundingAuthority: {
      mr: 'प्रस्तावित: ₹२,८६१ कोटी (MMRDA कडे मागणी) व २०२६–२७ VVCMC अर्थसंकल्प (₹१,७९२.०७ कोटी बांधकाम तरतूद)',
      en: 'Proposed: ₹2,861 Cr sought from MMRDA (Sept 2025 report) & 2026–27 VVCMC Budget (₹1,792.07 Cr construction allocation)',
      hi: 'प्रस्तावित: MMRDA से ₹2,861 करोड़ की मांग (सितंबर 2025) एवं 2026–27 VVCMC बजट प्रावधान'
    },
    politicalAssociation: {
      mr: 'ऐतिहासिक आमदार निधी कामे व उड्डाणपूल पाठपुरावा चरित्रात नोंदवलेला आहे; २०२५–२६ चे रस्ते प्रस्ताव हे महापालिका/शासकीय प्रस्ताव म्हणून स्वतंत्र दर्शवले आहेत.',
      en: 'Historical MLA-fund works and flyover advocacy attributed to biography; 2025–27 proposals clearly labeled as municipal funding/budget plans.',
      hi: 'ऐतिहासिक विधायक निधि कार्य जीवनी के अनुसार हैं; 2025–27 के प्रस्ताव नगर निगम/बजट योजनाओं के रूप में अलग दर्शाए गए हैं।'
    },
    period: 'Proposal initiated Mar 2023 · Reported Sept 2025 · 2026–27 Budget',
    projectStatus: 'proposed',
    contentStatus: 'verified',
    keyFacts: [
      {
        label: { mr: 'सप्टेंबर २०२५ निधी प्रस्ताव', en: 'Sept 2025 MMRDA Proposal', hi: 'सितंबर 2025 MMRDA प्रस्ताव' },
        value: { mr: '₹२,८६१ कोटी (~७२ किमी, ७ कॉरिडॉर, नाले व छोटे पूल)', en: '₹2,861 Cr sought for ~72 km across 7 corridors (incl. drains & minor bridges)', hi: '7 कॉरिडोर में ~72 किमी कंक्रीटीकरण हेतु ₹2,861 करोड़ प्रस्तावित' }
      },
      {
        label: { mr: '२०२६–२७ मनपा अर्थसंकल्प योजना', en: '2026–27 VVCMC Budget Plans', hi: '2026–27 मनपा बजट योजनाएँ' },
        value: { mr: '१३ प्रमुख रस्ते काँक्रिटीकरण व ३८ किमी रिंग रोड', en: 'Concretisation of 13 major roads & 38 km ring-road plan', hi: '13 प्रमुख सड़कों का कंक्रीटीकरण एवं 38 किमी रिंग रोड योजना' }
      }
    ],
    cautionNote: {
      mr: 'स्थिती स्पष्टीकरण: ₹२,८६१ कोटींची ७२ किमी योजना हा MMRDA कडे सादर केलेला निधी प्रस्ताव असून पूर्ण झालेले काम नाही. तसेच १३ रस्ते व ३८ किमी रिंग रोड हे २०२६–२७ च्या अर्थसंकल्पातील जाहीर प्रकल्प आहेत.',
      en: 'Status Clarification: The ₹2,861 crore / 72 km concretisation submission is a reported funding proposal—not completed construction. The 13 major roads and 38 km ring road are budget-announced plans pending tender/completion records.',
      hi: 'स्थिति स्पष्टीकरण: ₹2,861 करोड़ / 72 किमी सड़क योजना एक प्रस्तावित निधि मांग है, पूर्ण निर्माण नहीं। 13 सड़कें व 38 किमी रिंग रोड बजट में घोषित योजनाएँ हैं।'
    },
    imageSrc: '/images/conceptual/dev_flyover_roads_concept.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक चित्रण: वसई–विरारमधील पूर्व–पश्चिम उड्डाणपूल व काँक्रीट रस्ते विकास नियोजन',
      en: 'Conceptual illustration: East–West road overbridges, arterial concreting & urban mobility planning in Vasai–Virar',
      hi: 'संकल्पनात्मक चित्रण: वसई–विरार में पूर्व–पश्चिम फ्लाईओवर और कंक्रीट सड़क विकास योजना'
    },
    sourceIds: ['toi-roads-2025', 'vvcmc-pwd', 'ht-vvcmc-budget-2026-27', 'ht-work'],
    newsLinks: [
      {
        outlet: 'Times of India',
        headline: {
          mr: '७२ किमी रस्ते काँक्रिटीकरणासाठी ₹२,८६१ कोटींचा प्रस्ताव',
          en: 'VVCMC seeks ₹2,861 crore from MMRDA to concrete 72 km of roads',
          hi: '72 किमी सड़क कंक्रीटीकरण हेतु MMRDA से ₹2,861 करोड़ की मांग'
        },
        url: 'https://timesofindia.indiatimes.com/city/mumbai/maharashtra-vvcmc-seeks-rs-2861-crore-from-mmrda-72-km-of-roads-to-be-concretised/articleshow/124147474.cms',
        publishedDate: 'Sept 2025'
      },
      {
        outlet: 'Hindustan Times',
        headline: {
          mr: 'वसई–विरार महापालिकेचा रस्ते व पायाभूत सुविधा आराखडा',
          en: 'Vasai–Virar civic body outlines major roads & infrastructure plan',
          hi: 'वसई–विरार मनपा की सड़क एवं बुनियादी ढांचा योजना'
        },
        url: 'https://www.hindustantimes.com/cities/mumbai-news/vasaivirar-civic-body-unveils-rs-4-206-cr-budget-focuses-on-infra-healthcare-101773147061245-amp.html',
        publishedDate: 'Mar 2026'
      }
    ]
  },
  {
    id: 'healthcare-infrastructure',
    slug: 'healthcare-and-achole-hospital-proposal',
    sector: 'healthcare',
    sectorLabel: {
      mr: 'सार्वजनिक आरोग्य व रुग्णालये',
      en: 'Public Healthcare Infrastructure',
      hi: 'सार्वजनिक स्वास्थ्य अवसंरचना'
    },
    title: {
      mr: 'आचोळे ४०० खाटांचे प्रस्तावित बहुविशेषता रुग्णालय व आरोग्यवर्धिनी विस्तार',
      en: 'Proposed 400-Bed Achole Multispeciality Hospital & Arogyavardhini Network',
      hi: 'आचोले में प्रस्तावित 400-बेड मल्टीस्पेशलिटी अस्पताल एवं आरोग्यवर्धिनी विस्तार'
    },
    shortSummary: {
      mr: 'दोन स्वतंत्र भाग: (अ) संलग्न संस्थांद्वारे आयोजित ऐतिहासिक आरोग्य तपासणी व रक्तदान शिबिरे, आणि (ब) २०२६–२७ VVCMC अर्थसंकल्पात प्रस्तावित आचोळे ४०० खाटांचे रुग्णालय व आरोग्यवर्धिनी केंद्रे.',
      en: 'Covers local health and blood-donation camps by trusts, alongside VVCMC’s plan for a new 400-bed hospital in Achole and more neighbourhood health clinics.',
      hi: 'दो पृथक स्तर: (अ) संबद्ध न्यासों द्वारा आयोजित ऐतिहासिक स्वास्थ्य व रक्तदान शिविर, तथा (ब) 2026–27 VVCMC बजट में प्रस्तावित 400-बेड आचोले अस्पताल एवं आरोग्यवर्धिनी विस्तार।'
    },
    location: {
      mr: 'आचोळे (नालासोपारा पूर्व) व वसई–विरार महापालिका प्राथमिक आरोग्य केंद्रे',
      en: 'Achole (Nalasopara East) & VVCMC Primary Health Network across Vasai–Virar',
      hi: 'आचोले (नालासोपारा पूर्व) एवं वसई–विरार प्राथमिक स्वास्थ्य नेटवर्क'
    },
    historicalBackground: {
      mr: 'हितेंद्र ठाकूर यांच्या चरित्रात प्राथमिक आरोग्य केंद्रे व मनपा रुग्णालयांच्या नूतनीकरणावर भर तसेच संलग्न ट्रस्टद्वारे आरोग्य शिबिरांचा उल्लेख आहे. वाढत्या लोकसंख्येसाठी बहुविशेषता रुग्णालयाची गरज २०२६–२७ च्या अर्थसंकल्पात मांडली आहे.',
      en: 'Official biographies describe earlier emphasis on renovating primary health centres and hosting community camps. Growing urban healthcare demand prompted VVCMC’s 2026–27 budget proposals for tertiary and primary medical expansion.',
      hi: 'जीवनी अभिलेख में प्राथमिक स्वास्थ्य केंद्रों के नवीनीकरण व शिविरों का उल्लेख है; बढ़ती आबादी की आवश्यकताओं के अनुरूप 2026–27 बजट में आचोले अस्पताल का प्रस्ताव रखा गया।'
    },
    implementingAuthority: {
      mr: 'वसई-विरार शहर महानगरपालिका आरोग्य विभाग (पायाभूत प्रकल्पांसाठी)',
      en: 'Vasai–Virar City Municipal Corporation Health Department (for municipal facilities)',
      hi: 'वसई-विरार शहर महानगरपालिका स्वास्थ्य विभाग'
    },
    fundingAuthority: {
      mr: 'VVCMC २०२६–२७ महापालिका अर्थसंकल्प तरतूद',
      en: 'VVCMC 2026–27 Municipal Budget Announcement',
      hi: 'VVCMC 2026–27 नगर निगम बजट घोषणा'
    },
    politicalAssociation: {
      mr: 'सामुदायिक आरोग्य शिबिरे संबंधित ट्रस्ट/संस्थांच्या नावाने; रुग्णालय प्रकल्प महापालिका बजेट प्रस्ताव म्हणून नोंदवले आहेत.',
      en: 'Community health camps credited to organizing trusts; municipal hospital expansion attributed strictly to VVCMC budget plans.',
      hi: 'सामुदायिक स्वास्थ्य शिविर आयोजक न्यासों को तथा अस्पताल योजना VVCMC को श्रेयित।'
    },
    period: '2026–27 VVCMC Budget Announcement',
    projectStatus: 'proposed',
    contentStatus: 'verified',
    keyFacts: [
      {
        label: { mr: 'प्रस्तावित मुख्य रुग्णालय', en: 'Proposed Tertiary Facility', hi: 'प्रस्तावित मुख्य अस्पताल' },
        value: { mr: 'आचोळे येथे ४०० खाटांचे बहुविशेषता रुग्णालय (प्रस्तावित)', en: '400-bed multispeciality hospital at Achole (Proposed / Budget-Announced)', hi: 'आचोले में 400-बेड मल्टीस्पेशलिटी अस्पताल (प्रस्तावित)' }
      },
      {
        label: { mr: 'प्राथमिक आरोग्य विस्तार', en: 'Primary Care Expansion', hi: 'प्राथमिक स्वास्थ्य विस्तार' },
        value: { mr: 'आरोग्यवर्धिनी केंद्रांचे जाळे विस्तार योजना', en: 'Expansion of Arogyavardhini health-centre network', hi: 'आरोग्यवर्धिनी स्वास्थ्य केंद्र नेटवर्क का विस्तार' }
      }
    ],
    cautionNote: {
      mr: 'महत्त्वाची टीप: आचोळे ४०० खाटांचे रुग्णालय सध्या "प्रस्तावित / अर्थसंकल्प जाहीर" स्थितीत आहे; स्वतंत्र पुष्टीशिवाय ते कार्यान्वित (Operational) असल्याचे दाखवलेले नाही.',
      en: 'Status Guardrail: The 400-bed Achole multispeciality hospital is explicitly labeled PROPOSED / ANNOUNCED and is NOT represented as an operational hospital unless independently confirmed.',
      hi: 'स्थिति नोट: आचोले 400-बेड अस्पताल को स्पष्ट रूप से "प्रस्तावित" दर्शाया गया है; स्वतंत्र पुष्टि के बिना इसे कार्यरत नहीं बताया गया है।'
    },
    imageSrc: '/images/conceptual/dev_achole_hospital_concept.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक वास्तुचित्र · आचोळे ४०० खाटांचे प्रस्तावित बहुविशेषता रुग्णालय (VVCMC २०२६–२७ अर्थसंकल्प प्रस्ताव; कार्यान्वित नाही)',
      en: 'Conceptual Architectural Illustration · Proposed 400-bed Achole Hospital (VVCMC 2026–27 Budget Proposal — not yet operational)',
      hi: 'संकल्पनात्मक वास्तुचित्र · आचोले में प्रस्तावित 400-बेड अस्पताल (VVCMC 2026–27 बजट प्रस्ताव)'
    },
    sourceIds: ['toi-achole-hospital-land', 'ht-achole-hospital-land', 'ht-work', 'ht-vvcmc-budget-2026-27', 'vvcmc-portal'],
    newsLinks: [
      {
        outlet: 'Times of India',
        headline: {
          mr: 'रुग्णालयासाठी वसईची जमीन VVCMC कडे हस्तांतरित करण्यास मंत्रिमंडळाची मंजुरी',
          en: 'Cabinet approves transfer of Vasai land to VVCMC for hospital',
          hi: 'अस्पताल हेतु वसई भूमि VVCMC को देने को कैबिनेट की मंजूरी'
        },
        url: 'https://timesofindia.indiatimes.com/city/mumbai/cabinet-nod-for-transfer-of-vasai-land-to-vvcmc-for-hospital/articleshow/124073418.cms',
        publishedDate: 'Sept 2025'
      },
      {
        outlet: 'Hindustan Times',
        headline: {
          mr: 'आचोळे सुपर स्पेशॅलिटी रुग्णालयासाठी VVCMC ला जमीन मिळाली',
          en: 'VVCMC gets land in Achole for super-speciality hospital',
          hi: 'आचोले में सुपर स्पेशलिटी अस्पताल हेतु VVCMC को मिली भूमि'
        },
        url: 'https://www.hindustantimes.com/cities/mumbai-news/vcmc-gets-land-in-achole-for-super-speciality-hospital-101758655116264.html',
        publishedDate: 'Sept 2025'
      }
    ]
  },
  {
    id: 'public-amenities-environment',
    slug: 'parks-lakes-markets-and-environment',
    sector: 'amenities',
    sectorLabel: {
      mr: 'सार्वजनिक सुविधा व पर्यावरण',
      en: 'Public Amenities & Environment',
      hi: 'सार्वजनिक सुविधाएँ एवं पर्यावरण'
    },
    title: {
      mr: 'उद्याने, नाना-नानी पार्क, तलाव सौंदर्यीकरण, बाजार व रेनवॉटर हार्वेस्टिंग',
      en: 'Gardens, Nana-Nani Parks, Lake Beautification, Markets & Rainwater Harvesting',
      hi: 'उद्यान, नाना-नानी पार्क, झील सौंदर्यीकरण, बाजार एवं वर्षा जल संचयन'
    },
    shortSummary: {
      mr: 'वसई, विरार, नालासोपारा व नवघर-माणिकपूर परिसरातील उद्याने, ज्येष्ठ नागरिकांसाठी नाना-नानी पार्क, स्वतंत्र भाजी व मासळी बाजार, तलाव संवर्धन आणि पावसाचे पाणी साठवणूक (Rainwater Harvesting) जनजागृती.',
      en: 'Parks, Nana-Nani senior parks, clean vegetable and fish markets, lake care, and rainwater-saving awareness across Vasai, Virar, and Nalasopara.',
      hi: 'वसई, विरार, नालासोपारा व नवघर-माणिकपुर क्षेत्र में उद्यान, नाना-नानी पार्क, सब्जी व मत्स्य बाजार, झील सौंदर्यीकरण और वर्षा जल संचयन जागरूकता।'
    },
    location: {
      mr: 'पूर्व नगरपालिका क्षेत्रे — वसई, विरार, नालासोपारा व नवघर-माणिकपूर',
      en: 'Former Municipal Zones — Vasai, Virar, Nalasopara & Navghar-Manikpur',
      hi: 'वसई, विरार, नालासोपारा एवं नवघर-माणिकपुर क्षेत्र'
    },
    historicalBackground: {
      mr: 'बविआच्या अधिकृत परिचयात या सार्वजनिक सुविधांबरोबरच रेनवॉटर हार्वेस्टिंगला प्रोत्साहन देण्यासाठी मालमत्ता कर सवलतीचा उल्लेख आहे. याबाबत प्रत्यक्ष लागू असलेले मनपा परिपत्रक पडताळणीसाठी जोडणे आवश्यक आहे.',
      en: 'The official BVA introduction links civic quality-of-life spaces and rainwater-harvesting awareness (including property-tax concession incentives) to regional urban planning. Individual park, lake and circular records require site-level municipal verification.',
      hi: 'बविआ परिचय में सार्वजनिक स्थानों के साथ वर्षा जल संचयन हेतु संपत्ति कर छूट जागरूकता का उल्लेख है; प्रत्येक स्थल एवं परिपत्र का स्वतंत्र सत्यापन आवश्यक है।'
    },
    implementingAuthority: {
      mr: 'वसई-विरार शहर महानगरपालिका (VVCMC PWD व उद्यान विभाग)',
      en: 'Vasai–Virar City Municipal Corporation (VVCMC PWD & Civic Departments)',
      hi: 'वसई-विरार शहर महानगरपालिका (VVCMC)'
    },
    fundingAuthority: {
      mr: 'महापालिका निधी व राज्य नागरी सुधारणा योजना',
      en: 'Municipal Funds & State Urban Civic Grants',
      hi: 'नगर निगम निधि एवं राज्य शहरी अनुदान'
    },
    politicalAssociation: {
      mr: 'बविआच्या ऐतिहासिक विकास कथनात नमूद; परंतु प्रदेशातील प्रत्येक उद्यान किंवा तलाव थेट पक्षाने बांधल्याचा दावा केलेला नाही.',
      en: 'Documented within BVA’s historical civic narrative without claiming every park or lake in the region was directly built by BVA.',
      hi: 'बविआ के ऐतिहासिक विवरण में उल्लिखित, परंतु हर पार्क या झील को प्रत्यक्ष दलीय निर्माण नहीं बताया गया है।'
    },
    period: 'Historical Municipal Era – Ongoing Civic Maintenance',
    projectStatus: 'unknown',
    contentStatus: 'attributed',
    keyFacts: [
      {
        label: { mr: 'सामुदायिक व मनोरंजन स्थळे', en: 'Civic & Leisure Spaces', hi: 'सामुदायिक एवं मनोरंजन स्थल' },
        value: { mr: 'उद्याने, नाना-नानी पार्क, तलाव सौंदर्यीकरण, भाजी व मासळी बाजार', en: 'Gardens, Nana-Nani parks, lakes, separate vegetable & fish markets', hi: 'उद्यान, नाना-नानी पार्क, झीलें, सब्जी व मत्स्य बाजार' }
      },
      {
        label: { mr: 'पर्यावरण व जलसंधारण', en: 'Water Conservation Policy', hi: 'पर्यावरण एवं जल संरक्षण' },
        value: { mr: 'रेनवॉटर हार्वेस्टिंग जनजागृती (संबंधित मनपा परिपत्रक पडताळणीयोग्य)', en: 'Rainwater-harvesting awareness (verify applicable municipal circular)', hi: 'वर्षा जल संचयन जागरूकता (संबंधित मनपा परिपत्र सत्यापन योग्य)' }
      }
    ],
    cautionNote: {
      mr: 'पडताळणी टीप: वैयक्तिक उद्याने, तलाव व मालमत्ता कर सवलत परिपत्रकांचे स्थानिक मनपा दस्तऐवज प्रकाशनपूर्व पडताळणीसाठी नोंदवले आहेत.',
      en: 'Verification Note: Site-specific completion certificates and the exact applicable rainwater-harvesting tax circular should be attached from VVCMC archives.',
      hi: 'सत्यापन नोट: प्रत्येक उद्यान/झील तथा वर्षा जल कर छूट परिपत्र का नगर निगम अभिलेख संलग्न करना अपेक्षित है।'
    },
    imageSrc: '/images/conceptual/dev_civic_parks_concept.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक नागरी वास्तुचित्र · उद्याने, नाना-नानी पार्क, तलाव संवर्धन व पर्जन्यजल संकलन',
      en: 'Conceptual Civic Illustration · Municipal gardens, Nana-Nani parks, lakes & rainwater harvesting',
      hi: 'संकल्पनात्मक नागरिक चित्र · उद्यान, नाना-नानी पार्क, झील सौंदर्यीकरण और वर्षा जल संचयन'
    },
    sourceIds: ['bva-about', 'vvcmc-pwd', 'ht-vvcmc-budget-2026-27'],
    newsLinks: [
      {
        outlet: 'Hindustan Times',
        headline: {
          mr: 'नागरी उद्याने, आरोग्य व सार्वजनिक सुविधांचा विकास आराखडा',
          en: 'Vasai–Virar civic body outlines public amenities & health investments',
          hi: 'वसई–विरार मनपा की नागरिक सुविधाओं एवं स्वास्थ्य योजना'
        },
        url: 'https://www.hindustantimes.com/cities/mumbai-news/vasaivirar-civic-body-unveils-rs-4-206-cr-budget-focuses-on-infra-healthcare-101773147061245-amp.html',
        publishedDate: 'Mar 2026'
      },
      {
        outlet: 'VVCMC Official',
        headline: {
          mr: 'वसई-विरार मनपा सार्वजनिक बांधकाम विभाग (PWD) नोंद',
          en: 'VVCMC Public Works Department — parks, markets & civic spaces',
          hi: 'VVCMC लोक निर्माण विभाग — उद्यान एवं नागरिक सुविधाएँ'
        },
        url: 'https://vvcmc.in/en/pwd-department/'
      }
    ]
  },
  {
    id: 'electricity-utilities',
    slug: 'electricity-power-and-solar-utilities',
    sector: 'utilities',
    sectorLabel: {
      mr: 'वीज व नागरी उपयुक्तता सेवा',
      en: 'Electricity & Municipal Utilities',
      hi: 'विद्युत एवं नगर उपयोगिताएँ'
    },
    title: {
      mr: 'ऐतिहासिक वीज पायाभूत संदर्भ व मनपा इमारतींवर प्रस्तावित सौर ऊर्जा प्रकल्प',
      en: 'Historical Power-Infrastructure Context & Proposed Municipal Solar Installations',
      hi: 'ऐतिहासिक विद्युत ढांचा संदर्भ एवं मनपा भवनों पर प्रस्तावित सौर ऊर्जा'
    },
    shortSummary: {
      mr: 'हितेंद्र ठाकूर यांच्या चरित्रातील वसई तालुक्यातील उच्च-दाब वीजपुरवठा व स्विचिंग स्टेशन्सच्या ऐतिहासिक संदर्भांबरोबरच २०२६–२७ VVCMC अर्थसंकल्पातील मनपा इमारतींवर सौर पॅनेल बसवण्याचा प्रस्ताव.',
      en: 'Covers past power-supply upgrades in Vasai taluka alongside VVCMC’s plan to add solar panels on municipal buildings.',
      hi: 'हितेंद्र ठाकुर की जीवनी में वसई तालुका के उच्च-वोल्टेज विद्युत ढांचे के ऐतिहासिक उल्लेख के साथ 2026–27 VVCMC बजट में मनपा भवनों पर सौर पैनल लगाने का प्रस्ताव।'
    },
    location: {
      mr: 'वसई तालुका व वसई–विरार महानगरपालिका इमारती',
      en: 'Vasai Taluka & VVCMC Municipal Buildings',
      hi: 'वसई तालुका एवं VVCMC नगर निगम भवन'
    },
    historicalBackground: {
      mr: 'जुने स्विचिंग स्टेशन व वीज क्षमतेचे आकडे हे ऐतिहासिक चरित्रातील दावे असून महावितरण (MSEDCL) किंवा संबंधित पारेषण प्राधिकरणाकडून स्वतंत्र पडताळणीशिवाय ते वर्तमान आकडेवारी म्हणून दिलेले नाहीत.',
      en: 'Older capacity and switching-station figures from biographical accounts are historical claims and are deliberately NOT repeated as present-day verified statistics without MSEDCL / transmission-utility documentation.',
      hi: 'जीवनी में उल्लिखित पुराने स्विचिंग स्टेशन व क्षमता के आंकड़े ऐतिहासिक दावे हैं जिन्हें MSEDCL की स्वतंत्र पुष्टि के बिना वर्तमान आंकड़ों के रूप में नहीं दोहराया गया है।'
    },
    implementingAuthority: {
      mr: 'महावितरण (MSEDCL) / संबंधित वीज प्राधिकरण व VVCMC (सौर प्रस्तावासाठी)',
      en: 'MSEDCL / Power Transmission Authorities & VVCMC (for municipal solar proposal)',
      hi: 'महावितरण (MSEDCL) एवं VVCMC (सौर प्रस्ताव हेतु)'
    },
    fundingAuthority: {
      mr: 'राज्य वीज वितरण निधी व VVCMC २०२६–२७ अर्थसंकल्प प्रस्ताव',
      en: 'State Utility Infrastructure & VVCMC 2026–27 Budget Proposal',
      hi: 'राज्य विद्युत निधि एवं VVCMC 2026–27 बजट प्रस्ताव'
    },
    politicalAssociation: {
      mr: 'ऐतिहासिक वीज सक्षमीकरण पाठपुरावा चरित्रात नमूद; सौर ऊर्जा प्रस्ताव मनपा २०२६–२७ बजेटमध्ये जाहीर.',
      en: 'Historical power-supply advocacy attributed to biography; solar-panel mandate belongs to VVCMC’s 2026–27 sustainability proposals.',
      hi: 'ऐतिहासिक विद्युत प्रयास जीवनी में दर्ज; सौर ऊर्जा प्रस्ताव VVCMC 2026–27 बजट से संबंधित है।'
    },
    period: 'Historical Context & 2026–27 Municipal Proposal',
    projectStatus: 'proposed',
    contentStatus: 'attributed',
    keyFacts: [
      {
        label: { mr: 'वीज वितरण प्राधिकरण', en: 'Responsible Power Utility', hi: 'उत्तरदायी विद्युत प्राधिकरण' },
        value: { mr: 'महावितरण (MSEDCL) — स्वतंत्र आकडेवारीसाठी प्राथमिक स्रोत', en: 'MSEDCL (Mahavitaran) — primary authority for current capacity data', hi: 'महावितरण (MSEDCL) — वर्तमान क्षमता हेतु प्राथमिक स्रोत' }
      },
      {
        label: { mr: '२०२६–२७ हरित ऊर्जा प्रस्ताव', en: '2026–27 Sustainability Proposal', hi: '2026–27 हरित ऊर्जा प्रस्ताव' },
        value: { mr: 'मनपा इमारतींवर सौर पॅनेल अनिवार्य करण्याचा प्रस्ताव (प्रस्तावित)', en: 'Proposal to make solar panels mandatory on municipal buildings (Proposed)', hi: 'नगर निगम भवनों पर सौर पैनल अनिवार्य करने का प्रस्ताव (प्रस्तावित)' }
      }
    ],
    cautionNote: {
      mr: 'पडताळणी नियम: वर्तमान सबस्टेशन क्षमता व सौर प्रकल्प अंमलबजावणीची स्थिती MSEDCL व VVCMC च्या ताज्या अहवालांमधून प्रमाणित करणे आवश्यक आहे.',
      en: 'Verification Rule: Current substation capacities require MSEDCL confirmation, and municipal building solar installations remain marked PROPOSED until execution is verified.',
      hi: 'सत्यापन नियम: वर्तमान सबस्टेशन क्षमता हेतु MSEDCL पुष्टि आवश्यक है और सौर पैनल योजना कार्यान्वयन सत्यापित होने तक प्रस्तावित चिह्नित है।'
    },
    imageSrc: '/images/conceptual/dev_solar_utilities_concept.jpg',
    isConceptual: true,
    imageCaption: {
      mr: 'संकल्पनात्मक वास्तुचित्र · मनपा इमारतींवर प्रस्तावित सौर ऊर्जा पॅनेल व नागरी उपयुक्तता सेवा',
      en: 'Conceptual Utility Illustration · Proposed municipal rooftop solar panels & public power context',
      hi: 'संकल्पनात्मक चित्र · नगर निगम भवनों पर प्रस्तावित सौर पैनल एवं विद्युत ढांचा'
    },
    sourceIds: ['ht-work', 'msedcl-portal', 'ht-vvcmc-budget-2026-27'],
    newsLinks: [
      {
        outlet: 'Hindustan Times',
        headline: {
          mr: 'मनपा इमारतींवर सौर ऊर्जा पॅनेल व नागरी सुधारणा आराखडा',
          en: 'VVCMC civic plan includes rooftop solar panels on public buildings',
          hi: 'VVCMC योजना में नगर निगम भवनों पर सौर पैनल का प्रस्ताव'
        },
        url: 'https://www.hindustantimes.com/cities/mumbai-news/vasaivirar-civic-body-unveils-rs-4-206-cr-budget-focuses-on-infra-healthcare-101773147061245-amp.html',
        publishedDate: 'Mar 2026'
      },
      {
        outlet: 'MSEDCL Official',
        headline: {
          mr: 'महावितरण (MSEDCL) अधिकृत वीज वितरण पोर्टल',
          en: 'Mahavitaran (MSEDCL) official power utility portal',
          hi: 'महावितरण (MSEDCL) आधिकारिक विद्युत पोर्टल'
        },
        url: 'https://www.mahadiscom.in/'
      }
    ]
  },
  {
    id: 'vvcmc-municipal-governance',
    slug: 'vvcmc-municipal-infrastructure-role',
    sector: 'municipal',
    sectorLabel: {
      mr: 'महानगरपालिका नागरी प्रशासन',
      en: 'Municipal Governance (VVCMC)',
      hi: 'नगर निगम प्रशासन (VVCMC)'
    },
    title: {
      mr: 'वसई-विरार शहर महानगरपालिका (VVCMC) — सार्वजनिक बांधकाम व नागरी सेवा भूमिका',
      en: 'Role of VVCMC in Civic Infrastructure & Public Works Execution',
      hi: 'नागरिक सेवाओं एवं लोक निर्माण में VVCMC की भूमिका'
    },
    shortSummary: {
      mr: 'VVCMC हे स्वतंत्र नागरी प्राधिकरण असून त्याचा सार्वजनिक बांधकाम विभाग (PWD) रस्ते, गटारे, सार्वजनिक शौचालये, समाजमंदिरे, बहुउद्देशीय इमारती, स्मशानभूमी, क्रीडा संकुले व जलतरण तलाव ई-निविदा प्रक्रियेद्वारे राबवतो.',
      en: 'VVCMC is the city’s independent municipal body. Its PWD builds and maintains roads, drains, community halls, sports grounds, and swimming pools through open tenders.',
      hi: 'VVCMC एक स्वतंत्र वैधानिक महानगरपालिका है (राजनीतिक दल नहीं)। इसका PWD विभाग ई-टेंडरिंग व वार्ड प्रस्तावों के माध्यम से सड़कें, सीवर, सामुदायिक भवन, श्मशान, खेल परिसर और स्विमिंग पूल का संचालन करता है।'
    },
    location: {
      mr: 'संपूर्ण वसई-विरार शहर महानगरपालिका क्षेत्र (११५ प्रभाग)',
      en: 'Entire Vasai–Virar City Municipal Corporation Jurisdiction (115 Seats)',
      hi: 'संपूर्ण वसई-विरार शहर महानगरपालिका क्षेत्र (115 वार्ड)'
    },
    historicalBackground: {
      mr: 'चार पूर्वीच्या नगरपालिकांचे एकत्रीकरण करून स्थापन झालेल्या VVCMC मध्ये बविआने २०१५ आणि जानेवारी २०२६ मध्ये निवडणूक बहुमत मिळवले; परंतु नागरी प्रकल्पांची निविदा, निधी खर्च आणि तांत्रिक अंमलबजावणी ही महापालिकेची वैधानिक जबाबदारी असते.',
      en: 'While BVA secured elected municipal majorities in 2015 and January 2026, project tenders, statutory engineering execution and civic maintenance are performed by VVCMC departments as the official implementing authority.',
      hi: 'यद्यपि बविआ ने 2015 और जनवरी 2026 में मनपा में बहुमत प्राप्त किया, फिर भी निविदा, अभियांत्रिकी निष्पादन और नागरिक रखरखाव VVCMC के वैधानिक विभागों द्वारा किया जाता है।'
    },
    implementingAuthority: {
      mr: 'वसई-विरार शहर महानगरपालिका (VVCMC — PWD व संबंधित विभाग)',
      en: 'Vasai–Virar City Municipal Corporation (VVCMC — PWD & Civic Wings)',
      hi: 'वसई-विरार शहर महानगरपालिका (VVCMC — PWD एवं विभाग)'
    },
    fundingAuthority: {
      mr: 'VVCMC महापालिका अर्थसंकल्प (२०२६–२७: ₹४,२०६.८७ कोटी), राज्य व केंद्र अनुदान',
      en: 'VVCMC Municipal Budget (2026–27: ₹4,206.87 Cr), State & Central Grants',
      hi: 'VVCMC नगर निगम बजट (2026–27: ₹4,206.87 करोड़), राज्य एवं केंद्रीय अनुदान'
    },
    politicalAssociation: {
      mr: 'बविआचे निवडणूक प्रतिनिधित्व व धोरणात्मक पाठपुरावा स्वतंत्रपणे नोंदवला आहे; महापालिका व राजकीय पक्ष एकच नाहीत.',
      en: 'Separates BVA’s electoral mandate and policy advocacy from VVCMC’s institutional role as implementing municipal authority.',
      hi: 'बविआ के चुनावी जनादेश को VVCMC की वैधानिक कार्यान्वयन भूमिका से स्पष्ट रूप से अलग रखा गया है।'
    },
    period: 'Statutory Municipal Corporation Operations',
    projectStatus: 'under-construction',
    contentStatus: 'verified',
    keyFacts: [
      {
        label: { mr: 'VVCMC PWD कार्यक्षेत्र', en: 'VVCMC PWD Responsibilities', hi: 'VVCMC PWD कार्यक्षेत्र' },
        value: { mr: 'रस्ते, गटारे, शौचालये, समाजमंदिरे, स्मशानभूमी, क्रीडा संकुले व जलतरण तलाव', en: 'Roads, sewers, toilets, community centres, crematoriums, sports complexes & pools', hi: 'सड़कें, सीवर, शौचालय, सामुदायिक भवन, श्मशान, खेल परिसर व स्विमिंग पूल' }
      },
      {
        label: { mr: 'कार्यप्रणाली', en: 'Execution Mechanism', hi: 'कार्यान्वयन प्रणाली' },
        value: { mr: 'ई-निविदा (e-Tendering) व प्रभाग समिती प्रस्ताव', en: 'E-tendering, municipal funds & ward-committee proposals', hi: 'ई-टेंडरिंग, नगर निगम निधि एवं वार्ड समिति प्रस्ताव' }
      }
    ],
    cautionNote: {
      mr: 'अनिवार्य श्रेय तत्व: कोणताही महापालिका प्रकल्प सादर करताना कार्यान्वयन प्राधिकरण (VVCMC), निधी स्रोत, कालावधी व सद्यस्थिती स्पष्टपणे दर्शवली जाते.',
      en: 'Mandatory Attribution Standard: Every municipal entry credits VVCMC as implementing authority, separating institutional governance from party branding.',
      hi: 'अनिवार्य श्रेय मानक: प्रत्येक नगर निगम कार्य में कार्यान्वयन प्राधिकरण के रूप में VVCMC का स्पष्ट उल्लेख अनिवार्य है।'
    },
    imageSrc: '/images/verified/vasai_skywalk.jpg',
    isConceptual: false,
    imageCaption: {
      mr: 'वसई नागरी स्कायवॉक व सार्वजनिक बांधकाम पायाभूत सुविधा (प्रमाणित प्रादेशिक छायाचित्र)',
      en: 'Vasai pedestrian skywalk and VVCMC civic urban infrastructure (verified regional photograph)',
      hi: 'वसई स्काईवॉक और VVCMC शहरी लोक निर्माण ढांचा (सत्यापित क्षेत्रीय चित्र)'
    },
    sourceIds: ['vvcmc-pwd', 'vvcmc-portal', 'ht-2026-vvcmc', 'ht-vvcmc-budget-2026-27'],
    newsLinks: [
      {
        outlet: 'Hindustan Times',
        headline: {
          mr: 'वसई–विरार महानगरपालिकेत बविआची ७१/११५ जागांवर स्पष्ट बहुमताने सत्ता',
          en: 'BVA retains Vasai–Virar Municipal Corporation with 71 of 115 seats',
          hi: 'वसई–विरार मनपा में बविआ ने 115 में से 71 सीटों के साथ गढ़ बरकरार रखा'
        },
        url: 'https://www.hindustantimes.com/cities/mumbai-news/bva-retains-its-bastion-with-71-of-115-seats-in-vvcmc-101768594315964.html',
        publishedDate: 'Jan 2026'
      },
      {
        outlet: 'VVCMC Official',
        headline: {
          mr: 'वसई-विरार शहर महानगरपालिका सार्वजनिक बांधकाम विभाग',
          en: 'VVCMC Public Works Department official portal',
          hi: 'वसई-विरार मनपा लोक निर्माण विभाग पोर्टल'
        },
        url: 'https://vvcmc.in/en/pwd-department/'
      }
    ]
  },
  {
    id: 'drainage-flooding-challenges',
    slug: 'drainage-flooding-and-civic-challenges',
    sector: 'drainage',
    sectorLabel: {
      mr: 'प्रादेशिक आव्हाने व पर्जन्यजल निचरा',
      en: 'Regional Challenges & Drainage Accountability',
      hi: 'क्षेत्रीय चुनौतियाँ एवं जल-निकासी उत्तरदायित्व'
    },
    title: {
      mr: 'पाणी साचणे, पर्जन्यजल निचरा, भूमिगत मलनिस्सारण व जुलै २०२६ नालेसफाई चौकशी',
      en: 'Regional Challenges: Drainage, Monsoon Flooding & July 2026 Desilting Inquiry',
      hi: 'क्षेत्रीय चुनौतियाँ: जल-निकासी, मानसून जलभराव एवं जुलाई 2026 नाला सफाई जांच'
    },
    shortSummary: {
      mr: 'वसई–विरारमधील पावसाळी पाणी साचणे, पर्जन्यजल निचरा, भूमिगत मलनिस्सारण, वाहतूक कोंडी, पाणी वितरणातील शेवटच्या टप्प्यातील अडचणी व जुलै २०२६ मधील महाराष्ट्र शासनाच्या नालेसफाई चौकशी आदेशाची वस्तुनिष्ठ नोंद.',
      en: 'An honest look at ongoing city challenges — monsoon waterlogging, stormwater drains, underground sewerage, traffic delays — and the July 2026 state inquiry into drain cleaning.',
      hi: 'मानसून जलभराव, स्टॉर्मवॉटर ड्रेनेज, भूमिगत सीवरेज, यातायात भीड़ तथा जुलाई 2026 में महाराष्ट्र सरकार द्वारा दिए गए नाला सफाई जांच आदेश का वस्तुनिष्ठ और स्रोत-आधारित अभिलेख।'
    },
    location: {
      mr: 'वसई, विरार व नालासोपारा सखल नागरी भाग',
      en: 'Low-Lying Urban Corridors across Vasai, Virar & Nalasopara',
      hi: 'वसई, विरार एवं नालासोपारा के निचले शहरी क्षेत्र'
    },
    historicalBackground: {
      mr: 'वेगाने होणाऱ्या शहरीकरणामुळे पाणी वितरण, वाहतूक कोंडी, अनधिकृत बांधकामे, घनकचरा व्यवस्थापन व पावसाळी जलनिचरा ही आव्हाने कायम आहेत. २०२४ च्या विधानसभा निवडणुकीदरम्यानही वृत्तपत्रांनी या नागरी अडचणींवर मतदारांच्या चिंता नोंदवल्या होत्या.',
      en: 'Rapid urban expansion has created sustained pressure on water distribution, roads, rail access, solid waste and monsoon drainage. During the 2024 Assembly coverage, The Times of India noted public criticism around civic services, followed in July 2026 by severe flooding scrutiny.',
      hi: 'तीव्र शहरीकरण से जल वितरण, सड़क, रेल संपर्क, ठोस अपशिष्ट और मानसून जल-निकासी पर दबाव बढ़ा है। 2024 के चुनाव और जुलाई 2026 की बाढ़ के दौरान इन चुनौतियों पर सार्वजनिक चर्चा व जांच हुई।'
    },
    implementingAuthority: {
      mr: 'महाराष्ट्र शासन (चौकशी प्राधिकरण) व VVCMC (पर्जन्यजल व मलनिस्सारण यंत्रणा)',
      en: 'Government of Maharashtra (Inquiry Authority) & VVCMC (Stormwater & Sewerage)',
      hi: 'महाराष्ट्र शासन (जांच प्राधिकरण) एवं VVCMC (जल-निकासी एवं सीवरेज)'
    },
    fundingAuthority: {
      mr: 'VVCMC २०२६–२७ अर्थसंकल्प व AMRUT 2.0 अंतर्गत भूमिगत मलनिस्सारण योजना',
      en: 'VVCMC 2026–27 Budget & AMRUT 2.0 Underground Sewerage Plans',
      hi: 'VVCMC 2026–27 बजट एवं AMRUT 2.0 भूमिगत सीवरेज योजनाएँ'
    },
    politicalAssociation: {
      mr: 'प्रादेशिक जबाबदारी व पारदर्शक नियोजनाचा भाग म्हणून नोंद; आरोप व अधिकृत चौकशी निष्कर्ष यातील फरक काटेकोरपणे जपला आहे.',
      en: 'Documented for institutional credibility and public transparency—distinguishing reported concerns, official investigations, findings, and budgeted plans.',
      hi: 'संस्थागत पारदर्शिता के लिए दर्ज; कथित शिकायतों, आधिकारिक जांच और बजट योजनाओं के बीच स्पष्ट अंतर रखा गया है।'
    },
    period: '2024–2026 Ongoing Priority · July 2026 State Inquiry Ordered',
    projectStatus: 'under-construction',
    contentStatus: 'verified',
    keyFacts: [
      {
        label: { mr: 'जुलै २०२६ राज्य शासन आदेश', en: 'July 2026 State Inquiry', hi: 'जुलाई 2026 शासन जांच आदेश' },
        value: { mr: 'तीव्र पाणी साचल्यानंतर नालेसफाई कामांच्या चौकशीचे आदेश व ८ दिवसांत अहवाल (TOI)', en: 'Maharashtra govt ordered probe into drain-desilting works, seeking report in 8 days (TOI)', hi: 'जलभराव के बाद नाला सफाई की जांच और 8 दिनों में रिपोर्ट तलब (TOI)' }
      },
      {
        label: { mr: 'प्रमुख तांत्रिक गरजा', en: 'Documented Civic Gaps', hi: 'प्रमुख नागरिक आवश्यकताएँ' },
        value: { mr: 'फ्लड गेट्स, रस्ते उंची नियोजन, सर्वसमावेशक पर्जन्यजल व भूमिगत मलनिस्सारण आराखडा', en: 'Flood gates, road elevation, comprehensive stormwater & underground sewerage planning', hi: 'फ्लड गेट्स, सड़क ऊंचाई, समग्र स्टॉर्मवॉटर एवं भूमिगत सीवरेज योजना' }
      }
    ],
    cautionNote: {
      mr: 'कायदेशीर व संपादकीय स्पष्टता: वृत्तपत्रांमधील तक्रारी किंवा चौकशीचे आदेश यांना "सिद्ध झालेला गैरप्रकार" मानलेले नाही. अधिकृत चौकशी अहवाल उपलब्ध झाल्यास येथे दुवा जोडला जाईल.',
      en: 'Editorial Safeguard: Allegations concerning desilting, flood gates or drainage deficiencies are NOT presented as proven misconduct. Reported concerns, official inquiries, established findings and budgeted plans are strictly separated.',
      hi: 'संपादकीय स्पष्टता: नाला सफाई या जल-निकासी से जुड़े आरोपों को सिद्ध कदाचार के रूप में नहीं दर्शाया गया है; शिकायतों, आधिकारिक जांच और बजट योजनाओं को स्पष्ट रूप से अलग रखा गया है।'
    },
    imageSrc: '/images/verified/virar_monsoon_rain.jpg',
    isConceptual: false,
    imageCaption: {
      mr: 'विरार पश्चिममधील मुसळधार पावसाळी परिस्थिती (VIVA कॉलेज रोड · Wikimedia Commons) — जलनिचरा आव्हानांचा प्रत्यक्ष संदर्भ',
      en: 'Heavy monsoon rain along VIVA College Road, Virar West (Wikimedia Commons) — real regional drainage context',
      hi: 'विरार पश्चिम में भारी मानसून वर्षा (VIVA कॉलेज रोड · Wikimedia Commons) — जल निकासी चुनौती का वास्तविक संदर्भ'
    },
    sourceIds: ['toi-2026-drainage-probe', 'toi-2024-assembly', 'ht-vvcmc-budget-2026-27'],
    newsLinks: [
      {
        outlet: 'Times of India',
        headline: {
          mr: 'वसई–विरार नालेसफाई कामांच्या चौकशीचे राज्य शासनाचे आदेश',
          en: 'Maharashtra govt orders probe into Vasai–Virar drain-desilting works',
          hi: 'महाराष्ट्र सरकार ने वसई–विरार नाला सफाई की जांच के आदेश दिए'
        },
        url: 'https://timesofindia.indiatimes.com/city/mumbai/maharashtra-government-orders-probe-into-drain-desilting-works-in-vasai-virar-seeks-report-in-8-days/articleshow/132164333.cms',
        publishedDate: 'Jul 2026'
      },
      {
        outlet: 'Times of India',
        headline: {
          mr: 'वसई–विरारमधील नागरी सेवा व २०२४ निवडणूक वृत्त',
          en: 'Times of India report on Vasai–Virar civic issues & 2024 polls',
          hi: 'वसई–विरार के नागरिक मुद्दों एवं 2024 चुनाव पर टाइम्स ऑफ इंडिया रिपोर्ट'
        },
        url: 'https://timesofindia.indiatimes.com/city/mumbai/maharashtra-election-results-bva-faces-historic-loss-in-vasai-first-full-sweep-defeat-in-30-years/amp_articleshow/115608807.cms',
        publishedDate: 'Nov 2024'
      }
    ]
  }
];
