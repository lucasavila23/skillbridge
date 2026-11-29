import { Card } from "@/components/ui";
import { LoginForm } from "@/components/forms";

export const metadata = { robots: { index: false } };

export default function ReviewerLogin() {
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Reviewer sign-in</h1>
      <Card>
        <LoginForm />
      </Card>
    </div>
  );
}
