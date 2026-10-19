"use client";

import { FormEvent, SubmitEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import AuthLayout from "@/components/AuthLayout";

export default function VerifyOtpPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(true);

  useEffect(() => {
    const pendingEmail = sessionStorage.getItem("pendingVerificationEmail");

    if (!pendingEmail) {
      toast.error("Please register first.");
      router.replace("/signup");
      return;
    }

    setEmail(pendingEmail);
    setCheckingEmail(false);
  }, [router]);

  const handleVerifyOtp = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!email) {
      toast.error("Email not found. Please register again.");
      router.replace("/signup");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      toast.error("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/verify-otp", {
        email,
        otp,
      });

      sessionStorage.removeItem("pendingVerificationEmail");

      toast.success(response.data?.message || "Email verified successfully!");

      router.replace("/chat");
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        "OTP verification failed. Please try again.";

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (checkingEmail) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Enter the 6-digit code sent to your email address"
      footer={""}
    >
      <div className="space-y-5">
        <p className="text-center text-sm text-gray-600">
          Verification email sent to{" "}
          <span className="break-all text-center font-medium text-gray-900">
            {email}
          </span>
        </p>

        <form onSubmit={handleVerifyOtp} className="space-y-5">
          <div>
            <label
              htmlFor="otp"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              One-time password
            </label>

            <input
              id="otp"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="Enter 6-digit OTP"
              required
              disabled={loading}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-center text-xl tracking-[0.5em] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full rounded-xl bg-violet-700 px-4 py-3 font-semibold text-white hover:bg-violet-800 disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>
      </div>
    </AuthLayout>
  );
}
