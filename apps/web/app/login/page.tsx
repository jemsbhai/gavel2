"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { loginWithSecret, setToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const secret = (e.currentTarget.elements.namedItem("secret") as HTMLInputElement).value.trim();
    if (!secret) return;
    setLoading(true);
    try {
      const data = await loginWithSecret(secret);
      setToken(data.access_token);
      router.replace("/judge");
    } catch (err: any) {
      toast.error(err.message ?? "Invalid link");
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 to-white p-4">
      <div className="card w-full max-w-md p-8">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 text-white text-2xl font-bold mb-4">G</div>
          <h1 className="text-2xl font-semibold text-gray-900">Gavel 2.0</h1>
          <p className="text-gray-500 text-sm mt-1">Enter your magic link to start judging</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="secret">Magic link / secret</label>
            <input id="secret" name="secret" className="input" placeholder="Paste your link or secret code..." autoFocus />
            <p className="text-xs text-gray-400 mt-1.5">Check your email for a link like <span className="font-mono">/login/abc123</span></p>
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading}>{loading ? "Signing in..." : "Sign in"}</button>
        </form>
      </div>
    </div>
  );
}
