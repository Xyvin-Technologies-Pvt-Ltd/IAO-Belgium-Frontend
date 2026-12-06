import { useState, useEffect } from "react";
import TeacherSubmissionsTable from "./TeacherSubmissionsTable";
import { preferenceStorage } from "@/lib/preferenceStorage";

const Evaluations = () => {
  const [activeTab, setActiveTab] = useState(() => {
    return preferenceStorage.getItem("evaluationsActiveTab") || "onboarding";
  });

  useEffect(() => {
    preferenceStorage.setItem("evaluationsActiveTab", activeTab);
  }, [activeTab]);

  const tabs = [
    { id: "onboarding", label: "Onboarding", submissionType: "onboarding" },
    { id: "scientific_research_intro", label: "Scientific Research Intro", submissionType: "scientific_research_intro" },
    { id: "peer_groups", label: "Peer Groups", submissionType: "peer_groups" },
    { id: "internships", label: "Internship", submissionType: "internships" },
    { id: "essays", label: "Essay", submissionType: "essays" },
    { id: "case_studies", label: "Case Study", submissionType: "case_studies" },
  ];

  const activeTabItem = tabs.find(tab => tab.id === activeTab);

  return (
    <div className="space-y-6 mt-4">
      <h2 className="text-xl font-semibold text-dashboard-text dark:text-white">
        Evaluations
      </h2>
      
      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-white/20">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? "border-[#ff8904] text-[#ff8904]"
                  : "border-transparent text-gray-500 dark:text-white/70 hover:text-gray-700 dark:hover:text-white hover:border-gray-300 dark:hover:border-white/30"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTabItem && <TeacherSubmissionsTable submissionType={activeTabItem.submissionType} key={activeTabItem.id} />}
      </div>
    </div>
  );
};

export default Evaluations;
