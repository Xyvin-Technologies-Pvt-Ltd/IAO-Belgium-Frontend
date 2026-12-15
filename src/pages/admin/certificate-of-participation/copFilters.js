export const EMPTY_COP_FILTERS = {
  program: "all",
  batch: "all",
  component: "all",
  academic_year: "all",
  language: "all",
  city: "all",
  is_online: "all",
  issued_from: "",
  issued_to: "",
  has_present_attendance: "all",
  end_from: "",
  end_to: "",
};

const DOC_ONLY_KEYS = ["issued_from", "issued_to"];
const NOT_ISSUED_ONLY_KEYS = ["has_present_attendance", "end_from", "end_to"];

export function countActiveCopFilters(appliedFilters = {}, isNotIssuedSegment = false) {
  const hiddenKeys = isNotIssuedSegment ? DOC_ONLY_KEYS : NOT_ISSUED_ONLY_KEYS;
  let count = 0;

  for (const [key, val] of Object.entries(appliedFilters)) {
    if (hiddenKeys.includes(key)) continue;
    if (["issued_from", "issued_to", "end_from", "end_to"].includes(key)) continue;
    if (val && val !== "all") count += 1;
  }

  if (!isNotIssuedSegment && (appliedFilters.issued_from || appliedFilters.issued_to)) {
    count += 1;
  }
  if (isNotIssuedSegment && (appliedFilters.end_from || appliedFilters.end_to)) {
    count += 1;
  }

  return count;
}

export const EMPTY_COP_ELIGIBILITY_FILTERS = {
  eligible: "all",
  language: "all",
  city: "all",
  is_online: "all",
};

export function countActiveCopEligibilityFilters(appliedFilters = {}) {
  return Object.values(appliedFilters).filter((val) => val && val !== "all").length;
}
