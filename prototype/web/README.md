# SkillBridge web app (Phase 1)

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

Run `npm run dev` and open the local URL printed in the terminal. Select **Calculate order totals for checkout**, enter a test name and email, and select `README.md`, `checkout.py` and `test_checkout.py` together from the [sample submission](examples/order-totals/README.md). Click **Submit for grading**. The result page shows four rubric scores and **Feedback (AI draft)**. A passing submission then goes to a reviewer.

`/api/health` shows the configured grader. With an empty key, local development uses the labelled demo grader. Local submissions use memory by default and reset on server restart. The local reviewer password is `dev-reviewer`.

## Share one test URL

Deploy the `gemini_api` branch to a Vercel Preview with the project root set to `prototype/web` and Node.js 22.x. In the project's **Settings → Environment Variables**, set `GEMINI_API_KEY`, an Atlas `MONGODB_URI` for persistent results, a private `REVIEWER_PASSWORD` and a separate random `SESSION_SECRET` for **Preview**. Redeploy the branch after saving the settings. Give testers access to the preview URL. They only need a browser, plus the files they want to submit. [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables).

Before sharing the Gemini-backed app with students in Madrid, use a Google Cloud project with active billing as required for API clients made available to users in the EEA. [Gemini API terms](https://aistudio.google.com/docs/terms#use-restrictions).

## Development checks

Use `npm test`, `npm run lint` and `npm run build` from this directory.

What is built and what is next: [../../docs/build-log.md](../../docs/build-log.md).
