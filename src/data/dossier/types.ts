export type Lang = 'mr' | 'en' | 'hi';

export interface LocalizedText {
  mr: string;
  en: string;
  hi: string;
}

export type ContentStatus =
  | 'verified'
  | 'attributed'
  | 'disputed'
  | 'unverified'
  | 'draft';

export type ProjectStatus =
  | 'announced'
  | 'proposed'
  | 'approved'
  | 'under-construction'
  | 'completed'
  | 'unknown';

export type RouteId =
  | 'home'
  | 'about'
  | 'leadership'
  | 'organisation'
  | 'jansampark-karyalay'
  | 'work'
  | 'development'
  | 'vision'
  | 'elections'
  | 'news'
  | 'media'
  | 'publications'
  | 'explore'
  | 'contact'
  | 'ops'
  | 'event';

export type OfficeVerificationStatus =
  | 'officially_verified'
  | 'publicly_listed'
  | 'verification_required';

export type OfficeZone =
  | 'Virar West'
  | 'Virar East'
  | 'Nalasopara West'
  | 'Nalasopara East'
  | 'Vasai West'
  | 'Vasai East'
  | 'Naigaon'
  | 'Boisar & Palghar';

export interface JansamparkOfficeRecord {
  id: string;
  isHeadOffice?: boolean;
  name: LocalizedText;
  officeType: LocalizedText;
  zone: OfficeZone;
  zoneLabel: LocalizedText;
  locality: LocalizedText;
  address: LocalizedText;
  alternateOfficialAddress?: LocalizedText;
  pinCode: string;
  constituency: '131-Boisar' | '132-Nalasopara' | '133-Vasai' | 'Palghar District';
  verificationStatus: OfficeVerificationStatus;
  coordinatePrecision: 'verified-landmark' | 'locality-geocoded';
  lat: number;
  lng: number;
  directionsUrl: string;
  publishedPhone?: string;
  phoneNote: LocalizedText;
  hoursNote: LocalizedText;
  sourceLabel: LocalizedText;
  sourceUrl?: string;
  verificationNote: LocalizedText;
}

export interface SourceRecord {
  id: string;
  title: string;
  publisher: string;
  url: string;
  publicationDate?: string;
  accessedDate: string;
  category:
    | 'party-account'
    | 'leader-biography'
    | 'election-record'
    | 'government-infrastructure'
    | 'municipal-record'
    | 'press-report'
    | 'legislative-tracker';
  label: LocalizedText;
}

export interface TimelineMilestone {
  id: string;
  year: string;
  exactDate?: string;
  era: 'pre-registration' | 'formation' | 'municipal' | 'assembly' | 'recent';
  title: LocalizedText;
  summary: LocalizedText;
  detail: LocalizedText;
  reconciliationNote?: LocalizedText;
  contentStatus: ContentStatus;
  imageSrc?: string;
  imageCaption: LocalizedText;
  isConceptual?: boolean;
  sourceIds: string[];
  relatedRoute?: RouteId;
}

export interface LeaderDossier {
  id: 'hitendra-thakur' | 'kshitij-thakur' | 'rajesh-patil';
  name: LocalizedText;
  designation: LocalizedText;
  constituency: LocalizedText;
  heroSide?: 'left' | 'right';
  portraitSrc: string;
  dossierVideoSrc?: string;
  dossierVideoTitle?: LocalizedText;
  summary: LocalizedText;
  biographyParagraphs: LocalizedText[];
  focusAreas: LocalizedText[];
  verifiedMetrics: {
    label: LocalizedText;
    value: LocalizedText;
    qualification: LocalizedText;
  }[];
  attributionNote: LocalizedText;
  sourceIds: string[];
}

export interface WorkCategoryDossier {
  id:
    | 'education'
    | 'sports'
    | 'culture'
    | 'social-welfare'
    | 'employment';
  title: LocalizedText;
  subtitle: LocalizedText;
  intro: LocalizedText;
  attributionNotice: LocalizedText;
  imageSrc?: string;
  imageCaption: LocalizedText;
  isConceptual?: boolean;
  highlights: {
    id: string;
    title: LocalizedText;
    organizer: LocalizedText;
    period: LocalizedText;
    location: LocalizedText;
    description: LocalizedText;
    contentStatus: ContentStatus;
    sourceIds: string[];
  }[];
  separateMunicipalBox?: {
    title: LocalizedText;
    authority: LocalizedText;
    summary: LocalizedText;
    imageSrc?: string;
    imageCaption?: LocalizedText;
    isConceptual?: boolean;
    metrics: { label: LocalizedText; value: string }[];
    sourceIds: string[];
  };
  sourceIds: string[];
}

