"use client";
import { Clock } from "lucide-react";
export default function WaitView({ onRefresh }: { onRefresh: () => void }) {
  return (
    <div className="card p-10 text-center space-y-4">
      <Clock size={36} className="mx-auto text-gray-300" />
      <h3 className="font-semibold text-gray-700">Nothing to judge right now</h3>
      <p className="text-sm text-gray-500 max-w-xs mx-auto">All available projects have been seen. Check back shortly or you may be done!</p>
      <button className="btn-secondary" onClick={onRefresh}>Refresh</button>
    </div>
  );
}
