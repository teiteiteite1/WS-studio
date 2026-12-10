"use client";

import { FormEvent, useState } from "react";
import { trackEvent } from "./analytics-client";
import { type Locale, pick } from "./official-language";

type FormStatus = "idle" | "sending" | "sent" | "error";

export default function ContactForm({ locale = "ja" }: { locale?: Locale }) {
  const t = (ja: string, en: string, zh: string) => pick(locale, ja, en, zh);
  const [status, setStatus] = useState<FormStatus>("idle");

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setStatus("sending");

    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { Accept: "application/json" }, body: formData });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true) throw new Error(result?.error ?? "Unable to submit form");
      form.reset();
      setStatus("sent");
      trackEvent("contact_sent", "contact_form");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form className="contact-form" method="POST" onSubmit={submitForm}>
      <input className="form-honey" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="form-row">
        <label><span>{t("Name", "Name", "姓名")}</span><input type="text" name="name" maxLength={100} required /></label>
        <label><span>{t("Email", "Email", "电子邮箱")}</span><input type="email" name="email" maxLength={254} required /></label>
      </div>
      <label><span>{t("Subject", "Subject", "主题")}</span><input type="text" name="subject" maxLength={200} required /></label>
      <label><span>{t("Message", "Message", "留言")}</span><textarea name="message" rows={7} maxLength={5000} required /></label>
      <div className="form-submit-row">
        <button type="submit" disabled={status === "sending"}>{status === "sending" ? t("Sending…", "Sending…", "发送中…") : t("Send message", "Send message", "发送留言")}<span aria-hidden="true">↗</span></button>
        <p className="form-status" aria-live="polite">{status === "sent" && t("Message sent. Thank you.", "Message sent. Thank you.", "留言已发送，谢谢！")}{status === "error" && t("Could not send. Please try again in a moment.", "Could not send. Please try again in a moment.", "发送失败，请稍后重试。")}</p>
      </div>
    </form>
  );
}
