// Problem bank for Apex Code Master. Every problem is Salesforce work: sObjects, DML, SOQL,
// collections of records, trigger handlers, and synchronous and asynchronous Apex.
//
// Each test is an Apex expression (`expr`) compared with an expected Apex expression (`expected`).
// Optional `setup` runs Apex statements first, in the same block. The whole run is one anonymous
// Apex transaction that is always rolled back, so DML never persists in the org.

import type { Level, Problem, Raw } from "./problemTypes";
import { beginnerExtra } from "./problemsBeginner";
import { intermediateExtra } from "./problemsIntermediate";
import { masterExtra } from "./problemsMaster";

export type { Level, Problem, Test } from "./problemTypes";

export const LEVELS: Record<Level, { name: string; points: number; blurb: string }> = {
  beginner: {
    name: "Beginner",
    points: 50,
    blurb: "sObjects and custom objects, insert, update, delete, undelete and upsert, basic SOQL, and Lists, Sets and Maps of records.",
  },
  intermediate: {
    name: "Intermediate",
    points: 100,
    blurb: "Relationship, aggregate and semi-join queries, partial-success DML, savepoints, describe calls, dynamic SOQL and trigger handlers for billing, stock and HR.",
  },
  master: {
    name: "Master",
    points: 200,
    blurb: "Batch, Queueable and Schedulable Apex, governor limits, CSV, JSON and HTTP integrations, GST invoicing, stock allocation, payroll and hierarchies.",
  },
};


const TODAY = "Date.today()";

