
import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import "./CommunityLayout.css";
import CommunityNavbar from "../../components/CommunityNavbar.jsx"; 

import CommunityHome from "./CommunityHome.jsx"
import Chat from "./chat.jsx";
import Groups from "./Groups.jsx";
import Resources from "./Resources.jsx";

const tabComponents = {
  Home: CommunityHome,
  Chat: Chat,
  Groups: Groups,
  Resources: Resources,
};

const pageVariants = {
  initial: { 
    opacity: 0,
    x: 40,
    scale: 0.98,
  },
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.4, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    x: -40,
    scale: 0.98,
    transition: { duration: 0.25, ease: "easeIn" },
  },
};

export default function CommunityLayout() {
  const [activeTab, setActiveTab] = useState("Home");
  const ActiveComponent = tabComponents[activeTab];

  return (
    <div className="community-container">
      <CommunityNavbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <div className="community-content">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <ActiveComponent />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
