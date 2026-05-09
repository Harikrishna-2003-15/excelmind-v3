"use client";

import { useState, useEffect, useRef } from "react";
import {
  Share2, X, Copy, Check, Mail, MessageCircle, Twitter, Linkedin,
  QrCode, Download, Link2, Send, Loader2
} from "lucide-react";

/**
 * Universal sharing modal.
 *
 * Props:
 *  - title: what's being shared (used in default messages)
 *  - url: the URL to share (already a public/shareable link)
 *  - description: optional preview text
 *  - onClose: close handler
 *  - extraSummary: optional extra text (e.g. "12 KPIs · 4 charts")
 */
export default function ShareMenu({ title, url, description = "", extraSummary, onClose }) {
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [emailForm, setEmailForm] = useState({ open: false, to: "", subject: "", body: "", sending: false });

  const defaultMessage = `${title}${description ? ` — ${description}` : ""}\n\n${url}`;

  // Build sharing URLs
  const encoded = encodeURIComponent(defaultMessage);
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const shareTargets = [
    {
      id: "whatsapp",
      label: "WhatsApp",
      color: "bg-[#25D366]",
      icon: MessageCircle,
      href: `https://wa.me/?text=${encoded}`,
    },
    {
      id: "email",
      label: "Email",
      color: "bg-stone-700",
      icon: Mail,
      action: "email",
    },
    {
      id: "twitter",
      label: "X (Twitter)",
      color: "bg-stone-900",
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      color: "bg-[#0A66C2]",
      icon: Linkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      id: "telegram",
      label: "Telegram",
      color: "bg-[#26A5E4]",
      icon: Send,
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
    },
  ];

  const copyLink = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareTarget = (t) => {
    if (t.action === "email") {
      setEmailForm({
        open: true,
        to: "",
        subject: title,
        body: `Hi,\n\nI thought you'd find this useful:\n\n${title}\n${description ? description + "\n\n" : ""}${url}\n\n— Sent from ExcelMind`,
        sending: false,
      });
    } else if (t.href) {
      window.open(t.href, "_blank", "noopener,noreferrer,width=600,height=600");
    }
  };

  const sendEmail = async () => {
    if (!emailForm.to.trim()) return;
    setEmailForm((f) => ({ ...f, sending: true }));
    try {
      const res = await fetch("/api/share/email", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: emailForm.to,
          subject: emailForm.subject || title,
          body: emailForm.body,
          url,
          title,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      alert("Email sent!");
      setEmailForm({ open: false, to: "", subject: "", body: "", sending: false });
    } catch (e) {
      alert("Email failed: " + e.message);
      setEmailForm((f) => ({ ...f, sending: false }));
    }
  };

  // Native share API (mobile)
  const useNativeShare = async () => {
    if (!navigator.share) return alert("Native sharing not supported in this browser.");
    try {
      await navigator.share({ title, text: description || title, url });
    } catch (e) {
      if (e.name !== "AbortError") alert("Share failed: " + e.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 grid place-items-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-5 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-violet-600" />
            <h3 className="font-serif text-xl text-stone-900">Share</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-stone-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Title preview */}
          <div className="p-3 rounded-lg bg-stone-50 border border-stone-200">
            <div className="text-xs uppercase tracking-wider text-stone-500 mb-1">Sharing</div>
            <div className="font-medium text-stone-900 truncate">{title}</div>
            {extraSummary && <div className="text-xs text-stone-500 mt-0.5">{extraSummary}</div>}
          </div>

          {/* Share targets */}
          <div>
            <div className="text-xs uppercase tracking-wider text-stone-500 mb-2">Share to</div>
            <div className="grid grid-cols-3 gap-2">
              {shareTargets.map((t) => (
                <button key={t.id} onClick={() => handleShareTarget(t)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-lg border border-stone-200 hover:border-violet-300 hover:bg-violet-50 transition">
                  <div className={`w-10 h-10 rounded-full ${t.color} grid place-items-center`}>
                    <t.icon className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xs text-stone-700">{t.label}</span>
                </button>
              ))}
              {typeof navigator !== "undefined" && navigator.share && (
                <button onClick={useNativeShare}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-lg border border-stone-200 hover:border-violet-300 hover:bg-violet-50 transition">
                  <div className="w-10 h-10 rounded-full bg-violet-600 grid place-items-center">
                    <Share2 className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xs text-stone-700">More…</span>
                </button>
              )}
            </div>
          </div>

          {/* Copy link */}
          <div>
            <div className="text-xs uppercase tracking-wider text-stone-500 mb-1.5">Copy link</div>
            <div className="flex gap-2">
              <input readOnly value={url}
                className="flex-1 px-3 py-2 rounded border border-stone-300 bg-stone-50 text-xs font-mono text-stone-700" />
              <button onClick={copyLink}
                className="px-3 py-2 rounded bg-stone-900 text-white text-xs hover:bg-stone-800 flex items-center gap-1 whitespace-nowrap">
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          {/* QR code */}
          <button onClick={() => setShowQR(!showQR)}
            className="w-full p-3 rounded-lg border border-stone-200 hover:bg-stone-50 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-stone-700">
              <QrCode className="w-4 h-4 text-violet-600" /> {showQR ? "Hide" : "Show"} QR code
            </span>
            <span className="text-xs text-stone-400">Scan with phone</span>
          </button>

          {showQR && (
            <div className="text-center p-4 rounded-lg bg-stone-50">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodedUrl}`}
                alt="QR code"
                className="mx-auto rounded bg-white p-2 border border-stone-200"
              />
              <div className="text-xs text-stone-500 mt-3">Point your phone camera at this code</div>
            </div>
          )}
        </div>

        {/* Email composer overlay */}
        {emailForm.open && (
          <div className="absolute inset-0 bg-white rounded-xl flex flex-col">
            <div className="p-5 border-b border-stone-200 flex items-center justify-between">
              <h3 className="font-serif text-xl text-stone-900 flex items-center gap-2">
                <Mail className="w-5 h-5 text-violet-600" /> Compose email
              </h3>
              <button onClick={() => setEmailForm({ open: false, to: "", subject: "", body: "", sending: false })}
                className="p-1 rounded hover:bg-stone-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 flex-1 overflow-y-auto">
              <div>
                <label className="text-xs uppercase tracking-wider text-stone-500">To</label>
                <input type="email" autoFocus value={emailForm.to}
                  onChange={(e) => setEmailForm((f) => ({ ...f, to: e.target.value }))}
                  placeholder="recipient@example.com"
                  className="w-full mt-1 px-3 py-2 rounded border border-stone-300 text-sm" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider text-stone-500">Subject</label>
                <input type="text" value={emailForm.subject}
                  onChange={(e) => setEmailForm((f) => ({ ...f, subject: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded border border-stone-300 text-sm" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider text-stone-500">Message</label>
                <textarea rows={6} value={emailForm.body}
                  onChange={(e) => setEmailForm((f) => ({ ...f, body: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded border border-stone-300 text-sm resize-none" />
              </div>
            </div>
            <div className="p-5 border-t border-stone-200 flex justify-end gap-2">
              <button onClick={() => setEmailForm({ open: false, to: "", subject: "", body: "", sending: false })}
                className="px-4 py-2 rounded border border-stone-300 text-sm">Cancel</button>
              <button onClick={sendEmail} disabled={!emailForm.to.trim() || emailForm.sending}
                className="px-4 py-2 rounded bg-violet-600 text-white text-sm disabled:opacity-50 flex items-center gap-1">
                {emailForm.sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Send
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