export interface DevelopmentProjectRecord {
  id: string;
  slug: string;
  sector:
    | 'water'
    | 'roads'
    | 'healthcare'
    | 'amenities'
    | 'utilities'
    | 'municipal'
    | 'drainage';
  sectorLabel: LocalizedText;
  title: LocalizedText;
  shortSummary: LocalizedText;
  location: LocalizedText;
  historicalBackground: LocalizedText;
  implementingAuthority: LocalizedText;
  fundingAuthority: LocalizedText;
  politicalAssociation: LocalizedText;
  period: string;
  projectStatus: ProjectStatus;
  contentStatus: ContentStatus;
  keyFacts: { label: LocalizedText; value: LocalizedText }[];
  cautionNote: LocalizedText;
  imageSrc?: string;
  imageCaption: LocalizedText;
  isConceptual?: boolean;
  has3DViewer?: boolean;
  newsLinks?: {
    outlet: string;
    headline: LocalizedText;
    url: string;
    publishedDate?: string;
  }[];
  sourceIds: string[];
}

export interface FutureProposalItem {
  id: string;
  pillar:
    | 'water'
    | 'roads'
    | 'healthcare'
    | 'drainage'
    | 'education'
    | 'sports'
    | 'environment'
    | 'urban'
    | 'transport';
  pillarLabel: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  authority: LocalizedText;
  budgetContext?: LocalizedText;
  status: ProjectStatus;
  imageSrc?: string;
  imageCaption?: LocalizedText;
  isConceptual?: boolean;
  sourceIds: string[];
}

export interface ElectionRecordItem {
  id: string;
  year: number;
  dateLabel: string;
  type: 'assembly' | 'municipal' | 'registration' | 'lok-sabha';
  constituencyOrBody: LocalizedText;
  summary: LocalizedText;
  seatsWon?: number;
  totalSeats?: number;
  candidatesNote: LocalizedText;
  reconciliationNote?: LocalizedText;
  outcome: 'majority' | 'mandate' | 'setback' | 'milestone';
  contentStatus: ContentStatus;
  sourceIds: string[];
}

export interface NewsArticleRecord {
  id: string;
  title: LocalizedText;
  publisher: string;
  url: string;
  publicationDate: string;
  year: number;
  category:
    | 'elections'
    | 'development'
    | 'civic-accountability'
    | 'employment-history'
    | 'party-history'
    | 'culture-sports';
  sourceType: 'press-report' | 'official-record' | 'party-account';
  summary: LocalizedText;
  relatedLeaderId?: string;
  relatedProjectId?: string;
  imageSrc?: string;
  imageAttribution: LocalizedText;
}

export interface MediaItemRecord {
  id: string;
  type: 'photo' | 'video-reference';
  title: LocalizedText;
  caption: LocalizedText;
  year: string;
  person: string;
  event: LocalizedText;
  location: LocalizedText;
  category: 'leadership' | 'community' | 'infrastructure' | 'culture' | 'archive';
  src?: string;
  externalVideoUrl?: string;
  credit: LocalizedText;
}

export interface PublicationRecord {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  date: string;
  issuingOrg: string;
  language: string;
  fileType: 'PDF' | 'Official Portal' | 'Legislative Record' | 'Press Archive';
  url: string;
  sourceId: string;
}

export interface LocalityRecord {
  id: string;
  name: LocalizedText;
  zone: 'Vasai' | 'Virar' | 'Nalasopara' | 'Palghar' | 'Coastal';
  constituency: '132-Nalasopara' | '133-Vasai' | 'Palghar Corridor';
  lat: number;
  lng: number;
  summary: LocalizedText;
  landmarks: LocalizedText[];
  heritageNote: LocalizedText;
  imageSrc?: string;
  mapsUrl: string;
}

export function t(text: LocalizedText, lang: Lang): string {
  return text[lang] || text.en || text.mr;
}
