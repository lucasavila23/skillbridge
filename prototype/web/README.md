# SkillBridge web app (Phase 1)

## Test the review notification and certification flow

On the `after_submission` branch, run `npm ci` and `npm run dev` from `prototype/web` using Node.js 22. The local demo grader and in-memory store work with empty `GEMINI_API_KEY` and `MONGODB_URI`.

1. Open `/challenges/order-totals`, create a student account, and submit the three files in the [sample submission](examples/order-totals). Leave the **Awaiting review** page open, or close it and return to your profile later.
2. In a separate browser session, open `/reviewer/login`. The default local password is `dev-reviewer`. Open the student’s submission, enter the engineer’s name and feedback, and choose **Approve pass**.
3. In the student session, the open result updates automatically. **Profile → Review notifications** shows the decision and a **Certify for €15** link. Confirm the pilot checkout to issue the free, shareable certificate.
4. To test rejection, submit a second attempt and choose **Reject** with a reason. The notification links to the engineer’s feedback. Only an approved attempt can enter checkout.

## Run the grader on your computer

Use Node.js 22. From a checkout of the repository, run these commands in a terminal.

```bash
git fetch origin
git switch gemini_api
cd prototype/web
npm ci
cp -n .env.example .env.local
```

Open `.env.local` in a text editor and paste your own key after `GEMINI_API_KEY=`. Git ignores this file. The default model is `gemini-3.5-flash-lite`. [Get a Gemini key](https://aistudio.google.com/api-keys).

Run `npm run dev` and open the local URL printed in the terminal. Select **Calculate order totals for checkout**, click **Continue with Google** (a placeholder: any test name and email), and select `README.md`, `checkout.py` and `test_checkout.py` together from the [sample submission](examples/order-totals/README.md). Click **Submit for grading**. The result page shows four rubric scores and **Feedback (AI draft)**. A passing submission then goes to a reviewer.

`/api/health` shows the configured grader. With an empty key, local development uses the labelled demo grader. Local submissions use memory by default and reset on server restart. The local reviewer password is `dev-reviewer`.

## Deploy and test on Lucas’s Vercel project

1. Open the SkillBridge project in Lucas’s Vercel dashboard. Under **Settings**, confirm the connected repository is `lucasavila23/skillbridge`, the root directory is `prototype/web`, the framework is **Next.js** and Node.js is **22.x**. Use a **Preview** of `gemini_api` to test before merging.
2. Under **Settings → Environment Variables**, select **Preview** and scope the values to the `gemini_api` branch where available. Use the table below. Mark credentials as **Sensitive**. [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables).
3. Under **Deployments → Create Deployment**, enter the [GitHub branch URL](https://github.com/lucasavila23/skillbridge/tree/gemini_api) and deploy it as a Preview. If the branch already has a preview, redeploy it after saving the variables. [Deploy from a Git reference](https://vercel.com/docs/git).

| Variable | Value for the preview |
| --- | --- |
| `GEMINI_API_KEY` | The Skillbridge Google AI Studio key from the billing-enabled project. Transfer it privately using a password manager or have the key owner enter it directly in Vercel. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite`, the model used for the local test. |
| `MONGODB_URI` | Connect MongoDB Atlas to Lucas’s Vercel project for **Preview**, or enter an Atlas connection string with read/write access to the test database. |
| `MONGODB_DB` | Use a dedicated test database, for example `skillbridge_preview`. |
| `REVIEWER_PASSWORD` | Generate a private password for the reviewer login. |
| `SESSION_SECRET` | Generate a separate random secret, for example with `openssl rand -hex 32`. |

### Verify one live grade

1. On the new preview URL, open `/api/health`. Expect `"db":"up"` and `"grader":"gemini:gemini-3.5-flash-lite"`. This checks the database connection and grader configuration without calling Gemini. If the grader is `none`, check the key’s Preview and branch scope and redeploy. If the database is `memory` or `down`, check the Atlas variable, database permissions and connectivity.
2. Open `/challenges/order-totals` on that same preview. Sign in with **Continue with Google** (placeholder: any test name and email) and upload all three files from [examples/order-totals](examples/order-totals) together. Click **Submit for grading** once. This uses the team’s Gemini credits. Four rubric scores and **Feedback (AI draft)** confirm a live grade. Open `/reviewer/login` with the preview reviewer password to review a passing submission.
3. From the deployment, choose **Share → Anyone with the link** and copy the share link. Open it in a private browser window to verify teammate access. Share the challenge with testers and keep individual result links private. [Sharing a preview](https://vercel.com/docs/deployments/sharing-deployments).

Before sharing the Gemini-backed app with students in Madrid, use a Google Cloud project with active billing as required for API clients made available to users in the EEA. [Gemini API terms](https://aistudio.google.com/docs/terms#use-restrictions).

## Development checks

Use `npm test`, `npm run lint` and `npm run build` from this directory.

What is built and what is next: [../../docs/build-log.md](../../docs/build-log.md).
