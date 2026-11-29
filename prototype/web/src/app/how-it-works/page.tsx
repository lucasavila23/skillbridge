import { Card } from "@/components/ui";

const steps = [
  ["Pick a challenge", "Each challenge publishes its brief, rubric and passing requirements before you start."],
  ["Submit your work", "Upload up to 5 plain-text code files and a README.md explaining your approach. Two attempts per challenge."],
  ["AI grades each criterion", "The AI scores every rubric criterion with a reason. Fixed rules, not the AI, turn those scores into pass or fail. Your files are treated as data: instructions written inside them are ignored."],
  ["A person reviews every pass", "A SkillBridge reviewer reads your work and the AI's scores, edits the feedback, and approves or rejects the pass."],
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
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">{i + 1}</span>
              <div>
                <h2 className="font-semibold">{title}</h2>
                <p className="text-slate-600">{text}</p>
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <Card className="text-sm text-slate-600">
        {/* Task E5: replace with the newest scored run from evals/runs/. */}
        <h2 className="font-semibold text-slate-900">How accurate is the grader?</h2>
        <p>We check the AI against a set of submissions labelled by people before every release. Results are published here once the first scored run is complete.</p>
      </Card>
    </div>
  );
}
