"use client";
import { useState } from "react";
import { type Annotator, type Track, updateAnnotator, deleteAnnotator, createAnnotator } from "@/lib/api";
import toast from "react-hot-toast";
import { Plus, Trash2, UserCheck, UserX } from "lucide-react";
import BulkImport from "./BulkImport";

export default function JudgesTable({ judges, tracks, onRefresh }: { judges: Annotator[]; tracks: Track[]; onRefresh: () => void }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", description: "", track_id: "" });
  const [saving, setSaving] = useState(false);
  const trackMap = Object.fromEntries(tracks.map(t => [t.id, t.name]));

  async function handleToggle(j: Annotator) {
    try { await updateAnnotator(j.id, { active: !j.active }); onRefresh(); }
    catch (e: any) { toast.error(e.message); }
  }
  async function handleDelete(j: Annotator) {
    if (!confirm(`Delete judge "${j.name}"?`)) return;
    try { await deleteAnnotator(j.id); onRefresh(); toast.success("Deleted"); }
    catch (e: any) { toast.error(e.message); }
  }
  async function handleAdd(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    try {
      await createAnnotator({ name: form.name, email: form.email, description: form.description, track_id: form.track_id ? Number(form.track_id) : null });
      setForm({ name: "", email: "", description: "", track_id: "" });
      setShowAdd(false); onRefresh(); toast.success("Judge added");
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">{judges.length} judges</h3>
        <div className="flex gap-2">
          <BulkImport type="annotators" tracks={tracks} onDone={onRefresh} />
          <button className="btn-primary text-sm" onClick={() => setShowAdd(!showAdd)}><Plus size={14} /> Add judge</button>
        </div>
      </div>
      {showAdd && (
        <form onSubmit={handleAdd} className="card p-5 grid grid-cols-2 gap-3">
          <div><label className="label">Name *</label><input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></div>
          <div><label className="label">Email *</label><input className="input" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required /></div>
          <div><label className="label">Description</label><input className="input" value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
          {tracks.length > 0 && (
            <div><label className="label">Track</label>
              <select className="input" value={form.track_id} onChange={e => setForm({...form, track_id: e.target.value})}>
                <option value="">No track</option>
                {tracks.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}
          <div className="col-span-2 flex gap-2">
            <button className="btn-primary text-sm" type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            <button className="btn-ghost text-sm" type="button" onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </form>
      )}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              {["ID","Name","Email","Track","alpha/beta","Active","Delete"].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {judges.map((j) => (
              <tr key={j.id} className={!j.active ? "opacity-40" : ""}>
                <td className="px-4 py-3 text-gray-400">{j.id}</td>
                <td className="px-4 py-3 font-medium text-gray-900">{j.name}</td>
                <td className="px-4 py-3 text-gray-500">{j.email}</td>
                <td className="px-4 py-3 text-gray-500">{j.track_id ? (trackMap[j.track_id] ?? j.track_id) : "-"}</td>
                <td className="px-4 py-3 text-xs text-gray-400 font-mono">{j.alpha.toFixed(1)}/{j.beta.toFixed(1)}</td>
                <td className="px-4 py-3">
                  <button onClick={() => handleToggle(j)} className="btn-ghost p-1.5">
                    {j.active ? <UserCheck size={14} className="text-green-600" /> : <UserX size={14} className="text-gray-400" />}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => handleDelete(j)} className="btn-ghost p-1.5"><Trash2 size={14} className="text-red-400" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
