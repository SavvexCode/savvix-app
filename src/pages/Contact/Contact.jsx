// src/pages/Contact.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Contact.css";

export default function Contact() {
  const [showExtra, setShowExtra] = useState(false);
  const [slideOut, setSlideOut] = useState(false);
  const navigate = useNavigate();

  // Handle Back Button (slide out + route home)
  const handleBack = () => {
    setSlideOut(true);
    setTimeout(() => navigate("/home"), 500); // wait for animation before routing
  };

  return (
    <div className={`contact-container ${slideOut ? "slide-out" : ""}`}>
      {/* 🔙 Floating Back Button */}
      <button onClick={handleBack} className="back-home-btn">
        Home
      </button>

      {/* 💎 Main Glass Card */}
      <div className={`glass-card ${showExtra ? "fade-out" : "fade-in"}`}>
        <h2>Contact Savvix AI</h2>
        <p className="subtitle">
          Got a message, idea, or feedback? Drop it below and we’ll get back to you soon!
        </p>

        <form className="contact-form">
          <input type="text" placeholder="Your Name" required />
          <input type="email" placeholder="Your Email" required />
          <input type="text" placeholder="Phone Contact" />
          <textarea placeholder="Your Message" required></textarea>
          <button type="submit" className="send-btn">
            Send Message 🚀
          </button>
        </form>

        {/* 🔘 Button to Reveal More Info */}
        <div className="extra-toggle">
          <button onClick={() => setShowExtra(true)} className="neon-btn">
            More Info 
          </button>
        </div>
      </div>

      {/* 📜 Sliding "More About Savvix" Panel */}
      {showExtra && (
        <div className="extra-panel slide-in">
          <h3>More About Savvix</h3>

          {/* 🧠 You can customize this block freely */}
          <p className="about-text">
            {/* 🔧 Add your custom info here — describe your mission, story, goals, etc */}
            Savvix AI is a futuristic assistant platform built to merge technology and creativity.
            Our mission is to make intelligent systems accessible, sleek, and human-friendly.
            <br /><br />
            <strong>💎 Contact:</strong> cozmicksavvy@gmail.com
            <br />
            <strong>🌍 Vision:</strong> To empower the world through tech and AI innovation.
          </p>

          <button
            onClick={() => setShowExtra(false)}
            className="neon-btn back-btn"
          >
            Back
          </button>
        </div>
      )}
    </div>
  );
}
