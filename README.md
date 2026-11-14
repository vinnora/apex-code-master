# Apex Code Master

**Powered by Vinnora** (Vinnorasoft Tech Solutions Pvt Ltd, www.vinnora.com)

Real-world Salesforce Apex practice in three levels — Beginner, Intermediate and Master, 50 problems each (150 in total), getting gradually harder within each level and grouped into five stages of ten. Every problem is Salesforce work: no general puzzles.

| Level | Covers |
| --- | --- |
| Beginner | sObjects and custom objects; insert, update, delete, undelete and upsert (including by external Id); basic SOQL; Lists, Sets and Maps of records; DmlException; courses, products, attendance, leave and payments |
| Intermediate | Relationship, aggregate, semi-join and anti-join SOQL, describe calls, safe dynamic SOQL and LIKE search, partial-success DML, savepoints, custom exceptions, trigger handlers, roll-ups, invoice totals, stock transfers, GPA, payroll, lead conversion |
| Master | Sync vs async choice, governor limits, financial-year numbering, CSV, JSON and HTTP integrations, GST summaries, aging buckets, stock allocation, Queueable, Schedulable, Batch Apex (QueryLocator, Iterable, Stateful, error reporting), payment and won-deal triggers, merge, deep clone, hierarchies and cycle detection |

### How async problems are tested

Anonymous Apex cannot enqueue or schedule classes declared inside it, so the tests call the interface methods directly: `start`, `execute` and `finish` for Batch Apex, `execute(null)` for Queueable and Schedulable. That checks the same logic the platform would run. Tests also check governor limits, for example that a method uses one DML statement or one query. Users connect their own Developer Edition org (or a Trailhead playground or sandbox), write a method in the browser, and the app runs it against the tests in their org.

## How running code works

1. The user signs in to Salesforce with OAuth (web server flow with PKCE). Tokens are kept in an encrypted, http-only cookie.
2. On **Run tests**, the server builds one anonymous Apex script: the user's code, then a block per test that calls their method and compares the result with the expected value.
3. The script ends by throwing an exception that carries the results as JSON. Salesforce rolls back the whole transaction, so records created by DML problems are never saved.
4. The script runs through the Apex SOAP API `executeAnonymous` call. Compile errors are mapped back to the line in the user's editor.

Only **Developer Edition** orgs and **sandboxes** are accepted; production orgs are refused at sign-in.

## Practice data model

About half the problems use a small business data model alongside standard objects, much like ApexSandbox's packaged data model. It has 12 custom objects, all prefixed `ACM_`:

| Area | Objects |
| --- | --- |
| Learning | `ACM_Course__c`, `ACM_Student__c`, `ACM_Enrollment__c` (junction) |
| Sales & Billing | `ACM_Invoice__c` (linked to Account and Opportunity), `ACM_Invoice_Line__c`, `ACM_Payment__c` |
| Inventory | `ACM_Product__c` (SKU external Id, HSN, GST rate), `ACM_Warehouse__c`, `ACM_Stock__c` |
| HR | `ACM_Employee__c` (self-lookup manager), `ACM_Attendance__c`, `ACM_Leave_Request__c` |

The **Data model** page in the app documents every field. `src/lib/dataModel.ts` is the single source of truth.

There are three ways to put it in a learner's org:

1. **One click in the app (default).** On any problem that uses the objects, or on the Data model page, **Set up practice objects** creates the objects and fields through the Tooling API, then creates the `ACM_Practice_Data_Model` permission set and assigns it to the user. It runs in 13 short steps, skips anything that already exists, and needs a System Administrator in a Developer Edition org or sandbox. If a run uses an object that's missing, the results panel offers the same button.
2. **Salesforce CLI.** The same model is Salesforce DX source in `salesforce/`:
   ```bash
   sf project deploy start --source-dir salesforce/force-app --target-org my-dev-org
   sf org assign permset --name ACM_Practice_Data_Model --target-org my-dev-org
   ```
