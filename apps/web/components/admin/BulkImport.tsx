"use client";
import { useRef, useState } from "react";
import { getAdminCreds, type Track } from "@/lib/api";
import toast from "react-hot-toast";
import { Upload } from "lucide-react";

export default function BulkImport({ type, tracks, onDone }: { type: "items" | "annotators"; tracks: Track[]; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [trackId, setTrackId] = useState("");
  const [loading, setLoading] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const API = process.env.NEXT_PUBLIC_API_URL ?? "";
  const hint = type === "items" ? "name, location, description" : "name, email, description";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const creds = getAdminCreds();
    if (!creds) { toast.error("Not authenticated"); setLoading(false); return; }
    const formData = new FormData();
    if (fileRef.current?.files?.[0]) formData.append("file", fileRef.current.files[0]);
    else if (textRef.current?.value) formData.append("csv_data", textRef.current.value);
    else { toast.error("No data provided"); setLoading(false); return; }
    if (trackId) formData.append("track_id", trackId);
    try {
      const res = await fetch(`${API}/admin/${type}/bulk`, {
        method: "POST",
        headers: { Authorization: `Basic ${btoa(`${creds.username}:${creds.password}`)}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail ?? "Upload failed");
      toast.success(`Imported ${data.created} ${type}`);
      if (data.errors?.length) toast.error(`${data.errors.length} row errors`);
      setOpen(false); onDone();
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  }

  return (
    <>
      <button className="btn-secondary text-sm" onClick={() => setOpen(!open)}><Upload size={14} /> Import CSV</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="card w-full max-w-md p-6 space-y-4">
            <h3 className="font-semibold">Bulk import {type}</h3>
            <p className="text-xs text-gray-500">CSV columns: {hint}</p>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="label">Paste CSV</label>
                <textarea ref={textRef} className="input font-mono text-xs" rows={5} placeholder={type === "items" ? "Proj Alpha,Table 1,Cool project\nProj Beta,Table 2,Another one" : "Alice Smith,alice@example.com,ML expert"} />
              </div>
              <p className="text-xs text-gray-400 text-center">or</p>
              <div><label className="label">Upload .csv file</label><input ref={fileRef} type="file" accept=".csv" className="text-sm text-gray-600" /></div>
              {tracks.length > 0 && (
                <div><label className="label">Assign to track</label>
                  <select className="input" value={trackId} onChange={e => setTrackId(e.target.value)}>
                    <option value="">No track</option>
                    {tracks.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              )}
              <div className="flex gap-2">
                <button className="btn-primary text-sm flex-1" type="submit" disabled={loading}>{loading ? "Importing..." : "Import"}</button>
                <button className="btn-ghost text-sm" type="button" onClick={() => setOpen(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
