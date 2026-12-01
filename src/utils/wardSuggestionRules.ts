import type { CardLanguage } from './membershipRules.ts';

export interface MunicipalJurisdictionOption {
  jurisdictionId: string;
  nameEn: string;
  nameMr: string;
  nameHi: string;
  district: string;
  state: string;
  activeBoundaryVersion: string;
  sourceDocument: string;
  verificationStatus: string;
}

export interface TownStationOption {
  townId: string;
  jurisdictionId: string;
  nameEn: string;
  nameMr: string;
  nameHi: string;
  cardDisplayLabel: string;
  sortOrder: number;
}

export interface LocalityOption {
  localityId: string;
  jurisdictionId: string;
  townId: string;
  nameEn: string;
  nameMr: string;
  nameHi: string;
  pinCodes: string[];
  aliases: string[];
  verificationStatus: string;
}

export interface WardLocalityRelationRecord {
  wardId: string;
  localityId: string;
  boundaryVersion: string;
  matchType: 'primary' | 'neighboring';
  noteEn: string;
}

export interface WardReferenceOption {
  wardId: string;
  jurisdiction: string;
  wardNumber: number;
  wardNameEn: string;
  wardNameMr: string;
  wardNameHi: string;
  assemblyConstituency: string;
  boundaryVersion: string;
  effectiveDate: string;
  sourceDocument: string;
  verificationStatus: string;
}

export interface LocationReferenceBundle {
  jurisdictions: MunicipalJurisdictionOption[];
  towns: TownStationOption[];
  localities: LocalityOption[];
  wardLocalityRelations: WardLocalityRelationRecord[];
  wards: WardReferenceOption[];
}

export interface WardSuggestionCandidate {
  wardId: string;
  wardNumber: number;
  jurisdiction: string;
  wardNameEn: string;
  wardNameMr: string;
  wardNameHi: string;
  boundaryVersion: string;
  matchType: 'primary' | 'neighboring' | 'address_match' | 'pin_match';
  confidence: 'strong' | 'possible';
  score: number;
  explanationEn: string;
  explanationMr: string;
  explanationHi: string;
}

export interface WardSuggestionResponse {
  suggestions: WardSuggestionCandidate[];
  status: 'unambiguous' | 'multiple_candidates' | 'no_direct_match';
  advisoryEn: string;
  advisoryMr: string;
  advisoryHi: string;
}

