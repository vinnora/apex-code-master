# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Freshers and job seekers**, mostly in India, preparing for Salesforce developer interviews and first jobs.
- **Salesforce admins moving into development**, learning Apex step by step.
- **Working Salesforce developers** sharpening skills: async Apex, governor limits, integrations.
- **Training institutes and trainers** who give students the problems as practice.

The job in every case: write Apex for a realistic task, find out quickly whether it is right, and keep moving up in difficulty.

## Product Purpose

Apex Code Master is a LeetCode-style practice site for Salesforce Apex, powered by Vinnora. Learners pick a problem, write Apex in the browser, and Compile or Run it against hidden tests. Success means learners solve problems steadily, climb the levels, and come back.

## Positioning

- **Real org, instantly.** Code compiles and runs in a real Salesforce org, so errors, governor limits and DML behave exactly as at work. Visitors can run code without signing in (a shared practice org); every run is rolled back.
- **Indian business cases.** Problems are built on real work: GST billing, stock across warehouses, courses and enrollments, attendance and payroll.
- **Game-like progress.** Three levels (Beginner, Intermediate, Master), five stages each that unlock in order, points per problem; streaks and profiles are planned.
- **Orbi and the Vinnora brand.** A friendly mascot-led experience that makes practice feel less dry.

## Operating Context

- Learners practise in short sessions on laptops and desktops; the problem workspace is a split brief + code editor.
- Anonymous runs use the shared "runner" practice org. To save progress, a learner connects their own Developer Edition org or Trailhead playground, which first needs the Apex Code Master package installed (the `/connect` page walks through it).
- Many problems use a practice data model of 12 `ACM_` custom objects, installable in one click from the app.

## Capabilities and Constraints

- 150 problems: 50 per level, 5 stages of 10. Points: Beginner 50, Intermediate 100, Master 200 per problem.
- Compile (check only) and Run (execute tests); results show per-test pass/fail, compile errors with line numbers, runtime errors and missing-object prompts.
- Apex only runs inside Salesforce; there is no offline compiler. A browser-side syntax check is possible but not built.
- Only Developer Edition orgs, Trailhead playgrounds and sandboxes may connect; production orgs are refused.
- Progress is stored in the browser today; server-side accounts linked to the learner's Salesforce identity are planned.
- Business model: free now; a premium tier (more problems, certificates) is planned but undecided.

## Brand Commitments

- Product name **Apex Code Master**, "powered by Vinnora" (Vinnorasoft Tech Solutions Pvt Ltd, vinnora.com).
- Vinnora logos: `public/brand/vinnora-logo.svg` for light theme, `public/brand/vinnora-logo-white.svg` for dark theme. These are the current logos (the model sheet's lowercase wordmark is not).
- Vinnora "Wild Orbit" identity. Brand colours from the mascot model sheet: Vinnora Orange #F36B21, Midnight Navy #17243A, Warm Porcelain #FAF8F5, Peach #FFF0E5, Graphite #252B33.
- **Keep the existing look.** The owner reviewed redesign directions (Dec 2026) and chose to keep the current UX and visual style: changes are refinements (alignment, spacing, Vinnora logos, Orbi), not a new visual world.
- Mascot **Orbi**: a chibi 3D pangolin with orange and navy leaf-shaped scales. Model sheet and existing poses are in the owner's Downloads folder; the prompt pack for further poses is `docs/brand/mascot-prompts.md`. Orbi is the key to representing the brand and should react to what the learner does.

## Evidence on Hand

- 150 written problems with tests (`src/lib/problems*.ts`); practice data model (`src/lib/dataModel.ts`, `salesforce/`).
- Mascot model sheet and about 9 rendered Orbi poses (greeting, laptop, jumping, thoughtful, pointing up, blank sign, winking, maintenance crew, gear console).
- No users, testimonials, completion statistics or partner institutes to cite yet. Do not invent any.

## Product Principles

1. **Practice first.** A visitor can open a problem and run code in seconds, with no sign-up wall.
2. **Feedback is the product.** Every Compile and Run answers "what happened and what next" clearly, with Orbi reacting.
3. **Real Salesforce, real work.** Keep problems grounded in real orgs and real Indian business scenarios.
4. **Progress you can feel.** Levels, stages, points and streaks make steady practice rewarding.
5. **Friendly, never childish.** Orbi adds warmth; the coding surfaces stay precise and professional for working developers.

## Accessibility & Inclusion

Learners include non-native English speakers: plain, short copy. Mascot reactions and motion must respect reduced-motion settings and never be the only signal of a result.
