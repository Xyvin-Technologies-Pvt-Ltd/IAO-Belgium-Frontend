export const DEFAULT_PROGRAM_FILTERS = {
  program_type: "all",
  language: "all",
  city: "all",
  country: "all",
  status: "all",
  is_online: "all",
};

export const PROGRAM_MANAGEMENT_FILTERS_KEY = "program_management_filters";
export const PROGRAM_MANAGEMENT_SEARCH_KEY = "program_management_search";

export const loadStoredProgramFilters = () => {
  try {
    const saved = sessionStorage.getItem(PROGRAM_MANAGEMENT_FILTERS_KEY);
    if (saved) {
      return { ...DEFAULT_PROGRAM_FILTERS, ...JSON.parse(saved) };
    }
  } catch {
    // ignore invalid session data
  }
  return { ...DEFAULT_PROGRAM_FILTERS };
};

export const loadStoredProgramSearch = () => {
  try {
    return sessionStorage.getItem(PROGRAM_MANAGEMENT_SEARCH_KEY) || "";
  } catch {
    return "";
  }
};

export const buildProgramQueryFilters = (filters, { search } = {}) => {
  const query = {};

  if (search) query.search = search;
  if (filters.program_type !== "all") query.program_type = filters.program_type;
  if (filters.language !== "all") query.language = filters.language;
  if (filters.city !== "all") query.city = filters.city;
  if (filters.status !== "all") query.status = filters.status;
  if (filters.is_online !== "all") query.is_online = filters.is_online;

  return query;
};
