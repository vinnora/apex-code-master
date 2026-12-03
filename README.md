# Apex Code Master

**Powered by Vinnora** (Vinnorasoft Tech Solutions Pvt Ltd, www.vinnora.com)

Real-world Salesforce Apex practice in three levels — Beginner, Intermediate and Master, 50 problems each (150 in total), getting gradually harder within each level and grouped into five stages of ten. Every problem is Salesforce work: no general puzzles.

The home page shows one card per level. **Start** or **Continue** opens that level's page, which lists its five stages. Stage 1 is open from the start; each later stage opens once every problem in the stage before it is solved. Inside an open stage, problems can be solved in any order. Progress is kept in the browser, so the lock is a guide for learners, not access control.

| Level | Covers |
| --- | --- |
| Beginner | sObjects and custom objects; insert, update, delete, undelete and upsert (including by external Id); basic SOQL; Lists, Sets and Maps of records; DmlException; courses, products, attendance, leave and payments |
| Intermediate | Relationship, aggregate, semi-join and anti-join SOQL, describe calls, safe dynamic SOQL and LIKE search, partial-success DML, savepoints, custom exceptions, trigger handlers, roll-ups, invoice totals, stock transfers, GPA, payroll, lead conversion |
| Master | Sync vs async choice, governor limits, financial-year numbering, CSV, JSON and HTTP integrations, GST summaries, aging buckets, stock allocation, Queueable, Schedulable, Batch Apex (QueryLocator, Iterable, Stateful, error reporting), payment and won-deal triggers, merge, deep clone, hierarchies and cycle detection |

### How async problems are tested

Anonymous Apex cannot enqueue or schedule classes declared inside it, so the tests call the interface methods directly: `start`, `execute` and `finish` for Batch Apex, `execute(null)` for Queueable and Schedulable. That checks the same logic the platform would run. Tests also check governor limits, for example that a method uses one DML statement or one query. Users write a method in the browser and the app runs it against the tests in a Salesforce org: their own Developer Edition org (or Trailhead playground or sandbox) if they connect one, otherwise the shared practice org described below.

## How running code works

The problem page splits the full width 30/70: the problem on the left, the editor on the right filling the screen, and the test cases under the editor. **Compile** and **Run** sit at the bottom right of the editor (Ctrl+Enter also runs).

1. The code runs in the user's own org when they have connected one, and in the shared practice org otherwise. Connecting uses OAuth (web server flow with PKCE); tokens are kept in an encrypted, http-only cookie.
2. On **Run**, the server builds one anonymous Apex script: the user's code, then a block per test that calls their method and compares the result with the expected value.
3. The script ends by throwing an exception that carries the results as JSON. Salesforce rolls back the whole transaction, so records created by DML problems are never saved.
4. The script runs through the Apex SOAP API `executeAnonymous` call. Compile errors are mapped back to the line in the user's editor.
5. **Compile** sends the same script with the tests wrapped in a block that is never entered. Salesforce still compiles everything, so it reports syntax errors and a wrong method signature without running the tests.

For users who connect an org, only **Developer Edition** orgs and **sandboxes** are accepted; production orgs are refused at sign-in.

## Run without signing in (shared practice org)

Apex can only be compiled by Salesforce, so letting visitors run code without connecting an org means the server needs an org of its own. Set `SF_SHARED_ORG_URL` and the app signs in to that org with the OAuth **client credentials** flow and runs anonymous visitors' code there. Leave it unset and Compile and Run ask the visitor to connect an org instead.

Setup:

1. Use a Developer Edition org **kept only for this**. Anyone on the internet can send Apex to it, and that code runs with the Run As user's access. Every run is rolled back, but treat the org as disposable: no real data, no other integrations.
2. In that org's External Client App, under **OAuth Settings**, turn on **Enable Client Credentials Flow**. Under **Policies → OAuth Flows**, choose a **Run As** user. A user with only the access the problems need is safest; it must be able to create and delete Accounts, Contacts, Leads, Opportunities, Cases and Tasks, and have the `ACM_Practice_Data_Model` permission set.
3. Put the practice objects in the org: `sf project deploy start --source-dir salesforce/force-app` and assign the `ACM_Practice_Data_Model` permission set to the Run As user. (Connecting that org in the app as the Run As user and clicking **Set up practice objects** does the same.)
4. Set `SF_SHARED_ORG_URL` to the org's My Domain URL, for example `https://your-domain.develop.my.salesforce.com`. The app reuses `SF_CLIENT_ID` and `SF_CLIENT_SECRET`; if the practice org has its own External Client App, set `SF_SHARED_CLIENT_ID` and `SF_SHARED_CLIENT_SECRET` too.

