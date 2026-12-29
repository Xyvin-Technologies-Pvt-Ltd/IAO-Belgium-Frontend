import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import OnlineResultsTab from "./OnlineResultsTab";
import PracticalResultsTab from "./PracticalResultsTab";
import PreviousResultsTab from "./PreviousResultsTab";
import GraduatedResultsTab from "./GraduatedResultsTab";

const VALID_TABS = new Set(["online", "practical", "previous", "graduated"]);

const Results = () => {
  const { t } = useTranslation();

  // Use state to track the active tab, defaulting to "online"
  const [activeTab, setActiveTab] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    return VALID_TABS.has(tab) ? tab : "online";
  });

  // Keep URL in sync with active tab
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (activeTab === "online") {
      params.delete("tab");
    } else {
      params.set("tab", activeTab);
    }
    const newRelativePathQuery =
      window.location.pathname + (params.toString() ? "?" + params.toString() : "");
    window.history.replaceState(null, "", newRelativePathQuery);
  }, [activeTab]);

  return (
    <div className="space-y-6 mt-4">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-xl font-semibold text-dashboard-text dark:text-white">
          {t("resultsManagement.title")}
        </h2>
      </div>

      {/* Tabs list */}
      <div className="border-b border-gray-200 dark:border-gray-700 flex gap-6 overflow-x-auto">
        {[
          {
            key: "online",
            label: t("resultsManagement.tabs.online", "Online Exams"),
          },
          {
            key: "practical",
            label: t("resultsManagement.tabs.practical", "Practical Exams"),
          },
          {
            key: "previous",
            label: t("resultsManagement.tabs.previous", "Previous Exam Results"),
          },
          {
            key: "graduated",
            label: t("resultsManagement.tabs.graduated", "Graduated Results"),
          },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
              activeTab === tab.key
                ? "border-[#ff8904] text-[#ff8904]"
                : "border-transparent text-gray-500 dark:text-white/70 hover:text-gray-700 dark:hover:text-white hover:border-gray-300 dark:hover:border-white/30"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab contents */}
      <div>
        {activeTab === "online" ? (
          <OnlineResultsTab />
        ) : activeTab === "practical" ? (
          <PracticalResultsTab />
        ) : activeTab === "graduated" ? (
          <GraduatedResultsTab />
        ) : (
          <PreviousResultsTab />
        )}
      </div>
    </div>
  );
};

export default Results;