/* ------------------------------------------------------------------ BEGINNER */
const beginner: Raw[] = [
  {
    title: "Build an Account in Memory",
    topics: ["sObjects"],
    description:
      "Return a new Account with the given `name` and `industry`. Don't insert it; it should exist only in memory, so its `Id` stays empty.",
    template: "public Account buildAccount(String name, String industry) {\n    \n}",
    hints: ["Use the name-value constructor: new Account(Name = ..., Industry = ...)."],
    tests: [
      { expr: "buildAccount('Vinnora Test', 'Technology').Name", expected: "'Vinnora Test'" },
      { expr: "buildAccount('Vinnora Test', 'Technology').Industry", expected: "'Technology'" },
      { expr: "buildAccount('Vinnora Test', 'Technology').Id", expected: "null" },
    ],
  },
  {
    title: "Insert an Account",
    topics: ["DML: insert"],
    description: "Insert an Account named `name` and return its new record Id.",
    template: "public Id createAccount(String name) {\n    \n}",
    hints: ["After insert, the record variable holds its Id."],
    tests: [
      { expr: "createAccount('VNR B02 One') != null", expected: "true" },
      { setup: "Id vnrId = createAccount('VNR B02 Two');", expr: "[SELECT Name FROM Account WHERE Id = :vnrId].Name", expected: "'VNR B02 Two'" },
    ],
  },
  {
    title: "Add a Contact to an Account",
    topics: ["DML: insert", "Lookups"],
    description: "Insert a Contact with `firstName` and `lastName`, linked to the Account `accountId`, and return the Contact.",
    template: "public Contact createContact(Id accountId, String firstName, String lastName) {\n    \n}",
    hints: ["The lookup field on Contact is AccountId."],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR B03 A');\ninsert a;\ncreateContact(a.Id, 'Asha', 'Rao');",
        expr: "[SELECT COUNT() FROM Contact WHERE AccountId = :a.Id]",
        expected: "1",
      },
      {
        setup: "Account a = new Account(Name = 'VNR B03 B');\ninsert a;\nContact c = createContact(a.Id, 'Ravi', 'Kumar');",
        expr: "[SELECT FirstName FROM Contact WHERE Id = :c.Id].FirstName",
        expected: "'Ravi'",
      },
    ],
  },
  {
    title: "Update a Field",
    topics: ["DML: update"],
    description: "Set the `Rating` of the Account `accountId` to `Hot` and save it.",
    template: "public void markHot(Id accountId) {\n    \n}",
    hints: ["You can update a record built with only its Id: new Account(Id = accountId, Rating = 'Hot')."],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR B04', Rating = 'Cold');\ninsert a;\nmarkHot(a.Id);",
        expr: "[SELECT Rating FROM Account WHERE Id = :a.Id].Rating",
        expected: "'Hot'",
      },
      {
        setup: "Account a = new Account(Name = 'VNR B04 Name');\ninsert a;\nmarkHot(a.Id);",
        expr: "[SELECT Name FROM Account WHERE Id = :a.Id].Name",
        expected: "'VNR B04 Name'",
      },
    ],
  },
  {
    title: "Delete a Record",
    topics: ["DML: delete"],
    description: "Delete the Account `accountId`. It should go to the Recycle Bin.",
    template: "public void deleteAccount(Id accountId) {\n    \n}",
    hints: ["delete accepts a record or a list of records."],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR B05');\ninsert a;\ndeleteAccount(a.Id);",
        expr: "[SELECT COUNT() FROM Account WHERE Id = :a.Id]",
        expected: "0",
      },
      {
        setup: "Account a = new Account(Name = 'VNR B05 Bin');\ninsert a;\ndeleteAccount(a.Id);",
        expr: "[SELECT IsDeleted FROM Account WHERE Id = :a.Id ALL ROWS].IsDeleted",
        expected: "true",
      },
    ],
  },
  {
    title: "Restore from the Recycle Bin",
    topics: ["DML: undelete"],
    description: "Restore the deleted Account `accountId` from the Recycle Bin.",
    template: "public void restoreAccount(Id accountId) {\n    \n}",
    hints: ["Query the record with ALL ROWS first, then undelete it."],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR B06');\ninsert a;\ndelete a;\nrestoreAccount(a.Id);",
        expr: "[SELECT COUNT() FROM Account WHERE Id = :a.Id]",
        expected: "1",
      },
    ],
  },
  {
    title: "Insert or Update with Upsert",
    topics: ["DML: upsert"],
    description: "Save `acc`: insert it if it's new, update it if it already has an Id. Return the saved Account.",
    template: "public Account saveAccount(Account acc) {\n    \n}",
    hints: ["upsert decides between insert and update using the Id."],
    tests: [
      { expr: "saveAccount(new Account(Name = 'VNR B07 New')).Id != null", expected: "true" },
      {
        setup: "Account a = new Account(Name = 'VNR B07 Orig');\ninsert a;\na.Name = 'VNR B07 Renamed';\nsaveAccount(a);",
        expr: "[SELECT Name FROM Account WHERE Id = :a.Id].Name",
        expected: "'VNR B07 Renamed'",
      },
      {
        setup: "Account a = new Account(Name = 'VNR B07 Once');\ninsert a;\nsaveAccount(a);",
        expr: "[SELECT COUNT() FROM Account WHERE Name = 'VNR B07 Once']",
        expected: "1",
      },
    ],
  },
  {
    title: "Bulk Insert in One Statement",
    topics: ["DML: insert", "Bulkification"],
    description:
      "Create `count` Accounts named `<prefix> 1`, `<prefix> 2` and so on. Insert them with a single DML statement and return them.",
    template: "public List<Account> createAccounts(String prefix, Integer count) {\n    \n}",
    hints: ["Add the Accounts to a List in a loop, then insert the list once after the loop."],
    tests: [
      { expr: "createAccounts('VNR B08 A', 3).size()", expected: "3" },
      { expr: "createAccounts('VNR B08 B', 2)[1].Name", expected: "'VNR B08 B 2'" },
      { setup: "Integer vnrBefore = Limits.getDmlStatements();\ncreateAccounts('VNR B08 C', 5);", expr: "Limits.getDmlStatements() - vnrBefore", expected: "1" },
    ],
  },
  {
    title: "Find a Record Safely",
    topics: ["SOQL"],
    description: "Return the Account named exactly `name`, or `null` if there isn't one. Don't let the query throw an exception.",
    template: "public Account findByName(String name) {\n    \n}",
    hints: ["Assigning a query with no rows to a single sObject throws. Query into a List and check its size."],
    tests: [
      { setup: "insert new Account(Name = 'VNR B09 Find');", expr: "findByName('VNR B09 Find').Name", expected: "'VNR B09 Find'" },
      { expr: "findByName('VNR B09 Missing')", expected: "null" },
    ],
  },
  {
    title: "Count Related Records",
    topics: ["SOQL"],
    description: "Return how many Contacts belong to the Account `accountId`.",
    template: "public Integer countContacts(Id accountId) {\n    \n}",
    hints: ["SELECT COUNT() returns an Integer directly."],
    tests: [
      {
        setup:
          "Account a = new Account(Name = 'VNR B10');\ninsert a;\ninsert new List<Contact>{new Contact(LastName = 'One', AccountId = a.Id), new Contact(LastName = 'Two', AccountId = a.Id), new Contact(LastName = 'Three', AccountId = a.Id)};",
        expr: "countContacts(a.Id)",
        expected: "3",
      },
      { setup: "Account a = new Account(Name = 'VNR B10 Empty');\ninsert a;", expr: "countContacts(a.Id)", expected: "0" },
    ],
  },
  {
    title: "Top Opportunities",
    topics: ["SOQL", "ORDER BY"],
    description: "Return the names of the `n` largest Opportunities (by `Amount`) on the Account `accountId`, largest first.",
    template: "public List<String> topOpportunityNames(Id accountId, Integer n) {\n    \n}",
    hints: ["ORDER BY Amount DESC LIMIT :n"],
    tests: [
      {
        setup: `Account a = new Account(Name = 'VNR B11');\ninsert a;\ninsert new List<Opportunity>{new Opportunity(Name = 'VNR O1', AccountId = a.Id, StageName = 'Prospecting', CloseDate = ${TODAY}, Amount = 500), new Opportunity(Name = 'VNR O2', AccountId = a.Id, StageName = 'Prospecting', CloseDate = ${TODAY}, Amount = 3000), new Opportunity(Name = 'VNR O3', AccountId = a.Id, StageName = 'Prospecting', CloseDate = ${TODAY}, Amount = 1200)};`,
        expr: "topOpportunityNames(a.Id, 2)",
        expected: "new List<String>{'VNR O2', 'VNR O3'}",
      },
    ],
  },
  {
    title: "List: Contact Last Names",
    topics: ["List"],
    description: "Return the `LastName` of every Contact in `contacts`, in the same order.",
    template: "public List<String> contactLastNames(List<Contact> contacts) {\n    \n}",
    hints: ["Create a new List<String>() and add to it in a for-each loop."],
    tests: [
      {
        expr: "contactLastNames(new List<Contact>{new Contact(LastName = 'Rao'), new Contact(LastName = 'Iyer')})",
        expected: "new List<String>{'Rao', 'Iyer'}",
      },
      { expr: "contactLastNames(new List<Contact>())", expected: "new List<String>()" },
    ],
  },
  {
    title: "Set: Distinct Industries",
    topics: ["Set"],
    description: "Return the distinct `Industry` values used by `accounts`. Skip Accounts with no industry.",
    template: "public Set<String> industries(List<Account> accounts) {\n    \n}",
    hints: ["A Set ignores values it already contains."],
    tests: [
      {
        expr: "industries(new List<Account>{new Account(Name = 'A', Industry = 'Banking'), new Account(Name = 'B', Industry = 'Technology'), new Account(Name = 'C', Industry = 'Banking'), new Account(Name = 'D')}).size()",
        expected: "2",
      },
      {
        expr: "industries(new List<Account>{new Account(Name = 'A', Industry = 'Banking'), new Account(Name = 'D')}).contains('Banking')",
        expected: "true",
      },
    ],
  },
  {
    title: "Map: Records by Id",
    topics: ["Map"],
    description: "Return a map from each Account's Id to the Account. All Accounts in `accounts` are already inserted.",
    template: "public Map<Id, Account> mapById(List<Account> accounts) {\n    \n}",
    hints: ["new Map<Id, Account>(accounts) does this in one line."],
    tests: [
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR B14 One'), new Account(Name = 'VNR B14 Two')};\ninsert accs;",
        expr: "mapById(accs).get(accs[1].Id).Name",
        expected: "'VNR B14 Two'",
      },
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR B14 Three'), new Account(Name = 'VNR B14 Four')};\ninsert accs;",
        expr: "mapById(accs).size()",
        expected: "2",
      },
    ],
  },
  {
    title: "Map: Contacts per Account",
    topics: ["Map"],
    description: "Return a map from `AccountId` to the number of Contacts in `contacts` for that Account. Skip Contacts with no Account.",
    template: "public Map<Id, Integer> countByAccount(List<Contact> contacts) {\n    \n}",
    hints: ["Start each Account's count at 0 the first time you see it."],
    tests: [
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR B15 A'), new Account(Name = 'VNR B15 B')};\ninsert accs;\nList<Contact> cons = new List<Contact>{new Contact(LastName = 'X', AccountId = accs[0].Id), new Contact(LastName = 'Y', AccountId = accs[0].Id), new Contact(LastName = 'Z', AccountId = accs[1].Id), new Contact(LastName = 'W')};",
        expr: "countByAccount(cons).get(accs[0].Id)",
        expected: "2",
      },
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR B15 C')};\ninsert accs;\nList<Contact> cons = new List<Contact>{new Contact(LastName = 'X', AccountId = accs[0].Id), new Contact(LastName = 'W')};",
        expr: "countByAccount(cons).size()",
        expected: "1",
      },
    ],
  },
  {
    title: "Set: Parent Ids",
    topics: ["Set"],
    description: "Return the distinct `AccountId` values of `contacts`, ignoring Contacts with no Account. You'll use this pattern before almost every bulk query.",
    template: "public Set<Id> accountIds(List<Contact> contacts) {\n    \n}",
    hints: ["Check for null before adding."],
    tests: [
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR B16 A'), new Account(Name = 'VNR B16 B')};\ninsert accs;",
        expr: "accountIds(new List<Contact>{new Contact(LastName = 'X', AccountId = accs[0].Id), new Contact(LastName = 'Y', AccountId = accs[0].Id), new Contact(LastName = 'Z', AccountId = accs[1].Id), new Contact(LastName = 'W')}).size()",
        expected: "2",
      },
    ],
  },
  {
    title: "New Opportunity with Defaults",
    topics: ["DML: insert", "Dates"],
    description:
      "Insert an Opportunity on Account `accountId` with the given `name` and `amount`, `StageName` = `Prospecting` and `CloseDate` 30 days from today. Return it.",
    template: "public Opportunity newOpportunity(Id accountId, String name, Decimal amount) {\n    \n}",
    hints: ["Date.today().addDays(30)"],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR B17');\ninsert a;\nOpportunity o = newOpportunity(a.Id, 'VNR B17 Deal', 50000);",
        expr: "[SELECT StageName FROM Opportunity WHERE Id = :o.Id].StageName",
        expected: "'Prospecting'",
      },
      {
        setup: "Account a = new Account(Name = 'VNR B17 Date');\ninsert a;\nOpportunity o = newOpportunity(a.Id, 'VNR B17 Deal 2', 100);",
        expr: "[SELECT CloseDate FROM Opportunity WHERE Id = :o.Id].CloseDate",
        expected: "Date.today().addDays(30)",
      },
    ],
  },
  {
    title: "Close a Case",
    topics: ["DML: update", "Service"],
    description: "Set the `Status` of the Case `caseId` to `Closed`.",
    template: "public void closeCase(Id caseId) {\n    \n}",
    hints: ["IsClosed is calculated by Salesforce from the Status you set."],
    tests: [
      {
        setup: "Case c = new Case(Subject = 'VNR B18', Origin = 'Phone');\ninsert c;\ncloseCase(c.Id);",
        expr: "[SELECT IsClosed FROM Case WHERE Id = :c.Id].IsClosed",
        expected: "true",
      },
    ],
  },
  {
    title: "Create a Follow-up Task",
    topics: ["DML: insert", "Activities"],
    description:
      "Insert a Task related to the record `whatId` with the given `subject`, due `daysFromNow` days from today, `Status` = `Not Started` and `Priority` = `Normal`. Return it.",
    template: "public Task createFollowUp(Id whatId, String subject, Integer daysFromNow) {\n    \n}",
    hints: ["A Task's due date field is ActivityDate; its related record is WhatId."],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR B19');\ninsert a;\nTask t = createFollowUp(a.Id, 'Call back', 2);",
        expr: "[SELECT ActivityDate FROM Task WHERE Id = :t.Id].ActivityDate",
        expected: "Date.today().addDays(2)",
      },
      {
        setup: "Account a = new Account(Name = 'VNR B19 What');\ninsert a;\nTask t = createFollowUp(a.Id, 'Send quote', 1);",
        expr: "[SELECT WhatId FROM Task WHERE Id = :t.Id].WhatId == a.Id",
        expected: "true",
      },
    ],
  },
  {
    title: "Handle a DML Error",
    topics: ["DmlException", "try/catch"],
    description: "Insert a Contact with the given `lastName`. Return `OK` if it saved, or `FAILED` if the insert threw a DmlException.",
    template: "public String tryInsertContact(String lastName) {\n    \n}",
    hints: ["LastName is required on Contact, so a null value makes the insert fail."],
    tests: [
      { expr: "tryInsertContact('VNR B20 Rao')", expected: "'OK'" },
      { expr: "tryInsertContact(null)", expected: "'FAILED'" },
    ],
  },
];

