const displayNamesCache = new Map();

const normalizeLocale = (locale) => {
  if (!locale || typeof locale !== "string") return "en";
  return locale.trim() || "en";
};

const normalizeCountryCode = (code) => {
  const normalized = String(code || "")
    .trim()
    .toUpperCase();
  if (!normalized) return "";
  if (normalized === "UK") return "GB";
  return /^[A-Z]{2}$/.test(normalized) ? normalized : "";
};

export const getRegionDisplayNames = (locale = "en") => {
  const resolved = normalizeLocale(locale);
  if (displayNamesCache.has(resolved)) {
    return displayNamesCache.get(resolved);
  }
  try {
    const instance = new Intl.DisplayNames([resolved], { type: "region" });
    displayNamesCache.set(resolved, instance);
    return instance;
  } catch {
    if (resolved !== "en") {
      return getRegionDisplayNames("en");
    }
    return null;
  }
};

export const getLocalizedCountryName = (country, locale = "en") => {
  const fallback = country?.name || "";
  const code = normalizeCountryCode(country?.code);
  if (!code) return fallback;

  try {
    const displayNames = getRegionDisplayNames(locale);
    const localized = displayNames?.of(code);
    if (localized && localized.toUpperCase() !== code) {
      return localized;
    }
  } catch {
    // Fall back to stored database name
  }
  return fallback;
};

export const formatCountryLabel = (country, locale = "en") => {
  const dbName = String(country?.name || "").trim();
  const localizedName = String(
    getLocalizedCountryName(country, locale) || "",
  ).trim();

  if (!dbName) return localizedName;
  if (!localizedName || localizedName.toLowerCase() === dbName.toLowerCase()) {
    return dbName;
  }
  return `${dbName} (${localizedName})`;
};

export const localizeAndSortCountries = (
  countries = [],
  locale = "en",
  searchTerm = "",
) => {
  const resolvedLocale = normalizeLocale(locale);
  const query = String(searchTerm || "")
    .trim()
    .toLowerCase();

  const mapped = (Array.isArray(countries) ? countries : []).map((country) => {
    const localizedName = getLocalizedCountryName(country, resolvedLocale);
    const label = formatCountryLabel(country, resolvedLocale);
    return {
      ...country,
      name: label,
      originalName: country?.name || "",
      localizedName,
    };
  });

  const filtered = query
    ? mapped.filter((item) =>
        [item.name, item.originalName, item.localizedName, item.code]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(query)),
      )
    : mapped;

  return filtered.sort((a, b) => {
    const byLocalized = a.localizedName.localeCompare(
      b.localizedName,
      resolvedLocale,
      { sensitivity: "base" },
    );
    return byLocalized !== 0
      ? byLocalized
      : a.name.localeCompare(b.name, resolvedLocale, { sensitivity: "base" });
  });
};
