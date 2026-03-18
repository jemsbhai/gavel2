"use client";
import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { loginWithSecret, setToken } from "@/lib/api";
import toast from "react-hot-toast";

export default function MagicLoginPage() {
  const router = useRouter();
  const params = useParams();
  const secret = params.secret as string;

  useEffect(() => {
    if (!secret) return;
    loginWithSecret(secret)
      .then((data) => { setToken(data.access_token); router.replace("/judge"); })
      .catch(() => { toast.error("Invalid or expired link"); router.replace("/login"); });
  }, [secret, router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500 text-sm animate-pulse">Signing you in...</p>
    </div>
  );
}