/* -------------------------------------------------------------- INTERMEDIATE */
const intermediate: Raw[] = [
  {
    title: "Child-to-Parent Query",
    topics: ["Relationship SOQL"],
    description: "Return the name of the Account that the Contact `contactId` belongs to, using one query.",
    template: "public String accountNameOfContact(Id contactId) {\n    \n}",
    hints: ["SELECT Account.Name FROM Contact WHERE Id = :contactId"],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR I01');\ninsert a;\nContact c = new Contact(LastName = 'Rao', AccountId = a.Id);\ninsert c;",
        expr: "accountNameOfContact(c.Id)",
        expected: "'VNR I01'",
      },
    ],
  },
  {
    title: "Map of Lists",
    topics: ["Map", "SOQL"],
    description: "Return a map from each Account Id in `accountIds` to its Opportunities, using one query. Accounts with no Opportunities may be left out.",
    template: "public Map<Id, List<Opportunity>> oppsByAccount(Set<Id> accountIds) {\n    \n}",
    hints: ["Create the list for an AccountId the first time you meet it."],
    tests: [
      {
        setup: `List<Account> accs = new List<Account>{new Account(Name = 'VNR I02 A'), new Account(Name = 'VNR I02 B')};\ninsert accs;\ninsert new List<Opportunity>{new Opportunity(Name = 'O1', AccountId = accs[0].Id, StageName = 'Prospecting', CloseDate = ${TODAY}), new Opportunity(Name = 'O2', AccountId = accs[0].Id, StageName = 'Prospecting', CloseDate = ${TODAY}), new Opportunity(Name = 'O3', AccountId = accs[1].Id, StageName = 'Prospecting', CloseDate = ${TODAY})};`,
        expr: "oppsByAccount(new Set<Id>{accs[0].Id, accs[1].Id}).get(accs[0].Id).size()",
        expected: "2",
      },
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR I02 C')};\ninsert accs;\nInteger vnrBefore = Limits.getQueries();\noppsByAccount(new Set<Id>{accs[0].Id});",
        expr: "Limits.getQueries() - vnrBefore",
        expected: "1",
      },
    ],
  },
  {
    title: "Parent-to-Child Subquery",
    topics: ["Relationship SOQL", "Bulkification"],
    description: "Return a map from Account Id to its number of Contacts for every Id in `accountIds` (including 0). Use one query with a subquery.",
    template: "public Map<Id, Integer> contactCounts(Set<Id> accountIds) {\n    \n}",
    hints: ["SELECT Id, (SELECT Id FROM Contacts) FROM Account WHERE Id IN :accountIds"],
    tests: [
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR I03 A'), new Account(Name = 'VNR I03 B')};\ninsert accs;\ninsert new List<Contact>{new Contact(LastName = 'X', AccountId = accs[0].Id), new Contact(LastName = 'Y', AccountId = accs[0].Id)};",
        expr: "contactCounts(new Set<Id>{accs[0].Id, accs[1].Id}).get(accs[0].Id)",
        expected: "2",
      },
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR I03 C')};\ninsert accs;",
        expr: "contactCounts(new Set<Id>{accs[0].Id}).get(accs[0].Id)",
        expected: "0",
      },
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR I03 D'), new Account(Name = 'VNR I03 E')};\ninsert accs;\nInteger vnrBefore = Limits.getQueries();\ncontactCounts(new Set<Id>{accs[0].Id, accs[1].Id});",
        expr: "Limits.getQueries() - vnrBefore",
        expected: "1",
      },
    ],
  },
  {
    title: "Aggregate: Won Amount",
    topics: ["Aggregate SOQL"],
    description: "Return the total `Amount` of won Opportunities on the Account `accountId`, or 0 if there are none.",
    template: "public Decimal totalWonAmount(Id accountId) {\n    \n}",
    hints: ["SELECT SUM(Amount) total FROM Opportunity WHERE ... AND IsWon = true returns an AggregateResult; SUM is null when no rows match."],
    tests: [
      {
        setup: `Account a = new Account(Name = 'VNR I04');\ninsert a;\ninsert new List<Opportunity>{new Opportunity(Name = 'W1', AccountId = a.Id, StageName = 'Closed Won', CloseDate = ${TODAY}, Amount = 1000), new Opportunity(Name = 'W2', AccountId = a.Id, StageName = 'Closed Won', CloseDate = ${TODAY}, Amount = 2500), new Opportunity(Name = 'P1', AccountId = a.Id, StageName = 'Prospecting', CloseDate = ${TODAY}, Amount = 900)};`,
        expr: "totalWonAmount(a.Id)",
        expected: "3500",
      },
      { setup: "Account a = new Account(Name = 'VNR I04 None');\ninsert a;", expr: "totalWonAmount(a.Id)", expected: "0" },
    ],
  },
  {
    title: "GROUP BY: Cases per Priority",
    topics: ["Aggregate SOQL", "Map"],
    description: "Return a map from Case `Priority` to the number of Cases with that priority on the Account `accountId`.",
    template: "public Map<String, Integer> casesByPriority(Id accountId) {\n    \n}",
    hints: ["GROUP BY Priority, then read (String) ar.get('Priority') and (Integer) ar.get('expr0') or an alias."],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR I05');\ninsert a;\ninsert new List<Case>{new Case(AccountId = a.Id, Priority = 'High', Origin = 'Phone'), new Case(AccountId = a.Id, Priority = 'High', Origin = 'Web'), new Case(AccountId = a.Id, Priority = 'Low', Origin = 'Email')};",
        expr: "casesByPriority(a.Id).get('High')",
        expected: "2",
      },
      {
        setup: "Account a = new Account(Name = 'VNR I05 B');\ninsert a;\ninsert new List<Case>{new Case(AccountId = a.Id, Priority = 'Low', Origin = 'Email')};",
        expr: "casesByPriority(a.Id).size()",
        expected: "1",
      },
    ],
  },
  {
    title: "Is This Field Editable?",
    topics: ["Schema describe"],
    description: "Return `true` if the current user can update the field `fieldName` on the object `objectName`.",
    template: "public Boolean isFieldUpdateable(String objectName, String fieldName) {\n    \n}",
    hints: ["Schema.getGlobalDescribe().get(objectName).getDescribe().fields.getMap().get(fieldName).getDescribe().isUpdateable()"],
    tests: [
      { expr: "isFieldUpdateable('Account', 'Name')", expected: "true" },
      { expr: "isFieldUpdateable('Account', 'CreatedDate')", expected: "false" },
    ],
  },
  {
    title: "Read Picklist Values",
    topics: ["Schema describe"],
    description: "Return the active values of the picklist field `fieldName` on `objectName`.",
    template: "public List<String> picklistValues(String objectName, String fieldName) {\n    \n}",
    hints: ["DescribeFieldResult.getPicklistValues() returns PicklistEntry items; check isActive()."],
    tests: [
      { expr: "picklistValues('Account', 'Rating').contains('Hot')", expected: "true" },
      { expr: "picklistValues('Case', 'Priority').contains('High')", expected: "true" },
    ],
  },
  {
    title: "Safe Dynamic SOQL",
    topics: ["Dynamic SOQL", "Security"],
    description:
      "Return the records of `objectName` where `field` equals `value`, building the query at run time. Names with apostrophes such as `O'Brien` must work, and the query must not be open to SOQL injection.",
    template: "public List<SObject> findRecords(String objectName, String field, String value) {\n    \n}",
    hints: ["Use a bind variable with Database.query, or Database.queryWithBinds. Never paste value straight into the query string."],
    tests: [
      { setup: "insert new Account(Name = 'VNR I08 O\\'Brien');", expr: "findRecords('Account', 'Name', 'VNR I08 O\\'Brien').size()", expected: "1" },
      { setup: "insert new Contact(LastName = 'VNR I08 Kumar');", expr: "findRecords('Contact', 'LastName', 'VNR I08 Kumar').size()", expected: "1" },
      { expr: "findRecords('Account', 'Name', 'x\\' OR Name != \\'').size()", expected: "0" },
    ],
  },
  {
    title: "Partial-Success Insert",
    topics: ["Database methods"],
    description: "Insert `contacts` so that valid records save even if some fail. Return how many were inserted.",
    template: "public Integer insertValidContacts(List<Contact> contacts) {\n    \n}",
    hints: ["Database.insert(records, false) returns a SaveResult for each record."],
    tests: [
      {
        expr: "insertValidContacts(new List<Contact>{new Contact(LastName = 'VNR I09 A'), new Contact(FirstName = 'NoLastName'), new Contact(LastName = 'VNR I09 B')})",
        expected: "2",
      },
      {
        setup: "insertValidContacts(new List<Contact>{new Contact(LastName = 'VNR I09 C'), new Contact(FirstName = 'Bad')});",
        expr: "[SELECT COUNT() FROM Contact WHERE LastName = 'VNR I09 C']",
        expected: "1",
      },
    ],
  },
  {
    title: "Report Failed Rows",
    topics: ["Database methods"],
    description: "Insert `accounts` with partial success and return the list positions (0-based) of the records that failed.",
    template: "public List<Integer> failedRows(List<Account> accounts) {\n    \n}",
    hints: ["SaveResults come back in the same order as the records you passed in."],
    tests: [
      {
        expr: "failedRows(new List<Account>{new Account(Name = 'VNR I10 A'), new Account(), new Account(Name = 'VNR I10 B'), new Account()})",
        expected: "new List<Integer>{1, 3}",
      },
      { expr: "failedRows(new List<Account>{new Account(Name = 'VNR I10 C')})", expected: "new List<Integer>()" },
    ],
  },
  {
    title: "All or Nothing with a Savepoint",
    topics: ["Savepoint", "Transactions"],
    description:
      "Insert an Account named `accountName`, then a Contact with `contactLastName` on it. If the Contact fails, roll back so the Account is not saved either, and return `false`. Return `true` on success.",
    template: "public Boolean createAccountWithContact(String accountName, String contactLastName) {\n    \n}",
    hints: ["Savepoint sp = Database.setSavepoint(); ... Database.rollback(sp);"],
    tests: [
      { expr: "createAccountWithContact('VNR I11 Good', 'Rao')", expected: "true" },
      { expr: "createAccountWithContact('VNR I11 Bad', null)", expected: "false" },
      {
        setup: "createAccountWithContact('VNR I11 Gone', null);",
        expr: "[SELECT COUNT() FROM Account WHERE Name = 'VNR I11 Gone']",
        expected: "0",
      },
    ],
  },
  {
    title: "Throw a Custom Exception",
    topics: ["Exceptions"],
    description:
      "Declare `DiscountException`. `checkDiscount` must throw it with the message `Discount cannot exceed 20%` when `percent` is above 20, and return `percent` otherwise.",
    template: "public class DiscountException extends Exception {}\n\npublic Decimal checkDiscount(Decimal percent) {\n    \n}",
    hints: ["throw new DiscountException('...');"],
    tests: [
      { expr: "checkDiscount(15)", expected: "15" },
      {
        setup: "String vnrMsg = 'none';\ntry { checkDiscount(25); } catch (Exception e) { vnrMsg = e.getMessage(); }",
        expr: "vnrMsg",
        expected: "'Discount cannot exceed 20%'",
      },
    ],
  },
  {
    title: "Trigger Handler: Set Defaults",
    topics: ["Trigger handler", "before insert"],
    description:
      "This runs in a Lead `before insert` trigger. For each Lead in `newLeads`, set `LeadSource` to `Web` if it's blank and `Rating` to `Warm` if it's blank. Don't use DML: before triggers save the changes automatically.",
    template: "public void setDefaults(List<Lead> newLeads) {\n    \n}",
    hints: ["String.isBlank() handles null and empty values."],
    tests: [
      {
        setup: "List<Lead> leads = new List<Lead>{new Lead(LastName = 'A', Company = 'X'), new Lead(LastName = 'B', Company = 'Y', LeadSource = 'Phone Inquiry')};\nsetDefaults(leads);",
        expr: "leads[0].LeadSource + '|' + leads[1].LeadSource",
        expected: "'Web|Phone Inquiry'",
      },
      {
        setup: "List<Lead> leads = new List<Lead>{new Lead(LastName = 'A', Company = 'X')};\nInteger vnrBefore = Limits.getDmlStatements();\nsetDefaults(leads);",
        expr: "leads[0].Rating + '|' + (Limits.getDmlStatements() - vnrBefore)",
        expected: "'Warm|0'",
      },
    ],
  },
  {
    title: "Trigger Handler: Escalate Cases",
    topics: ["Trigger handler", "Service"],
    description:
      "In a Case `before insert` trigger, set `Status` to `Escalated` for every Case with `Priority` = `High` that came in by `Phone`. Return how many Cases you escalated.",
    template: "public Integer escalate(List<Case> newCases) {\n    \n}",
    hints: ["Compare picklist values as Strings."],
    tests: [
      {
        expr: "escalate(new List<Case>{new Case(Priority = 'High', Origin = 'Phone'), new Case(Priority = 'High', Origin = 'Web'), new Case(Priority = 'Low', Origin = 'Phone')})",
        expected: "1",
      },
      {
        setup: "List<Case> cs = new List<Case>{new Case(Priority = 'High', Origin = 'Phone')};\nescalate(cs);",
        expr: "cs[0].Status",
        expected: "'Escalated'",
      },
    ],
  },
  {
    title: "Trigger Handler: What Changed?",
    topics: ["Trigger handler", "before update"],
    description: "In an Account `before update` trigger, return the Ids of the Accounts in `newList` whose `Rating` differs from the old value in `oldMap`.",
    template: "public Set<Id> changedRating(List<Account> newList, Map<Id, Account> oldMap) {\n    \n}",
    hints: ["oldMap.get(acc.Id).Rating is the value before the update."],
    tests: [
      {
        setup:
          "List<Account> olds = new List<Account>{new Account(Name = 'VNR I15 A', Rating = 'Cold'), new Account(Name = 'VNR I15 B', Rating = 'Warm')};\ninsert olds;\nList<Account> news = new List<Account>{new Account(Id = olds[0].Id, Name = 'VNR I15 A', Rating = 'Hot'), new Account(Id = olds[1].Id, Name = 'VNR I15 B', Rating = 'Warm')};",
        expr: "changedRating(news, new Map<Id, Account>(olds)).contains(olds[0].Id) && !changedRating(news, new Map<Id, Account>(olds)).contains(olds[1].Id)",
        expected: "true",
      },
    ],
  },
  {
    title: "Bulk Discount Update",
    topics: ["DML: update", "Bulkification"],
    description: "Reduce the `Amount` of every Opportunity in `opps` by `percent` percent and save them all with one DML statement.",
    template: "public void applyDiscount(List<Opportunity> opps, Decimal percent) {\n    \n}",
    hints: ["Change the records in the loop; update the list once afterwards."],
    tests: [
      {
        setup: `Account a = new Account(Name = 'VNR I17');\ninsert a;\nList<Opportunity> opps = new List<Opportunity>{new Opportunity(Name = 'D1', AccountId = a.Id, StageName = 'Prospecting', CloseDate = ${TODAY}, Amount = 1000), new Opportunity(Name = 'D2', AccountId = a.Id, StageName = 'Prospecting', CloseDate = ${TODAY}, Amount = 250)};\ninsert opps;\napplyDiscount(opps, 10);`,
        expr: "[SELECT Amount FROM Opportunity WHERE Id = :opps[0].Id].Amount",
        expected: "900",
      },
      {
        setup: `Account a = new Account(Name = 'VNR I17 B');\ninsert a;\nList<Opportunity> opps = new List<Opportunity>{new Opportunity(Name = 'D3', AccountId = a.Id, StageName = 'Prospecting', CloseDate = ${TODAY}, Amount = 1000), new Opportunity(Name = 'D4', AccountId = a.Id, StageName = 'Prospecting', CloseDate = ${TODAY}, Amount = 400)};\ninsert opps;\nInteger vnrBefore = Limits.getDmlStatements();\napplyDiscount(opps, 25);`,
        expr: "Limits.getDmlStatements() - vnrBefore",
        expected: "1",
      },
    ],
  },
  {
    title: "Roll-up Without a Roll-up Field",
    topics: ["Aggregate SOQL", "DML: update"],
    description:
      "For each Account in `accountIds`, set `NumberOfEmployees` to its number of Contacts (0 if none) and save. Use one query and one DML statement.",
    template: "public void rollUpContactCount(Set<Id> accountIds) {\n    \n}",
    hints: ["SELECT AccountId, COUNT(Id) FROM Contact WHERE AccountId IN :accountIds GROUP BY AccountId"],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR I18');\ninsert a;\ninsert new List<Contact>{new Contact(LastName = 'X', AccountId = a.Id), new Contact(LastName = 'Y', AccountId = a.Id), new Contact(LastName = 'Z', AccountId = a.Id)};\nrollUpContactCount(new Set<Id>{a.Id});",
        expr: "[SELECT NumberOfEmployees FROM Account WHERE Id = :a.Id].NumberOfEmployees",
        expected: "3",
      },
      {
        setup: "Account a = new Account(Name = 'VNR I18 Zero', NumberOfEmployees = 50);\ninsert a;\nrollUpContactCount(new Set<Id>{a.Id});",
        expr: "[SELECT NumberOfEmployees FROM Account WHERE Id = :a.Id].NumberOfEmployees",
        expected: "0",
      },
    ],
  },
  {
    title: "Copy Parent Field to Children",
    topics: ["Relationship SOQL", "DML: update"],
    description: "Copy the `Phone` of the Account `accountId` to every one of its Contacts and save them. Return how many Contacts you updated.",
    template: "public Integer copyPhoneToContacts(Id accountId) {\n    \n}",
    hints: ["One query with a subquery gets the Account's phone and its Contacts together."],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR I19', Phone = '044 2345 6789');\ninsert a;\ninsert new List<Contact>{new Contact(LastName = 'X', AccountId = a.Id), new Contact(LastName = 'Y', AccountId = a.Id)};",
        expr: "copyPhoneToContacts(a.Id)",
        expected: "2",
      },
      {
        setup: "Account a = new Account(Name = 'VNR I19 B', Phone = '080 1111 2222');\ninsert a;\ninsert new Contact(LastName = 'Z', AccountId = a.Id);\ncopyPhoneToContacts(a.Id);",
        expr: "[SELECT Phone FROM Contact WHERE AccountId = :a.Id LIMIT 1].Phone",
        expected: "'080 1111 2222'",
      },
    ],
  },
  {
    title: "Block Duplicate Contacts",
    topics: ["Trigger handler", "addError"],
    description:
      "In a Contact `before insert` trigger, add the error `A contact with this email already exists` to every incoming Contact whose `Email` already belongs to a Contact in the org. Use one query.",
    template: "public void blockDuplicates(List<Contact> incoming) {\n    \n}",
    hints: ["Collect emails into a Set, query with IN, then call c.addError(...) on matches."],
    tests: [
      {
        setup: "insert new Contact(LastName = 'Existing', Email = 'vnr.i20.dup@example.com');\nList<Contact> incoming = new List<Contact>{new Contact(LastName = 'A', Email = 'vnr.i20.dup@example.com'), new Contact(LastName = 'B', Email = 'vnr.i20.new@example.com')};\nblockDuplicates(incoming);",
        expr: "incoming[0].hasErrors() && !incoming[1].hasErrors()",
        expected: "true",
      },
      {
        setup: "List<Contact> incoming = new List<Contact>{new Contact(LastName = 'A', Email = 'one@example.com'), new Contact(LastName = 'B', Email = 'two@example.com'), new Contact(LastName = 'C', Email = 'three@example.com')};\nInteger vnrBefore = Limits.getQueries();\nblockDuplicates(incoming);",
        expr: "Limits.getQueries() - vnrBefore",
        expected: "1",
      },
    ],
  },
  {
    title: "Convert a Lead",
    topics: ["Lead conversion", "Database methods"],
    description: "Convert the Lead `leadId` into an Account and Contact without creating an Opportunity. Return the new Account's Id.",
    template: "public Id convertLead(Id leadId) {\n    \n}",
    hints: [
      "Find the converted status: SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1.",
      "Use Database.LeadConvert with setDoNotCreateOpportunity(true).",
    ],
    tests: [
      {
        setup: "Lead l = new Lead(LastName = 'VNR I21', Company = 'VNR Convert Co');\ninsert l;\nId vnrAcc = convertLead(l.Id);",
        expr: "[SELECT Name FROM Account WHERE Id = :vnrAcc].Name",
        expected: "'VNR Convert Co'",
      },
      {
        setup: "Lead l = new Lead(LastName = 'VNR I21 B', Company = 'VNR Convert Two');\ninsert l;\nconvertLead(l.Id);",
        expr: "[SELECT IsConverted FROM Lead WHERE Id = :l.Id].IsConverted",
        expected: "true",
      },
    ],
  },
];

