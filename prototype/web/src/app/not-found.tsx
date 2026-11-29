import Link from "next/link";
import { Card, button } from "@/components/ui";

export default function NotFound() {
  return (
    <Card className="space-y-3">
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-slate-600">
        This link doesn&apos;t match a result, certificate or challenge. Check that you copied the whole link: result and
        certificate links are long and easy to cut short.
      </p>
      <Link href="/" className={button}>See the challenges</Link>
    </Card>
  );
}
