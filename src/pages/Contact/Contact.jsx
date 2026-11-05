import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import emailjs from "emailjs-com";
import "./Contact.css";

const EMAILJS_SERVICE_ID = "service_ng2gacc";
const EMAILJS_TEMPLATE_ID = "template_0u6wjgd";
const EMAILJS_PUBLIC_KEY = "fXvCJWVxzWEjjMmJF";

export default function Contact() {
  const [showExtra, setShowExtra] = useState(false);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const navigate = useNavigate();
  const formRef = useRef(null);

  async function sendEmail(event) {
    event.preventDefault();
    if (sending || !formRef.current) return;

    setSending(true);
    setStatus({ type: "", message: "" });
    try {
      await emailjs.sendForm(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        formRef.current,
        EMAILJS_PUBLIC_KEY
      );
      formRef.current.reset();
      setStatus({
        type: "success",
        message: "Message sent. Thanks for reaching out to Savvix."
      });
    } catch (error) {
      console.error("Savvix contact submission failed:", error);
      const errorCode = error?.status ? ` (reference: ${error.status})` : "";
      setStatus({
        type: "error",
        message: `Your message couldn't be sent just now${errorCode}. Please try again or email us directly below.`
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="contact-page">
      <div className="contact-glow contact-glow-one" aria-hidden="true" />
      <div className="contact-glow contact-glow-two" aria-hidden="true" />

      <button type="button" className="contact-back" onClick={() => navigate("/home")}>
        <span aria-hidden="true">←</span> Back
      </button>

      <div className="contact-wrap">
        <div className="contact-brand">
          <span className="contact-brand-mark">S</span>
          <span>SAVVIX</span>
        </div>

        <section className="contact-card" aria-labelledby="contact-heading">
          <div className="contact-card-top">
            <span className="contact-eyebrow"><i /> WE'RE HERE</span>
            <span className="contact-index">01 / CONTACT</span>
          </div>

          <h1 id="contact-heading">Talk to <span>us.</span></h1>
          <p className="contact-lead">
            Got an idea, feedback, or need a hand with something? Drop us a message.
          </p>

          <form ref={formRef} onSubmit={sendEmail} className="contact-form">
            <div className="contact-field-row">
              <label>
                <span>Your name</span>
                <input type="text" name="from_name" placeholder="Name" autoComplete="name" maxLength={100} required />
              </label>
              <label>
                <span>Email address</span>
                <input type="email" name="from_email" placeholder="you@example.com" autoComplete="email" maxLength={254} required />
              </label>
            </div>

            <label>
              <span>Phone contact <em>OPTIONAL</em></span>
              <input type="tel" name="phone" placeholder="+265" autoComplete="tel" maxLength={40} />
            </label>

            <label>
              <span>Your message</span>
              <textarea name="message" placeholder="Write your message here..." rows={5} minLength={5} maxLength={5000} required />
            </label>

            {status.message && (
              <p className={"contact-status " + status.type} role={status.type === "error" ? "alert" : "status"}>
                {status.message}
              </p>
            )}

            <button type="submit" className="contact-send" disabled={sending}>
              <span>{sending ? "Sending..." : "Send message"}</span>
              <span className="contact-send-arrow" aria-hidden="true">↗</span>
            </button>
          </form>

          <div className="contact-card-footer">
            <span>OR REACH US DIRECTLY</span>
            <div className="contact-email-links">
              <a href="mailto:cozmicksavvy@gmail.com">cozmicksavvy@gmail.com</a>
              <a href="mailto:bsavestar@gmail.com">bsavestar@gmail.com</a>
              <a href="mailto:wasambo@gmail.com">wasambo@gmail.com</a>
            </div>
          </div>

          <button type="button" className="contact-more" onClick={() => setShowExtra(true)}>
            A little more about Savvix <span aria-hidden="true">＋</span>
          </button>
        </section>

        <p className="contact-footnote">MADE FOR THE CURIOUS. BUILT FOR WHAT'S NEXT.</p>
      </div>

      {showExtra && (
        <div className="contact-info-backdrop" role="presentation" onClick={() => setShowExtra(false)}>
          <section className="contact-info-panel" role="dialog" aria-modal="true" aria-labelledby="contact-info-title" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="contact-info-close" onClick={() => setShowExtra(false)} aria-label="Close More About Us">&#215;</button>
            <span className="contact-eyebrow"><i /> THE IDEA</span>
            <h2 id="contact-info-title">More About Savvix</h2>
            <div className="contact-original-about">
              <p>Savvix AI is a futuristic assistant platform built to merge technology and creativity. Our mission is to make intelligent systems accessible, sleek, and human-friendly.</p>
              <p><strong>&#128142; Contact:</strong> cozmicksavvy@gmail.com/bsavestar@gmail.com/wasambo@gmail.com</p>
              <p><strong>&#127760; Vision:</strong> To empower the world through tech and AI innovation.</p>
              <h3>who will find savvix helpful?</h3>
              <p><i>-whelther you are a student,a tech euthiast or a just have sense of intrest in any field savvix has got you covered.we also offer free ai features from ai turtors to youtube video recomendations.</i></p>
              <p><i>-You are a finale with your projects rotting,all hope lost? dont stress much savvix got it under control,make your time matter and join savvix communities upload your projects meet investors and team mates,lets code together and earn you are never too little to dream big.</i></p>
            </div>
            <button type="button" className="contact-info-back" onClick={() => setShowExtra(false)}>&#8592; Back to contact</button>
          </section>
        </div>
      )}
    </main>
  );
}
