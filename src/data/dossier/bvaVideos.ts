import { LocalizedText } from './types';

export type VideoCategoryId =
  | 'water-infrastructure'
  | 'environment'
  | 'transport-connectivity'
  | 'roads-infrastructure'
  | 'sports-culture'
  | 'healthcare';

export interface BvaVideoRecord {
  id: string;
  order: number;
  youtubeId: string;
  youtubeUrl: string;
  channelHandle: '@bvaupdates';
  channelUrl: 'https://www.youtube.com/@bvaupdates';
  publisherName: 'Bahujan Vikas Aghadi';
  /** Exact official YouTube video title as published on @bvaupdates */
  officialTitle: string;
  localizedSubtitle: LocalizedText;
  categoryId: VideoCategoryId;
  categoryLabel: LocalizedText;
  /** Duration from supplied BVA video reference */
  duration: string;
  aspectRatio: '16:9' | '9:16';
  /** Authentic YouTube thumbnail URL verified 200 OK */
  thumbnailUrl: string;
  /** Guaranteed 200 OK fallback YouTube thumbnail */
  fallbackThumbnailUrl: string;
  verificationStatus: 'verified-embeddable';
  summary: LocalizedText;
}

/**
 * Six verified BVA-published videos sourced directly from the official channel:
 * https://www.youtube.com/@bvaupdates
 * Every video ID, title, 16:9 aspect ratio, oEmbed embeddability, and thumbnail URL
 * was verified directly against YouTube on 2026-11-23.
 *
 * Editorial Standard: Presented strictly as BVA-published party videos. Claims within
 * campaign videos are attributed to the publisher and are not presented as independently
 * verified government records without separate supporting citations.
 */
