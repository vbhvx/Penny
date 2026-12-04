"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AuthProvider } from "@/components/auth/AuthContext";
import { AppShell } from "@/components/layout/AppShell";
import { useToast } from "@/components/ui/Toast";

interface TransactionDetail {
  id: string;
  originalDescription: string;
  normalizedMerchant: string | null;
  amount: string;
  currency: string;
  transactionDate: string;
  transactionType: string;
  status: string;
  needsReview: boolean;
  notes: string | null;
  account: { name: string };
  category: { name: string } | null;
  auditEvents: { id: string; action: string; reason: string | null; createdAt: string }[];
}

function DetailContent() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const [tx, setTx] = useState<TransactionDetail | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/v1/transactions/${id}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error?.message || "Transaction not found");
        setTx(json.data);
        setNotes(json.data.notes ?? "");
      })
      .catch((e) => setError(e.message));
  }, [id]);

  const saveNotes = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/transactions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notes.trim() || null }),
      });
      if (!res.ok) throw new Error((await res.json()).error?.message || "Could not save the note");
      setTx((t) => (t ? { ...t, notes: notes.trim() || null } : t));
      toast.success("Note saved.");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const money = (t: TransactionDetail) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: t.currency }).format(Number(t.amount));

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          href="/transactions"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All transactions
        </Link>

        {error && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">{error}</div>
        )}

        {!error && !tx && <div className="py-12 text-center text-sm text-slate-400">Loading...</div>}

        {tx && (
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">{tx.normalizedMerchant || tx.originalDescription}</h1>
                  {tx.normalizedMerchant && <p className="text-xs text-slate-400">{tx.originalDescription}</p>}
                </div>
                <p className="text-xl font-bold tabular-nums text-slate-900">{money(tx)}</p>
              </div>
              <dl className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
                {[
                  ["Date", new Date(tx.transactionDate).toLocaleDateString()],
                  ["Account", tx.account.name],
                  ["Category", tx.category?.name ?? "Uncategorised"],
                  ["Status", tx.needsReview ? `${tx.status} (needs review)` : tx.status],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-slate-400 mb-0.5">{k}</dt>
                    <dd className="font-semibold text-slate-900">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Notes</h2>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Add a note about this transaction"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
              <button
                onClick={saveNotes}
                disabled={saving || notes.trim() === (tx.notes ?? "")}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                {saving ? "Saving..." : "Save note"}
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">History</h2>
              {tx.auditEvents.length === 0 ? (
                <p className="text-xs text-slate-400">No changes recorded yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-xs">
                  {tx.auditEvents.map((e) => (
                    <li key={e.id} className="flex items-center justify-between py-2">
                      <span className="font-semibold text-slate-800">
                        {e.action.replace(/_/g, " ").toLowerCase()}
                        {e.reason ? <span className="font-normal text-slate-500"> · {e.reason}</span> : null}
                      </span>
                      <span className="text-slate-400">{new Date(e.createdAt).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function TransactionDetailPage() {
  return (
    <AuthProvider>
      <DetailContent />
    </AuthProvider>
  );
}
