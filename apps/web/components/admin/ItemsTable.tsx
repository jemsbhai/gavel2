"use client";
import { useState } from "react";
import { type Item, type Track, updateItem, deleteItem, createItem } from "@/lib/api";
import toast from "react-hot-toast";
import { Plus, Trash2, Eye, EyeOff, Star } from "lucide-react";
import BulkImport from "./BulkImport";

export default function ItemsTable({ items, tracks, onRefresh }: { items: Item[]; tracks: Track[]; onRefresh: () => void }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", location: "", description: "", track_id: "" });
  const [saving, setSaving] = useState(false);

  async function handleToggleActive(item: Item) {
    try { await updateItem(item.id, { active: !item.active }); onRefresh(); }
    catch (e: any) { toast.error(e.message); }
  }
  async function handleTogglePrioritized(item: Item) {
    try { await updateItem(item.id, { prioritized: !item.prioritized }); onRefresh(); }
    catch (e: any) { toast.error(e.message); }
  }
  async function handleDelete(item: Item) {
    if (!confirm(`Delete "${item.name}"?`)) return;
    try { await deleteItem(item.id); onRefresh(); toast.success("Deleted"); }
    catch (e: any) { toast.error(e.message); }
  }
  async function handleAdd(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    try {
      await createItem({ name: form.name, location: form.location, description: form.description, track_id: form.track_id ? Number(form.track_id) : null });
      setForm({ name: "", location: "", description: "", track_id: "" });
      setShowAdd(false); onRefresh(); toast.success("Project added");
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">{items.length} projects</h3>
        <div className="flex gap-2">
          <BulkImport type="items" tracks={tracks} onDone={onRefresh} />
          <button className="btn-primary text-sm" onClick={() => setShowAdd(!showAdd)}><Plus size={14} /> Add project</button>
        </div>
      </div>
      {showAdd && (
        <form onSubmit={handleAdd} className="card p-5 grid grid-cols-2 gap-3">
          <div className="col-span-2 md:col-span-1"><label className="label">Name *</label><input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></div>
          <div className="col-span-2 md:col-span-1"><label className="label">Location *</label><input className="input" value={form.location} onChange={e => setForm({...form, location: e.target.value})} required /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea className="input" rows={2} value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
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
              {["ID","Name","Location","mu","Priority","Active","Delete"].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {items.map((item) => (
              <tr key={item.id} className={!item.active ? "opacity-40" : ""}>
                <td className="px-4 py-3 text-gray-400">{item.id}</td>
                <td className="px-4 py-3 font-medium text-gray-900">{item.name}</td>
                <td className="px-4 py-3 text-gray-500">{item.location}</td>
                <td className="px-4 py-3 text-gray-600">{item.mu.toFixed(3)}</td>
                <td className="px-4 py-3">
                  <button onClick={() => handleTogglePrioritized(item)} className="btn-ghost p-1.5">
                    <Star size={14} className={item.prioritized ? "text-yellow-500 fill-yellow-500" : "text-gray-300"} />
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => handleToggleActive(item)} className="btn-ghost p-1.5">
                    {item.active ? <Eye size={14} className="text-green-600" /> : <EyeOff size={14} className="text-gray-400" />}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => handleDelete(item)} className="btn-ghost p-1.5"><Trash2 size={14} className="text-red-400" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
