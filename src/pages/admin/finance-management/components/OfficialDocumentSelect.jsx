import { useMemo, useState } from "react";
import { useOfficialDocumentsPicker } from "@/store/useOfficialDocumentStore";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";

const formatOfficialDocLabel = (doc) => {
  if (!doc) return "";
  return doc.uid ? `${doc.uid} - ${doc.name}` : doc.name;
};

const OfficialDocumentSelect = ({
  value = "none",
  onChange,
  enabled = true,
  selectedItem = null,
  label = "Official Document",
  placeholder = "Select official document",
  searchPlaceholder = "Search by UID or name...",
  className,
  disabled = false,
}) => {
  const [search, setSearch] = useState("");
  const { data: pickerRes, isLoading } = useOfficialDocumentsPicker(
    enabled,
    search,
  );

  const items = useMemo(() => {
    const raw = pickerRes?.data || [];
    const formatted = raw.map((doc) => ({
      ...doc,
      name: formatOfficialDocLabel(doc),
    }));

    // Keep the currently selected memo visible even when filtered out or inactive on edit.
    if (
      selectedItem?._id &&
      value &&
      value !== "none" &&
      String(selectedItem._id) === String(value) &&
      !formatted.some((d) => String(d._id) === String(selectedItem._id))
    ) {
      formatted.unshift({
        ...selectedItem,
        name: formatOfficialDocLabel(selectedItem),
      });
    }

    const showClearOption = !search && Boolean(value) && value !== "none";
    return [
      ...(showClearOption ? [{ _id: "none", name: "None" }] : []),
      ...formatted,
    ];
  }, [pickerRes, search, selectedItem, value]);

  return (
    <SearchableSelect
      label={label}
      placeholder={placeholder}
      searchPlaceholder={searchPlaceholder}
      items={items}
      value={value === "none" ? "" : value || ""}
      onChange={onChange}
      onSearch={setSearch}
      isLoading={isLoading}
      disabled={disabled}
      className={className}
    />
  );
};

export default OfficialDocumentSelect;
