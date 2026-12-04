"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft, Check, Sparkles } from "lucide-react";
import { AuthProvider, useAuth } from "@/components/auth/AuthContext";
import { useToast } from "@/components/ui/Toast";

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD", "JPY"];
const ACCOUNT_TYPES = [
  { id: "CHECKING", label: "Checking" },
  { id: "SAVINGS", label: "Savings" },
  { id: "CREDIT_CARD", label: "Credit card" },
  { id: "CASH", label: "Cash" },
];
const STEPS = ["Profile", "Accounts", "Monthly budget"];

function OnboardingContent() {
  const router = useRouter();
  const toast = useToast();
  const { user, isLoading, updateProfile } = useAuth();

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState("CHECKING");
  const [balance, setBalance] = useState("");
  const [budget, setBudget] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!user) router.replace("/login");
    else if (user.onboardedAt || user.isDemo) router.replace("/dashboard");
    else {
      setName((n) => n || user.name);
      setCurrency(user.defaultCurrency || "USD");
    }
  }, [user, isLoading, router]);

  if (isLoading || !user || user.onboardedAt || user.isDemo) {
    return <div className="flex h-screen items-center justify-center text-slate-400">Loading...</div>;
  }

  const post = async (url: string, body: unknown) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      throw new Error(json?.error?.message || "Request failed");
    }
  };

  const finish = async () => {
    setSaving(true);
    try {
      if (accountName.trim()) {
        await post("/api/v1/accounts", {
          name: accountName.trim(),
          type: accountType,
          currency,
          initialBalance: balance ? parseFloat(balance) : undefined,
        });
      }
      if (budget && parseFloat(budget) > 0) {
        await post("/api/v1/budgets", {
          name: "Monthly spending",
          period: "MONTHLY",
          limitAmount: parseFloat(budget),
          currency,
        });
      }
      await updateProfile({ name: name.trim() || user.name, defaultCurrency: currency, onboarded: true });
      toast.success("Your workspace is ready.");
      router.replace("/dashboard");
    } catch (err: any) {
      toast.error(err.message || "Could not finish setup. Try again.");
      setSaving(false);
    }
  };

  const input =
    "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-900";

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <ol className="flex items-center justify-center gap-2" aria-label="Setup progress">
          {STEPS.map((label, i) => (
            <li key={label} className="flex items-center gap-2 text-xs font-semibold">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                  i < step
                    ? "border-slate-900 bg-slate-900 text-white"
                    : i === step
                      ? "border-slate-900 text-slate-900"
                      : "border-slate-300 text-slate-400"
                }`}
              >
                {i < step ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              <span className={i === step ? "text-slate-900" : "text-slate-400"}>{label}</span>
              {i < STEPS.length - 1 && <span className="h-px w-5 bg-slate-300" />}
            </li>
          ))}
        </ol>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
          {step === 0 && (
            <>
              <div className="space-y-2">
                <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome to Penny</h1>
                <p className="text-sm text-slate-500">Set your name and the currency your reports use.</p>
              </div>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Display name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className={input} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Reporting currency</span>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={input}>
                  {CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </>
          )}

          {step === 1 && (
            <>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Add another account</h1>
                <p className="text-sm text-slate-500">
                  Penny already created Primary Checking and Cash Wallet for you. Add a savings account or card if
                  you use one, or skip this step.
                </p>
              </div>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Account name</span>
                <input
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Savings"
                  className={input}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Type</span>
                  <select value={accountType} onChange={(e) => setAccountType(e.target.value)} className={input}>
                    {ACCOUNT_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Opening balance</span>
                  <input
                    type="number"
                    step="0.01"
                    value={balance}
                    onChange={(e) => setBalance(e.target.value)}
                    placeholder="0.00"
                    className={input}
                  />
                </label>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Set a monthly budget</h1>
                <p className="text-sm text-slate-500">
                  Penny alerts you at 80% of this limit. Leave it empty to set budgets later.
                </p>
              </div>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Total monthly spending limit ({currency})</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="2000"
                  className={input}
                />
              </label>
            </>
          )}

          <div className="flex items-center justify-between pt-2">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            ) : (
              <span />
            )}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                disabled={step === 0 && !name.trim()}
                className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                Continue <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                disabled={saving}
                className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
              >
                {saving ? "Setting up..." : "Open my dashboard"} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <AuthProvider>
      <OnboardingContent />
    </AuthProvider>
  );
}
