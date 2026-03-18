"use client";
import { Lock } from "lucide-react";
export default function ClosedView({ message }: { message: string }) {
  return (
    <div className="card p-10 text-center space-y-4">
      <Lock size={36} className="mx-auto text-gray-300" />
      <p className="text-sm text-gray-600 max-w-xs mx-auto">{message}</p>
    </div>
  );
}