export function normalizeLocationSearchText(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[.,/\\()[\]\-_·]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Filters localities strictly within the selected Jurisdiction and Station/Town
 * and matches against English, Marathi, Hindi names, aliases, and PIN codes.
 */
export function filterContextualLocalities(params: {
  localities: LocalityOption[];
  jurisdictionId?: string;
  townId?: string;
  query?: string;
}): LocalityOption[] {
  const { localities, jurisdictionId, townId, query } = params;
  const q = normalizeLocationSearchText(query || '');

  return localities.filter((loc) => {
    if (jurisdictionId && loc.jurisdictionId !== jurisdictionId) return false;
    if (townId && loc.townId !== townId) return false;
    if (!q) return true;

    const haystacks = [
      loc.nameEn,
      loc.nameMr,
      loc.nameHi,
      ...loc.aliases,
      ...loc.pinCodes
    ].map(normalizeLocationSearchText);

    return haystacks.some((h) => h.includes(q));
  });
}

/**
 * Honest, deterministic, address-and-locality-assisted Municipal Ward suggestion engine.
 * Never fabricates or silently assigns a ward: returns ranked verified ward candidates
 * with explicit multi-ward boundary notices whenever more than one ward could apply.
 */
export function computeWardSuggestions(
  bundle: LocationReferenceBundle,
  input: {
    jurisdictionId?: string;
    townId?: string;
    localityId?: string | null;
    localityText?: string;
    addressText?: string;
    pinCode?: string;
  }
): WardSuggestionResponse {
  const jurisdictionId = (input.jurisdictionId || 'VVCMC').trim();
  const townId = (input.townId || '').trim();
  const localityId = (input.localityId || '').trim();
  const localityQuery = normalizeLocationSearchText(input.localityText || '');
  const addressQuery = normalizeLocationSearchText(input.addressText || '');
  const pinCode = (input.pinCode || '').replace(/\D+/g, '').slice(0, 6);

  const wardById = new Map<string, WardReferenceOption>();
  for (const w of bundle.wards) {
    if (!jurisdictionId || w.jurisdiction === jurisdictionId) {
      wardById.set(w.wardId, w);
    }
  }

  const localityById = new Map<string, LocalityOption>();
  for (const loc of bundle.localities) {
    localityById.set(loc.localityId, loc);
  }

  const scoreMap = new Map<
    string,
    {
      score: number;
      matchType: WardSuggestionCandidate['matchType'];
      matchedLocalityNameEn: string;
      matchedByPin: boolean;
      matchedByAddress: boolean;
    }
  >();

  const bump = (
    wardId: string,
    points: number,
    matchType: WardSuggestionCandidate['matchType'],
    matchedLocalityNameEn: string,
    flags?: { pin?: boolean; addr?: boolean }
  ) => {
    if (!wardById.has(wardId)) return;
    const prev = scoreMap.get(wardId);
    if (!prev) {
      scoreMap.set(wardId, {
        score: points,
        matchType,
        matchedLocalityNameEn,
        matchedByPin: Boolean(flags?.pin),
        matchedByAddress: Boolean(flags?.addr)
      });
      return;
    }
    const rankOrder: Record<WardSuggestionCandidate['matchType'], number> = {
      primary: 4,
      address_match: 3,
      neighboring: 2,
      pin_match: 1
    };
    scoreMap.set(wardId, {
      score: prev.score + points,
      matchType: rankOrder[matchType] > rankOrder[prev.matchType] ? matchType : prev.matchType,
      matchedLocalityNameEn: prev.matchedLocalityNameEn || matchedLocalityNameEn,
      matchedByPin: prev.matchedByPin || Boolean(flags?.pin),
      matchedByAddress: prev.matchedByAddress || Boolean(flags?.addr)
    });
  };

  // 1. Exact selected locality relation lookup (highest precision)
  if (localityId) {
    const loc = localityById.get(localityId);
    const relations = bundle.wardLocalityRelations.filter((r) => r.localityId === localityId);
    for (const rel of relations) {
      if (rel.matchType === 'primary') {
        bump(rel.wardId, 160, 'primary', loc?.nameEn || '');
      } else {
        bump(rel.wardId, 58, 'neighboring', loc?.nameEn || '');
      }
    }
  }

  // 2. Typed locality or residential address token matching against verified localities & aliases
  const BROAD_ZONE_TOKENS = new Set([
    'virar',
    'virar west',
    'virar east',
    'nalasopara',
    'nalasopara west',
    'nalasopara east',
    'vasai',
    'vasai west',
    'vasai east',
    'naigaon',
    'naigaon west',
    'naigaon east'
  ]);
  const combinedSearch = [localityQuery, addressQuery].filter(Boolean).join(' ');
  if (combinedSearch) {
    const scopedLocalities = bundle.localities.filter(
      (loc) =>
        (!jurisdictionId || loc.jurisdictionId === jurisdictionId) &&
        (!townId || loc.townId === townId)
    );
    const seenAddressWards = new Set<string>();

    for (const loc of scopedLocalities) {
      const terms = [loc.nameEn, loc.nameMr, loc.nameHi, ...loc.aliases]
        .map(normalizeLocationSearchText)
        .filter((t) => t.length >= 3 && (!localityId || !BROAD_ZONE_TOKENS.has(t)));

      const exactLocalityHit =
        localityQuery.length >= 3 &&
        terms.some((t) => t === localityQuery || (localityQuery.includes(t) && t.length >= 4));
      const addressHit =
        addressQuery.length >= 4 &&
        terms.some((t) => addressQuery.includes(t) && t.length >= 4);

      if (exactLocalityHit || addressHit) {
        const relations = bundle.wardLocalityRelations.filter(
          (r) => r.localityId === loc.localityId
        );
        for (const rel of relations) {
          const hitKey = `${rel.wardId}:${exactLocalityHit ? 'loc' : 'addr'}`;
          if (seenAddressWards.has(hitKey)) continue;
          seenAddressWards.add(hitKey);

          if (rel.matchType === 'primary') {
            bump(
              rel.wardId,
              exactLocalityHit ? (loc.localityId === localityId ? 20 : 95) : 48,
              exactLocalityHit ? 'primary' : 'address_match',
              loc.nameEn,
              { addr: addressHit }
            );
          } else {
            bump(rel.wardId, 26, 'neighboring', loc.nameEn, { addr: addressHit });
          }
        }
      }
    }
  }

  // 3. PIN code corroboration (useful hint, never overrides an explicit primary locality)
  if (/^[1-9]\d{5}$/.test(pinCode)) {
    const pinLocalities = bundle.localities.filter(
      (loc) =>
        (!jurisdictionId || loc.jurisdictionId === jurisdictionId) &&
        (!townId || loc.townId === townId) &&
        loc.pinCodes.includes(pinCode)
    );
    const seenPinWards = new Set<string>();
    for (const loc of pinLocalities) {
      const primaryRels = bundle.wardLocalityRelations.filter(
        (r) => r.localityId === loc.localityId && r.matchType === 'primary'
      );
      for (const rel of primaryRels) {
        if (seenPinWards.has(rel.wardId)) continue;
        seenPinWards.add(rel.wardId);
        bump(rel.wardId, 18, 'pin_match', loc.nameEn, { pin: true });
      }
    }
  }

  const ranked: WardSuggestionCandidate[] = Array.from(scoreMap.entries())
    .map(([wardId, info]) => {
      const w = wardById.get(wardId)!;
      const isStrong = info.matchType === 'primary' && info.score >= 80;
      const locLabel = info.matchedLocalityNameEn || w.wardNameEn;

      let explanationEn = `Mapped to ${locLabel} under ${w.boundaryVersion}. Please verify before confirming.`;
      let explanationMr = `${locLabel} या परिसराच्या नोंदीनुसार हा प्रभाग सुचवला आहे. कृपया खात्री करून निवडा.`;
      let explanationHi = `${locLabel} क्षेत्र के मानचित्रण के अनुसार यह वार्ड सुझाया गया है। कृपया पुष्टि कर चुनें।`;

      if (info.matchType === 'neighboring') {
        explanationEn = `Neighboring ward near ${locLabel} — nearby streets or buildings may fall across this boundary.`;
        explanationMr = `${locLabel} लगतचा प्रभाग — काही रस्ते किंवा इमारती या प्रभाग सीमेत येऊ शकतात.`;
        explanationHi = `${locLabel} के निकटवर्ती वार्ड — पास की सड़कें या इमारतें इस सीमा में आ सकती हैं।`;
      } else if (info.matchType === 'address_match') {
        explanationEn = `Matches locality reference "${locLabel}" detected in your address text.`;
        explanationMr = `आपल्या पत्त्यातील "${locLabel}" या संदर्भाशी जुळणारा प्रभाग.`;
        explanationHi = `आपके पते में मिले "${locLabel}" संदर्भ से मेल खाने वाला वार्ड।`;
      } else if (info.matchType === 'pin_match') {
        explanationEn = `Shares PIN code ${pinCode} within ${w.jurisdiction}. Multiple wards share this PIN — confirm your exact ward.`;
        explanationMr = `पिन कोड ${pinCode} मधील प्रभाग. या पिन कोडमध्ये अनेक प्रभाग असल्याने कृपया आपला अचूक प्रभाग निवडा.`;
        explanationHi = `पिन कोड ${pinCode} के अंतर्गत वार्ड। इस पिन में अनेक वार्ड हैं — कृपया अपना सटीक वार्ड चुनें।`;
      }

      const confidence: WardSuggestionCandidate['confidence'] = isStrong ? 'strong' : 'possible';
      return {
        wardId: w.wardId,
        wardNumber: w.wardNumber,
        jurisdiction: w.jurisdiction,
        wardNameEn: w.wardNameEn,
        wardNameMr: w.wardNameMr,
        wardNameHi: w.wardNameHi,
        boundaryVersion: w.boundaryVersion,
        matchType: info.matchType,
        confidence,
        score: info.score,
        explanationEn,
        explanationMr,
        explanationHi
      };
    })
    .sort((a, b) => b.score - a.score || a.wardNumber - b.wardNumber)
    .slice(0, 4);

  if (ranked.length === 0) {
    return {
      suggestions: [],
      status: 'no_direct_match',
      advisoryEn:
        'We could not automatically map this address to a single ward. Please select your exact Municipal Ward from the official VVCMC ward list below.',
      advisoryMr:
        'या पत्त्यावरून एकच प्रभाग आपोआप निश्चित करता आला नाही. कृपया खालील अधिकृत प्रभाग यादीतून तुमचा अचूक प्रभाग निवडा.',
      advisoryHi:
        'इस पते से कोई एक वार्ड स्वतः निर्धारित नहीं हो सका। कृपया नीचे दी गई आधिकारिक वार्ड सूची से अपना सटीक वार्ड चुनें।'
    };
  }

  const strongCount = ranked.filter((r) => r.matchType === 'primary' && r.score >= 80).length;
  const hasMultipleStrongOrClose =
    strongCount > 1 ||
    (ranked.length > 1 && ranked[1].score >= 50) ||
    ranked[0].matchType === 'pin_match';

  if (!hasMultipleStrongOrClose && ranked[0].confidence === 'strong') {
    return {
      suggestions: ranked,
      status: 'unambiguous',
      advisoryEn:
        'Suggested based on your selected locality. Nearby boundary lanes may belong to an adjacent ward — please confirm before submitting.',
      advisoryMr:
        'तुमच्या निवडलेल्या परिसरावरून सुचवलेला प्रभाग. सीमेवरील गल्ल्या शेजारील प्रभागात असू शकतात — कृपया खात्री करून निश्चित करा.',
      advisoryHi:
        'आपके चुने गए क्षेत्र के आधार पर सुझाया गया वार्ड। सीमा के पास की गलियां पड़ोसी वार्ड में हो सकती हैं — कृपया पुष्टि करें।'
    };
  }

  return {
    suggestions: ranked,
    status: 'multiple_candidates',
    advisoryEn:
      'Multiple verified wards cover or border this area. Please review the candidates and confirm your exact Municipal Ward.',
    advisoryMr:
      'या परिसरात किंवा सीमेवर एकापेक्षा अधिक प्रभाग येतात. कृपया सुचवलेले प्रभाग तपासून आपला अचूक प्रभाग निश्चित करा.',
    advisoryHi:
      'इस क्षेत्र या इसकी सीमा पर एक से अधिक वार्ड आते हैं। कृपया विकल्प जांचकर अपना सटीक वार्ड चुनें।'
  };
}

export function getLocalizedTownName(town: TownStationOption, lang: CardLanguage): string {
  return lang === 'mr' ? town.nameMr : lang === 'hi' ? town.nameHi : town.nameEn;
}

export function getLocalizedLocalityName(loc: LocalityOption, lang: CardLanguage): string {
  return lang === 'mr' ? loc.nameMr : lang === 'hi' ? loc.nameHi : loc.nameEn;
}

export function getLocalizedWardName(
  ward: Pick<WardReferenceOption, 'wardNameEn' | 'wardNameMr' | 'wardNameHi'>,
  lang: CardLanguage
): string {
  return lang === 'mr' ? ward.wardNameMr : lang === 'hi' ? ward.wardNameHi : ward.wardNameEn;
}
