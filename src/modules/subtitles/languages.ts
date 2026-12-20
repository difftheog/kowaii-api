const ISO639_2_TO_1: Record<string, string> = {
  ara: 'ar',
  ben: 'bn',
  bul: 'bg',
  cat: 'ca',
  ces: 'cs',
  chi: 'zh',
  cmn: 'zh',
  cze: 'cs',
  dan: 'da',
  deu: 'de',
  dut: 'nl',
  ell: 'el',
  eng: 'en',
  est: 'et',
  eus: 'eu',
  fil: 'tl',
  fin: 'fi',
  fra: 'fr',
  fre: 'fr',
  ger: 'de',
  glg: 'gl',
  gre: 'el',
  heb: 'he',
  hin: 'hi',
  hrv: 'hr',
  hun: 'hu',
  ind: 'id',
  ita: 'it',
  jpn: 'ja',
  kor: 'ko',
  lav: 'lv',
  lit: 'lt',
  may: 'ms',
  msa: 'ms',
  nld: 'nl',
  nor: 'no',
  pol: 'pl',
  por: 'pt',
  ron: 'ro',
  rum: 'ro',
  rus: 'ru',
  slk: 'sk',
  slo: 'sk',
  slv: 'sl',
  spa: 'es',
  srp: 'sr',
  swe: 'sv',
  tam: 'ta',
  tel: 'te',
  tgl: 'tl',
  tha: 'th',
  tur: 'tr',
  ukr: 'uk',
  urd: 'ur',
  vie: 'vi',
  yue: 'zh',
  zho: 'zh',
};

const displayNames: Intl.DisplayNames | null = (() => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' });
  } catch {
    return null;
  }
})();

/**
 * Normalize container language tags (ISO 639-1, ISO 639-2/B, ISO 639-2/T,
 * BCP-47 such as en-US or pt-BR) to a short browser-friendly code.
 */
export function normalizeLanguageCode(raw: string | null | undefined, fallback = 'und'): string {
  if (!raw) return fallback;
  const cleaned = raw.trim().toLowerCase().replace(/_/g, '-');
  if (!cleaned) return fallback;
  const primary = cleaned.split('-')[0] ?? '';
  if (['und', 'unknown', 'unk', 'mul', 'zxx', 'none'].includes(primary)) return fallback;
  if (/^[a-z]{2}$/.test(primary)) return primary;
  const mapped = ISO639_2_TO_1[primary];
  if (mapped) return mapped;
  if (/^[a-z]{3}$/.test(primary)) return primary;
  return fallback;
}

export function languageDisplayName(code: string, fallback: string): string {
  if (code === 'und') return fallback;
  try {
    const name = displayNames?.of(code);
    if (name && name.toLowerCase() !== code.toLowerCase()) return name;
  } catch {
    // Fall through to the provided fallback.
  }
  return fallback;
}

export function sanitizeLabel(raw: string | null | undefined, fallback: string): string {
  const cleaned = (raw ?? '')
    .replace(/[\u0000-\u001f\u007f"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  return cleaned.length > 48 ? cleaned.slice(0, 48).trim() : cleaned;
}

export function makeUniqueLabel(label: string, used: Set<string>): string {
  if (!used.has(label)) {
    used.add(label);
    return label;
  }
  for (let index = 2; index < 100; index += 1) {
    const candidate = `${label} (${index})`;
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
  const fallback = `${label} (${used.size + 1})`;
  used.add(fallback);
  return fallback;
}
