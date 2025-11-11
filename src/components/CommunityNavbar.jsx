import React from "react";
import"./CommunityNavbar.css";

const tabs = [
  { id: "home", label: "Home" },
  { id: "chat", label: "Chat" },
  { id: "groups", label: "Groups" },
  { id: "resources", label: "Resources" },
];

const CommunityNavbar = ({ activeTab, setActiveTab }) => {
  return (
    <nav className="community-nav">
      <div className="logo">Savvix</div>
      <div className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.label)}
            className={`tab-button ${activeTab === tab.label ? "active" : ""}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </nav>
  );
};

export default CommunityNavbar;
