import { Lang, LocalizedText } from '../data/dossier/types';

export interface HeroLeaderCopy {
  eyebrow: LocalizedText;
  displayFirst: string;
  displayLast: string;
  familiarName: LocalizedText;
  credential: LocalizedText;
  description: LocalizedText;
}

export interface HeroCopyBundle {
  regionEyebrow: LocalizedText;
  kshitij: HeroLeaderCopy;
  hitendra: HeroLeaderCopy;
  caption: LocalizedText;
  ctaDiscover: LocalizedText;
  ctaJourney: LocalizedText;
}

export const HERO_COPY: HeroCopyBundle = {
  regionEyebrow: {
    en: 'VASAI · VIRAR · NALASOPARA · PALGHAR',
    mr: 'वसई · विरार · नालासोपारा · पालघर',
    hi: 'वसई · विरार · नालासोपारा · पालघर'
  },
  kshitij: {
    eyebrow: {
      en: 'NEXT-GENERATION LEADERSHIP',
      mr: 'नव्या पिढीचे नेतृत्व',
      hi: 'नई पीढ़ी का नेतृत्व'
    },
    displayFirst: 'KSHITIJ',
    displayLast: 'THAKUR',
    familiarName: {
      en: 'Kshitij Thakur (Dada)',
      mr: 'क्षितिज ठाकूर (दादा)',
      hi: 'क्षितिज ठाकूर (दादा)'
    },
    credential: {
      en: 'Former 3-Term MLA · Nalasopara',
      mr: 'माजी ३ वेळा आमदार · नालासोपारा',
      hi: 'पूर्व 3-बार विधायक · नालासोपारा'
    },
    description: {
      en: 'A new-generation voice in public life, focused on civic representation, youth opportunity and the future of Vasai–Virar.',
      mr: 'नागरी प्रतिनिधित्व, युवा संधी आणि वसई–विरारच्या उज्ज्वल भविष्यावर लक्ष केंद्रित करणारा सार्वजनिक जीवनातील नव्या पिढीचा आवाज.',
      hi: 'नागरिक प्रतिनिधित्व, युवाओं के अवसर और वसई–विरार के भविष्य पर केंद्रित सार्वजनिक जीवन की नई पीढ़ी की आवाज़।'
    }
  },
  hitendra: {
    eyebrow: {
      en: 'REGIONAL LEADERSHIP',
      mr: 'प्रादेशिक नेतृत्व',
      hi: 'क्षेत्रीय नेतृत्व'
    },
    displayFirst: 'HITENDRA',
    displayLast: 'THAKUR',
    familiarName: {
      en: 'Hitendra Thakur (Appa)',
      mr: 'हितेंद्र ठाकूर (अप्पा)',
      hi: 'हितेंद्र ठाकूर (अप्पा)'
    },
    credential: {
      en: 'Senior BVA Leader · Former MLA, Vasai',
      mr: 'वरिष्ठ बविआ नेते · माजी आमदार, वसई',
      hi: 'वरिष्ठ बविआ नेता · पूर्व विधायक, वसई'
    },
    description: {
      en: 'A longstanding presence in regional public life, associated with representation, education and civic development across Vasai–Virar.',
      mr: 'वसई–विरारमधील लोकप्रतिनिधित्व, शिक्षण आणि नागरी विकासाशी निगडित प्रादेशिक सार्वजनिक जीवनातील ज्येष्ठ व अनुभवी नेतृत्व.',
      hi: 'वसई–विरार में जनप्रतिनिधित्व, शिक्षा और नागरिक विकास से जुड़ा क्षेत्रीय सार्वजनिक जीवन का अनुभवी और वरिष्ठ नेतृत्व।'
    }
  },
  caption: {
    en: 'Two Generations of Public Life · One Vasai–Virar Story',
    mr: 'सार्वजनिक जीवनाच्या दोन पिढ्या · वसई–विरारची एकच गाथा',
    hi: 'सार्वजनिक जीवन की दो पीढ़ियाँ · वसई–विरार की एक कहानी'
  },
  ctaDiscover: {
    en: 'Discover Vasai–Virar',
    mr: 'वसई–विरार जाणून घ्या',
    hi: 'वसई–विरार जानें'
  },
  ctaJourney: {
    en: 'Explore Our Journey',
    mr: 'आमचा प्रवास पहा',
    hi: 'हमारी यात्रा जानें'
  }
};

export interface HeroEntrancePhase {
  delay: number;
  duration: number;
}

/**
 * Coordinated 1.1–1.4s staggered entrance choreography:
 * 0.0–0.2s: ivory background -> 0.15–0.45s: eyebrows & accent lines -> 0.25–0.85s: central photo
 * -> 0.40–0.98s: masked display headings -> 0.55–1.10s: credentials & copy -> 0.80–1.34s: CTAs
 */
export const HERO_ENTRANCE_TIMELINE = {
  background: { delay: 0, duration: 0.2 },
  eyebrow: { delay: 0.15, duration: 0.3 },
  accentLine: { delay: 0.2, duration: 0.32 },
  portrait: { delay: 0.25, duration: 0.6 },
  heading: { delay: 0.4, duration: 0.56 },
  familiarName: { delay: 0.55, duration: 0.44 },
  credential: { delay: 0.64, duration: 0.44 },
  description: { delay: 0.72, duration: 0.44 },
  caption: { delay: 0.7, duration: 0.46 },
  cta: { delay: 0.82, duration: 0.52 }
} as const satisfies Record<string, HeroEntrancePhase>;

export function getHeroEntranceTotalSeconds(): number {
  return Math.max(
    ...Object.values(HERO_ENTRANCE_TIMELINE).map((phase) => Number((phase.delay + phase.duration).toFixed(2)))
  );
}

export function getLocalizedHeroText(text: LocalizedText, lang: Lang): string {
  return text[lang] || text.en;
}
