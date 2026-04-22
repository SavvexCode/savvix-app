// src/pages/Contact.jsx
import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import emailjs from "emailjs-com";
import "./Contact.css";

export default function Contact() {
  const [showExtra, setShowExtra] = useState(false);
  const [slideOut, setSlideOut] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();
  const formRef = useRef();

  // Handle Back Button (slide out + route)
  const handleBack = () => {
    setSlideOut(true);
    setTimeout(() => navigate("/home"), 500); // change this path if needed
  };

  // Handle Send Email
  const sendEmail = (e) => {
    e.preventDefault();
    setSending(true);

    emailjs
      .sendForm(
        "service_ng2gacc",   // 🔹  EmailJS Service ID
        "template_0u6wjgd",  //Template ID
        formRef.current,
        "fXvCJWVxzWEjjMmJF"      // 🔹  Public Key
      )
      .then(
        () => {
          setSending(false);
          setSent(true);
          e.target.reset();
          setTimeout(() => setSent(false), 4000);
        },
        (error) => {
          console.error("FAILED...", error.text);
          setSending(false);
        }
      );
  };

  return (
    <div className={`contact-container ${slideOut ? "slide-out" : ""}`}>
      {/* 🔙 Floating Back Button */}
      <button onClick={handleBack} className="back-home-btn"> &larr;
      </button>

      {/* 💎 Main Glass Card */}
      <div className={`glass-card ${showExtra ? "fade-out" : "fade-in"}`}>
        <h2 id="h10">Contact Savvix AI</h2>
        <p className="subtitle">
          Got a message, idea, or feedback? Drop it below and we’ll get back to you soon!
        </p>

        <form ref={formRef} onSubmit={sendEmail} className="contact-form">
          <input type="text" name="from_name" placeholder="Your Name" required />
          <input type="email" name="from_email" placeholder="Your Email" required />
          <input type="text" name="phone" placeholder="Phone Contact" />
          <textarea name="message" placeholder="Your Message" required></textarea>

          <button type="submit" className="send-btn" disabled={sending}>
            {sending ? "Sending..." : sent ? "Message Sent ✅" : "Send Message 🚀"}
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
            <strong>💎 Contact:</strong> cozmicksavvy@gmail.com/bsavestar@gmail.com/wasambo@gmail.com
            <br />
            <strong>🌍 Vision:</strong> To empower the world through tech and AI innovation.
          </p>
          <br></br>
          <h3>who will find savvix helpful?</h3>
          <p><i>-whelther you are a student,a tech euthiast or a just have sense of intrest in any field savvix has got you covered.we also offer free ai features from ai turtors to youtube video recomendations. </i></p>
          <p id="t"><i id="t">-You are a finale with your projects rotting,all hope lost?
            dont stress much savvix got it under control,make your time matter and join savvix communities upload your projects meet investors and team mates,lets code together and earn you are never too little to dream big. </i></p>
          <button
            onClick={() => setShowExtra(false)}
            className="neon-btn back-btn"
          >
            &larr;
          </button>
        </div>
      )}
    </div>
  );
}