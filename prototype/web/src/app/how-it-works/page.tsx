import { Card } from "@/components/ui";
import { accuracy } from "@/lib/accuracy";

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
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">{i + 1}</span>
              <div>
                <h2 className="font-semibold">{title}</h2>
                <p className="text-slate-600">{text}</p>
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <Card className="space-y-2 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">Live sessions</h2>
        <p>
          A challenge is taken in one sitting of up to 90 minutes, in an editor in your browser, with an AI helper
          that gives hints but not answers.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your camera must stay on, but nothing is recorded or uploaded. We only note when it turns off and on.</li>
          <li>We log when you leave the tab and for how long, each paste (which file, how many characters and lines), how much you type, when you run code, your chat with the helper, and a copy of your files at most once a minute.</li>
          <li>The reviewer sees these alongside your work, as context. They never fail a submission automatically.</li>
        </ul>
      </Card>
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
