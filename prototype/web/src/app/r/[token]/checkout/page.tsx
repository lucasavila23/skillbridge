import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getByResultToken, canChoose } from "@/lib/store";
import { getChallenge } from "@/lib/challenges";
import { chooseCertification } from "@/app/actions";
import { Card, button, buttonGhost, input } from "@/components/ui";

export const metadata = { robots: { index: false } };

/** Fake-door checkout: nothing is charged, confirming records "certify" and issues the certificate free. */
export default async function CheckoutPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const s = await getByResultToken(token);
  if (!s) notFound();
  // Already chosen, not approved, not passed: the result page shows the true state.
  // Also catches the re-render after confirming, since the action only revalidates.
  if (!canChoose(s)) redirect(`/r/${token}`);

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Checkout</h1>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">Order summary</h2>
        <div className="flex justify-between gap-4 text-sm">
          <div>
            <div className="font-medium text-slate-900">SkillBridge certificate</div>
            <div className="text-slate-600">{getChallenge(s.challengeId)?.title}</div>
            <div className="text-slate-600">For {s.name}</div>
          </div>
          <div className="font-mono">€15.00</div>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-3 font-semibold">
          <span>Total</span>
          <span className="font-mono">€15.00</span>
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">Payment</h2>
        <p role="note" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
          Pilot: payments are not live. No card is needed and you won&apos;t be charged. Your certificate is issued free.
        </p>
        <fieldset disabled className="space-y-3 opacity-60">
          <label className="block text-sm">
            <span className="mb-1 block text-slate-700">Card number</span>
            <input className={`${input} cursor-not-allowed bg-slate-100`} placeholder="1234 5678 9012 3456" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="mb-1 block text-slate-700">Expiry</span>
              <input className={`${input} cursor-not-allowed bg-slate-100`} placeholder="MM/YY" />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-slate-700">CVC</span>
              <input className={`${input} cursor-not-allowed bg-slate-100`} placeholder="123" />
            </label>
          </div>
        </fieldset>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row">
        <form action={chooseCertification}>
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="choice" value="certify" />
          <button className={`${button} w-full sm:w-auto`}>Confirm and get my certificate</button>
        </form>
        <Link href={`/r/${token}`} className={buttonGhost}>Back to my result</Link>
      </div>
    </div>
  );
}
