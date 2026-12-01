import { getByCertToken } from "@/lib/store";
import { getChallenge } from "@/lib/challenges";

// Printable A4 certificate. The browser's "Save as PDF" makes the file, so no PDF library or headless browser is needed.
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const date = (d: Date) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const s = await getByCertToken(token);
  const c = s && getChallenge(s.challengeId);
  if (!s?.certificate || !c || !s.review) return new Response("Not found", { status: 404 });

  const max = c.rubric.reduce((n, r) => n + r.maxScore, 0);
  const total = s.assessment.scores?.reduce((n, x) => n + x.score, 0) ?? 0;
  const atMax = c.rubric.filter((r) => s.assessment.scores?.find((x) => x.criterionId === r.id)?.score === r.maxScore).length;
  const reviewer = esc(s.review.reviewerName ?? "SkillBridge reviewer");
  const url = new URL(`/c/${token}`, req.url);
  const how = s.session ? "completed in a timed live coding session, graded" : "graded";

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(s.name)} · SkillBridge certificate</title>
<meta name="robots" content="noindex">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Inter:wght@400;500;600&family=Great+Vibes&display=swap" rel="stylesheet">
<style>
@page{size:A4 landscape;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{background:#e2e8f0}
body{margin:0;font-family:Inter,sans-serif;color:#0f172a;background:#e2e8f0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bar{width:297mm;margin:0 auto;padding:4mm 0;display:flex;justify-content:space-between;align-items:center;font:14px Inter,sans-serif;background:#e2e8f0}
.bar button{background:#059669;color:#fff;border:0;border-radius:8px;padding:8px 16px;font:600 14px Inter,sans-serif;cursor:pointer}
@media print{html,body{background:#fff}.bar{display:none}}
.page{position:relative;width:297mm;height:210mm;padding:11mm;margin:0 auto;background:#fff}
.frame{position:relative;height:100%;border:2.5px solid #047857;padding:3.5mm}
.inner{height:100%;border:1px solid #a7f3d0;padding:12mm 18mm 9mm;display:flex;flex-direction:column;align-items:center;text-align:center;background:radial-gradient(circle at 50% 42%,rgba(16,185,129,.07),transparent 60%)}
.corner{position:absolute;width:16mm;height:16mm;border-color:#047857;border-style:solid}
.tl{top:-1px;left:-1px;border-width:5px 0 0 5px}.tr{top:-1px;right:-1px;border-width:5px 5px 0 0}
.bl{bottom:-1px;left:-1px;border-width:0 0 5px 5px}.br{bottom:-1px;right:-1px;border-width:0 5px 5px 0}
.brand{font-weight:600;font-size:19pt;letter-spacing:-.3px}.brand span{color:#059669}
.kicker{margin-top:7mm;font-size:9.5pt;letter-spacing:4px;text-transform:uppercase;color:#047857;font-weight:600}
h1{font-family:'Cormorant Garamond',serif;font-weight:600;font-size:38pt;margin-top:1.5mm;letter-spacing:.5px}
.lead{margin-top:5mm;font-size:11pt;color:#475569}
.name{font-family:'Cormorant Garamond',serif;font-weight:700;font-size:40pt;margin-top:2mm;padding:0 14mm 1mm;border-bottom:1px solid #cbd5e1}
.what{margin-top:5mm;font-size:12pt;color:#334155;max-width:200mm;line-height:1.5}.what b{color:#0f172a}
.stats{display:flex;gap:9mm;margin-top:6mm}
.stat{border:1px solid #d1fae5;background:#f0fdf4;border-radius:3mm;padding:2.5mm 6mm;min-width:38mm}
.stat .v{font-weight:600;font-size:14pt}.stat .l{font-size:7.5pt;color:#64748b;text-transform:uppercase;letter-spacing:1.2px;margin-top:.5mm}
.foot{margin-top:auto;width:100%;display:flex;align-items:flex-end;justify-content:space-between}
.sig{width:72mm;text-align:center}
.sig .hand{font-family:'Great Vibes',cursive;font-size:27pt;color:#1e3a8a;line-height:1;transform:rotate(-3deg);height:13mm}
.sig .line{border-top:1px solid #0f172a;margin-top:1mm;padding-top:1.5mm;font-size:9pt;font-weight:600}
.sig .role{font-size:8pt;color:#64748b;margin-top:.5mm}
.seal{width:31mm;height:31mm;border-radius:50%;background:#047857;color:#ecfdf5;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 0 2mm #fff,0 0 0 2.6mm #047857;font-size:6.5pt;letter-spacing:1.5px;text-transform:uppercase;font-weight:600}
.seal .big{font-family:'Cormorant Garamond',serif;font-size:17pt;letter-spacing:0;text-transform:none;margin:.5mm 0}
.verify{width:72mm;text-align:left;font-size:7.5pt;color:#475569;line-height:1.45}.verify b{color:#0f172a;font-size:8pt}
.id{font-family:ui-monospace,Menlo,monospace;font-size:7pt;color:#0f172a;word-break:break-all}
.note{margin-top:4mm;font-size:7pt;color:#94a3b8}
</style></head><body>
<div class="bar"><span>In the print dialog choose <b>Save as PDF</b>.</span><button onclick="print()">Download PDF</button></div>
<div class="page"><div class="frame">
<div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
<div class="inner">
 <div class="brand">Skill<span>Bridge</span></div>
 <div class="kicker">Verified skill certificate</div>
 <h1>Certificate of Achievement</h1>
 <div class="lead">This certifies that</div>
 <div class="name">${esc(s.name)}</div>
 <div class="what">has passed the challenge <b>${esc(c.title)}</b> (${esc(c.role)}),<br>${how} against a published rubric and approved by a human reviewer.</div>
 <div class="stats">
  <div class="stat"><div class="v">${total} / ${max}</div><div class="l">Rubric score</div></div>
  <div class="stat"><div class="v">${atMax} of ${c.rubric.length}</div><div class="l">Criteria at maximum</div></div>
  <div class="stat"><div class="v">${date(s.certificate.issuedAt)}</div><div class="l">Issued</div></div>
 </div>
 <div class="foot">
  <div class="sig"><div class="hand">${reviewer.replace(/\s*\(.*\)$/, "")}</div><div class="line">${reviewer}</div><div class="role">Reviewer, approved the pass</div></div>
  <div class="seal"><div>SkillBridge</div><div class="big">Verified</div><div>${new Date(s.certificate.issuedAt).getFullYear()}</div></div>
  <div class="verify"><b>Verify this certificate</b><br>Open:<br><span class="id">${esc(url.host + url.pathname)}</span></div>
 </div>
 <div class="note">Example challenge written by the SkillBridge team, not supplied by a company · Pilot prototype, IE University (Rapid Prototyping with AI) · The online record is authoritative.</div>
</div></div></div>
<script>document.fonts.ready.then(() => print())</script>
</body></html>`;

  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" } });
}
