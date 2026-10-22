import React from "react";
import { useNavigate } from "react-router-dom";
import "./CommunityHome.css";

const sectionContent = {
  Groups: {
    title: "Find your people",
    description: "Study groups and student communities will live here. It’s a space to learn together, share notes, and work towards the same goals.",
    action: "Back to Community",
    icon: "groups",
  },
  Resources: {
    title: "Knowledge worth sharing",
    description: "Learning materials, useful links, study guides, and career resources will be collected here as this section grows.",
    action: "Back to Community",
    icon: "resources",
  },
};

export default function CommunityPlaceholder({ section = "Community" }) {
  const navigate = useNavigate();
  const content = sectionContent[section] || sectionContent.Resources;

  return (
    <main className="community community-section-page">
      <section className="community-empty-state section-empty-state">
        <div className="community-empty-icon" aria-hidden="true">
          {content.icon === "groups" ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="8" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" />
              <path d="M2.5 20c0-4 2.4-6 5.5-6s5.5 2 5.5 6M14 15c3.5-.8 6.5 1.2 7 4" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3.5h8l4 4V21H6z" /><path d="M14 3.5V8h4M9 12h6M9 16h6" />
            </svg>
          )}
        </div>
        <span className="section-eyebrow">SAVVIX · {section.toUpperCase()}</span>
        <h1>{content.title}</h1>
        <p>{content.description}</p>
        <span className="coming-soon-label"><span /> This section is getting ready</span>
        <button type="button" className="empty-state-action" onClick={() => navigate("/community")}>{content.action}</button>
      </section>
    </main>
  );
}