export const BVA_PUBLISHED_VIDEOS: BvaVideoRecord[] = [
  {
    id: 'bva-vid-01-water',
    order: 1,
    youtubeId: 'Kaa94H7_lB8',
    youtubeUrl: 'https://www.youtube.com/watch?v=Kaa94H7_lB8',
    channelHandle: '@bvaupdates',
    channelUrl: 'https://www.youtube.com/@bvaupdates',
    publisherName: 'Bahujan Vikas Aghadi',
    officialTitle: 'Bahujan Vikas Aaghadi | ६ लाखांपासून ४० कोटी लिटरपर्यंत — हाच विकास',
    localizedSubtitle: {
      mr: '६ लाखांपासून ४० कोटी लिटरपर्यंत — हाच विकास',
      en: 'From 6 Lakh to 40 Crore Litres — Regional Water Supply Journey',
      hi: '6 लाख से 40 करोड़ लीटर तक — क्षेत्रीय जलापूर्ति विकास'
    },
    categoryId: 'water-infrastructure',
    categoryLabel: {
      mr: 'पाणीपुरवठा व पायाभूत सुविधा',
      en: 'Water & Infrastructure',
      hi: 'जलापूर्ति व बुनियादी ढांचा'
    },
    duration: '0:47',
    aspectRatio: '16:9',
    thumbnailUrl: 'https://i.ytimg.com/vi/Kaa94H7_lB8/maxresdefault.jpg',
    fallbackThumbnailUrl: 'https://i.ytimg.com/vi/Kaa94H7_lB8/hqdefault.jpg',
    verificationStatus: 'verified-embeddable',
    summary: {
      mr: 'वसई–विरारच्या पाणीपुरवठा विस्तारावर बहुजन विकास आघाडीने प्रकाशित केलेली चित्रफीत.',
      en: 'BVA-published video highlighting regional drinking-water capacity expansion in Vasai–Virar.',
      hi: 'वसई–विरार में पेयजल क्षमता विस्तार पर बहुजन विकास आघाडी द्वारा प्रकाशित वीडियो।'
    }
  },
  {
    id: 'bva-vid-02-environment',
    order: 2,
    youtubeId: 'vwtethXd8G4',
    youtubeUrl: 'https://www.youtube.com/watch?v=vwtethXd8G4',
    channelHandle: '@bvaupdates',
    channelUrl: 'https://www.youtube.com/@bvaupdates',
    publisherName: 'Bahujan Vikas Aghadi',
    officialTitle: 'Bahujan Vikas Aaghadi | निसर्गाला जपणारा विकास — शहराला नवा श्वास',
    localizedSubtitle: {
      mr: 'निसर्गाला जपणारा विकास — शहराला नवा श्वास',
      en: 'Nature-Conscious Growth — Green Initiatives & Civic Parks',
      hi: 'प्रकृति को सहेजता विकास — शहर को नई सांस'
    },
    categoryId: 'environment',
    categoryLabel: {
      mr: 'पर्यावरण',
      en: 'Environment',
      hi: 'पर्यावरण'
    },
    duration: '0:36',
    aspectRatio: '16:9',
    thumbnailUrl: 'https://i.ytimg.com/vi/vwtethXd8G4/maxresdefault.jpg',
    fallbackThumbnailUrl: 'https://i.ytimg.com/vi/vwtethXd8G4/hqdefault.jpg',
    verificationStatus: 'verified-embeddable',
    summary: {
      mr: 'हरित पट्टे, नागरी उद्याने आणि पर्यावरणपूरक शहरी उपक्रमांवरील बविआ प्रकाशित चित्रफीत.',
      en: 'BVA-published video showcasing urban green spaces and environmental initiatives.',
      hi: 'हरित क्षेत्र, नागरिक उद्यानों एवं पर्यावरण पहल पर बविआ द्वारा प्रकाशित वीडियो।'
    }
  },
  {
    id: 'bva-vid-03-transport',
    order: 3,
    youtubeId: 'uYbZ3poCRJA',
    youtubeUrl: 'https://www.youtube.com/watch?v=uYbZ3poCRJA',
    channelHandle: '@bvaupdates',
    channelUrl: 'https://www.youtube.com/@bvaupdates',
    publisherName: 'Bahujan Vikas Aghadi',
    officialTitle: 'Bahujan Vikas Aaghadi | प्रवास जलद, जीवन सोपं',
    localizedSubtitle: {
      mr: 'प्रवास जलद, जीवन सोपं',
      en: 'Faster Commute, Easier Life — Regional Transport & Mobility',
      hi: 'तेज़ सफर, आसान जीवन — परिवहन और कनेक्टिविटी'
    },
    categoryId: 'transport-connectivity',
    categoryLabel: {
      mr: 'वाहतूक व जोडणी',
      en: 'Transport & Connectivity',
      hi: 'परिवहन व कनेक्टिविटी'
    },
    duration: '0:44',
    aspectRatio: '16:9',
    thumbnailUrl: 'https://i.ytimg.com/vi/uYbZ3poCRJA/hqdefault.jpg',
    fallbackThumbnailUrl: 'https://i.ytimg.com/vi/uYbZ3poCRJA/hqdefault.jpg',
    verificationStatus: 'verified-embeddable',
    summary: {
      mr: 'वसई–विरारमधील सार्वजनिक परिवहन, बस सेवा आणि प्रादेशिक प्रवास सुलभतेवरील बविआ चित्रफीत.',
      en: 'BVA-published video focusing on daily commuter mobility and transport connectivity.',
      hi: 'वसई–विरार में सुगम यातायात और परिवहन कनेक्टिविटी पर बविआ द्वारा प्रकाशित वीडियो।'
    }
  },
  {
    id: 'bva-vid-04-roads',
    order: 4,
    youtubeId: 'Oz4kY-rkZkk',
    youtubeUrl: 'https://www.youtube.com/watch?v=Oz4kY-rkZkk',
    channelHandle: '@bvaupdates',
    channelUrl: 'https://www.youtube.com/@bvaupdates',
    publisherName: 'Bahujan Vikas Aghadi',
    officialTitle: 'Bahujan Vikas Aaghadi | रस्ते, फ्लायओव्हर्स, काँक्रीट विकास—वसई–विरारचा मजबूत पाया.',
    localizedSubtitle: {
      mr: 'रस्ते, फ्लायओव्हर्स, काँक्रीट विकास—वसई–विरारचा मजबूत पाया.',
      en: 'Roads, Flyovers & Concrete Infrastructure — Vasai–Virar Foundation',
      hi: 'सड़कें, फ्लाईओवर और कंक्रीट विकास — वसई–विरार की मजबूत नींव'
    },
    categoryId: 'roads-infrastructure',
    categoryLabel: {
      mr: 'रस्ते व पायाभूत सुविधा',
      en: 'Roads & Infrastructure',
      hi: 'सड़कें व बुनियादी ढांचा'
    },
    duration: '0:51',
    aspectRatio: '16:9',
    thumbnailUrl: 'https://i.ytimg.com/vi/Oz4kY-rkZkk/maxresdefault.jpg',
    fallbackThumbnailUrl: 'https://i.ytimg.com/vi/Oz4kY-rkZkk/hqdefault.jpg',
    verificationStatus: 'verified-embeddable',
    summary: {
      mr: 'काँक्रीट रस्ते, उड्डाणपूल आणि पूर्व-पश्चिम जोडणीवरील बहुजन विकास आघाडीची चित्रफीत.',
      en: 'BVA-published video highlighting concrete roads, flyovers, and east–west urban links.',
      hi: 'कंक्रीट सड़कों, फ्लाईओवर एवं शहरी बुनियादी ढांचे पर बविआ द्वारा प्रकाशित वीडियो।'
    }
  },
  {
    id: 'bva-vid-05-sports',
    order: 5,
    youtubeId: 'Wx0lseyWZVs',
    youtubeUrl: 'https://www.youtube.com/watch?v=Wx0lseyWZVs',
    channelHandle: '@bvaupdates',
    channelUrl: 'https://www.youtube.com/@bvaupdates',
    publisherName: 'Bahujan Vikas Aghadi',
    officialTitle: 'Bahujan Vikas Aaghadi | तरुणाईला व्यासपीठ — भविष्याला दिशा...कला–क्रीडा स्पर्धा',
    localizedSubtitle: {
      mr: 'तरुणाईला व्यासपीठ — भविष्याला दिशा...कला–क्रीडा स्पर्धा',
      en: 'A Stage for Youth — Direction for the Future · Kala–Krida Competitions',
      hi: 'युवाओं को मंच — भविष्य को दिशा... कला–क्रीडा स्पर्धा'
    },
    categoryId: 'sports-culture',
    categoryLabel: {
      mr: 'क्रीडा व संस्कृती',
      en: 'Sports & Culture',
      hi: 'खेल व संस्कृति'
    },
    duration: '0:37',
    aspectRatio: '16:9',
    thumbnailUrl: 'https://i.ytimg.com/vi/Wx0lseyWZVs/maxresdefault.jpg',
    fallbackThumbnailUrl: 'https://i.ytimg.com/vi/Wx0lseyWZVs/hqdefault.jpg',
    verificationStatus: 'verified-embeddable',
    summary: {
      mr: 'वसई–विरारच्या तरुणाईसाठी कला-क्रीडा महोत्सव व स्पर्धात्मक व्यासपीठावरील बविआ चित्रफीत.',
      en: 'BVA-published video featuring the youth arts and sports platform of Kala–Krida.',
      hi: 'वसई–विरार के युवाओं के लिए कला–क्रीडा प्रतियोगिताओं पर बविआ द्वारा प्रकाशित वीडियो।'
    }
  },
  {
    id: 'bva-vid-06-healthcare',
    order: 6,
    youtubeId: '7xziP5DhVSI',
    youtubeUrl: 'https://www.youtube.com/watch?v=7xziP5DhVSI',
    channelHandle: '@bvaupdates',
    channelUrl: 'https://www.youtube.com/@bvaupdates',
    publisherName: 'Bahujan Vikas Aghadi',
    officialTitle: 'Bahujan Vikas Aaghadi | आरोग्याची काळजी — विकासाची खरी ओळख!',
    localizedSubtitle: {
      mr: 'आरोग्याची काळजी — विकासाची खरी ओळख!',
      en: 'Healthcare Access — The True Mark of Civic Development',
      hi: 'स्वास्थ्य की देखभाल — विकास की असली पहचान!'
    },
    categoryId: 'healthcare',
    categoryLabel: {
      mr: 'आरोग्य सेवा',
      en: 'Healthcare',
      hi: 'स्वास्थ्य सेवा'
    },
    duration: '0:43',
    aspectRatio: '16:9',
    thumbnailUrl: 'https://i.ytimg.com/vi/7xziP5DhVSI/maxresdefault.jpg',
    fallbackThumbnailUrl: 'https://i.ytimg.com/vi/7xziP5DhVSI/hqdefault.jpg',
    verificationStatus: 'verified-embeddable',
    summary: {
      mr: 'प्रादेशिक आरोग्य सुविधा व नागरिक वैद्यकीय सेवांवरील बहुजन विकास आघाडीची चित्रफीत.',
      en: 'BVA-published video presenting local healthcare initiatives and public medical access.',
      hi: 'क्षेत्रीय स्वास्थ्य सेवाओं एवं नागरिक चिकित्सा पहल पर बविआ द्वारा प्रकाशित वीडियो।'
    }
  }
];
