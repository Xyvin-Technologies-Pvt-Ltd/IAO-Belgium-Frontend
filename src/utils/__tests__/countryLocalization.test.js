import test from "node:test";
import assert from "node:assert/strict";
import {
  formatCountryLabel,
  getLocalizedCountryName,
  localizeAndSortCountries,
} from "../countryLocalization.js";

const SAMPLE_COUNTRIES = [
  { _id: "1", name: "Austria", code: "AT" },
  { _id: "2", name: "Belgium", code: "BE" },
  { _id: "3", name: "Denmark", code: "DK" },
  { _id: "4", name: "Germany", code: "DE" },
  { _id: "5", name: "Netherlands", code: "NL" },
];

test("formatCountryLabel omits duplicate brackets in English and appends localized name in other UI languages", () => {
  assert.equal(
    formatCountryLabel({ name: "Germany", code: "DE" }, "en"),
    "Germany",
  );
  assert.equal(
    formatCountryLabel({ name: "Germany", code: "DE" }, "nl"),
    "Germany (Duitsland)",
  );
  assert.equal(
    formatCountryLabel({ name: "Germany", code: "DE" }, "fr"),
    "Germany (Allemagne)",
  );
  assert.equal(
    formatCountryLabel({ name: "Germany", code: "DE" }, "de"),
    "Germany (Deutschland)",
  );
});

test("localizeAndSortCountries formats, filters, and sorts countries in active UI language", () => {
  const nlItems = localizeAndSortCountries(SAMPLE_COUNTRIES, "nl");
  assert.deepEqual(
    nlItems.map((c) => c.name),
    [
      "Belgium (België)",
      "Denmark (Denemarken)",
      "Germany (Duitsland)",
      "Netherlands (Nederland)",
      "Austria (Oostenrijk)",
    ],
  );

  const frItems = localizeAndSortCountries(SAMPLE_COUNTRIES, "fr");
  assert.deepEqual(
    frItems.map((c) => c.name),
    [
      "Germany (Allemagne)",
      "Austria (Autriche)",
      "Belgium (Belgique)",
      "Denmark (Danemark)",
      "Netherlands (Pays-Bas)",
    ],
  );

  const deItems = localizeAndSortCountries(SAMPLE_COUNTRIES, "de");
  assert.deepEqual(
    deItems.map((c) => c.name),
    [
      "Belgium (Belgien)",
      "Denmark (Dänemark)",
      "Germany (Deutschland)",
      "Netherlands (Niederlande)",
      "Austria (Österreich)",
    ],
  );

  const frSearch = localizeAndSortCountries(SAMPLE_COUNTRIES, "fr", "pays");
  assert.deepEqual(
    frSearch.map((c) => c.name),
    ["Netherlands (Pays-Bas)"],
  );

  const nlDbSearch = localizeAndSortCountries(SAMPLE_COUNTRIES, "nl", "germ");
  assert.deepEqual(
    nlDbSearch.map((c) => c.name),
    ["Germany (Duitsland)"],
  );

  const codeSearch = localizeAndSortCountries(SAMPLE_COUNTRIES, "de", "at");
  assert.deepEqual(
    codeSearch.map((c) => c.name),
    ["Austria (Österreich)"],
  );
});

test("getLocalizedCountryName falls back safely to stored database name when code is missing or invalid", () => {
  assert.equal(
    getLocalizedCountryName({ name: "Custom Land", code: "" }, "nl"),
    "Custom Land",
  );
  assert.equal(
    formatCountryLabel({ name: "Custom Land", code: "INVALID" }, "nl"),
    "Custom Land",
  );
});