/* -------------------------------------------------------------------- MASTER */
const master: Raw[] = [
  {
    title: "Synchronous or Asynchronous?",
    topics: ["Async Apex", "Design"],
    description:
      "Pick how to process `recordCount` records: `Synchronous` for up to 200, `Queueable` for up to 50,000 (the SOQL row limit), and `Batch` above that.",
    template: "public String chooseProcessing(Integer recordCount) {\n    \n}",
    hints: ["Keep the thresholds as named constants so they read like the limits they come from."],
    tests: [
      { expr: "chooseProcessing(150)", expected: "'Synchronous'" },
      { expr: "chooseProcessing(200)", expected: "'Synchronous'" },
      { expr: "chooseProcessing(20000)", expected: "'Queueable'" },
      { expr: "chooseProcessing(500000)", expected: "'Batch'" },
    ],
  },
  {
    title: "Governor Limit Guard",
    topics: ["Governor limits"],
    description: "Return `true` if `needed` more SOQL queries can run in this transaction without passing the query limit.",
    template: "public Boolean canRunQueries(Integer needed) {\n    \n}",
    hints: ["Limits.getQueries() is used so far; Limits.getLimitQueries() is the maximum."],
    tests: [
      { expr: "canRunQueries(1)", expected: "true" },
      { expr: "canRunQueries(1000)", expected: "false" },
    ],
  },
  {
    title: "Build an HTTP Request",
    topics: ["Integration", "HttpRequest"],
    description:
      "Build a `POST` request to `endpoint` with the JSON `body`, the header `Content-Type: application/json` and a 20-second timeout. Don't send it.",
    template: "public HttpRequest buildRequest(String endpoint, String body) {\n    \n}",
    hints: ["setMethod, setEndpoint, setHeader, setBody and setTimeout (in milliseconds)."],
    tests: [
      { expr: "buildRequest('https://api.example.com/orders', '{}').getMethod()", expected: "'POST'" },
      { expr: "buildRequest('https://api.example.com/orders', '{}').getHeader('Content-Type')", expected: "'application/json'" },
      { expr: "buildRequest('https://api.example.com/orders', '{\"id\":1}').getBody()", expected: "'{\"id\":1}'" },
    ],
  },
  {
    title: "API Response to Records",
    topics: ["Integration", "JSON", "DML"],
    description:
      'Parse `json`, an array like `[{"name":"Acme","city":"Chennai","employees":50}]`, into Accounts (`Name`, `BillingCity`, `NumberOfEmployees`), insert them in one DML statement and return them.',
    template: "public List<Account> accountsFromJson(String json) {\n    \n}",
    hints: ["Deserialize into a small wrapper class with name, city and employees, or use JSON.deserializeUntyped."],
    tests: [
      {
        expr: `accountsFromJson('[{"name":"VNR M04 A","city":"Chennai","employees":50},{"name":"VNR M04 B","city":"Madurai","employees":12}]').size()`,
        expected: "2",
      },
      {
        setup: `accountsFromJson('[{"name":"VNR M04 C","city":"Dharmapuri","employees":8}]');`,
        expr: "[SELECT BillingCity FROM Account WHERE Name = 'VNR M04 C'].BillingCity",
        expected: "'Dharmapuri'",
      },
    ],
  },
  {
    title: "Records to an API Payload",
    topics: ["Integration", "JSON", "Wrapper classes"],
    description:
      'Turn `contacts` into a JSON array for an external API, with keys `firstName`, `lastName` and `email` in that order: `[{"firstName":"Asha","lastName":"Rao","email":"asha@example.com"}]`.',
    template: "public String toPayload(List<Contact> contacts) {\n    \n}\n\n// Declare a wrapper class here with the three fields in order.",
    hints: ["JSON.serialize writes a class's fields in the order they're declared."],
    tests: [
      {
        expr: "toPayload(new List<Contact>{new Contact(FirstName = 'Asha', LastName = 'Rao', Email = 'asha@example.com')})",
        expected: `'[{"firstName":"Asha","lastName":"Rao","email":"asha@example.com"}]'`,
      },
      { expr: "toPayload(new List<Contact>())", expected: "'[]'" },
    ],
  },
  {
    title: "No SOQL in Loops",
    topics: ["Governor limits", "Bulkification"],
    description: "Return a map from each Account Id in `accountIds` to the total `Amount` of its open Opportunities (0 if none). Use exactly one query, however many Accounts there are.",
    template: "public Map<Id, Decimal> openPipeline(List<Id> accountIds) {\n    \n}",
    hints: ["Fill the map with 0 for every Id first, then add from one aggregate query."],
    tests: [
      {
        setup: `List<Account> accs = new List<Account>{new Account(Name = 'VNR M06 A'), new Account(Name = 'VNR M06 B')};\ninsert accs;\ninsert new List<Opportunity>{new Opportunity(Name = 'P1', AccountId = accs[0].Id, StageName = 'Prospecting', CloseDate = ${TODAY}, Amount = 700), new Opportunity(Name = 'P2', AccountId = accs[0].Id, StageName = 'Closed Won', CloseDate = ${TODAY}, Amount = 9000), new Opportunity(Name = 'P3', AccountId = accs[0].Id, StageName = 'Qualification', CloseDate = ${TODAY}, Amount = 300)};`,
        expr: "openPipeline(new List<Id>{accs[0].Id, accs[1].Id}).get(accs[0].Id)",
        expected: "1000",
      },
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR M06 C')};\ninsert accs;",
        expr: "openPipeline(new List<Id>{accs[0].Id}).get(accs[0].Id)",
        expected: "0",
      },
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR M06 D'), new Account(Name = 'VNR M06 E'), new Account(Name = 'VNR M06 F')};\ninsert accs;\nInteger vnrBefore = Limits.getQueries();\nopenPipeline(new List<Id>{accs[0].Id, accs[1].Id, accs[2].Id});",
        expr: "Limits.getQueries() - vnrBefore",
        expected: "1",
      },
    ],
  },
  {
    title: "Queueable Job",
    topics: ["Queueable", "Async Apex"],
    description:
      "Write `ContactCreatorJob`, a Queueable that takes an Account Id and a count, and creates that many Contacts (`LastName` = `Contact 1`, `Contact 2` …) on the Account in one DML statement. The tests call `execute` directly.",
    template:
      "public class ContactCreatorJob implements Queueable {\n    private Id accountId;\n    private Integer count;\n\n    public ContactCreatorJob(Id accountId, Integer count) {\n        \n    }\n\n    public void execute(QueueableContext context) {\n        \n    }\n}",
    hints: ["In a real org you'd run it with System.enqueueJob(new ContactCreatorJob(accId, 3))."],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR M07');\ninsert a;\nnew ContactCreatorJob(a.Id, 3).execute(null);",
        expr: "[SELECT COUNT() FROM Contact WHERE AccountId = :a.Id]",
        expected: "3",
      },
      {
        setup: "Account a = new Account(Name = 'VNR M07 B');\ninsert a;\nnew ContactCreatorJob(a.Id, 2).execute(null);",
        expr: "[SELECT LastName FROM Contact WHERE AccountId = :a.Id ORDER BY LastName DESC LIMIT 1].LastName",
        expected: "'Contact 2'",
      },
    ],
  },
  {
    title: "Schedulable Job and Cron",
    topics: ["Schedulable", "Cron"],
    description:
      "Write `OverdueTaskJob`, a Schedulable whose `execute` marks every open Task with a `Subject` starting `VNR` and an `ActivityDate` before today as `Completed`. Also write `dailyCron(hour, minute)`, which returns the cron expression to run every day at that time, for example `0 30 9 * * ?`.",
    template:
      "public class OverdueTaskJob implements Schedulable {\n    public void execute(SchedulableContext context) {\n        \n    }\n}\n\npublic String dailyCron(Integer hour, Integer minute) {\n    \n}",
    hints: ["Cron fields: seconds minutes hours day-of-month month day-of-week.", "System.schedule('Name', dailyCron(9, 30), new OverdueTaskJob()) would schedule it."],
    tests: [
      { expr: "dailyCron(9, 30)", expected: "'0 30 9 * * ?'" },
      { expr: "dailyCron(22, 0)", expected: "'0 0 22 * * ?'" },
      {
        setup: "Task t = new Task(Subject = 'VNR M08 Late', ActivityDate = Date.today().addDays(-3), Status = 'Not Started');\ninsert t;\nnew OverdueTaskJob().execute(null);",
        expr: "[SELECT Status FROM Task WHERE Id = :t.Id].Status",
        expected: "'Completed'",
      },
      {
        setup: "Task t = new Task(Subject = 'VNR M08 Future', ActivityDate = Date.today().addDays(3), Status = 'Not Started');\ninsert t;\nnew OverdueTaskJob().execute(null);",
        expr: "[SELECT Status FROM Task WHERE Id = :t.Id].Status",
        expected: "'Not Started'",
      },
    ],
  },
  {
    title: "Batch Apex: start()",
    topics: ["Batch Apex"],
    description:
      "Write `ColdAccountBatch`. Its `start` method returns a QueryLocator for every Account with `Rating` = `Cold`. Leave `execute` and `finish` empty for now.",
    template:
      "public class ColdAccountBatch implements Database.Batchable<SObject> {\n    public Database.QueryLocator start(Database.BatchableContext bc) {\n        \n    }\n\n    public void execute(Database.BatchableContext bc, List<Account> scope) {\n    }\n\n    public void finish(Database.BatchableContext bc) {\n    }\n}",
    hints: ["return Database.getQueryLocator([SELECT Id, Name FROM Account WHERE Rating = 'Cold']);"],
    tests: [
      {
        setup:
          "Account cold = new Account(Name = 'VNR M09 Cold', Rating = 'Cold');\nAccount warm = new Account(Name = 'VNR M09 Warm', Rating = 'Warm');\ninsert new List<Account>{cold, warm};\nSet<Id> vnrIds = new Set<Id>();\nDatabase.QueryLocatorIterator vnrIt = new ColdAccountBatch().start(null).iterator();\nwhile (vnrIt.hasNext()) { vnrIds.add(vnrIt.next().Id); }",
        expr: "vnrIds.contains(cold.Id) && !vnrIds.contains(warm.Id)",
        expected: "true",
      },
    ],
  },
  {
    title: "Batch Apex: execute()",
    topics: ["Batch Apex"],
    description:
      "Write `AccountReviewBatch`. `start` returns every Account. `execute` sets `Description` to `Reviewed by batch` on each Account in the scope and updates them in one DML statement. The tests pass a scope to `execute` directly.",
    template:
      "public class AccountReviewBatch implements Database.Batchable<SObject> {\n    public Database.QueryLocator start(Database.BatchableContext bc) {\n        return Database.getQueryLocator([SELECT Id FROM Account]);\n    }\n\n    public void execute(Database.BatchableContext bc, List<Account> scope) {\n        \n    }\n\n    public void finish(Database.BatchableContext bc) {\n    }\n}",
    hints: ["Each execute call gets one chunk (200 records by default). Treat scope like a trigger's list: bulk-safe, one update."],
    tests: [
      {
        setup: "List<Account> scope = new List<Account>{new Account(Name = 'VNR M10 A'), new Account(Name = 'VNR M10 B')};\ninsert scope;\nnew AccountReviewBatch().execute(null, scope);",
        expr: "[SELECT COUNT() FROM Account WHERE Id IN :scope AND Description = 'Reviewed by batch']",
        expected: "2",
      },
      {
        setup: "List<Account> scope = new List<Account>{new Account(Name = 'VNR M10 C'), new Account(Name = 'VNR M10 D'), new Account(Name = 'VNR M10 E')};\ninsert scope;\nInteger vnrBefore = Limits.getDmlStatements();\nnew AccountReviewBatch().execute(null, scope);",
        expr: "Limits.getDmlStatements() - vnrBefore",
        expected: "1",
      },
    ],
  },
  {
    title: "Batch Apex over an Iterable",
    topics: ["Batch Apex", "Iterable"],
    description:
      "Write `AccountImportBatch`, a `Database.Batchable<String>` built with a list of company names. `start` returns those names; `execute` inserts one Account per name in its scope.",
    template:
      "public class AccountImportBatch implements Database.Batchable<String> {\n    private List<String> names;\n\n    public AccountImportBatch(List<String> names) {\n        this.names = names;\n    }\n\n    public Iterable<String> start(Database.BatchableContext bc) {\n        \n    }\n\n    public void execute(Database.BatchableContext bc, List<String> scope) {\n        \n    }\n\n    public void finish(Database.BatchableContext bc) {\n    }\n}",
    hints: ["A List<String> is already an Iterable<String>."],
    tests: [
      {
        setup: "List<String> vnrNames = new List<String>();\nfor (String s : new AccountImportBatch(new List<String>{'VNR M11 A', 'VNR M11 B', 'VNR M11 C'}).start(null)) { vnrNames.add(s); }",
        expr: "vnrNames.size()",
        expected: "3",
      },
      {
        setup: "new AccountImportBatch(new List<String>()).execute(null, new List<String>{'VNR M11 D', 'VNR M11 E'});",
        expr: "[SELECT COUNT() FROM Account WHERE Name IN ('VNR M11 D', 'VNR M11 E')]",
        expected: "2",
      },
    ],
  },
  {
    title: "Stateful Batch Totals",
    topics: ["Batch Apex", "Database.Stateful"],
    description:
      "Write `PipelineTotalBatch`, a stateful batch over Opportunities. `execute` adds each scope's `Amount` values (ignoring blanks) to the public `total`; `finish` sets the public `summary` to `Total: <total>`.",
    template:
      "public class PipelineTotalBatch implements Database.Batchable<SObject>, Database.Stateful {\n    public Decimal total = 0;\n    public String summary;\n\n    public Database.QueryLocator start(Database.BatchableContext bc) {\n        return Database.getQueryLocator([SELECT Amount FROM Opportunity]);\n    }\n\n    public void execute(Database.BatchableContext bc, List<Opportunity> scope) {\n        \n    }\n\n    public void finish(Database.BatchableContext bc) {\n        \n    }\n}",
    hints: ["Without Database.Stateful, instance variables reset between chunks in a real batch run."],
    tests: [
      {
        setup:
          "PipelineTotalBatch b = new PipelineTotalBatch();\nb.execute(null, new List<Opportunity>{new Opportunity(Amount = 1000), new Opportunity(Amount = 250)});\nb.execute(null, new List<Opportunity>{new Opportunity(Amount = 750), new Opportunity()});",
        expr: "b.total",
        expected: "2000",
      },
      {
        setup: "PipelineTotalBatch b = new PipelineTotalBatch();\nb.execute(null, new List<Opportunity>{new Opportunity(Amount = 500)});\nb.finish(null);",
        expr: "b.summary",
        expected: "'Total: 500'",
      },
    ],
  },
  {
    title: "Batch Error Report",
    topics: ["Batch Apex", "Database methods"],
    description:
      "Write `ContactFixBatch`, a stateful batch whose `execute` sets `Title` to `Customer` on every Contact in the scope and saves them with partial success. Collect the Ids of failed records in the public `failedIds`, and in `finish` set `report` to `<n> failed`.",
    template:
      "public class ContactFixBatch implements Database.Batchable<SObject>, Database.Stateful {\n    public List<Id> failedIds = new List<Id>();\n    public String report;\n\n    public Database.QueryLocator start(Database.BatchableContext bc) {\n        return Database.getQueryLocator([SELECT Id FROM Contact]);\n    }\n\n    public void execute(Database.BatchableContext bc, List<Contact> scope) {\n        \n    }\n\n    public void finish(Database.BatchableContext bc) {\n        \n    }\n}",
    hints: ["Database.update(scope, false); a failed SaveResult has no Id, so take the Id from scope[i]."],
    tests: [
      {
        setup:
          "Contact good = new Contact(LastName = 'VNR M13 Good');\ninsert good;\nContact gone = new Contact(LastName = 'VNR M13 Gone');\ninsert gone;\ndelete gone;\nContactFixBatch b = new ContactFixBatch();\nb.execute(null, new List<Contact>{good, gone});\nb.finish(null);",
        expr: "b.report",
        expected: "'1 failed'",
      },
      {
        setup: "Contact good = new Contact(LastName = 'VNR M13 Fine');\ninsert good;\nContactFixBatch b = new ContactFixBatch();\nb.execute(null, new List<Contact>{good});",
        expr: "[SELECT Title FROM Contact WHERE Id = :good.Id].Title",
        expected: "'Customer'",
      },
    ],
  },
  {
    title: "Chained Queueable in Chunks",
    topics: ["Queueable", "Chaining"],
    description:
      "Write `RatingChunkJob`, built with a list of Account Ids and a chunk size. `processChunk()` sets `Rating` to `Warm` on the first `chunkSize` Accounts, saves them, and returns the Ids still left. `execute` should call `processChunk()` and enqueue a new job for the rest if any remain. The tests call `processChunk()`.",
    template:
      "public class RatingChunkJob implements Queueable {\n    private List<Id> accountIds;\n    private Integer chunkSize;\n\n    public RatingChunkJob(List<Id> accountIds, Integer chunkSize) {\n        this.accountIds = accountIds;\n        this.chunkSize = chunkSize;\n    }\n\n    public List<Id> processChunk() {\n        \n    }\n\n    public void execute(QueueableContext context) {\n        List<Id> remaining = processChunk();\n        if (!remaining.isEmpty()) {\n            System.enqueueJob(new RatingChunkJob(remaining, chunkSize));\n        }\n    }\n}",
    hints: ["Split accountIds into the current chunk and the remainder with two loops or by index."],
    tests: [
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR M14 A'), new Account(Name = 'VNR M14 B'), new Account(Name = 'VNR M14 C')};\ninsert accs;\nList<Id> vnrIds = new List<Id>{accs[0].Id, accs[1].Id, accs[2].Id};",
        expr: "new RatingChunkJob(vnrIds, 2).processChunk().size()",
        expected: "1",
      },
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR M14 D'), new Account(Name = 'VNR M14 E'), new Account(Name = 'VNR M14 F')};\ninsert accs;\nnew RatingChunkJob(new List<Id>{accs[0].Id, accs[1].Id, accs[2].Id}, 2).processChunk();",
        expr: "[SELECT COUNT() FROM Account WHERE Id IN :accs AND Rating = 'Warm']",
        expected: "2",
      },
    ],
  },
  {
    title: "HAVING: Accounts with Many Open Cases",
    topics: ["Aggregate SOQL", "HAVING"],
    description: "Return the Ids of Accounts that have at least `minimum` open Cases, using one aggregate query with HAVING.",
    template: "public Set<Id> accountsWithOpenCases(Integer minimum) {\n    \n}",
    hints: ["GROUP BY AccountId HAVING COUNT(Id) >= :minimum, filtered on IsClosed = false."],
    tests: [
      {
        setup:
          "Account busy = new Account(Name = 'VNR M15 Busy');\nAccount calm = new Account(Name = 'VNR M15 Calm');\ninsert new List<Account>{busy, calm};\ninsert new List<Case>{new Case(AccountId = busy.Id, Origin = 'Phone'), new Case(AccountId = busy.Id, Origin = 'Web'), new Case(AccountId = busy.Id, Origin = 'Email'), new Case(AccountId = calm.Id, Origin = 'Phone')};\nSet<Id> vnrIds = accountsWithOpenCases(3);",
        expr: "vnrIds.contains(busy.Id) && !vnrIds.contains(calm.Id)",
        expected: "true",
      },
    ],
  },
  {
    title: "Round-Robin Lead Assignment",
    topics: ["Assignment", "Trigger handler"],
    description: "Assign `leads` to `userIds` in turn: the first Lead to the first user, the second to the second, and back to the first after the last user. Set `OwnerId` only; don't save.",
    template: "public void assignRoundRobin(List<Lead> leads, List<Id> userIds) {\n    \n}",
    hints: ["Math.mod(i, userIds.size()) gives the user index for Lead i."],
    tests: [
      {
        setup:
          "List<Id> users = new List<Id>{Id.valueOf('005000000000001'), Id.valueOf('005000000000002')};\nList<Lead> leads = new List<Lead>{new Lead(LastName = 'A', Company = 'X'), new Lead(LastName = 'B', Company = 'X'), new Lead(LastName = 'C', Company = 'X')};\nassignRoundRobin(leads, users);",
        expr: "leads[2].OwnerId == users[0] && leads[1].OwnerId == users[1]",
        expected: "true",
      },
    ],
  },
  {
    title: "Closed-Won Automation",
    topics: ["Trigger handler", "after update", "Bulkification"],
    description:
      "In an Opportunity `after update` trigger: for every Opportunity that has just moved to `Closed Won`, create a Task `Send welcome kit` on it and set its Account's `Type` to `Customer - Direct`. Use at most two DML statements however many records arrive.",
    template: "public void handleClosedWon(List<Opportunity> newList, Map<Id, Opportunity> oldMap) {\n    \n}",
    hints: ["Check the old StageName so records that were already Closed Won are skipped.", "Collect Tasks in a list and Accounts in a Map<Id, Account>, so an Account with several won deals is updated once. A list with the same Id twice fails to update."],
    tests: [
      {
        setup: `Account a = new Account(Name = 'VNR M17');\ninsert a;\nOpportunity o = new Opportunity(Name = 'VNR M17 Deal', AccountId = a.Id, StageName = 'Negotiation/Review', CloseDate = ${TODAY});\ninsert o;\nOpportunity before = o.clone(true, true);\no.StageName = 'Closed Won';\nupdate o;\nhandleClosedWon(new List<Opportunity>{o}, new Map<Id, Opportunity>{o.Id => before});`,
        expr: "[SELECT Type FROM Account WHERE Id = :a.Id].Type + '|' + [SELECT COUNT() FROM Task WHERE WhatId = :o.Id AND Subject = 'Send welcome kit']",
        expected: "'Customer - Direct|1'",
      },
      {
        setup: `Account a = new Account(Name = 'VNR M17 Again');\ninsert a;\nOpportunity o = new Opportunity(Name = 'VNR M17 Old Win', AccountId = a.Id, StageName = 'Closed Won', CloseDate = ${TODAY});\ninsert o;\nhandleClosedWon(new List<Opportunity>{o}, new Map<Id, Opportunity>{o.Id => o.clone(true, true)});`,
        expr: "[SELECT COUNT() FROM Task WHERE WhatId = :o.Id]",
        expected: "0",
      },
      {
        setup: `Account a = new Account(Name = 'VNR M17 Bulk');\ninsert a;\nList<Opportunity> olds = new List<Opportunity>();\nfor (Integer i = 0; i < 5; i++) { olds.add(new Opportunity(Name = 'VNR M17 B' + i, AccountId = a.Id, StageName = 'Prospecting', CloseDate = ${TODAY})); }\ninsert olds;\nMap<Id, Opportunity> oldMap = new Map<Id, Opportunity>(olds.deepClone(true, true, true));\nfor (Opportunity o : olds) { o.StageName = 'Closed Won'; }\nInteger vnrBefore = Limits.getDmlStatements();\nhandleClosedWon(olds, oldMap);`,
        expr: "Limits.getDmlStatements() - vnrBefore <= 2",
        expected: "true",
      },
    ],
  },
  {
    title: "Merge Duplicate Accounts",
    topics: ["DML: merge"],
    description: "Merge the Accounts in `duplicateIds` (at most two) into `masterId`. Their Contacts move to the master. Return the master's Contact count after the merge.",
    template: "public Integer mergeDuplicates(Id masterId, List<Id> duplicateIds) {\n    \n}",
    hints: ["merge masterRecord duplicateRecords; takes up to two duplicates per call."],
    tests: [
      {
        setup:
          "Account m = new Account(Name = 'VNR M18 Master');\nAccount d1 = new Account(Name = 'VNR M18 Dup 1');\nAccount d2 = new Account(Name = 'VNR M18 Dup 2');\ninsert new List<Account>{m, d1, d2};\ninsert new List<Contact>{new Contact(LastName = 'X', AccountId = m.Id), new Contact(LastName = 'Y', AccountId = d1.Id), new Contact(LastName = 'Z', AccountId = d2.Id)};",
        expr: "mergeDuplicates(m.Id, new List<Id>{d1.Id, d2.Id})",
        expected: "3",
      },
      {
        setup:
          "Account m = new Account(Name = 'VNR M18 Keep');\nAccount d1 = new Account(Name = 'VNR M18 Drop');\ninsert new List<Account>{m, d1};\nmergeDuplicates(m.Id, new List<Id>{d1.Id});",
        expr: "[SELECT COUNT() FROM Account WHERE Id = :d1.Id]",
        expected: "0",
      },
    ],
  },
  {
    title: "Deep Clone with Children",
    topics: ["sObject clone", "DML"],
    description:
      "Copy the Account `accountId` as a new Account named `<original name> (Copy)`, copy all its Contacts onto the new Account, and return the new Account's Id. Use one query.",
    template: "public Id cloneAccountWithContacts(Id accountId) {\n    \n}",
    hints: ["record.clone(false, true) copies fields without the Id. Point each cloned Contact's AccountId at the new Account."],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR M19', Industry = 'Banking');\ninsert a;\nId vnrCopy = cloneAccountWithContacts(a.Id);",
        expr: "[SELECT Name FROM Account WHERE Id = :vnrCopy].Name",
        expected: "'VNR M19 (Copy)'",
      },
      {
        setup:
          "Account a = new Account(Name = 'VNR M19 B');\ninsert a;\ninsert new List<Contact>{new Contact(LastName = 'X', AccountId = a.Id), new Contact(LastName = 'Y', AccountId = a.Id)};\nId vnrCopy = cloneAccountWithContacts(a.Id);",
        expr: "'' + [SELECT COUNT() FROM Contact WHERE AccountId = :vnrCopy] + '|' + [SELECT COUNT() FROM Contact WHERE AccountId = :a.Id]",
        expected: "'2|2'",
      },
    ],
  },
  {
    title: "Account Hierarchy Depth",
    topics: ["Relationship SOQL", "Hierarchies"],
    description: "Return how many levels the Account `accountId` sits below the top of its parent hierarchy. An Account with no parent is level 1. Hierarchies are at most 5 levels deep. Use one query.",
    template: "public Integer hierarchyDepth(Id accountId) {\n    \n}",
    hints: ["One query can read Parent.Parent.Parent.ParentId, so you don't need a query per level."],
    tests: [
      {
        setup:
          "Account top = new Account(Name = 'VNR M20 Top');\ninsert top;\nAccount mid = new Account(Name = 'VNR M20 Mid', ParentId = top.Id);\ninsert mid;\nAccount leaf = new Account(Name = 'VNR M20 Leaf', ParentId = mid.Id);\ninsert leaf;",
        expr: "hierarchyDepth(leaf.Id)",
        expected: "3",
      },
      { setup: "Account solo = new Account(Name = 'VNR M20 Solo');\ninsert solo;", expr: "hierarchyDepth(solo.Id)", expected: "1" },
    ],
  },
];

