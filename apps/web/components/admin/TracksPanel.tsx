"use client";
import { useState } from "react";
import { type Track, createTrack, deleteTrack } from "@/lib/api";
import toast from "react-hot-toast";
import { Plus, Trash2 } from "lucide-react";

export default function TracksPanel({ tracks, onRefresh }: { tracks: Track[]; onRefresh: () => void }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", criteria: "", pairwise_weight: 0.5, criteria_weight: 0.5 });
  const [saving, setSaving] = useState(false);

  function handleWeightChange(field: "pairwise_weight" | "criteria_weight", val: number) {
    const other = field === "pairwise_weight" ? "criteria_weight" : "pairwise_weight";
    setForm({ ...form, [field]: val, [other]: Math.round((1 - val) * 100) / 100 });
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    try {
      const criteria = form.criteria.split(",").map(s => s.trim()).filter(Boolean);
      await createTrack({ name: form.name, description: form.description, criteria, pairwise_weight: form.pairwise_weight, criteria_weight: form.criteria_weight });
      setShowAdd(false);
      setForm({ name: "", description: "", criteria: "", pairwise_weight: 0.5, criteria_weight: 0.5 });
      onRefresh(); toast.success("Track created");
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  async function handleDelete(t: Track) {
    if (!confirm(`Delete track "${t.name}"?`)) return;
    try { await deleteTrack(t.id); onRefresh(); toast.success("Deleted"); }
    catch (e: any) { toast.error(e.message); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Tracks</h3>
        <button className="btn-primary text-sm" onClick={() => setShowAdd(!showAdd)}><Plus size={14} /> New track</button>
      </div>
      {showAdd && (
        <form onSubmit={handleAdd} className="card p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Track name *</label><input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></div>
            <div><label className="label">Description</label><input className="input" value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
            <div className="col-span-2">
              <label className="label">Criteria (comma-separated)</label>
              <input className="input" placeholder="Innovation, Technical Execution, Impact" value={form.criteria} onChange={e => setForm({...form, criteria: e.target.value})} />
              <p className="text-xs text-gray-400 mt-1">Leave blank for pairwise-only judging</p>
            </div>
          </div>
          <div>
            <label className="label">Ranking weights — pairwise: <strong>{form.pairwise_weight}</strong> / criteria: <strong>{form.criteria_weight}</strong></label>
            <input type="range" min={0} max={1} step={0.05} value={form.pairwise_weight} onChange={e => handleWeightChange("pairwise_weight", Number(e.target.value))} className="w-full accent-brand-600" />
            <div className="flex justify-between text-xs text-gray-400"><span>Pairwise only</span><span>50 / 50</span><span>Criteria only</span></div>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary text-sm" type="submit" disabled={saving}>{saving ? "Saving..." : "Create track"}</button>
            <button className="btn-ghost text-sm" type="button" onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </form>
      )}
      {tracks.length === 0 ? (
        <div className="card p-10 text-center text-gray-400 text-sm">No tracks yet. Tracks let you scope judges and projects, and configure per-track ranking criteria.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {tracks.map(t => (
            <div key={t.id} className="card p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-gray-900">{t.name}</h4>
                  {t.description && <p className="text-xs text-gray-500 mt-0.5">{t.description}</p>}
                </div>
                <button onClick={() => handleDelete(t)} className="btn-ghost p-1.5"><Trash2 size={13} className="text-red-400" /></button>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1.5">Criteria</p>
                {t.criteria.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {t.criteria.map(c => <span key={c} className="badge bg-brand-50 text-brand-700">{c}</span>)}
                  </div>
                ) : <span className="text-xs text-gray-400">None (pairwise only)</span>}
              </div>
              <p className="text-xs text-gray-500">Weights: pairwise <strong>{t.pairwise_weight}</strong> / criteria <strong>{t.criteria_weight}</strong></p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