Shared runs are limited to 20 a minute per address. The counter lives in server memory, so on serverless hosting it slows one busy instance rather than enforcing a hard cap. A Developer Edition org also has a daily API request limit, and every Compile or Run uses one request.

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

## 1. The sign-in app (External Client App package)

Learners sign in with their own orgs through the **Apex Code Master** External Client App. A *Local* External Client App only works for users of the org that owns it, so the app is shipped as a **managed package** (namespace `vinnora`). Each learner installs it once in their org; the **Connect** page (`/connect`) walks them through it.

- **Owner org:** the Dev Hub org `admin@apexcodemaster.main`, where the app was created with **Distribution State: Packaged**. Its consumer key and secret live there and are replicated to every org that installs the package.
- **Namespace org:** `admin@apexcodemaster.ns` registered `vinnora` and is linked to the Dev Hub.
- **Package source:** [`salesforce-app/`](salesforce-app/). It holds only the packageable parts of the app (`ExternalClientApplication` and `ExtlClntAppOauthSettings`); the global OAuth settings and policies are excluded in `.forceignore`.
- **Released version:** 1.0, `04tbm0000013F1xAAE`. Install link: `https://login.salesforce.com/packaging/installPackage.apexp?p0=04tbm0000013F1xAAE`

App settings in the owner org: callback URLs `https://apex.vinnora.com/api/auth/callback` and `http://localhost:3000/api/auth/callback`; scopes **api** and **refresh_token, offline_access**; PKCE and secrets required; JWT access tokens off; all users may self-authorize; IP restrictions relaxed.

To change the app and ship a new version (Salesforce CLI, Node 22.15 or later):

```bash
cd salesforce-app
sf org login web --alias vinnora-devhub --set-default-dev-hub
sf project retrieve start --metadata ExternalClientApplication:Apex_Code_Master --metadata ExtlClntAppOauthSettings:Apex_Code_Master_oauth --target-org vinnora-devhub
# bump versionNumber in sfdx-project.json, then:
sf package version create --package "Apex Code Master" --installation-key-bypass --code-coverage --wait 60
sf package version promote --package <new 04t id>
```

Then put the new `04t` Id in `SF_APP_PACKAGE_ID` (or in `DEFAULT_APP_PACKAGE_ID` in `src/app/connect/page.tsx`).

## 2. Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Open http://localhost:3000, click **Connect Salesforce org**, and solve a problem. The Connect page links to the package install first; its Connect button always opens Salesforce's own sign-in page at **login.salesforce.com**, where users enter their Developer Edition or Trailhead playground username and password.

Before sharing the app, run one solution for each problem in your own org. A few problems depend on standard org setup (for example the `Escalated` Case status, the `Customer - Direct` Account type, and a converted Lead status), and active validation rules or duplicate rules in an org can block test inserts.

## 3. Deploy

Deploy to Vercel (or any Node host). Set the same environment variables there, with `SF_CALLBACK_URL` set to your live URL, and add that URL to the External Client App's callback list. `SF_CLIENT_ID` and `SF_CLIENT_SECRET` are the consumer key and secret of the packaged app in the owner org.

The live site is `https://apex.vinnora.com`, so in production `SF_CALLBACK_URL` is `https://apex.vinnora.com/api/auth/callback`.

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
| `src/lib/stages.ts` | Stages of ten problems and the rule that unlocks them |
| `src/lib/harness.ts` | Builds the Apex test script (run or compile-only) and reads the results |
| `src/lib/sharedOrg.ts` | Sign-in and runs for the shared practice org |
| `src/lib/salesforce.ts` | OAuth token calls, org check, `executeAnonymous` |
| `src/app/api/auth/*` | Sign in, callback, sign out, current org |
| `src/app/api/run` | Compiles or runs a solution |
| `src/app/level/[level]` | A level's stages and problem lists |
| `src/components` | Home page, level page, problem workspace, header |
