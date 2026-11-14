// Additional Intermediate problems. Problems that use ACM_ objects need the practice data model.
import type { Raw } from "./problemTypes";

const ACC = (v: string, name: string) => `Account ${v} = new Account(Name = '${name}');\ninsert ${v};`;
const INV = (v: string, acc: string, total: number | string, extra = "") =>
  `ACM_Invoice__c ${v} = new ACM_Invoice__c(Account__c = ${acc}.Id, Status__c = 'Sent', Invoice_Date__c = Date.today(), Total__c = ${total}${extra});\ninsert ${v};`;
const EMP = (v: string, name: string, extra = "") => `ACM_Employee__c ${v} = new ACM_Employee__c(Name = '${name}', Active__c = true${extra});\ninsert ${v};`;

export const intermediateExtra: Raw[] = [
  {
    title: "Which Object Is This Id?",
    topics: ["Ids", "Schema"],
    description: "Return the API name of the object that `recordId` belongs to, such as `Account` or `ACM_Student__c`.",
    template: "public String objectNameForId(Id recordId) {\n    \n}",
    hints: ["recordId.getSObjectType().getDescribe().getName()"],
    tests: [
      { setup: ACC("a", "VNR I-Id"), expr: "objectNameForId(a.Id)", expected: "'Account'" },
      { setup: "ACM_Student__c s = new ACM_Student__c(Name = 'VNR I-Id');\ninsert s;", expr: "objectNameForId(s.Id)", expected: "'ACM_Student__c'" },
    ],
  },
  {
    title: "Course Rosters",
    topics: ["Relationship SOQL", "Subqueries"],
    description:
      "Return a map from each course Id in `courseIds` to the names of its enrolled students, sorted alphabetically (an empty list if none). Use one query with a subquery on the `Enrollments__r` relationship.",
    template: "public Map<Id, List<String>> rosters(Set<Id> courseIds) {\n    \n}",
    hints: ["SELECT Id, (SELECT Student__r.Name FROM Enrollments__r) FROM ACM_Course__c WHERE Id IN :courseIds"],
    tests: [
      {
        setup:
          "ACM_Course__c c = new ACM_Course__c(Name = 'VNR I-Roster');\nACM_Course__c empty = new ACM_Course__c(Name = 'VNR I-Roster Empty');\ninsert new List<ACM_Course__c>{c, empty};\nACM_Student__c s1 = new ACM_Student__c(Name = 'VNR Ravi');\nACM_Student__c s2 = new ACM_Student__c(Name = 'VNR Asha');\ninsert new List<ACM_Student__c>{s1, s2};\ninsert new List<ACM_Enrollment__c>{new ACM_Enrollment__c(Course__c = c.Id, Student__c = s1.Id), new ACM_Enrollment__c(Course__c = c.Id, Student__c = s2.Id)};",
        expr: "rosters(new Set<Id>{c.Id, empty.Id}).get(c.Id)",
        expected: "new List<String>{'VNR Asha', 'VNR Ravi'}",
      },
      {
        setup: "ACM_Course__c empty = new ACM_Course__c(Name = 'VNR I-Roster None');\ninsert empty;",
        expr: "rosters(new Set<Id>{empty.Id}).get(empty.Id)",
        expected: "new List<String>()",
      },
    ],
  },
  {
    title: "Recalculate an Invoice Total",
    topics: ["Aggregate SOQL", "Billing"],
    description: "Set the invoice's `Total__c` to the sum of its lines' `Line_Total__c` (0 if it has no lines) and save it.",
    template: "public void recalcTotal(Id invoiceId) {\n    \n}",
    hints: ["SELECT SUM(Line_Total__c) total FROM ACM_Invoice_Line__c WHERE Invoice__c = :invoiceId"],
    tests: [
      {
        setup: `${ACC("a", "VNR I-Total")}\n${INV("inv", "a", 0)}\ninsert new List<ACM_Invoice_Line__c>{new ACM_Invoice_Line__c(Invoice__c = inv.Id, Line_Total__c = 1180), new ACM_Invoice_Line__c(Invoice__c = inv.Id, Line_Total__c = 590)};\nrecalcTotal(inv.Id);`,
        expr: "[SELECT Total__c FROM ACM_Invoice__c WHERE Id = :inv.Id].Total__c",
        expected: "1770",
      },
      {
        setup: `${ACC("a", "VNR I-Total B")}\n${INV("inv", "a", 999)}\nrecalcTotal(inv.Id);`,
        expr: "[SELECT Total__c FROM ACM_Invoice__c WHERE Id = :inv.Id].Total__c",
        expected: "0",
      },
    ],
  },
  {
    title: "Amount Due",
    topics: ["Aggregate SOQL", "Billing"],
    description: "Return how much is still owed on the invoice: its `Total__c` minus the sum of its payments.",
    template: "public Decimal amountDue(Id invoiceId) {\n    \n}",
    hints: ["SUM returns null when there are no payments."],
    tests: [
      {
        setup: `${ACC("a", "VNR I-Due")}\n${INV("inv", "a", 5000)}\ninsert new List<ACM_Payment__c>{new ACM_Payment__c(Invoice__c = inv.Id, Amount__c = 2000), new ACM_Payment__c(Invoice__c = inv.Id, Amount__c = 1500)};`,
        expr: "amountDue(inv.Id)",
        expected: "1500",
      },
      { setup: `${ACC("a", "VNR I-Due B")}\n${INV("inv", "a", 5000)}`, expr: "amountDue(inv.Id)", expected: "5000" },
    ],
  },
  {
    title: "Payments by Mode",
    topics: ["GROUP BY", "Billing"],
    description: "Return a map from payment `Mode__c` to the total amount received in that mode for the invoice `invoiceId`.",
    template: "public Map<String, Decimal> totalsByMode(Id invoiceId) {\n    \n}",
    hints: ["GROUP BY Mode__c and read SUM(Amount__c) from each AggregateResult."],
    tests: [
      {
        setup: `${ACC("a", "VNR I-Mode")}\n${INV("inv", "a", 5000)}\ninsert new List<ACM_Payment__c>{new ACM_Payment__c(Invoice__c = inv.Id, Amount__c = 500, Mode__c = 'UPI'), new ACM_Payment__c(Invoice__c = inv.Id, Amount__c = 250, Mode__c = 'UPI'), new ACM_Payment__c(Invoice__c = inv.Id, Amount__c = 100, Mode__c = 'Cash')};`,
        expr: "totalsByMode(inv.Id).get('UPI')",
        expected: "750",
      },
      {
        setup: `${ACC("a", "VNR I-Mode B")}\n${INV("inv", "a", 5000)}\ninsert new List<ACM_Payment__c>{new ACM_Payment__c(Invoice__c = inv.Id, Amount__c = 500, Mode__c = 'UPI'), new ACM_Payment__c(Invoice__c = inv.Id, Amount__c = 100, Mode__c = 'Cash')};`,
        expr: "totalsByMode(inv.Id).size()",
        expected: "2",
      },
    ],
  },
  {
    title: "Enrollments per Course",
    topics: ["Aggregate SOQL", "Map"],
    description: "Return a map from each course Id in `courseIds` to its number of enrollments, with 0 for courses that have none.",
    template: "public Map<Id, Integer> enrollmentCounts(Set<Id> courseIds) {\n    \n}",
    hints: ["Fill the map with 0 first, then overwrite from a GROUP BY Course__c query."],
    tests: [
      {
        setup:
          "ACM_Course__c c1 = new ACM_Course__c(Name = 'VNR I-Count 1');\nACM_Course__c c2 = new ACM_Course__c(Name = 'VNR I-Count 2');\ninsert new List<ACM_Course__c>{c1, c2};\nACM_Student__c s1 = new ACM_Student__c(Name = 'VNR S1');\nACM_Student__c s2 = new ACM_Student__c(Name = 'VNR S2');\ninsert new List<ACM_Student__c>{s1, s2};\ninsert new List<ACM_Enrollment__c>{new ACM_Enrollment__c(Course__c = c1.Id, Student__c = s1.Id), new ACM_Enrollment__c(Course__c = c1.Id, Student__c = s2.Id)};",
        expr: "'' + enrollmentCounts(new Set<Id>{c1.Id, c2.Id}).get(c1.Id) + '|' + enrollmentCounts(new Set<Id>{c1.Id, c2.Id}).get(c2.Id)",
        expected: "'2|0'",
      },
    ],
  },
  {
    title: "Stock Across Warehouses",
    topics: ["Aggregate SOQL", "Inventory"],
    description: "Return a map from each product Id in `productIds` to its total `Quantity__c` across all warehouses (0 if it has no stock rows).",
    template: "public Map<Id, Decimal> totalStock(Set<Id> productIds) {\n    \n}",
    hints: ["GROUP BY Product__c with SUM(Quantity__c)."],
    tests: [
      {
        setup:
          "ACM_Product__c p1 = new ACM_Product__c(Name = 'VNR I-Stock 1', SKU__c = 'VNR-I-STK-1');\nACM_Product__c p2 = new ACM_Product__c(Name = 'VNR I-Stock 2', SKU__c = 'VNR-I-STK-2');\ninsert new List<ACM_Product__c>{p1, p2};\nACM_Warehouse__c w1 = new ACM_Warehouse__c(Name = 'VNR W1');\nACM_Warehouse__c w2 = new ACM_Warehouse__c(Name = 'VNR W2');\ninsert new List<ACM_Warehouse__c>{w1, w2};\ninsert new List<ACM_Stock__c>{new ACM_Stock__c(Product__c = p1.Id, Warehouse__c = w1.Id, Quantity__c = 5), new ACM_Stock__c(Product__c = p1.Id, Warehouse__c = w2.Id, Quantity__c = 7)};\nMap<Id, Decimal> vnrTotals = totalStock(new Set<Id>{p1.Id, p2.Id});",
        expr: "vnrTotals.get(p1.Id) == 12 && vnrTotals.get(p2.Id) == 0",
        expected: "true",
      },
    ],
  },
  {
    title: "Monthly Attendance Summary",
    topics: ["GROUP BY", "Date functions", "HR"],
    description: "Return a map from attendance `Status__c` to the number of days with that status for `employeeId` in the given `year` and `month`.",
    template: "public Map<String, Integer> monthSummary(Id employeeId, Integer year, Integer month) {\n    \n}",
    hints: ["Filter with CALENDAR_YEAR(Date__c) = :year AND CALENDAR_MONTH(Date__c) = :month, then GROUP BY Status__c."],
    tests: [
      {
        setup: `${EMP("e", "VNR I-Month")}\ninsert new List<ACM_Attendance__c>{new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 10, 5), Status__c = 'Present'), new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 10, 6), Status__c = 'Present'), new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 10, 7), Status__c = 'Present'), new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 10, 8), Status__c = 'Absent'), new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 11, 2), Status__c = 'Present')};`,
        expr: "'' + monthSummary(e.Id, 2026, 10).get('Present') + '|' + monthSummary(e.Id, 2026, 10).size()",
        expected: "'3|2'",
      },
    ],
  },
  {
    title: "Semi-Join: Accounts with Wins",
    topics: ["Semi-joins", "SOQL"],
    description: "From `accountIds`, return the Ids of Accounts that have at least one won Opportunity. Use one query with a semi-join.",
    template: "public Set<Id> accountsWithWins(Set<Id> accountIds) {\n    \n}",
    hints: ["WHERE Id IN :accountIds AND Id IN (SELECT AccountId FROM Opportunity WHERE IsWon = true)"],
    tests: [
      {
        setup:
          "Account winner = new Account(Name = 'VNR I-Win');\nAccount other = new Account(Name = 'VNR I-NoWin');\ninsert new List<Account>{winner, other};\ninsert new List<Opportunity>{new Opportunity(Name = 'W', AccountId = winner.Id, StageName = 'Closed Won', CloseDate = Date.today()), new Opportunity(Name = 'P', AccountId = other.Id, StageName = 'Prospecting', CloseDate = Date.today())};\nSet<Id> vnrIds = accountsWithWins(new Set<Id>{winner.Id, other.Id});",
        expr: "vnrIds.contains(winner.Id) && !vnrIds.contains(other.Id)",
        expected: "true",
      },
    ],
  },
  {
    title: "Anti-Join: Students Without Courses",
    topics: ["Anti-joins", "SOQL"],
    description: "From `studentIds`, return the Ids of students who have no enrollments at all. Use one query with an anti-join.",
    template: "public Set<Id> unenrolled(Set<Id> studentIds) {\n    \n}",
    hints: ["Id NOT IN (SELECT Student__c FROM ACM_Enrollment__c)"],
    tests: [
      {
        setup:
          "ACM_Student__c busy = new ACM_Student__c(Name = 'VNR I-Busy');\nACM_Student__c free = new ACM_Student__c(Name = 'VNR I-Free');\ninsert new List<ACM_Student__c>{busy, free};\nACM_Course__c c = new ACM_Course__c(Name = 'VNR I-Anti');\ninsert c;\ninsert new ACM_Enrollment__c(Student__c = busy.Id, Course__c = c.Id);\nSet<Id> vnrIds = unenrolled(new Set<Id>{busy.Id, free.Id});",
        expr: "vnrIds.contains(free.Id) && !vnrIds.contains(busy.Id)",
        expected: "true",
      },
    ],
  },
  {
    title: "Latest Invoice per Customer",
    topics: ["SOQL", "Map"],
    description: "Return a map from each Account Id in `accountIds` to the Id of its most recent invoice by `Invoice_Date__c`. Use one query.",
    template: "public Map<Id, Id> latestInvoice(Set<Id> accountIds) {\n    \n}",
    hints: ["ORDER BY Invoice_Date__c DESC and keep only the first invoice you meet for each Account."],
    tests: [
      {
        setup: `${ACC("a", "VNR I-Latest")}\nACM_Invoice__c older = new ACM_Invoice__c(Account__c = a.Id, Invoice_Date__c = Date.newInstance(2026, 10, 1), Status__c = 'Sent');\nACM_Invoice__c newer = new ACM_Invoice__c(Account__c = a.Id, Invoice_Date__c = Date.newInstance(2026, 11, 1), Status__c = 'Sent');\ninsert new List<ACM_Invoice__c>{older, newer};`,
        expr: "latestInvoice(new Set<Id>{a.Id}).get(a.Id) == newer.Id",
        expected: "true",
      },
    ],
  },
  {
    title: "Invoices Due This Week",
    topics: ["SOQL", "Dates"],
    description: "Return how many open invoices (`Sent` or `Overdue`) have a `Due_Date__c` from today up to `days` days from today, inclusive.",
    template: "public Integer dueInNextDays(Integer days) {\n    \n}",
    hints: ["Bind two Date variables: today and today plus days."],
    tests: [
      {
        setup: `Integer vnrBefore = dueInNextDays(7);\n${ACC("a", "VNR I-DueSoon")}\ninsert new List<ACM_Invoice__c>{new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Due_Date__c = Date.today().addDays(3)), new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Overdue', Due_Date__c = Date.today()), new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Due_Date__c = Date.today().addDays(10)), new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Paid', Due_Date__c = Date.today().addDays(2))};`,
        expr: "dueInNextDays(7) - vnrBefore",
        expected: "2",
      },
    ],
  },
  {
    title: "List Custom Fields",
    topics: ["Schema describe"],
    description: "Return the API names of the custom fields on `objectName`, sorted alphabetically.",
    template: "public List<String> customFieldNames(String objectName) {\n    \n}",
    hints: ["Loop over the field describes and keep those where isCustom() is true."],
    tests: [
      { expr: "customFieldNames('ACM_Course__c')", expected: "new List<String>{'Active__c', 'Course_Details__c', 'Credits__c', 'Fee__c'}" },
      { expr: "customFieldNames('ACM_Warehouse__c')", expected: "new List<String>{'City__c', 'State__c'}" },
    ],
  },
  {
    title: "Safe Name Search",
    topics: ["SOQL", "LIKE", "Security"],
    description:
      "Return the names of students whose name contains `term`, sorted alphabetically. Treat `%` and `_` in the term as ordinary characters, not wildcards.",
    template: "public List<String> searchStudents(String term) {\n    \n}",
    hints: ["Escape \\ % and _ with a backslash before wrapping the term in % for LIKE."],
    tests: [
      {
        setup: "insert new List<ACM_Student__c>{new ACM_Student__c(Name = 'VNR I29 Asha'), new ACM_Student__c(Name = 'VNR I29 Ravi'), new ACM_Student__c(Name = '100% VNR I29')};",
        expr: "searchStudents('VNR I29')",
        expected: "new List<String>{'100% VNR I29', 'VNR I29 Asha', 'VNR I29 Ravi'}",
      },
      {
        setup: "insert new List<ACM_Student__c>{new ACM_Student__c(Name = 'VNR J29 Ravi')};",
        expr: "searchStudents('_NR J29 R')",
        expected: "new List<String>()",
      },
    ],
  },
  {
    title: "Set Any Field on Any Records",
    topics: ["Dynamic Apex", "DML: update"],
    description: "Set `fieldName` to `value` on every record in `recordIds` (all of one object type) and save them with one DML statement. Return how many you updated.",
    template: "public Integer bulkSetField(List<Id> recordIds, String fieldName, Object value) {\n    \n}",
    hints: ["recordIds[0].getSObjectType().newSObject(id) builds a record of the right type with that Id."],
    tests: [
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'VNR I-Set A'), new Account(Name = 'VNR I-Set B')};\ninsert accs;\nbulkSetField(new List<Id>{accs[0].Id, accs[1].Id}, 'Rating', 'Hot');",
        expr: "[SELECT COUNT() FROM Account WHERE Id IN :accs AND Rating = 'Hot']",
        expected: "2",
      },
      {
        setup: "Contact c = new Contact(LastName = 'VNR I-Set');\ninsert c;",
        expr: "bulkSetField(new List<Id>{c.Id}, 'Title', 'Manager')",
        expected: "1",
      },
    ],
  },
  {
    title: "Tasks by Related Object",
    topics: ["Polymorphic lookups"],
    description: "Return a map from the object name of each Task's `WhatId` (such as `Account` or `Opportunity`) to how many of the `tasks` point at that object. Skip Tasks with no `WhatId`.",
    template: "public Map<String, Integer> tasksByParentType(List<Task> tasks) {\n    \n}",
    hints: ["WhatId is polymorphic: use getSObjectType() on the Id to find out what it points at."],
    tests: [
      {
        setup: `${ACC("a", "VNR I-Poly")}\nOpportunity o = new Opportunity(Name = 'VNR I-Poly', AccountId = a.Id, StageName = 'Prospecting', CloseDate = Date.today());\ninsert o;\nList<Task> ts = new List<Task>{new Task(WhatId = a.Id), new Task(WhatId = a.Id), new Task(WhatId = o.Id), new Task()};`,
        expr: "'' + tasksByParentType(ts).get('Account') + '|' + tasksByParentType(ts).size()",
        expected: "'2|2'",
      },
    ],
  },
  {
    title: "Sort Products by Price",
    topics: ["Comparable", "Sorting"],
    description: "Return `products` sorted by `Unit_Price__c` from highest to lowest. Products with the same price are sorted by `Name`, A to Z.",
    template: "public List<ACM_Product__c> sortByPrice(List<ACM_Product__c> products) {\n    \n}",
    hints: ["Wrap each product in a class that implements Comparable, or pass a Comparator to List.sort()."],
    tests: [
      {
        setup: "List<ACM_Product__c> vnrSorted = sortByPrice(new List<ACM_Product__c>{new ACM_Product__c(Name = 'Beta', Unit_Price__c = 500), new ACM_Product__c(Name = 'Zed', Unit_Price__c = 900), new ACM_Product__c(Name = 'Alpha', Unit_Price__c = 500)});",
        expr: "vnrSorted[0].Name + '|' + vnrSorted[1].Name + '|' + vnrSorted[2].Name",
        expected: "'Zed|Alpha|Beta'",
      },
    ],
  },
  {
    title: "Import Products by SKU",
    topics: ["Database.upsert", "External Ids"],
    description: "Upsert `products` on `SKU__c` with partial success. Return how many records were newly created (not updated).",
    template: "public Integer importProducts(List<ACM_Product__c> products) {\n    \n}",
    hints: ["Database.upsert(records, ACM_Product__c.SKU__c, false) returns UpsertResults; isCreated() tells inserts from updates."],
    tests: [
      {
        setup: "insert new ACM_Product__c(Name = 'VNR Existing', SKU__c = 'VNR-I24-A', Unit_Price__c = 100);",
        expr: "importProducts(new List<ACM_Product__c>{new ACM_Product__c(Name = 'VNR Existing', SKU__c = 'VNR-I24-A', Unit_Price__c = 120), new ACM_Product__c(Name = 'VNR New B', SKU__c = 'VNR-I24-B'), new ACM_Product__c(Name = 'VNR New C', SKU__c = 'VNR-I24-C')})",
        expected: "2",
      },
    ],
  },
  {
    title: "Adjust Stock",
    topics: ["DML: upsert", "Inventory"],
    description:
      "Add `delta` (which may be negative) to the stock of `productId` in `warehouseId`, creating the stock row if it doesn't exist. Return the saved row. If the quantity would go below 0, change nothing and return `null`.",
    template: "public ACM_Stock__c adjustStock(Id productId, Id warehouseId, Integer delta) {\n    \n}",
    hints: ["Query for an existing row first; a blank quantity counts as 0."],
    tests: [
      {
        setup: "ACM_Product__c p = new ACM_Product__c(Name = 'VNR I-Adj', SKU__c = 'VNR-I-ADJ-1');\ninsert p;\nACM_Warehouse__c w = new ACM_Warehouse__c(Name = 'VNR I-Adj');\ninsert w;",
        expr: "adjustStock(p.Id, w.Id, 5).Quantity__c",
        expected: "5",
      },
      {
        setup: "ACM_Product__c p = new ACM_Product__c(Name = 'VNR I-Adj B', SKU__c = 'VNR-I-ADJ-2');\ninsert p;\nACM_Warehouse__c w = new ACM_Warehouse__c(Name = 'VNR I-Adj B');\ninsert w;\ninsert new ACM_Stock__c(Product__c = p.Id, Warehouse__c = w.Id, Quantity__c = 10);",
        expr: "adjustStock(p.Id, w.Id, -3).Quantity__c",
        expected: "7",
      },
      {
        setup: "ACM_Product__c p = new ACM_Product__c(Name = 'VNR I-Adj C', SKU__c = 'VNR-I-ADJ-3');\ninsert p;\nACM_Warehouse__c w = new ACM_Warehouse__c(Name = 'VNR I-Adj C');\ninsert w;\ninsert new ACM_Stock__c(Product__c = p.Id, Warehouse__c = w.Id, Quantity__c = 10);",
        expr: "adjustStock(p.Id, w.Id, -20)",
        expected: "null",
      },
    ],
  },
  {
    title: "Transfer Stock with a Savepoint",
    topics: ["Savepoint", "Inventory"],
    description:
      "Move `qty` units of `productId` from `fromWarehouse` to `toWarehouse` (creating the destination row if needed) and return `true`. If the source doesn't have enough, undo everything and return `false`.",
    template: "public Boolean transfer(Id productId, Id fromWarehouse, Id toWarehouse, Integer qty) {\n    \n}",
    hints: ["Set a savepoint before any DML; roll back to it on failure."],
    tests: [
      {
        setup:
          "ACM_Product__c p = new ACM_Product__c(Name = 'VNR I-Xfer', SKU__c = 'VNR-I-XFER-1');\ninsert p;\nACM_Warehouse__c w1 = new ACM_Warehouse__c(Name = 'VNR From');\nACM_Warehouse__c w2 = new ACM_Warehouse__c(Name = 'VNR To');\ninsert new List<ACM_Warehouse__c>{w1, w2};\ninsert new ACM_Stock__c(Product__c = p.Id, Warehouse__c = w1.Id, Quantity__c = 10);\ntransfer(p.Id, w1.Id, w2.Id, 4);",
        expr: "[SELECT Quantity__c FROM ACM_Stock__c WHERE Product__c = :p.Id AND Warehouse__c = :w2.Id].Quantity__c",
        expected: "4",
      },
      {
        setup:
          "ACM_Product__c p = new ACM_Product__c(Name = 'VNR I-Xfer B', SKU__c = 'VNR-I-XFER-2');\ninsert p;\nACM_Warehouse__c w1 = new ACM_Warehouse__c(Name = 'VNR From B');\nACM_Warehouse__c w2 = new ACM_Warehouse__c(Name = 'VNR To B');\ninsert new List<ACM_Warehouse__c>{w1, w2};\ninsert new ACM_Stock__c(Product__c = p.Id, Warehouse__c = w1.Id, Quantity__c = 10);\ntransfer(p.Id, w1.Id, w2.Id, 3);",
        expr: "[SELECT Quantity__c FROM ACM_Stock__c WHERE Product__c = :p.Id AND Warehouse__c = :w1.Id].Quantity__c",
        expected: "7",
      },
      {
        setup:
          "ACM_Product__c p = new ACM_Product__c(Name = 'VNR I-Xfer C', SKU__c = 'VNR-I-XFER-3');\ninsert p;\nACM_Warehouse__c w1 = new ACM_Warehouse__c(Name = 'VNR From C');\nACM_Warehouse__c w2 = new ACM_Warehouse__c(Name = 'VNR To C');\ninsert new List<ACM_Warehouse__c>{w1, w2};\ninsert new ACM_Stock__c(Product__c = p.Id, Warehouse__c = w1.Id, Quantity__c = 2);\nBoolean vnrOk = transfer(p.Id, w1.Id, w2.Id, 5);",
        expr: "'' + vnrOk + '|' + [SELECT COUNT() FROM ACM_Stock__c WHERE Product__c = :p.Id AND Warehouse__c = :w2.Id]",
        expected: "'false|0'",
      },
    ],
  },
  {
    title: "Leave Days on Weekdays",
    topics: ["Dates", "HR"],
    description: "Return how many Monday-to-Friday days the leave request covers, from `Start_Date__c` to `End_Date__c` inclusive.",
    template: "public Integer leaveDays(ACM_Leave_Request__c req) {\n    \n}",
    hints: ["Loop from the start date with addDays(1); a Datetime's format('E') gives Mon, Tue and so on."],
    tests: [
      { expr: "leaveDays(new ACM_Leave_Request__c(Start_Date__c = Date.newInstance(2026, 11, 13), End_Date__c = Date.newInstance(2026, 11, 17)))", expected: "3" },
      { expr: "leaveDays(new ACM_Leave_Request__c(Start_Date__c = Date.newInstance(2026, 11, 14), End_Date__c = Date.newInstance(2026, 11, 15)))", expected: "0" },
      { expr: "leaveDays(new ACM_Leave_Request__c(Start_Date__c = Date.newInstance(2026, 11, 16), End_Date__c = Date.newInstance(2026, 11, 16)))", expected: "1" },
    ],
  },
  {
    title: "Student GPA",
    topics: ["SOQL", "Maps"],
    description:
      "Return the student's grade point average across `Completed` enrollments that have a grade, where A = 4, B = 3, C = 2, D = 1 and F = 0, rounded to 2 decimal places. Return `null` if there are none.",
    template: "public Decimal gpa(Id studentId) {\n    \n}",
    hints: ["A Map<String, Integer> turns each grade letter into points."],
    tests: [
      {
        setup:
          "ACM_Student__c s = new ACM_Student__c(Name = 'VNR I-GPA');\ninsert s;\nList<ACM_Course__c> cs = new List<ACM_Course__c>{new ACM_Course__c(Name = 'G1'), new ACM_Course__c(Name = 'G2'), new ACM_Course__c(Name = 'G3'), new ACM_Course__c(Name = 'G4')};\ninsert cs;\ninsert new List<ACM_Enrollment__c>{new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[0].Id, Status__c = 'Completed', Grade__c = 'A'), new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[1].Id, Status__c = 'Completed', Grade__c = 'B'), new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[2].Id, Status__c = 'Completed', Grade__c = 'B'), new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[3].Id, Status__c = 'Enrolled')};",
        expr: "gpa(s.Id)",
        expected: "3.33",
      },
      { setup: "ACM_Student__c s = new ACM_Student__c(Name = 'VNR I-GPA None');\ninsert s;", expr: "gpa(s.Id)", expected: "null" },
    ],
  },
  {
    title: "Payable Salary",
    topics: ["Aggregate SOQL", "HR", "Payroll"],
    description:
      "Return the salary payable to `employeeId` for `year` and `month`: `Monthly_Salary__c × (Present days + Leave days + 0.5 × Half Day days) ÷ days in the month`, rounded to 2 decimal places.",
    template: "public Decimal payableSalary(Id employeeId, Integer year, Integer month) {\n    \n}",
    hints: ["Date.daysInMonth(year, month) gives the days in the month."],
    tests: [
      {
        setup: `${EMP("e", "VNR I-Pay", ", Monthly_Salary__c = 31000")}\nList<ACM_Attendance__c> rows = new List<ACM_Attendance__c>();\nfor (Integer d = 1; d <= 20; d++) { rows.add(new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 10, d), Status__c = 'Present')); }\nrows.add(new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 10, 21), Status__c = 'Leave'));\nrows.add(new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 10, 22), Status__c = 'Leave'));\nrows.add(new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 10, 23), Status__c = 'Half Day'));\nrows.add(new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 10, 24), Status__c = 'Half Day'));\nrows.add(new ACM_Attendance__c(Employee__c = e.Id, Date__c = Date.newInstance(2026, 10, 26), Status__c = 'Absent'));\ninsert rows;`,
        expr: "payableSalary(e.Id, 2026, 10)",
        expected: "23000",
      },
    ],
  },
  {
    title: "Reporting Chain",
    topics: ["Relationship SOQL", "Hierarchies"],
    description: "Return the names of the employee's managers, starting with the direct manager and going up (at most 5 levels). Use one query.",
    template: "public List<String> managerChain(Id employeeId) {\n    \n}",
    hints: ["Query Manager__r.Name, Manager__r.Manager__r.Name and so on, stopping at the first blank."],
    tests: [
      {
        setup: `${EMP("ceo", "VNR CEO")}\n${EMP("lead", "VNR Lead", ", Manager__c = ceo.Id")}\n${EMP("dev", "VNR Dev", ", Manager__c = lead.Id")}`,
        expr: "managerChain(dev.Id)",
        expected: "new List<String>{'VNR Lead', 'VNR CEO'}",
      },
      { setup: EMP("solo", "VNR Solo"), expr: "managerChain(solo.Id)", expected: "new List<String>()" },
    ],
  },
  {
    title: "Direct Report Counts",
    topics: ["Aggregate SOQL", "Self lookups"],
    description: "Return a map from each manager Id in `managerIds` to the number of active employees who report directly to them (0 if none).",
    template: "public Map<Id, Integer> directReports(Set<Id> managerIds) {\n    \n}",
    hints: ["GROUP BY Manager__c on ACM_Employee__c."],
    tests: [
      {
        setup: `${EMP("m", "VNR Mgr")}\n${EMP("m2", "VNR Mgr 2")}\ninsert new List<ACM_Employee__c>{new ACM_Employee__c(Name = 'R1', Manager__c = m.Id, Active__c = true), new ACM_Employee__c(Name = 'R2', Manager__c = m.Id, Active__c = true), new ACM_Employee__c(Name = 'R3', Manager__c = m.Id, Active__c = false)};\nMap<Id, Integer> vnrCounts = directReports(new Set<Id>{m.Id, m2.Id});`,
        expr: "'' + vnrCounts.get(m.Id) + '|' + vnrCounts.get(m2.Id)",
        expected: "'2|0'",
      },
    ],
  },
  {
    title: "Trigger Handler: Fill Line Prices",
    topics: ["Trigger handler", "before insert", "Billing"],
    description:
      "In an invoice line `before insert` trigger, fill a blank `Unit_Price__c` or `GST_Rate__c` from the line's product, then set `Line_Total__c` = quantity × price × (1 + GST ÷ 100), rounded to 2 places. Use one query.",
    template: "public void fillLines(List<ACM_Invoice_Line__c> lines) {\n    \n}",
    hints: ["Collect the product Ids, query them into a Map<Id, ACM_Product__c>, then fill each line."],
    tests: [
      {
        setup: "ACM_Product__c p = new ACM_Product__c(Name = 'VNR I-Fill', SKU__c = 'VNR-I-FILL-1', Unit_Price__c = 500, GST_Rate__c = 12);\ninsert p;\nList<ACM_Invoice_Line__c> lines = new List<ACM_Invoice_Line__c>{new ACM_Invoice_Line__c(Product__c = p.Id, Quantity__c = 2), new ACM_Invoice_Line__c(Product__c = p.Id, Quantity__c = 1, Unit_Price__c = 400)};\nfillLines(lines);",
        expr: "lines[0].Line_Total__c",
        expected: "1120",
      },
      {
        setup: "ACM_Product__c p = new ACM_Product__c(Name = 'VNR I-Fill C', SKU__c = 'VNR-I-FILL-3', Unit_Price__c = 500, GST_Rate__c = 12);\ninsert p;\nList<ACM_Invoice_Line__c> lines = new List<ACM_Invoice_Line__c>{new ACM_Invoice_Line__c(Product__c = p.Id, Quantity__c = 1, Unit_Price__c = 400)};\nfillLines(lines);",
        expr: "lines[0].Line_Total__c",
        expected: "448",
      },
      {
        setup: "ACM_Product__c p = new ACM_Product__c(Name = 'VNR I-Fill B', SKU__c = 'VNR-I-FILL-2', Unit_Price__c = 100, GST_Rate__c = 18);\ninsert p;\nList<ACM_Invoice_Line__c> lines = new List<ACM_Invoice_Line__c>{new ACM_Invoice_Line__c(Product__c = p.Id, Quantity__c = 1), new ACM_Invoice_Line__c(Product__c = p.Id, Quantity__c = 3)};\nInteger vnrBefore = Limits.getQueries();\nfillLines(lines);",
        expr: "Limits.getQueries() - vnrBefore",
        expected: "1",
      },
    ],
  },
  {
    title: "Approve Leave Requests",
    topics: ["DML: update", "HR"],
    description: "Set every `Pending` request among `requestIds` to `Approved` with one DML statement. Leave others unchanged. Return how many you approved.",
    template: "public Integer approve(List<Id> requestIds) {\n    \n}",
    hints: ["Filter on Status__c = 'Pending' in the query."],
    tests: [
      {
        setup: `${EMP("e", "VNR I-Approve")}\nList<ACM_Leave_Request__c> reqs = new List<ACM_Leave_Request__c>{new ACM_Leave_Request__c(Employee__c = e.Id, Status__c = 'Pending'), new ACM_Leave_Request__c(Employee__c = e.Id, Status__c = 'Pending'), new ACM_Leave_Request__c(Employee__c = e.Id, Status__c = 'Rejected')};\ninsert reqs;`,
        expr: "approve(new List<Id>{reqs[0].Id, reqs[1].Id, reqs[2].Id})",
        expected: "2",
      },
      {
        setup: `${EMP("e", "VNR I-Approve B")}\nList<ACM_Leave_Request__c> reqs = new List<ACM_Leave_Request__c>{new ACM_Leave_Request__c(Employee__c = e.Id, Status__c = 'Rejected')};\ninsert reqs;\napprove(new List<Id>{reqs[0].Id});`,
        expr: "[SELECT Status__c FROM ACM_Leave_Request__c WHERE Id = :reqs[0].Id].Status__c",
        expected: "'Rejected'",
      },
    ],
  },
  {
    title: "Mark Fully Paid Invoices",
    topics: ["Aggregate SOQL", "DML: update", "Billing"],
    description: "For the invoices in `invoiceIds`, set `Status__c` to `Paid` on those whose payments add up to at least their `Total__c`. Use one aggregate query and one DML statement. Return how many you marked.",
    template: "public Integer markPaid(Set<Id> invoiceIds) {\n    \n}",
    hints: ["GROUP BY Invoice__c with SUM(Amount__c), then compare with each invoice's total."],
    tests: [
      {
        setup: `${ACC("a", "VNR I-Paid")}\n${INV("full", "a", 1000)}\n${INV("part", "a", 2000)}\ninsert new List<ACM_Payment__c>{new ACM_Payment__c(Invoice__c = full.Id, Amount__c = 600), new ACM_Payment__c(Invoice__c = full.Id, Amount__c = 400), new ACM_Payment__c(Invoice__c = part.Id, Amount__c = 500)};`,
        expr: "markPaid(new Set<Id>{full.Id, part.Id})",
        expected: "1",
      },
      {
        setup: `${ACC("a", "VNR I-Paid B")}\n${INV("full", "a", 1000)}\n${INV("part", "a", 2000)}\ninsert new List<ACM_Payment__c>{new ACM_Payment__c(Invoice__c = full.Id, Amount__c = 1000), new ACM_Payment__c(Invoice__c = part.Id, Amount__c = 500)};\nmarkPaid(new Set<Id>{full.Id, part.Id});`,
        expr: "[SELECT Status__c FROM ACM_Invoice__c WHERE Id = :full.Id].Status__c + '|' + [SELECT Status__c FROM ACM_Invoice__c WHERE Id = :part.Id].Status__c",
        expected: "'Paid|Sent'",
      },
    ],
  },
  {
    title: "Trigger Handler: No Double Enrollment",
    topics: ["Trigger handler", "addError"],
    description:
      "In an enrollment `before insert` trigger, add the error `Already enrolled` to any incoming enrollment for a student and course that already have an active (not `Dropped`) enrollment in the org, or that repeat an earlier record in the same batch.",
    template: "public void blockDuplicateEnrollments(List<ACM_Enrollment__c> incoming) {\n    \n}",
    hints: ["Build a key from student Id + course Id. Query existing enrollments once, then track keys seen in this batch."],
    tests: [
      {
        setup:
          "ACM_Student__c s = new ACM_Student__c(Name = 'VNR I-Dup');\ninsert s;\nList<ACM_Course__c> cs = new List<ACM_Course__c>{new ACM_Course__c(Name = 'D1'), new ACM_Course__c(Name = 'D2'), new ACM_Course__c(Name = 'D3')};\ninsert cs;\ninsert new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[0].Id, Status__c = 'Enrolled');\nList<ACM_Enrollment__c> incoming = new List<ACM_Enrollment__c>{new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[0].Id), new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[1].Id), new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[2].Id), new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[2].Id)};\nblockDuplicateEnrollments(incoming);",
        expr: "incoming[0].hasErrors() && !incoming[1].hasErrors() && !incoming[2].hasErrors() && incoming[3].hasErrors()",
        expected: "true",
      },
      {
        setup:
          "ACM_Student__c s = new ACM_Student__c(Name = 'VNR I-Dup B');\ninsert s;\nACM_Course__c c = new ACM_Course__c(Name = 'D4');\ninsert c;\ninsert new ACM_Enrollment__c(Student__c = s.Id, Course__c = c.Id, Status__c = 'Dropped');\nList<ACM_Enrollment__c> incoming = new List<ACM_Enrollment__c>{new ACM_Enrollment__c(Student__c = s.Id, Course__c = c.Id)};\nblockDuplicateEnrollments(incoming);",
        expr: "incoming[0].hasErrors()",
        expected: "false",
      },
    ],
  },
  {
    title: "Overlapping Leave Check",
    topics: ["Trigger handler", "addError", "HR"],
    description:
      "In a leave request `before insert` trigger, add the error `Overlaps an existing leave request` to any request whose dates overlap a `Pending` or `Approved` request already saved for the same employee.",
    template: "public void blockOverlaps(List<ACM_Leave_Request__c> incoming) {\n    \n}",
    hints: ["Two ranges overlap when each one starts on or before the other one ends."],
    tests: [
      {
        setup: `${EMP("e", "VNR I-Overlap")}\ninsert new List<ACM_Leave_Request__c>{new ACM_Leave_Request__c(Employee__c = e.Id, Start_Date__c = Date.newInstance(2026, 12, 1), End_Date__c = Date.newInstance(2026, 12, 5), Status__c = 'Approved'), new ACM_Leave_Request__c(Employee__c = e.Id, Start_Date__c = Date.newInstance(2026, 12, 20), End_Date__c = Date.newInstance(2026, 12, 22), Status__c = 'Rejected')};\nList<ACM_Leave_Request__c> incoming = new List<ACM_Leave_Request__c>{new ACM_Leave_Request__c(Employee__c = e.Id, Start_Date__c = Date.newInstance(2026, 12, 4), End_Date__c = Date.newInstance(2026, 12, 8)), new ACM_Leave_Request__c(Employee__c = e.Id, Start_Date__c = Date.newInstance(2026, 12, 10), End_Date__c = Date.newInstance(2026, 12, 11)), new ACM_Leave_Request__c(Employee__c = e.Id, Start_Date__c = Date.newInstance(2026, 12, 21), End_Date__c = Date.newInstance(2026, 12, 21))};\nblockOverlaps(incoming);`,
        expr: "incoming[0].hasErrors() && !incoming[1].hasErrors() && !incoming[2].hasErrors()",
        expected: "true",
      },
    ],
  },
];
