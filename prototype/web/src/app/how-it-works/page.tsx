import { Card } from "@/components/ui";
import { accuracy } from "@/lib/accuracy";

const steps = [
  ["Pick a challenge", "Each challenge publishes its brief, rubric and passing requirements before you start."],
  ["Submit your work", "Upload up to 5 plain-text code files and a README.md explaining your approach. Two attempts per challenge."],
  ["AI grades each criterion", "The AI scores every rubric criterion with a reason. Fixed rules, not the AI, turn those scores into pass or fail. Your files are treated as data: instructions written inside them are ignored."],
  ["An engineer reviews every pass", "A SkillBridge engineer checks your work and the AI’s scores. You’ll get a notification in your profile with their decision and a link to your feedback."],
  ["Choose to certify", "After approval you can certify for €15 (free during the pilot). Payment cannot buy a pass."],
  ["Share the certificate", "Your result stays private. Only the certificate link is public, and only if you choose to share it."],
];

export default function HowItWorks() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">How assessment works</h1>
      <ol className="space-y-3">
        {steps.map(([title, text], i) => (
          <li key={title}>
            <Card className="flex gap-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">{i + 1}</span>
              <div>
                <h2 className="font-semibold">{title}</h2>
                <p className="text-slate-600">{text}</p>
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <Card className="text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">How accurate is the grader?</h2>
        <p>
          Before release, we run the grader three times on each submission in a set our team labelled by hand,
          including one that tries to trick it. {accuracy()?.text ?? "The first scored run has not been completed yet."}
        </p>
      </Card>
    </div>
  );
}