const ORDER: Record<Level, string[]> = {
  beginner: [
    "Build an Account in Memory", "Read a Field by Name", "Set a Field by Name", "Build a Course in Memory", "Line Total with GST",
    "Is the Invoice Overdue?", "Student's Age", "Insert an Account", "Insert a Student", "Insert a Course with Valid Credits",
    "Add a Product Item", "Add a Contact to an Account", "Update a Field", "Update a Student's Email", "Deactivate a Course",
    "Delete a Record", "Delete Inactive Courses", "Restore from the Recycle Bin", "Insert or Update with Upsert", "Upsert by SKU",
    "Bulk Insert in One Statement", "Bulk Insert Students", "Find a Record Safely", "Find a Student by Email", "Count Related Records",
    "Count Courses by Credits", "Top Opportunities", "Products by Price", "List: Contact Last Names", "List: Student Emails",
    "Set: Distinct Industries", "Set: Student Cities", "Set: Parent Ids", "Map: Records by Id", "Map: Products by SKU",
    "Map: Contacts per Account", "Map: Stock per Warehouse", "New Opportunity with Defaults", "Close a Case", "Create a Follow-up Task",
    "Mark Attendance", "Apply for Leave", "Record a Payment", "Enroll a Student", "Handle a DML Error",
    "Courses of a Student", "Low Stock in a Warehouse", "Cancel an Invoice", "Prefix Account Names in Bulk", "Clone a Course",
  ],
  intermediate: [
    "Child-to-Parent Query", "Which Object Is This Id?", "Map of Lists", "Parent-to-Child Subquery", "Course Rosters",
    "Aggregate: Won Amount", "Recalculate an Invoice Total", "Amount Due", "GROUP BY: Cases per Priority", "Payments by Mode",
    "Enrollments per Course", "Stock Across Warehouses", "Monthly Attendance Summary", "Semi-Join: Accounts with Wins", "Anti-Join: Students Without Courses",
    "Latest Invoice per Customer", "Invoices Due This Week", "Is This Field Editable?", "Read Picklist Values", "List Custom Fields",
    "Safe Dynamic SOQL", "Safe Name Search", "Set Any Field on Any Records", "Tasks by Related Object", "Sort Products by Price",
    "Partial-Success Insert", "Report Failed Rows", "Import Products by SKU", "All or Nothing with a Savepoint", "Throw a Custom Exception",
    "Adjust Stock", "Transfer Stock with a Savepoint", "Leave Days on Weekdays", "Student GPA", "Payable Salary",
    "Reporting Chain", "Direct Report Counts", "Trigger Handler: Set Defaults", "Trigger Handler: Escalate Cases", "Trigger Handler: What Changed?",
    "Trigger Handler: Fill Line Prices", "Bulk Discount Update", "Approve Leave Requests", "Mark Fully Paid Invoices", "Roll-up Without a Roll-up Field",
    "Copy Parent Field to Children", "Block Duplicate Contacts", "Trigger Handler: No Double Enrollment", "Overlapping Leave Check", "Convert a Lead",
  ],
  master: [
    "Synchronous or Asynchronous?", "Governor Limit Guard", "Financial-Year Invoice Number", "Late Fee", "Build an HTTP Request",
    "API Response to Records", "Records to an API Payload", "Export Records as CSV", "Import Students from CSV", "Import an Invoice from JSON",
    "No SOQL in Loops", "Whitelisted Dynamic Query", "GST Summary for an Invoice", "Revenue by Month", "Aging Buckets",
    "Grade Distribution", "Top Courses", "Account Health Score", "Longest Present Streak", "Leave Balance",
    "Invoice from an Order", "Allocate Stock Across Warehouses", "Cancel and Restock", "Approve Leave and Mark Attendance", "Complete Enrollments with Grades",
    "Bulk Enroll Without Duplicates", "Upsert with an Error Report", "Queueable Job", "Reorder Queueable", "Chained Queueable in Chunks",
    "Schedulable Job and Cron", "Auto-Absent Schedulable", "Batch Apex: start()", "Batch Apex: execute()", "Overdue Invoice Batch",
    "Batch Apex over an Iterable", "Cleanup Batch for Unenrolled Students", "Stateful Batch Totals", "Payroll Batch", "Batch Error Report",
    "HAVING: Accounts with Many Open Cases", "Round-Robin Lead Assignment", "Payment Trigger: Settle Invoices", "Closed-Won Automation", "Won Opportunity to Invoice",
    "Merge Duplicate Accounts", "Deep Clone with Children", "Team Size", "Account Hierarchy Depth", "Block Circular Managers",
  ],
};

