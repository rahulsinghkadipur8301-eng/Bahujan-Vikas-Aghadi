import { WorkCategoryDossier } from './types';

export const WORK_CATEGORIES: WorkCategoryDossier[] = [
  {
    id: 'education',
    title: {
      mr: 'शिक्षण व संधी',
      en: 'Education & Opportunity',
      hi: 'शिक्षा एवं अवसर'
    },
    subtitle: {
      mr: 'स्थानिक विद्यार्थ्यांसाठी दर्जेदार शालेय, कनिष्ठ, पदवी व व्यावसायिक शिक्षणाचा विस्तार',
      en: 'Expanding school, junior-college, degree, and technical education closer to home across Mira Road–Dahanu',
      hi: 'स्थानीय विद्यार्थियों के लिए विद्यालय, कनिष्ठ, स्नातक एवं व्यावसायिक शिक्षा का विस्तार'
    },
    intro: {
      mr: 'बविआ नेतृत्व आणि संलग्न शैक्षणिक संस्थांच्या सार्वजनिक कार्याच्या इतिहासात शैक्षणिक विकास हा अत्यंत महत्त्वाचा विषय राहिला आहे. अधिकृत चरित्रांनुसार, मीरा रोड ते डहाणू या विस्तृत पट्ट्यातील विद्यार्थ्यांना मुंबईला रोजचा प्रवास न करता स्थानिक पातळीवर शालेय, महाविद्यालयीन, व्यावसायिक आणि करिअर मार्गदर्शनाच्या संधी उपलब्ध करून देण्याचा प्रयत्न करण्यात आला आहे.',
      en: 'Educational development has been a cornerstone of public life associated with BVA leadership and related institutions. Initiatives described in official biographies include expanding local school, degree, and professional college access across the Mira Road–Dahanu corridor so students do not face exhausting daily commutes to Mumbai.',
      hi: 'बविआ नेतृत्व और संबद्ध संस्थाओं के सार्वजनिक कार्य के इतिहास में शैक्षणिक विकास एक प्रमुख विषय रहा है। आधिकारिक जीवनियों में वर्णित पहलों में मीरा रोड–डहाणू पट्टे के छात्रों को स्थानीय स्तर पर विद्यालय, स्नातक, व्यावसायिक शिक्षा व करियर मार्गदर्शन उपलब्ध कराना शामिल है।'
    },
    attributionNotice: {
      mr: 'संस्थात्मक श्रेय टीप: उत्कर्ष विद्यालय व VIVA महाविद्यालये ही VIVA ठाकूर चॅरिटेबल ट्रस्टसारख्या स्वतंत्र ट्रस्टमार्फत चालवली जातात, थेट राजकीय पक्षाच्या मालकीची नाहीत. "डीम्ड युनिव्हर्सिटी" (अभिमत विद्यापीठ) ही ऐतिहासिक आकांक्षा आहे—सध्या कार्यरत मान्यताप्राप्त विद्यापीठ म्हणून ती दर्शवलेली नाही.',
      en: 'Institutional Attribution: Utkarsha Vidyalaya and VIVA colleges are operated by separate educational trusts (such as VIVA Thakur Charitable Trust), not legally owned by the political party. The historical aspiration toward a deemed university is presented strictly as an institutional goal, not an accredited operating university.',
      hi: 'संस्थागत श्रेय नोट: उत्कर्ष विद्यालय और VIVA महाविद्यालय स्वतंत्र धर्मार्थ न्यासों द्वारा संचालित हैं, न कि राजनीतिक दल के स्वामित्व में। डीम्ड यूनिवर्सिटी की आकांक्षा को केवल भविष्य के लक्ष्य के रूप में दर्शाया गया है।'
    },
    imageSrc: '/images/verified/viva_college_virar.png',
    isConceptual: false,
    imageCaption: {
      mr: 'व्हिवा (VIVA) महाविद्यालय नवीन संकुल, विरार पश्चिम — VIVA ठाकूर चॅरिटेबल ट्रस्ट संचालित स्वतंत्र शैक्षणिक संस्था',
      en: 'VIVA College New Campus, Virar West — operated by the independent VIVA Thakur Charitable Trust (verified campus photograph)',
      hi: 'VIVA कॉलेज नया परिसर, विरार पश्चिम — स्वतंत्र VIVA ठाकुर चैरिटेबल ट्रस्ट द्वारा संचालित (सत्यापित परिसर चित्र)'
    },
    highlights: [
      {
        id: 'utkarsha-vidyalaya',
        title: {
          mr: 'उत्कर्ष विद्यालय (मराठी व इंग्रजी माध्यम)',
          en: 'Utkarsha Vidyalaya (Marathi & English Medium)',
          hi: 'उत्कर्ष विद्यालय (मराठी एवं अंग्रेजी माध्यम)'
        },
        organizer: {
          mr: 'VIVA ठाकूर चॅरिटेबल ट्रस्ट (अधिकृत चरित्रानुसार)',
          en: 'VIVA Thakur Charitable Trust (per official biography)',
          hi: 'VIVA ठाकुर चैरिटेबल ट्रस्ट (आधिकारिक जीवनी के अनुसार)'
        },
        period: {
          mr: 'ऐतिहासिक शैक्षणिक विस्तार',
          en: 'Foundational school-education initiative',
          hi: 'आधारभूत विद्यालय शिक्षा पहल'
        },
        location: {
          mr: 'विरार / वसई–विरार पट्टा',
          en: 'Virar / Vasai–Virar Region',
          hi: 'विरार / वसई–विरार क्षेत्र'
        },
        description: {
          mr: 'स्थानिक विद्यार्थ्यांसाठी मराठी आणि इंग्रजी माध्यमातून प्राथमिक व माध्यमिक शालेय शिक्षणाचा विस्तार, ज्यामुळे कुटुंबांना दर्जेदार शिक्षण जवळच उपलब्ध झाले.',
          en: 'Expanded primary and secondary schooling in both Marathi and English mediums so families across Virar and neighbouring towns gain accessible neighbourhood education.',
          hi: 'मराठी और अंग्रेजी दोनों माध्यमों में स्थानीय स्तर पर प्राथमिक व माध्यमिक विद्यालयी शिक्षा का विस्तार।'
        },
        contentStatus: 'attributed',
        sourceIds: ['ht-work', 'bva-about']
      },
      {
        id: 'junior-degree-viva',
        title: {
          mr: 'कनिष्ठ महाविद्यालय (कला, वाणिज्य, विज्ञान) व VIVA पदवी महाविद्यालय',
          en: 'Junior College (Arts, Commerce & Science) & VIVA Degree College',
          hi: 'कनिष्ठ महाविद्यालय (कला, वाणिज्य, विज्ञान) एवं VIVA डिग्री कॉलेज'
        },
        organizer: {
          mr: 'VIVA ठाकूर चॅरिटेबल ट्रस्ट (स्वतंत्र शैक्षणिक संस्था)',
          en: 'VIVA Thakur Charitable Trust (Independent Educational Trust)',
          hi: 'VIVA ठाकुर चैरिटेबल ट्रस्ट (स्वतंत्र शैक्षणिक न्यास)'
        },
        period: {
          mr: 'सातत्यपूर्ण शैक्षणिक संचालन',
          en: 'Ongoing trust-operated academic institutions',
          hi: 'निरंतर संचालित शैक्षणिक संस्थान'
        },
        location: {
          mr: 'विरार (पश्चिम), पालघर जिल्हा',
          en: 'Virar (West), Palghar District',
          hi: 'विरार (पश्चिम), पालघर जिला'
        },
        description: {
          mr: 'कला, वाणिज्य आणि विज्ञान शाखांच्या कनिष्ठ तसेच पदवी अभ्यासक्रमांमुळे मीरा रोड–डहाणू पट्ट्यातील हजारो विद्यार्थ्यांना मुंबईला रोजचा प्रवास न करता उच्च शिक्षण मिळाले.',
          en: 'Multi-stream Arts, Commerce, and Science junior and degree programmes allow Mira Road–Dahanu students to earn university degrees locally without exhausting Mumbai rail commutes.',
          hi: 'कला, वाणिज्य और विज्ञान संकायों के कनिष्ठ तथा स्नातक पाठ्यक्रमों से मीरा रोड–डहाणू के छात्रों को स्थानीय स्तर पर उच्च शिक्षा उपलब्ध हुई।'
        },
        contentStatus: 'attributed',
        sourceIds: ['ht-work', 'bva-about']
      },
      {
        id: 'professional-technical-streams',
        title: {
          mr: 'अभियांत्रिकी, वास्तुकला, विधी, औषधनिर्माण व व्यवस्थापन शाखा विस्तार',
          en: 'Engineering, Architecture, Law, Pharmacy & Management Streams',
          hi: 'इंजीनियरिंग, वास्तुकला, विधि, फार्मेसी एवं प्रबंधन संकाय विस्तार'
        },
        organizer: {
          mr: 'संलग्न स्वतंत्र शैक्षणिक ट्रस्ट व विरार शैक्षणिक संकुल',
          en: 'Associated Independent Educational Trusts (Virar Campus Ecosystem)',
          hi: 'संबद्ध स्वतंत्र शैक्षणिक न्यास (विरार परिसर)'
        },
        period: {
          mr: 'बहुशाखीय उच्च शिक्षण विस्तार',
          en: 'Multi-faculty higher-education expansion',
          hi: 'बहु-संकाय उच्च शिक्षा विस्तार'
        },
        location: {
          mr: 'विरार (पूर्व व पश्चिम), वसई–विरार',
          en: 'Virar (East & West), Vasai–Virar',
          hi: 'विरार (पूर्व एवं पश्चिम), वसई–विरार'
        },
        description: {
          mr: 'पारंपरिक पदवी अभ्यासक्रमांसोबत अभियांत्रिकी, विधी (Law), औषधनिर्माणशास्त्र, वास्तुकला व व्यवस्थापन अभ्यासक्रमांमुळे ग्रामीण व निमशहरी तरुणांसाठी व्यावसायिक करिअरची दारे खुली झाली.',
          en: 'Complements foundational degrees with technical and professional pathways in Engineering, Law, Pharmacy, Architecture, and Management, opening modern careers for Palghar youth.',
          hi: 'स्नातक पाठ्यक्रमों के साथ इंजीनियरिंग, विधि, फार्मेसी और प्रबंधन जैसे व्यावसायिक संकायों ने स्थानीय युवाओं के लिए नए अवसर खोले।'
        },
        contentStatus: 'attributed',
        sourceIds: ['ht-work', 'bva-about']
      },
      {
        id: 'career-guidance-study',
        title: {
          mr: 'SSC / HSC करिअर मार्गदर्शन शिबिरे व अभ्यास साहित्य सहाय्य',
          en: 'SSC / HSC Career Guidance Seminars & Study-Material Support',
          hi: 'SSC / HSC करियर मार्गदर्शन सेमिनार एवं अध्ययन सामग्री सहायता'
        },
        organizer: {
          mr: 'संलग्न शैक्षणिक व सामाजिक संस्था (अधिकृत चरित्रानुसार)',
          en: 'Associated Educational & Community Organizers (per official biography)',
          hi: 'संबद्ध शैक्षणिक एवं सामुदायिक आयोजक'
        },
        period: {
          mr: 'वार्षिक विद्यार्थी उपक्रम (चरित्रातील नोंद)',
          en: 'Recurring student programmes documented in official biography',
          hi: 'आधिकारिक जीवनी में उल्लिखित छात्र उपक्रम'
        },
        location: {
          mr: 'वसई–विरार क्षेत्र',
          en: 'Vasai–Virar Region',
          hi: 'वसई–विरार क्षेत्र'
        },
        description: {
          mr: 'दहावी व बारावीनंतरच्या शैक्षणिक आणि व्यावसायिक निवडीसाठी तज्ज्ञांची करिअर मार्गदर्शन शिबिरे, गुणवत्ताधारक विद्यार्थी सत्कार तसेच गरजू विद्यार्थ्यांना पुस्तके व अभ्यास साहित्याचे वितरण.',
          en: 'Expert counselling seminars guiding SSC and HSC students on entrance exams and career streams, paired with merit felicitations and study-material distribution.',
          hi: 'दसवीं व बारहवीं के छात्रों के लिए विशेषज्ञ करियर मार्गदर्शन सेमिनार, मेधावी छात्र सम्मान और पुस्तकों व अध्ययन सामग्री का सहयोग।'
        },
        contentStatus: 'attributed',
        sourceIds: ['ht-work']
      }
    ],
    sourceIds: ['ht-work', 'bva-about']
  },
  {
    id: 'sports',
    title: {
      mr: 'क्रीडा, कलागुण व वसई कला-क्रीडा महोत्सव',
      en: 'Sports, Talent & Vasai Kala-Krida Mahotsav',
      hi: 'खेल, प्रतिभा एवं वसई कला-क्रीडा महोत्सव'
    },
    subtitle: {
      mr: '३५+ वर्षांचा कला-क्रीडा वारसा, ऑलिम्पिक दर्जाचा सिंथेटिक ट्रॅक व महापालिका क्रीडा पायाभूत सुविधा',
      en: '35+ year regional Kala-Krida legacy, Olympic-standard synthetic track vision, and VVCMC municipal sports grounds',
      hi: '35+ वर्षों की कला-क्रीडा परंपरा, ओलंपिक मानक सिंथेटिक ट्रैक एवं VVCMC खेल बुनियादी ढांचा'
    },
    intro: {
      mr: 'वसई कला-क्रीडा महोत्सव हा बविआच्या अधिकृत नोंदींमधील सर्वाधिक ओळखला जाणारा सांस्कृतिक व क्रीडा उपक्रम आहे. सुमारे १९९० पासून सुरू झालेल्या या भव्य महोत्सवात शालेय विद्यार्थ्यांपासून खुल्या गटातील नागरिकांपर्यंत ४० हून अधिक क्रीडा व कला प्रकारांचे आयोजन केले जाते.',
      en: 'The Vasai Kala-Krida Mahotsav—whose origins are placed around 1990 in historical accounts—is Vasai–Virar’s signature multi-discipline youth festival, bringing together tens of thousands of students and citizens across 40+ athletic, aquatic, and performing-arts competitions.',
      hi: 'वसई कला-क्रीडा महोत्सव—जिसकी शुरुआत लगभग 1990 मानी जाती है—विद्यार्थियों और सभी आयु वर्ग के नागरिकों को 40 से अधिक खेल व प्रदर्शन कलाओं में प्रतिभा दिखाने का भव्य क्षेत्रीय मंच प्रदान करता है।'
    },
    attributionNotice: {
      mr: 'स्पष्ट श्रेय विभाजन: वसई कला-क्रीडा महोत्सव व संलग्न व्यायामशाळांचे आयोजक स्वतंत्रपणे नमूद केले आहेत; तर १२ मनपा क्रीडा मैदाने, आंतरराष्ट्रीय क्रीडा संकुल आराखडा व खेळाडू प्रोत्साहन निधी हे वसई-विरार शहर महानगरपालिकेच्या (VVCMC) क्रीडा विभागाचे अधिकृत कार्य आहे.',
      en: 'Clear Credit Boundary: Vasai Kala-Krida Mahotsav and local gymnasium initiatives are attributed to their respective organizers, while municipal grounds, the international sports complex plan, and athlete cash incentives are explicitly credited to VVCMC’s Sports Department.',
      hi: 'स्पष्ट श्रेय विभाजन: वसई कला-क्रीडा महोत्सव को उसके आयोजकों से जोड़ा गया है, जबकि 12 नगर निगम खेल मैदान और खिलाड़ी प्रोत्साहन राशि को स्पष्ट रूप से VVCMC खेल विभाग को श्रेय दिया गया है।'
    },
    imageSrc: '/images/verified/international_sports_complex_poster.png',
    isConceptual: false,
    imageCaption: {
      mr: 'वसई–विरार शहर महानगरपालिका आंतरराष्ट्रीय क्रीडा संकुल — ऑलिम्पिक दर्जाचा IAAF प्रमाणित ४०० मी. ८-लेन सिंथेटिक रनिंग ट्रॅक',
      en: 'VVCMC International Sports Complex — Olympics Standard, IAAF Approved 400m 8-lane synthetic running track (Vision Vasai–Virar)',
      hi: 'वसई–विरार शहर महानगरपालिका अंतर्राष्ट्रीय खेल परिसर — ओलंपिक मानक IAAF स्वीकृत 400 मी. सिंथेटिक ट्रैक'
    },
    highlights: [
      {
        id: 'kala-krida-mahotsav',
        title: {
          mr: 'वसई कला-क्रीडा महोत्सव (प्रारंभ सुमारे १९९० · ३५+ वर्षे)',
          en: 'Vasai Kala-Krida Mahotsav (Origins Around 1990 · 35+ Years)',
          hi: 'वसई कला-क्रीडा महोत्सव (आरंभ लगभग 1990 · 35+ वर्ष)'
        },
        organizer: {
          mr: 'वसई कला-क्रीडा महोत्सव आयोजन समिती व संलग्न संस्था',
          en: 'Vasai Kala-Krida Mahotsav Organising Committee & Associated Institutions',
          hi: 'वसई कला-क्रीडा महोत्सव आयोजन समिति एवं संबद्ध संस्थाएँ'
        },
        period: {
          mr: 'सुमारे १९९० पासून — वार्षिक प्रादेशिक महोत्सव',
          en: 'Origins around 1990 — flagship annual youth festival',
          hi: 'लगभग 1990 से — प्रमुख वार्षिक युवा महोत्सव'
        },
        location: {
          mr: 'वसई–विरार प्रदेश',
          en: 'Vasai–Virar Region',
          hi: 'वसई–विरार क्षेत्र'
        },
        description: {
          mr: 'अॅथलेटिक्स, कबड्डी, खो-खो, जलतरण, क्रिकेट, नृत्य, नाट्य व रांगोळी अशा ४०+ स्पर्धांमधून शालेय व खुल्या गटातील हजारो स्थानिक खेळाडू राज्य आणि राष्ट्रीय स्तरावर घडले आहेत.',
          en: 'Unites school and open-category youth across 40+ disciplines—athletics, kabaddi, kho-kho, swimming, cricket, classical/folk dance, drama, and rangoli—building a pipeline to state and national stages.',
          hi: 'एथलेटिक्स, कबड्डी, खो-खो, तैराकी, नृत्य और नाट्य जैसी 40+ स्पर्धाओं के माध्यम से हजारों स्थानीय प्रतिभाओं को राज्य व राष्ट्रीय मंच तक पहुँचाने वाला उत्सव।'
        },
        contentStatus: 'attributed',
        sourceIds: ['ht-work', 'bva-about', 'ie-kalakrida-dance']
      },
      {
        id: 'performing-arts-gyms',
        title: {
          mr: 'प्रादेशिक नृत्य, रंगमंच सुविधा व युवा व्यायामशाळा नेटवर्क',
          en: 'Regional Performing Arts, Auditorium Stages & Youth Gymnasiums',
          hi: 'क्षेत्रीय कला मंच, सभागार सुविधा एवं युवा व्यायामशाला नेटवर्क'
        },
        organizer: {
          mr: 'स्थानिक क्रीडा संस्था व संलग्न विश्वस्त मंडळे',
          en: 'Local Sports Bodies & Associated Community Trusts',
          hi: 'स्थानीय खेल संस्थाएँ एवं सामुदायिक न्यास'
        },
        period: {
          mr: 'ऐतिहासिक व सातत्यपूर्ण उपक्रम',
          en: 'Historical & community-led activities',
          hi: 'ऐतिहासिक एवं समुदाय-संचालित उपक्रम'
        },
        location: {
          mr: 'वसई, विरार व नालासोपारा',
          en: 'Vasai, Virar & Nalasopara',
          hi: 'वसई, विरार एवं नालासोपारा'
        },
        description: {
          mr: 'VIVA महाविद्यालय संकुलातील तांत्रिकदृष्ट्या सुसज्ज रंगमंच, आंतरशालेय नृत्य-संगीत स्पर्धा आणि तरुणांसाठी तंदुरुस्ती व क्रीडा प्रशिक्षणाच्या स्थानिक व्यायामशाळा.',
          en: 'Performing-arts showcases (including VIVA campus auditorium stages cited in official accounts), inter-school cultural contests, and grassroots fitness gymnasiums across towns.',
          hi: 'VIVA परिसर रंगमंच जैसी सांस्कृतिक सुविधाओं, अंतर-विद्यालय नृत्य-संगीत स्पर्धाओं और स्थानीय व्यायामशालाओं के माध्यम से युवा कौशल विकास।'
        },
        contentStatus: 'attributed',
        sourceIds: ['ht-work', 'ie-kalakrida-dance']
      },
      {
        id: 'synthetic-track-vision',
        title: {
          mr: 'आंतरराष्ट्रीय क्रीडा संकुल व IAAF ४०० मी. ८-लेन सिंथेटिक ट्रॅक',
          en: 'International Sports Complex & IAAF 400m 8-Lane Synthetic Track',
          hi: 'अंतर्राष्ट्रीय खेल परिसर एवं IAAF 400 मी. 8-लेन सिंथेटिक ट्रैक'
        },
        organizer: {
          mr: 'वसई–विरार शहर महानगरपालिका (VVCMC क्रीडा प्रकल्प आराखडा)',
          en: 'Vasai–Virar City Municipal Corporation (VVCMC Sports Vision)',
          hi: 'वसई–विरार शहर महानगरपालिका (VVCMC क्रीडा परियोजना)'
        },
        period: {
          mr: 'व्हिजन वसई–विरार क्रीडा पायाभूत आराखडा',
          en: 'Vision Vasai–Virar athletic infrastructure programme',
          hi: 'विजन वसई–विरार खेल अवसंरचना कार्यक्रम'
        },
        location: {
          mr: 'वसई–विरार महानगरपालिका क्षेत्र',
          en: 'VVCMC Municipal Jurisdiction',
          hi: 'VVCMC नगर निगम क्षेत्र'
        },
        description: {
          mr: 'ऑलिम्पिक दर्जाचा IAAF प्रमाणित ४०० मी. ८-लेन सिंथेटिक रनिंग ट्रॅक, लांब उडी-गोळाफेक मैदानी सुविधा, प्रेक्षक गॅलरी व क्रीडा प्रशिक्षण केंद्राद्वारे पालघरमधील खेळाडूंना जागतिक दर्जाचा सराव.',
          en: 'Olympics-standard IAAF-approved 400m 8-lane synthetic track paired with field-event zones, spectator stands, and structured athletic coaching so local runners train locally at international standards.',
          hi: 'ओलंपिक मानक IAAF स्वीकृत 400 मी. 8-लेन सिंथेटिक रनिंग ट्रैक, फील्ड इवेंट जोन और प्रशिक्षण सुविधाओं से स्थानीय खिलाड़ियों को अंतर्राष्ट्रीय स्तर का अभ्यास।'
        },
        contentStatus: 'verified',
        sourceIds: ['vvcmc-sports']
      },
      {
        id: 'vvcmc-athlete-incentives',
        title: {
          mr: '१२ महापालिका मैदाने व ₹५ हजार ते ₹४० लाख खेळाडू प्रोत्साहन योजना',
          en: '12 Municipal Grounds & ₹5K–₹40L Tiered Athlete Incentive Scheme',
          hi: '12 नगर निगम खेल मैदान एवं ₹5K–₹40L खिलाड़ी प्रोत्साहन योजना'
        },
        organizer: {
          mr: 'वसई–विरार शहर महानगरपालिका (VVCMC क्रीडा विभाग)',
          en: 'VVCMC Sports Department (Statutory Municipal Record)',
          hi: 'VVCMC खेल विभाग (आधिकारिक नगर निगम अभिलेख)'
        },
        period: {
          mr: 'अधिकृत VVCMC क्रीडा विभाग पोर्टल नोंद',
          en: 'Published on official VVCMC Sports Department portal',
          hi: 'आधिकारिक VVCMC खेल विभाग पोर्टल पर प्रकाशित'
        },
        location: {
          mr: 'वसई, विरार, नालासोपारा व नायगाव प्रभाग',
          en: 'Across Vasai, Virar, Nalasopara & Naigaon Wards',
          hi: 'वसई, विरार, नालासोपारा एवं नायगांव प्रभाग'
        },
        description: {
          mr: 'VVCMC च्या १२ सूचीबद्ध मैदानांपैकी ८ मैदाने विकसित (६६.७%) तर ४ प्रगतीपथावर (३३.३%) आहेत; जिल्हा, राज्य, राष्ट्रीय व आंतरराष्ट्रीय पदकविजेत्यांसाठी ₹५,००० ते ₹४० लाख रोख प्रोत्साहन निधी.',
          en: 'Of 12 listed municipal grounds, 8 (66.7%) are developed and 4 (33.3%) are in progress—backed by VVCMC tiered cash awards from ₹5,000 up to ₹40 lakh for district to international medallists.',
          hi: '12 सूचीबद्ध नगर निगम मैदानों में से 8 (66.7%) विकसित व 4 (33.3%) निर्माणाधीन हैं; जिला से अंतर्राष्ट्रीय पदक विजेताओं हेतु ₹5,000 से ₹40 लाख तक नकद प्रोत्साहन।'
        },
        contentStatus: 'verified',
        sourceIds: ['vvcmc-sports']
      }
    ],
    separateMunicipalBox: {
      title: {
        mr: 'स्वतंत्र महापालिका नोंद: VVCMC क्रीडा विभाग पायाभूत सुविधा',
        en: 'Separate Municipal Record: VVCMC Sports Department Facilities',
        hi: 'पृथक नगर निगम अभिलेख: VVCMC खेल विभाग सुविधाएँ'
      },
      authority: {
        mr: 'वसई-विरार शहर महानगरपालिका (VVCMC क्रीडा विभाग)',
        en: 'Vasai–Virar City Municipal Corporation (VVCMC Sports Department)',
        hi: 'वसई-विरार शहर महानगरपालिका (VVCMC खेल विभाग)'
      },
      summary: {
        mr: 'VVCMC क्रीडा विभागाच्या अधिकृत नोंदीनुसार १२ महापालिका मैदानांपैकी ८ मैदाने विकसित झाली असून ४ मैदानांचे काम प्रगतीपथावर आहे. तसेच विविध श्रेणींतील खेळाडूंसाठी ₹५,००० ते ₹४० लाखांपर्यंत मनपा क्रीडा प्रोत्साहन योजना नोंदवली आहे. हे महापालिकेचे अधिकृत काम असून थेट पक्षाचे काम मानू नये.',
        en: 'VVCMC’s official Sports Department portal lists 12 municipal sports grounds—8 developed and 4 with work in progress—alongside municipal sports incentives ranging from ₹5,000 to ₹40 lakh by achievement tier. Credited strictly to VVCMC, not automatically to BVA.',
        hi: 'VVCMC खेल विभाग के आधिकारिक पोर्टल पर 12 नगर निगम मैदान (8 विकसित, 4 निर्माणाधीन) तथा खिलाड़ियों के लिए ₹5,000 से ₹40 लाख तक के प्रोत्साहन दर्ज हैं। इसका श्रेय स्पष्ट रूप से VVCMC को दिया गया है।'
      },
      imageSrc: '/images/conceptual/vvcmc_sports_ground_concept.jpg',
      isConceptual: true,
      imageCaption: {
        mr: 'संकल्पनात्मक महापालिका क्रीडा संकुल चित्र · श्रेय: वसई–विरार शहर महानगरपालिका (VVCMC क्रीडा विभाग)',
        en: 'Conceptual Municipal Sports Ground Illustration · Credited to VVCMC Sports Department (12 listed grounds)',
        hi: 'संकल्पनात्मक नगर निगम खेल मैदान चित्र · श्रेय: VVCMC खेल विभाग (12 सूचीबद्ध मैदान)'
      },
      metrics: [
        { label: { mr: 'एकूण मनपा मैदाने', en: 'Municipal Grounds Listed', hi: 'कुल मनपा मैदान' }, value: '12' },
        { label: { mr: 'विकसित मैदाने', en: 'Developed Grounds', hi: 'विकसित मैदान' }, value: '8' },
        { label: { mr: 'प्रगतीपथावर', en: 'Work In Progress', hi: 'निर्माणाधीन' }, value: '4' },
        { label: { mr: 'मनपा खेळाडू प्रोत्साहन', en: 'VVCMC Athlete Incentive', hi: 'मनपा खिलाड़ी प्रोत्साहन' }, value: '₹5K – ₹40L' }
      ],
      sourceIds: ['vvcmc-sports']
    },
    sourceIds: ['ht-work', 'vvcmc-sports', 'ie-kalakrida-dance']
  }
];
