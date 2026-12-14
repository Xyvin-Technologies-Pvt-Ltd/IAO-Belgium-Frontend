import { PROGRAM_TYPES } from "@/constants/programTypes";

export const COA_PROGRAM_TYPE_OPTIONS = [...PROGRAM_TYPES, "Standalone"];

export const EMPTY_COA_FILTERS = {
  program_type: "all",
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
  payment_status: "all",
  end_from: "",
  end_to: "",
};

const DOC_ONLY_KEYS = ["issued_from", "issued_to"];
const NOT_ISSUED_ONLY_KEYS = [
  "has_present_attendance",
  "payment_status",
  "end_from",
  "end_to",
];

export function countActiveCoaFilters(appliedFilters = {}, isNotIssuedSegment = false) {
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

export const EMPTY_COA_ELIGIBILITY_FILTERS = {
  program_type: "all",
  eligible: "all",
  language: "all",
  city: "all",
  is_online: "all",
};

export function countActiveEligibilityFilters(appliedFilters = {}) {
  return Object.values(appliedFilters).filter((val) => val && val !== "all").length;
}
