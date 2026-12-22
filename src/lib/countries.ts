// Pseudo and grouping regions that Intl knows but nobody ships to.
const NOT_COUNTRIES = new Set(['EU', 'EZ', 'UN', 'QO', 'XA', 'XB', 'ZZ']);

function countryOptions(): { code: string; name: string }[] {
  const names = new Intl.DisplayNames(['en'], {
    type: 'region',
    fallback: 'none',
  });
  const options: { code: string; name: string }[] = [];
  for (let a = 65; a <= 90; a++) {
    for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      const name = names.of(code);
      if (name && !NOT_COUNTRIES.has(code)) options.push({ code, name });
    }
  }
  return options.sort((x, y) => x.name.localeCompare(y.name));
}

export const COUNTRIES = countryOptions();

/** The country of the browser's language, or the United States. */
export function defaultCountry(): string {
  try {
    const region = new Intl.Locale(navigator.language).maximize().region;
    if (region && COUNTRIES.some((c) => c.code === region)) return region;
  } catch {
    // Unknown locale, use the default below.
  }
  return 'US';
}