const usesModel = (r: Raw) => [r.template, ...r.tests.map((t) => `${t.setup ?? ""} ${t.expr} ${t.expected}`)].some((s) => s.includes("ACM_"));

function build(level: Level, prefix: string, raws: Raw[]): Problem[] {
  const byTitle = new Map(raws.map((r) => [r.title, r]));
  if (byTitle.size !== raws.length) throw new Error(`Duplicate problem titles in ${level}`);
  const order = ORDER[level];
  const missing = raws.filter((r) => !order.includes(r.title)).map((r) => r.title);
  if (missing.length || order.length !== raws.length) throw new Error(`${level} order mismatch: ${missing.join(", ")}`);
  return order.map((title, i) => {
    const r = byTitle.get(title);
    if (!r) throw new Error(`Unknown ${level} problem: ${title}`);
    return { ...r, level, order: i + 1, id: `${prefix}${String(i + 1).padStart(2, "0")}`, usesModel: usesModel(r) };
  });
}

export const PROBLEMS: Problem[] = [
  ...build("beginner", "b", [...beginner, ...beginnerExtra]),
  ...build("intermediate", "i", [...intermediate, ...intermediateExtra]),
  ...build("master", "m", [...master, ...masterExtra]),
];

export const getProblem = (id: string) => PROBLEMS.find((p) => p.id === id);
export const byLevel = (level: Level) => PROBLEMS.filter((p) => p.level === level);
