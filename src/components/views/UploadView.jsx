"use client";

import { useRef, useState } from "react";
import { Upload, AlertTriangle, Loader2 } from "lucide-react";

export default function UploadView({ onLoad, error, loading }) {
  const inputRef = useRef();
  const [drag, setDrag] = useState(false);
  return (
    <div className="max-w-3xl mx-auto py-12 px-6">
      <div className="text-center mb-10">
        <h1 className="font-serif text-5xl mb-3 text-stone-900">Drop a spreadsheet.<br /><span className="italic text-violet-700">Get answers.</span></h1>
        <p className="text-stone-600 max-w-lg mx-auto">Files are saved to your account so you can come back to them anytime.</p>
      </div>

      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
           onDragLeave={() => setDrag(false)}
           onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) onLoad(e.dataTransfer.files[0]); }}
           className={`border-2 border-dashed rounded-2xl p-16 text-center transition cursor-pointer
             ${drag ? "border-violet-500 bg-violet-50" : "border-stone-300 hover:border-stone-400 bg-white"}`}
           onClick={() => inputRef.current?.click()}>
        <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv"
          onChange={(e) => e.target.files[0] && onLoad(e.target.files[0])} className="hidden" />
        {loading ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-10 h-10 text-violet-600 animate-spin" />
            <div className="text-stone-700">Uploading and parsing…</div>
          </div>
        ) : (
          <>
            <Upload className="w-12 h-12 text-stone-400 mx-auto mb-4" />
            <div className="text-lg text-stone-700 mb-1">Drop your file here or click to browse</div>
            <div className="text-sm text-stone-500">.xlsx, .xls, .csv — max 25MB</div>
          </>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
        </div>
      )}
    </div>
  );
}
