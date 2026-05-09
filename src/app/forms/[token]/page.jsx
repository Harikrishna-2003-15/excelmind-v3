"use client";

import { useEffect, useState } from "react";
import { Loader2, AlertCircle, CheckCircle2, FileText } from "lucide-react";

export default function PublicFormPage({ params }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [submission, setSubmission] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    fetch(`/api/public/forms/${params.token}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, data: d })))
      .then(({ ok, data }) => {
        if (!ok) setError(data.error);
        else setForm(data.form);
      })
      .catch((e) => setError(e.message));
  }, [params.token]);

  const updateField = (name, value) => {
    setSubmission((s) => ({ ...s, [name]: value }));
    setValidationErrors((e) => { const c = { ...e }; delete c[name]; return c; });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true); setValidationErrors({});
    try {
      const res = await fetch(`/api/public/forms/${params.token}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submission),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setValidationErrors(data.errors);
        throw new Error(data.error || "Submission failed");
      }
      setSubmitted(true);
    } catch (e) {
      if (!Object.keys(validationErrors).length) alert(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen grid place-items-center bg-stone-100 p-4">
        <div className="max-w-md text-center bg-white rounded-lg border border-stone-200 p-8">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-serif text-2xl text-stone-900 mb-2">Form unavailable</h1>
          <p className="text-sm text-stone-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!form) {
    return <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-violet-600" /></div>;
  }

  if (submitted) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-to-br from-violet-50 to-fuchsia-50 p-4">
        <div className="max-w-md text-center bg-white rounded-xl border border-stone-200 p-8 shadow-lg">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <h1 className="font-serif text-2xl text-stone-900 mb-2">Submitted!</h1>
          <p className="text-stone-600 mb-6">{form.successMessage || "Thanks! Your submission has been recorded."}</p>
          <button onClick={() => { setSubmitted(false); setSubmission({}); }}
            className="text-sm text-violet-600 hover:text-violet-800">Submit another response</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 py-8 px-4">
      <div className="max-w-xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg border border-stone-200 overflow-hidden">
          <div className="px-6 py-5 bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              <span className="text-xs uppercase tracking-widest opacity-90">Form</span>
            </div>
            <h1 className="font-serif text-2xl mt-2">{form.title}</h1>
            {form.description && <p className="text-sm opacity-90 mt-1.5">{form.description}</p>}
          </div>

          <form onSubmit={submit} className="p-6 space-y-4">
            {form.fields.map((f) => (
              <FormField key={f.name} field={f} value={submission[f.name]}
                onChange={(v) => updateField(f.name, v)}
                error={validationErrors[f.name]} />
            ))}

            <button type="submit" disabled={submitting}
              className="w-full py-3 rounded bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 disabled:opacity-50 flex items-center justify-center gap-2 mt-6">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Submit
            </button>
          </form>
        </div>

        <div className="text-center mt-6 text-xs text-stone-500">
          Powered by <a href="/" className="text-violet-600 hover:underline">ExcelMind AI</a>
        </div>
      </div>
    </div>
  );
}

function FormField({ field, value, onChange, error }) {
  const common = `w-full px-3 py-2 rounded border text-sm bg-white ${error ? "border-red-400 focus:border-red-500" : "border-stone-300 focus:border-violet-400"} outline-none focus:ring-2 focus:ring-violet-200`;

  let input;
  switch (field.type) {
    case "boolean":
      input = (
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)}
            className="w-4 h-4" />
          <span className="text-sm text-stone-700">Yes</span>
        </label>
      );
      break;
    case "date":
      input = <input type="date" value={value || ""} onChange={(e) => onChange(e.target.value)} className={common} />;
      break;
    case "number":
    case "currency":
      input = <input type="number" value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={common} />;
      break;
    case "email":
      input = <input type="email" value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="you@example.com" className={common} />;
      break;
    case "phone":
      input = <input type="tel" value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={common} />;
      break;
    case "dropdown":
      input = (
        <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={common}>
          <option value="">— Select —</option>
          {(field.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
      break;
    default:
      input = <input type="text" value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={common} />;
  }

  return (
    <div>
      <label className="block text-sm font-medium text-stone-900 mb-1.5">
        {field.label || field.name}
        {field.required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {input}
      {error && <div className="mt-1 text-xs text-red-600">{error}</div>}
    </div>
  );
}
