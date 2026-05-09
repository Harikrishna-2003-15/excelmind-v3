"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser, SignInButton, SignedIn, SignedOut } from "@clerk/nextjs";
import { Loader2, Users, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";

export default function InvitePage({ params }) {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const [inv, setInv] = useState(null);
  const [error, setError] = useState("");
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    fetch(`/api/invitations/accept/${params.token}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, data: d })))
      .then(({ ok, data }) => {
        if (!ok) setError(data.error);
        else setInv(data.invitation);
      })
      .catch((e) => setError(e.message));
  }, [params.token]);

  const accept = async () => {
    setAccepting(true);
    try {
      const res = await fetch(`/api/invitations/accept/${params.token}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push("/settings/workspaces");
    } catch (e) {
      setError(e.message);
      setAccepting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 grid place-items-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-stone-200 overflow-hidden">
        <div className="px-6 py-5 bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white">
          <div className="font-serif text-xl">ExcelMind</div>
          <div className="text-[10px] tracking-[0.2em] uppercase opacity-90">AI Enterprise</div>
        </div>

        <div className="p-6">
          {!inv && !error && (
            <div className="text-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-violet-600 mx-auto mb-2" />
              <div className="text-sm text-stone-500">Loading invitation…</div>
            </div>
          )}

          {error && (
            <div className="text-center py-4">
              <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
              <h2 className="font-serif text-2xl text-stone-900 mb-2">Invitation problem</h2>
              <p className="text-sm text-stone-600 mb-5">{error}</p>
              <button onClick={() => router.push("/")} className="px-4 py-2 rounded bg-stone-900 text-white text-sm">
                Go to ExcelMind
              </button>
            </div>
          )}

          {inv && (
            <div>
              <div className="text-center mb-5">
                <Users className="w-10 h-10 text-violet-600 mx-auto mb-3" />
                <h2 className="font-serif text-2xl text-stone-900">You're invited!</h2>
                <p className="text-sm text-stone-600 mt-2">
                  <strong>{inv.inviterName}</strong> invited you to join
                </p>
                <div className="mt-3 px-4 py-2 inline-block rounded-lg bg-violet-50 border border-violet-200">
                  <div className="font-medium text-stone-900">{inv.workspaceName}</div>
                  <div className="text-xs text-stone-500 mt-0.5">as {inv.role.toLowerCase()}</div>
                </div>
              </div>

              <div className="text-xs text-stone-500 text-center mb-5">
                Sent to <span className="font-medium text-stone-700">{inv.email}</span>
              </div>

              <SignedOut>
                <div className="text-sm text-stone-600 text-center mb-3">
                  Sign in or create an account to accept this invitation.
                </div>
                <SignInButton mode="modal">
                  <button className="w-full py-2.5 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 flex items-center justify-center gap-2">
                    Sign in to accept <ArrowRight className="w-4 h-4" />
                  </button>
                </SignInButton>
              </SignedOut>

              <SignedIn>
                {isLoaded && user && user.emailAddresses?.[0]?.emailAddress?.toLowerCase() !== inv.email.toLowerCase() ? (
                  <div className="p-3 rounded bg-amber-50 border border-amber-200 text-sm text-amber-800">
                    You're signed in as <strong>{user.emailAddresses[0].emailAddress}</strong>, but this invitation was sent to <strong>{inv.email}</strong>. Sign out and sign back in with the right email to accept.
                  </div>
                ) : (
                  <button onClick={accept} disabled={accepting}
                    className="w-full py-2.5 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center justify-center gap-2">
                    {accepting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    Accept invitation
                  </button>
                )}
              </SignedIn>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