3. **An installable package link**, like ApexSandbox. With a Dev Hub org:
   ```bash
   cd salesforce
   sf package create --name "Apex Code Master Data Model" --package-type Unlocked --path force-app --no-namespace --target-dev-hub DevHub
   sf package version create --package "Apex Code Master Data Model" --installation-key-bypass --wait 30 --target-dev-hub DevHub
   sf package version promote --package "Apex Code Master Data Model@1.0.0-1" --target-dev-hub DevHub
   ```
   Put the resulting `04t…` version Id in `MODEL_PACKAGE_ID`. The Data model page then shows an install link for the learner's own org. After installing, learners click **Set up practice objects** once to get the permission set.

If you change `dataModel.ts`, regenerate the SFDX source with `npm run generate:metadata`.

### Why the permission set matters

Anonymous Apex runs as the signed-in user and respects field-level security when it compiles, so new custom fields are invisible to it until the user has access. The setup step and the CLI commands both grant that access.

## 1. Create the External Client App in Salesforce

In the Salesforce org that will own the app (your own Developer Edition org is fine):

1. **Setup → External Client App Manager → New External Client App.**
2. Enable OAuth and set the **Callback URL** to `http://localhost:3000/api/auth/callback` (add your production URL later, e.g. `https://ladder.example.com/api/auth/callback`).
3. OAuth scopes: **Manage user data via APIs (api)** and **Perform requests at any time (refresh_token, offline_access)**.
4. Flow: **Enable Authorization Code and Credentials Flow**. PKCE can stay on.
5. In **Policies**, allow all users to self-authorize, so people from other orgs can connect.
6. Copy the **Consumer Key** and **Consumer Secret**.

## 2. Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Open http://localhost:3000, click **Connect Salesforce org**, and solve a problem. The button always opens Salesforce's own sign-in page at **login.salesforce.com**, where users enter their Developer Edition or Trailhead playground username and password. Sandbox users click **Using a sandbox?** instead, which signs in at **test.salesforce.com**.

Before sharing the app, run one solution for each problem in your own org. A few problems depend on standard org setup (for example the `Escalated` Case status, the `Customer - Direct` Account type, and a converted Lead status), and active validation rules or duplicate rules in an org can block test inserts.

## 3. Deploy

Deploy to Vercel (or any Node host). Set the same environment variables there, with `SF_CALLBACK_URL` set to your live URL, and add that URL to the External Client App's callback list.

## Adding or editing problems

All problems are in `src/lib/problems.ts`. Each test is an Apex expression and the Apex expression it should equal:

```ts
{ expr: "maxOfThree(3, 9, 4)", expected: "9" }
{ setup: "insert new Lead(LastName = 'X', Company = 'Y');", expr: "myMethod()", expected: "1" }
```

Numbers are compared by value, everything else by its JSON form (so Strings are case-sensitive and lists must match in order). Progress and code drafts are saved in each user's browser.

## Project layout

| Path | What it does |
| --- | --- |
| `src/lib/problems.ts` | Problem order per level, plus the original problems |
| `src/lib/problemsBeginner.ts`, `problemsIntermediate.ts`, `problemsMaster.ts` | The newer problems for each level |
| `src/lib/dataModel.ts` | Practice data model definition |
| `src/lib/modelSetup.ts` | One-click setup through the Tooling API |
| `salesforce/` | Generated SFDX source and permission set |
| `scripts/generate-metadata.mts` | Regenerates `salesforce/` from the data model |
| `src/app/globals.css` | Vinnora Wild Orbit theme (light and dark) |
| `src/lib/harness.ts` | Builds the Apex test script and reads the results |
| `src/lib/salesforce.ts` | OAuth token calls, org check, `executeAnonymous` |
| `src/app/api/auth/*` | Sign in, callback, sign out, current org |
| `src/app/api/run` | Runs a solution |
| `src/components` | Home page, problem workspace, header |
