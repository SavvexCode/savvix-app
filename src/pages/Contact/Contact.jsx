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
      await emailjs.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, formRef.current, EMAILJS_PUBLIC_KEY);
      formRef.current.reset();
      setStatus({ type: "success", message: "Your message was accepted by our email service. If you do not hear back, please email us directly." });
    } catch (error) {
      console.error("Savvix contact submission failed:", error);
      setStatus({ type: "error", message: "We couldn't submit your message. Please try again or email us directly using the address below." });
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="contact-page">
      <button type="button" className="contact-back" onClick={() => navigate("/home")} aria-label="Back to home">
        <span aria-hidden="true">←</span> <span>Back to Savvix</span>
      </button>
      <div className="contact-shell">
        <section className="contact-intro">
          <span className="contact-kicker">SAVVIX / GET IN TOUCH</span>
          <h1>Let's build something <span>better.</span></h1>
          <p>Questions, feedback, partnership ideas or a problem that needs attention? Send the team a message.</p>
          <div className="contact-direct">
            <span className="contact-direct-label">Prefer email?</span>
            <a href="mailto:cozmicksavvy@gmail.com">cozmicksavvy@gmail.com</a>
            <a href="mailto:bsavestar@gmail.com">bsavestar@gmail.com</a>
            <a href="mailto:wasambo@gmail.com">wasambo@gmail.com</a>
          </div>
          <button type="button" className="contact-about-toggle" onClick={() => setShowExtra((value) => !value)}>
            {showExtra ? "Hide about Savvix" : "What is Savvix?"}
          </button>
          {showExtra && <div className="contact-about">Savvix connects students with one another, educators and professionals through collaborative learning, shared academic resources and practical career guidance.</div>}
        </section>
        <section className="contact-form-card" aria-labelledby="contact-heading">
          <div className="contact-form-heading">
            <span>WE'RE LISTENING</span>
            <h2 id="contact-heading">Send a message</h2>
            <p>Fill in the details and we'll get back to you.</p>
          </div>
          <form ref={formRef} onSubmit={sendEmail} className="contact-form">
            <label>Your name
              <input type="text" name="from_name" placeholder="e.g. Alex Banda" autoComplete="name" maxLength={100} required />
            </label>
            <label>Email address
              <input type="email" name="from_email" placeholder="you@example.com" autoComplete="email" maxLength={254} required />
            </label>
            <label>Phone number <span className="contact-optional">Optional</span>
              <input type="tel" name="phone" placeholder="+265…" autoComplete="tel" maxLength={40} />
            </label>
            <label>Your message
              <textarea name="message" placeholder="Tell us what's on your mind…" rows={5} minLength={5} maxLength={5000} required />
            </label>
            {status.message && <p className={"contact-status " + status.type} role={status.type === "error" ? "alert" : "status"}>{status.message}</p>}
            <button type="submit" className="contact-submit" disabled={sending}>
              {sending ? "Sending message…" : "Send message"} <span aria-hidden="true">↗</span>
            </button>
            <p className="contact-privacy">Your details are used only to respond to your enquiry.</p>
          </form>
        </section>
      </div>
    </main>
  );
}
