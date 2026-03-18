"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { setAdminCreds, getStats } from "@/lib/api";
import toast from "react-hot-toast";

export default function AdminLoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = (e.currentTarget.elements.namedItem("password") as HTMLInputElement).value;
    setLoading(true);
    try {
      setAdminCreds("admin", password);
      await getStats();
      router.replace("/admin");
    } catch { toast.error("Incorrect password"); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="card w-full max-w-sm p-8">
        <h1 className="text-xl font-semibold mb-6">Admin login</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Password</label>
            <input name="password" type="password" className="input" autoFocus />
          </div>
          <button className="btn-primary w-full" disabled={loading}>{loading ? "Checking..." : "Sign in"}</button>
        </form>
      </div>
    </div>
  );
}
