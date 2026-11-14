# Apex Code Master

**Powered by Vinnora** (Vinnorasoft Tech Solutions Pvt Ltd, www.vinnora.com)

Real-world Salesforce Apex practice in three levels — Beginner, Intermediate and Master, 20 problems each, getting harder as you go. Every problem is Salesforce work: no general puzzles.

| Level | Covers |
| --- | --- |
| Beginner | sObjects; insert, update, delete, undelete and upsert; basic SOQL; Lists, Sets and Maps of records; DmlException |
| Intermediate | Relationship and aggregate SOQL, GROUP BY, describe calls, safe dynamic SOQL, partial-success DML, savepoints, custom exceptions, trigger handlers, roll-ups, lead conversion |
| Master | Sync vs async choice, governor limits, HttpRequest and JSON for integrations, Queueable (including chaining), Schedulable and cron, Batch Apex (QueryLocator, Iterable, Stateful, error reporting), HAVING, round-robin assignment, after-update automation, merge, deep clone, hierarchies |

### How async problems are tested

Anonymous Apex cannot enqueue or schedule classes declared inside it, so the tests call the interface methods directly: `start`, `execute` and `finish` for Batch Apex, `execute(null)` for Queueable and Schedulable. That checks the same logic the platform would run. Tests also check governor limits, for example that a method uses one DML statement or one query. Users connect their own Developer Edition org (or a Trailhead playground or sandbox), write a method in the browser, and the app runs it against the tests in their org.

## How running code works

1. The user signs in to Salesforce with OAuth (web server flow with PKCE). Tokens are kept in an encrypted, http-only cookie.
2. On **Run tests**, the server builds one anonymous Apex script: the user's code, then a block per test that calls their method and compares the result with the expected value.
3. The script ends by throwing an exception that carries the results as JSON. Salesforce rolls back the whole transaction, so records created by DML problems are never saved.
4. The script runs through the Apex SOAP API `executeAnonymous` call. Compile errors are mapped back to the line in the user's editor.

Only **Developer Edition** orgs and **sandboxes** are accepted; production orgs are refused at sign-in.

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

Open http://localhost:3000, click **Connect Salesforce org**, and solve a problem.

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
| `src/lib/problems.ts` | The 60 problems, tests and hints |
| `src/app/globals.css` | Vinnora Wild Orbit theme (light and dark) |
| `src/lib/harness.ts` | Builds the Apex test script and reads the results |
| `src/lib/salesforce.ts` | OAuth token calls, org check, `executeAnonymous` |
| `src/app/api/auth/*` | Sign in, callback, sign out, current org |
| `src/app/api/run` | Runs a solution |
| `src/components` | Home page, problem workspace, header |
