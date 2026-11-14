// Additional Master problems. Problems that use ACM_ objects need the practice data model.
import type { Raw } from "./problemTypes";

const ACC = (v: string, name: string) => `Account ${v} = new Account(Name = '${name}');\ninsert ${v};`;
const EMP = (v: string, name: string, extra = "") => `ACM_Employee__c ${v} = new ACM_Employee__c(Name = '${name}', Active__c = true${extra});\ninsert ${v};`;
const PROD = (v: string, sku: string, price: number, gst: number) =>
  `ACM_Product__c ${v} = new ACM_Product__c(Name = '${sku}', SKU__c = '${sku}', Unit_Price__c = ${price}, GST_Rate__c = ${gst});\ninsert ${v};`;
const D = (y: number, m: number, d: number) => `Date.newInstance(${y}, ${m}, ${d})`;

export const masterExtra: Raw[] = [
  {
    title: "Financial-Year Invoice Number",
    topics: ["Dates", "Strings", "Billing"],
    description:
      "Build an Indian invoice number `INV/<FY>/<sequence>` for `invoiceDate`. The financial year runs from 1 April to 31 March and is written as two 2-digit years, such as `26-27`. Pad the sequence to 4 digits.",
    template: "public String invoiceNumber(Date invoiceDate, Integer sequence) {\n    \n}",
    hints: ["Months 1–3 belong to the financial year that started the previous April.", "String.valueOf(sequence).leftPad(4, '0')"],
    tests: [
      { expr: `invoiceNumber(${D(2026, 11, 14)}, 42)`, expected: "'INV/26-27/0042'" },
      { expr: `invoiceNumber(${D(2027, 3, 31)}, 7)`, expected: "'INV/26-27/0007'" },
      { expr: `invoiceNumber(${D(2027, 4, 1)}, 1)`, expected: "'INV/27-28/0001'" },
    ],
  },
  {
    title: "Late Fee",
    topics: ["Dates", "Billing"],
    description:
      "Charge 1.5% of `Total__c` for every started 30-day block an invoice is past its `Due_Date__c` on `asOf`. Paid or cancelled invoices, and invoices not yet past due, have no fee.",
    template: "public Decimal lateFee(ACM_Invoice__c inv, Date asOf) {\n    \n}",
    hints: ["Blocks = days late ÷ 30, rounded up: (daysLate + 29) / 30 with Integer division."],
    tests: [
      { expr: `lateFee(new ACM_Invoice__c(Total__c = 10000, Status__c = 'Sent', Due_Date__c = ${D(2026, 10, 1)}), ${D(2026, 10, 15)})`, expected: "150" },
      { expr: `lateFee(new ACM_Invoice__c(Total__c = 10000, Status__c = 'Overdue', Due_Date__c = ${D(2026, 10, 1)}), ${D(2026, 11, 14)})`, expected: "300" },
      { expr: `lateFee(new ACM_Invoice__c(Total__c = 10000, Status__c = 'Sent', Due_Date__c = ${D(2026, 10, 1)}), ${D(2026, 10, 1)})`, expected: "0" },
      { expr: `lateFee(new ACM_Invoice__c(Total__c = 10000, Status__c = 'Paid', Due_Date__c = ${D(2026, 10, 1)}), ${D(2026, 11, 14)})`, expected: "0" },
    ],
  },
  {
    title: "Export Records as CSV",
    topics: ["Dynamic Apex", "Integration"],
    description:
      "Return `records` as CSV text: a header line of `fields`, then one line per record, joined with `\\n`. Wrap a value in double quotes if it contains a comma or a quote, doubling any quotes inside. Blank values are empty.",
    template: "public String toCsv(List<SObject> records, List<String> fields) {\n    \n}",
    hints: ["record.get(field) reads any field; String.join(values, ',') builds a line."],
    tests: [
      {
        expr: "toCsv(new List<Account>{new Account(Name = 'Acme, Inc', Industry = 'Banking'), new Account(Name = 'Say \"Hi\"')}, new List<String>{'Name', 'Industry'})",
        expected: "'Name,Industry\\n\"Acme, Inc\",Banking\\n\"Say \"\"Hi\"\"\",'",
      },
      { expr: "toCsv(new List<Account>(), new List<String>{'Name'})", expected: "'Name'" },
    ],
  },
  {
    title: "Import Students from CSV",
    topics: ["Parsing", "DML: insert", "Validation"],
    description:
      "`csv` has a header line `name,email,city` and one student per line. Insert a student for each line that has a name and an email containing `@`, skipping the rest, with one DML statement. Return how many were inserted.",
    template: "public Integer importStudentsCsv(String csv) {\n    \n}",
    hints: ["csv.split('\\n'), skip the header, then split(',', -1) each line so empty values are kept."],
    tests: [
      {
        expr: "importStudentsCsv('name,email,city\\nVNR Asha,asha@x.com,Chennai\\n,blank@x.com,Madurai\\nVNR Ravi,not-an-email,Salem\\nVNR Meena,meena@x.com,Dharmapuri')",
        expected: "2",
      },
      {
        setup: "importStudentsCsv('name,email,city\\nVNR M-Csv,csv@x.com,Dharmapuri');",
        expr: "[SELECT City__c FROM ACM_Student__c WHERE Email__c = 'csv@x.com' LIMIT 1].City__c",
        expected: "'Dharmapuri'",
      },
    ],
  },
  {
    title: "Import an Invoice from JSON",
    topics: ["JSON", "DML", "Billing"],
    description:
      'Parse `json` like `{"accountId":"001...","lines":[{"sku":"A1","qty":2}]}` and create a `Draft` invoice for the account with one line per entry, priced from the product with that SKU (`Unit_Price__c`, `GST_Rate__c`, `Line_Total__c`), and set the invoice `Total__c`. Return the invoice Id. If any SKU is unknown, create nothing and return `null`.',
    template: "public Id importInvoice(String json) {\n    \n}",
    hints: ["Query all SKUs in one go into a Map<String, ACM_Product__c> before inserting anything."],
    tests: [
      {
        setup: `${ACC("a", "VNR M-Json")}\n${PROD("p1", "VNR-MJ-A", 500, 18)}\n${PROD("p2", "VNR-MJ-B", 1000, 5)}\nId vnrInv = importInvoice('{"accountId":"' + a.Id + '","lines":[{"sku":"VNR-MJ-A","qty":2},{"sku":"VNR-MJ-B","qty":1}]}');`,
        expr: "[SELECT Total__c FROM ACM_Invoice__c WHERE Id = :vnrInv].Total__c",
        expected: "2230",
      },
      {
        setup: `${ACC("a", "VNR M-Json B")}\n${PROD("p1", "VNR-MJ-C", 500, 18)}`,
        expr: `importInvoice('{"accountId":"' + a.Id + '","lines":[{"sku":"VNR-MJ-C","qty":1},{"sku":"NO-SUCH-SKU","qty":1}]}')`,
        expected: "null",
      },
    ],
  },
  {
    title: "Whitelisted Dynamic Query",
    topics: ["Dynamic SOQL", "Schema describe", "Security"],
    description:
      "Query `fields` from `objectName` with at most `maxRows` rows and return the records. Check the object and every field with describe calls first, and throw an exception if any of them doesn't exist.",
    template: "public List<SObject> safeQuery(String objectName, List<String> fields, Integer maxRows) {\n    \n}",
    hints: ["Schema.getGlobalDescribe() for the object, then its fields.getMap() for each field name."],
    tests: [
      { expr: "safeQuery('Account', new List<String>{'Name'}, 1).size() <= 1", expected: "true" },
      {
        setup: "String vnrMsg = 'none';\ntry { safeQuery('Account', new List<String>{'Name', 'NoSuchField__c'}, 1); } catch (Exception e) { vnrMsg = 'error'; }",
        expr: "vnrMsg",
        expected: "'error'",
      },
      {
        setup: "String vnrMsg = 'none';\ntry { safeQuery('NoSuchObject__c', new List<String>{'Name'}, 1); } catch (Exception e) { vnrMsg = 'error'; }",
        expr: "vnrMsg",
        expected: "'error'",
      },
    ],
  },
  {
    title: "GST Summary for an Invoice",
    topics: ["Aggregation", "Billing"],
    description:
      "Return a map with keys `TAXABLE`, `CGST`, `SGST`, `IGST` and `TOTAL` for the invoice, from its lines (`Quantity__c × Unit_Price__c` taxed at each line's `GST_Rate__c`). Inter-state invoices put all tax in IGST; others split it equally into CGST and SGST.",
    template: "public Map<String, Decimal> gstSummary(Id invoiceId) {\n    \n}",
    hints: ["Work out the tax line by line, then split once at the end."],
    tests: [
      {
        setup: `${ACC("a", "VNR M-Gst")}\nACM_Invoice__c inv = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Draft', Inter_State__c = false);\ninsert inv;\ninsert new List<ACM_Invoice_Line__c>{new ACM_Invoice_Line__c(Invoice__c = inv.Id, Quantity__c = 2, Unit_Price__c = 500, GST_Rate__c = 18), new ACM_Invoice_Line__c(Invoice__c = inv.Id, Quantity__c = 1, Unit_Price__c = 1000, GST_Rate__c = 5)};\nMap<String, Decimal> vnrSum = gstSummary(inv.Id);`,
        expr: "vnrSum.get('CGST') == 115 && vnrSum.get('IGST') == 0 && vnrSum.get('TOTAL') == 2230",
        expected: "true",
      },
      {
        setup: `${ACC("a", "VNR M-Gst B")}\nACM_Invoice__c inv = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Draft', Inter_State__c = true);\ninsert inv;\ninsert new List<ACM_Invoice_Line__c>{new ACM_Invoice_Line__c(Invoice__c = inv.Id, Quantity__c = 2, Unit_Price__c = 500, GST_Rate__c = 18), new ACM_Invoice_Line__c(Invoice__c = inv.Id, Quantity__c = 1, Unit_Price__c = 1000, GST_Rate__c = 5)};`,
        expr: "gstSummary(inv.Id).get('IGST')",
        expected: "230",
      },
    ],
  },
  {
    title: "Revenue by Month",
    topics: ["Aggregate SOQL", "Date functions"],
    description: "Return a map from month number (1–12) to the total of `Paid` invoices for `accountId` dated in that month of `year`.",
    template: "public Map<Integer, Decimal> monthlyRevenue(Id accountId, Integer year) {\n    \n}",
    hints: ["GROUP BY CALENDAR_MONTH(Invoice_Date__c)"],
    tests: [
      {
        setup: `${ACC("a", "VNR M-Rev")}\ninsert new List<ACM_Invoice__c>{new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Paid', Invoice_Date__c = ${D(2026, 10, 5)}, Total__c = 1000), new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Paid', Invoice_Date__c = ${D(2026, 10, 20)}, Total__c = 500), new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Paid', Invoice_Date__c = ${D(2026, 11, 2)}, Total__c = 700), new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Invoice_Date__c = ${D(2026, 11, 10)}, Total__c = 9000), new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Paid', Invoice_Date__c = ${D(2025, 10, 1)}, Total__c = 400)};\nMap<Integer, Decimal> vnrRev = monthlyRevenue(a.Id, 2026);`,
        expr: "vnrRev.get(10) == 1500 && vnrRev.get(11) == 700 && vnrRev.size() == 2",
        expected: "true",
      },
    ],
  },
  {
    title: "Aging Buckets",
    topics: ["Aggregation", "Dates", "Billing"],
    description:
      "For `accountId`, sum the outstanding amount (`Total__c` minus payments) of `Sent` and `Overdue` invoices into buckets by days past due on `asOf`: `0-30` (including not yet due), `31-60`, `61-90` and `90+`. Return all four keys.",
    template: "public Map<String, Decimal> agingBuckets(Id accountId, Date asOf) {\n    \n}",
    hints: ["Query invoices with a payments subquery so you need only one query."],
    tests: [
      {
        setup: `${ACC("a", "VNR M-Aging")}\nACM_Invoice__c i1 = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Due_Date__c = ${D(2026, 11, 4)}, Total__c = 5000);\nACM_Invoice__c i2 = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Overdue', Due_Date__c = ${D(2026, 9, 30)}, Total__c = 3000);\nACM_Invoice__c i3 = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Due_Date__c = ${D(2026, 7, 17)}, Total__c = 2000);\nACM_Invoice__c i4 = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Paid', Due_Date__c = ${D(2026, 1, 1)}, Total__c = 9999);\ninsert new List<ACM_Invoice__c>{i1, i2, i3, i4};\ninsert new ACM_Payment__c(Invoice__c = i2.Id, Amount__c = 1000);\nMap<String, Decimal> vnrB = agingBuckets(a.Id, ${D(2026, 11, 14)});`,
        expr: "vnrB.get('0-30') == 5000 && vnrB.get('31-60') == 2000 && vnrB.get('61-90') == 0 && vnrB.get('90+') == 2000",
        expected: "true",
      },
    ],
  },
  {
    title: "Grade Distribution",
    topics: ["Aggregate SOQL", "Learning"],
    description: "Return a map from grade to the percentage of `Completed` enrollments in `courseId` with that grade, rounded to 1 decimal place. Include only grades that occur.",
    template: "public Map<String, Decimal> gradeDistribution(Id courseId) {\n    \n}",
    hints: ["Count per grade with GROUP BY, then divide by the total with Decimals, not Integers."],
    tests: [
      {
        setup:
          "ACM_Course__c c = new ACM_Course__c(Name = 'VNR M-Dist');\ninsert c;\nList<ACM_Student__c> ss = new List<ACM_Student__c>{new ACM_Student__c(Name = 'S1'), new ACM_Student__c(Name = 'S2'), new ACM_Student__c(Name = 'S3'), new ACM_Student__c(Name = 'S4')};\ninsert ss;\ninsert new List<ACM_Enrollment__c>{new ACM_Enrollment__c(Course__c = c.Id, Student__c = ss[0].Id, Status__c = 'Completed', Grade__c = 'A'), new ACM_Enrollment__c(Course__c = c.Id, Student__c = ss[1].Id, Status__c = 'Completed', Grade__c = 'B'), new ACM_Enrollment__c(Course__c = c.Id, Student__c = ss[2].Id, Status__c = 'Completed', Grade__c = 'B'), new ACM_Enrollment__c(Course__c = c.Id, Student__c = ss[3].Id, Status__c = 'Enrolled', Grade__c = 'C')};\nMap<String, Decimal> vnrD = gradeDistribution(c.Id);",
        expr: "vnrD.get('A') == 33.3 && vnrD.get('B') == 66.7 && vnrD.size() == 2",
        expected: "true",
      },
    ],
  },
  {
    title: "Top Courses",
    topics: ["Aggregate SOQL", "ORDER BY"],
    description: "From `courseIds`, return the Ids of the `n` courses with the most enrollments, most first. Use one aggregate query.",
    template: "public List<Id> topCourses(Set<Id> courseIds, Integer n) {\n    \n}",
    hints: ["GROUP BY Course__c ORDER BY COUNT(Id) DESC LIMIT :n"],
    tests: [
      {
        setup:
          "ACM_Course__c c1 = new ACM_Course__c(Name = 'T1');\nACM_Course__c c2 = new ACM_Course__c(Name = 'T2');\nACM_Course__c c3 = new ACM_Course__c(Name = 'T3');\ninsert new List<ACM_Course__c>{c1, c2, c3};\nList<ACM_Student__c> ss = new List<ACM_Student__c>{new ACM_Student__c(Name = 'S1'), new ACM_Student__c(Name = 'S2'), new ACM_Student__c(Name = 'S3')};\ninsert ss;\ninsert new List<ACM_Enrollment__c>{new ACM_Enrollment__c(Course__c = c1.Id, Student__c = ss[0].Id), new ACM_Enrollment__c(Course__c = c1.Id, Student__c = ss[1].Id), new ACM_Enrollment__c(Course__c = c1.Id, Student__c = ss[2].Id), new ACM_Enrollment__c(Course__c = c2.Id, Student__c = ss[0].Id), new ACM_Enrollment__c(Course__c = c3.Id, Student__c = ss[0].Id), new ACM_Enrollment__c(Course__c = c3.Id, Student__c = ss[1].Id)};",
        expr: "topCourses(new Set<Id>{c1.Id, c2.Id, c3.Id}, 2)",
        expected: "new List<Id>{c1.Id, c3.Id}",
      },
    ],
  },
  {
    title: "Account Health Score",
    topics: ["Aggregate SOQL", "Governor limits"],
    description:
      "Score each Account in `accountIds`: start at 50, add 10 per won Opportunity (at most +30), subtract 5 per open Case, and keep the result between 0 and 100. Use at most two queries.",
    template: "public Map<Id, Integer> healthScores(Set<Id> accountIds) {\n    \n}",
    hints: ["One aggregate query for won Opportunities per Account, one for open Cases per Account."],
    tests: [
      {
        setup:
          "Account good = new Account(Name = 'VNR M-Health Good');\nAccount plain = new Account(Name = 'VNR M-Health Plain');\nAccount bad = new Account(Name = 'VNR M-Health Bad');\ninsert new List<Account>{good, plain, bad};\nList<Opportunity> opps = new List<Opportunity>();\nfor (Integer i = 0; i < 4; i++) { opps.add(new Opportunity(Name = 'W' + i, AccountId = good.Id, StageName = 'Closed Won', CloseDate = Date.today())); }\ninsert opps;\nList<Case> cs = new List<Case>{new Case(AccountId = good.Id, Origin = 'Phone'), new Case(AccountId = good.Id, Origin = 'Web')};\nfor (Integer i = 0; i < 12; i++) { cs.add(new Case(AccountId = bad.Id, Origin = 'Email')); }\ninsert cs;\nMap<Id, Integer> vnrS = healthScores(new Set<Id>{good.Id, plain.Id, bad.Id});",
        expr: "'' + vnrS.get(good.Id) + '|' + vnrS.get(plain.Id) + '|' + vnrS.get(bad.Id)",
        expected: "'70|50|0'",
      },
      {
        setup: "Account a = new Account(Name = 'VNR M-Health Q');\ninsert a;\nInteger vnrBefore = Limits.getQueries();\nhealthScores(new Set<Id>{a.Id});",
        expr: "Limits.getQueries() - vnrBefore <= 2",
        expected: "true",
      },
    ],
  },
  {
    title: "Longest Present Streak",
    topics: ["SOQL", "Algorithms", "HR"],
    description: "Return the longest run of consecutive calendar days on which `employeeId` was `Present`. A missing day or any other status breaks the run.",
    template: "public Integer longestStreak(Id employeeId) {\n    \n}",
    hints: ["ORDER BY Date__c, then compare each Present date with the previous one using daysBetween."],
    tests: [
      {
        setup: `${EMP("e", "VNR M-Streak")}\ninsert new List<ACM_Attendance__c>{new ACM_Attendance__c(Employee__c = e.Id, Date__c = ${D(2026, 11, 2)}, Status__c = 'Present'), new ACM_Attendance__c(Employee__c = e.Id, Date__c = ${D(2026, 11, 3)}, Status__c = 'Present'), new ACM_Attendance__c(Employee__c = e.Id, Date__c = ${D(2026, 11, 4)}, Status__c = 'Present'), new ACM_Attendance__c(Employee__c = e.Id, Date__c = ${D(2026, 11, 5)}, Status__c = 'Absent'), new ACM_Attendance__c(Employee__c = e.Id, Date__c = ${D(2026, 11, 6)}, Status__c = 'Present'), new ACM_Attendance__c(Employee__c = e.Id, Date__c = ${D(2026, 11, 7)}, Status__c = 'Present'), new ACM_Attendance__c(Employee__c = e.Id, Date__c = ${D(2026, 11, 9)}, Status__c = 'Present')};`,
        expr: "longestStreak(e.Id)",
        expected: "3",
      },
      { setup: EMP("e", "VNR M-Streak None"), expr: "longestStreak(e.Id)", expected: "0" },
    ],
  },
  {
    title: "Leave Balance",
    topics: ["SOQL", "Dates", "HR"],
    description:
      "Each year an employee gets 12 `Casual`, 12 `Sick` and 15 `Earned` days. Return the remaining days of each type for `year`, subtracting the weekdays of `Approved` requests that start in that year.",
    template: "public Map<String, Integer> leaveBalance(Id employeeId, Integer year) {\n    \n}",
    hints: ["Reuse your weekday-counting logic from Leave Days on Weekdays."],
    tests: [
      {
        setup: `${EMP("e", "VNR M-Balance")}\ninsert new List<ACM_Leave_Request__c>{new ACM_Leave_Request__c(Employee__c = e.Id, Type__c = 'Casual', Status__c = 'Approved', Start_Date__c = ${D(2026, 11, 13)}, End_Date__c = ${D(2026, 11, 17)}), new ACM_Leave_Request__c(Employee__c = e.Id, Type__c = 'Sick', Status__c = 'Approved', Start_Date__c = ${D(2026, 11, 2)}, End_Date__c = ${D(2026, 11, 2)}), new ACM_Leave_Request__c(Employee__c = e.Id, Type__c = 'Earned', Status__c = 'Pending', Start_Date__c = ${D(2026, 12, 1)}, End_Date__c = ${D(2026, 12, 4)}), new ACM_Leave_Request__c(Employee__c = e.Id, Type__c = 'Casual', Status__c = 'Approved', Start_Date__c = ${D(2025, 12, 1)}, End_Date__c = ${D(2025, 12, 2)})};\nMap<String, Integer> vnrB = leaveBalance(e.Id, 2026);`,
        expr: "'' + vnrB.get('Casual') + '|' + vnrB.get('Sick') + '|' + vnrB.get('Earned')",
        expected: "'9|11|15'",
      },
    ],
  },
  {
    title: "Invoice from an Order",
    topics: ["DML", "Bulkification", "Billing"],
    description:
      "Create a `Draft` invoice for `accountId` (dated today, due in 30 days, with `Inter_State__c` = `interState`) and one line per product in `productQty`, priced from the product. Set each `Line_Total__c` and the invoice `Total__c`. Use one query and at most three DML statements. Return the invoice Id.",
    template: "public Id createInvoice(Id accountId, Map<Id, Integer> productQty, Boolean interState) {\n    \n}",
    hints: ["You can work out the total before inserting the invoice, which saves an update."],
    tests: [
      {
        setup: `${ACC("a", "VNR M-Order")}\n${PROD("p1", "VNR-MO-A", 500, 18)}\n${PROD("p2", "VNR-MO-B", 1000, 5)}\nId vnrInv = createInvoice(a.Id, new Map<Id, Integer>{p1.Id => 2, p2.Id => 1}, false);`,
        expr: "[SELECT Total__c FROM ACM_Invoice__c WHERE Id = :vnrInv].Total__c",
        expected: "2230",
      },
      {
        setup: `${ACC("a", "VNR M-Order B")}\n${PROD("p1", "VNR-MO-C", 500, 18)}\n${PROD("p2", "VNR-MO-D", 1000, 5)}\nInteger vnrQ = Limits.getQueries();\nInteger vnrD = Limits.getDmlStatements();\nId vnrInv = createInvoice(a.Id, new Map<Id, Integer>{p1.Id => 1, p2.Id => 4}, true);\nvnrQ = Limits.getQueries() - vnrQ;\nvnrD = Limits.getDmlStatements() - vnrD;`,
        expr: "[SELECT COUNT() FROM ACM_Invoice_Line__c WHERE Invoice__c = :vnrInv] == 2 && vnrQ <= 1 && vnrD <= 3",
        expected: "true",
      },
    ],
  },
  {
    title: "Allocate Stock Across Warehouses",
    topics: ["Inventory", "Algorithms", "DML"],
    description:
      "Take `qty` units of `productId` from its warehouses in alphabetical order of warehouse name, emptying each before moving to the next. Save the new quantities and return a map from warehouse Id to units taken. If total stock is less than `qty`, change nothing and return `null`.",
    template: "public Map<Id, Integer> allocate(Id productId, Integer qty) {\n    \n}",
    hints: ["ORDER BY Warehouse__r.Name, check the total first, then walk the rows."],
    tests: [
      {
        setup: `${PROD("p", "VNR-MA-1", 100, 18)}\nACM_Warehouse__c wA = new ACM_Warehouse__c(Name = 'VNR MA A Hub');\nACM_Warehouse__c wB = new ACM_Warehouse__c(Name = 'VNR MA B Hub');\ninsert new List<ACM_Warehouse__c>{wA, wB};\ninsert new List<ACM_Stock__c>{new ACM_Stock__c(Product__c = p.Id, Warehouse__c = wB.Id, Quantity__c = 10), new ACM_Stock__c(Product__c = p.Id, Warehouse__c = wA.Id, Quantity__c = 5)};\nMap<Id, Integer> vnrM = allocate(p.Id, 8);`,
        expr: "'' + vnrM.get(wA.Id) + '|' + vnrM.get(wB.Id) + '|' + [SELECT Quantity__c FROM ACM_Stock__c WHERE Product__c = :p.Id AND Warehouse__c = :wB.Id].Quantity__c.intValue()",
        expected: "'5|3|7'",
      },
      {
        setup: `${PROD("p", "VNR-MA-2", 100, 18)}\nACM_Warehouse__c wA = new ACM_Warehouse__c(Name = 'VNR MA C Hub');\ninsert wA;\ninsert new ACM_Stock__c(Product__c = p.Id, Warehouse__c = wA.Id, Quantity__c = 5);\nMap<Id, Integer> vnrM = allocate(p.Id, 20);`,
        expr: "vnrM == null && [SELECT Quantity__c FROM ACM_Stock__c WHERE Product__c = :p.Id].Quantity__c == 5",
        expected: "true",
      },
    ],
  },
  {
    title: "Cancel and Restock",
    topics: ["DML", "Inventory", "Billing"],
    description:
      "Cancel the invoice `invoiceId` and return every line's quantity to stock in `warehouseId`, creating stock rows that don't exist yet. Use bulk-safe queries and DML.",
    template: "public void cancelAndRestock(Id invoiceId, Id warehouseId) {\n    \n}",
    hints: ["Map existing stock rows by Product__c, then upsert the changed and new rows together."],
    tests: [
      {
        setup: `${ACC("a", "VNR M-Restock")}\n${PROD("p", "VNR-MR-1", 100, 18)}\nACM_Warehouse__c w = new ACM_Warehouse__c(Name = 'VNR MR');\ninsert w;\ninsert new ACM_Stock__c(Product__c = p.Id, Warehouse__c = w.Id, Quantity__c = 10);\nACM_Invoice__c inv = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent');\ninsert inv;\ninsert new ACM_Invoice_Line__c(Invoice__c = inv.Id, Product__c = p.Id, Quantity__c = 3);\ncancelAndRestock(inv.Id, w.Id);`,
        expr: "[SELECT Quantity__c FROM ACM_Stock__c WHERE Product__c = :p.Id AND Warehouse__c = :w.Id].Quantity__c == 13 && [SELECT Status__c FROM ACM_Invoice__c WHERE Id = :inv.Id].Status__c == 'Cancelled'",
        expected: "true",
      },
      {
        setup: `${ACC("a", "VNR M-Restock B")}\n${PROD("p", "VNR-MR-2", 100, 18)}\nACM_Warehouse__c w = new ACM_Warehouse__c(Name = 'VNR MR B');\ninsert w;\nACM_Invoice__c inv = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent');\ninsert inv;\ninsert new ACM_Invoice_Line__c(Invoice__c = inv.Id, Product__c = p.Id, Quantity__c = 4);\ncancelAndRestock(inv.Id, w.Id);`,
        expr: "[SELECT Quantity__c FROM ACM_Stock__c WHERE Product__c = :p.Id AND Warehouse__c = :w.Id].Quantity__c",
        expected: "4",
      },
    ],
  },
  {
    title: "Approve Leave and Mark Attendance",
    topics: ["DML", "Dates", "HR"],
    description:
      "Approve the leave request `requestId` and create an attendance record with `Status__c` = `Leave` for each weekday it covers. Return how many attendance records you created.",
    template: "public Integer approveWithAttendance(Id requestId) {\n    \n}",
    hints: ["Build all attendance rows in a list and insert once."],
    tests: [
      {
        setup: `${EMP("e", "VNR M-Leave")}\nACM_Leave_Request__c r = new ACM_Leave_Request__c(Employee__c = e.Id, Type__c = 'Casual', Status__c = 'Pending', Start_Date__c = ${D(2026, 11, 13)}, End_Date__c = ${D(2026, 11, 17)});\ninsert r;`,
        expr: "approveWithAttendance(r.Id)",
        expected: "3",
      },
      {
        setup: `${EMP("e", "VNR M-Leave B")}\nACM_Leave_Request__c r = new ACM_Leave_Request__c(Employee__c = e.Id, Type__c = 'Sick', Status__c = 'Pending', Start_Date__c = ${D(2026, 11, 16)}, End_Date__c = ${D(2026, 11, 16)});\ninsert r;\napproveWithAttendance(r.Id);`,
        expr: "[SELECT Status__c FROM ACM_Leave_Request__c WHERE Id = :r.Id].Status__c + '|' + [SELECT Status__c FROM ACM_Attendance__c WHERE Employee__c = :e.Id].Status__c",
        expected: "'Approved|Leave'",
      },
    ],
  },
  {
    title: "Complete Enrollments with Grades",
    topics: ["DML: update", "Learning"],
    description: "For the courses in `courseIds`, set `Status__c` to `Completed` on every `Enrolled` enrollment that has a grade. Return how many you completed.",
    template: "public Integer completeGraded(Set<Id> courseIds) {\n    \n}",
    hints: ["Grade__c != null in the WHERE clause."],
    tests: [
      {
        setup:
          "ACM_Course__c c = new ACM_Course__c(Name = 'VNR M-Complete');\ninsert c;\nList<ACM_Student__c> ss = new List<ACM_Student__c>{new ACM_Student__c(Name = 'S1'), new ACM_Student__c(Name = 'S2'), new ACM_Student__c(Name = 'S3'), new ACM_Student__c(Name = 'S4')};\ninsert ss;\ninsert new List<ACM_Enrollment__c>{new ACM_Enrollment__c(Course__c = c.Id, Student__c = ss[0].Id, Status__c = 'Enrolled', Grade__c = 'A'), new ACM_Enrollment__c(Course__c = c.Id, Student__c = ss[1].Id, Status__c = 'Enrolled', Grade__c = 'B'), new ACM_Enrollment__c(Course__c = c.Id, Student__c = ss[2].Id, Status__c = 'Enrolled'), new ACM_Enrollment__c(Course__c = c.Id, Student__c = ss[3].Id, Status__c = 'Dropped', Grade__c = 'F')};",
        expr: "completeGraded(new Set<Id>{c.Id})",
        expected: "2",
      },
    ],
  },
  {
    title: "Bulk Enroll Without Duplicates",
    topics: ["Bulkification", "Sets"],
    description:
      "Enroll every student in `studentIds` in `courseId`, skipping students who already have an active (not `Dropped`) enrollment there and repeated Ids. Use one query and one DML statement. Return how many enrollments you created.",
    template: "public Integer enrollAll(Id courseId, List<Id> studentIds) {\n    \n}",
    hints: ["A Set<Id> of already-enrolled students makes the skip check cheap."],
    tests: [
      {
        setup:
          "ACM_Course__c c = new ACM_Course__c(Name = 'VNR M-Bulk');\ninsert c;\nACM_Student__c s1 = new ACM_Student__c(Name = 'S1');\nACM_Student__c s2 = new ACM_Student__c(Name = 'S2');\nACM_Student__c s3 = new ACM_Student__c(Name = 'S3');\ninsert new List<ACM_Student__c>{s1, s2, s3};\ninsert new List<ACM_Enrollment__c>{new ACM_Enrollment__c(Course__c = c.Id, Student__c = s1.Id, Status__c = 'Enrolled'), new ACM_Enrollment__c(Course__c = c.Id, Student__c = s2.Id, Status__c = 'Dropped')};",
        expr: "enrollAll(c.Id, new List<Id>{s1.Id, s2.Id, s3.Id, s3.Id})",
        expected: "2",
      },
      {
        setup:
          "ACM_Course__c c = new ACM_Course__c(Name = 'VNR M-Bulk B');\ninsert c;\nList<ACM_Student__c> ss = new List<ACM_Student__c>{new ACM_Student__c(Name = 'S1'), new ACM_Student__c(Name = 'S2'), new ACM_Student__c(Name = 'S3')};\ninsert ss;\nInteger vnrQ = Limits.getQueries();\nInteger vnrD = Limits.getDmlStatements();\nenrollAll(c.Id, new List<Id>{ss[0].Id, ss[1].Id, ss[2].Id});",
        expr: "(Limits.getQueries() - vnrQ) + (Limits.getDmlStatements() - vnrD)",
        expected: "2",
      },
    ],
  },
  {
    title: "Upsert with an Error Report",
    topics: ["Database.upsert", "Error handling"],
    description:
      "Upsert `products` on `SKU__c` with partial success. Return a map from each SKU to `Created`, `Updated`, or the first error message for that record.",
    template: "public Map<String, String> importWithReport(List<ACM_Product__c> products) {\n    \n}",
    hints: ["Results come back in the same order as the records; getErrors()[0].getMessage() reads an error."],
    tests: [
      {
        setup:
          "insert new ACM_Product__c(Name = 'VNR Existing', SKU__c = 'VNR-MU-A', Unit_Price__c = 100);\nMap<String, String> vnrR = importWithReport(new List<ACM_Product__c>{new ACM_Product__c(Name = 'VNR Existing', SKU__c = 'VNR-MU-A', Unit_Price__c = 150), new ACM_Product__c(Name = 'VNR New', SKU__c = 'VNR-MU-B'), new ACM_Product__c(Name = 'VNR Bad', SKU__c = 'VNR-MU-C', Category__c = 'Toys')});",
        expr: "vnrR.get('VNR-MU-A') == 'Updated' && vnrR.get('VNR-MU-B') == 'Created' && vnrR.get('VNR-MU-C') != 'Created' && vnrR.get('VNR-MU-C') != 'Updated' && vnrR.get('VNR-MU-C') != null",
        expected: "true",
      },
    ],
  },
  {
    title: "Reorder Queueable",
    topics: ["Queueable", "Inventory"],
    description:
      "Write `ReorderJob`, a Queueable built with a warehouse Id. Its `execute` sets `Quantity__c` to twice the `Reorder_Level__c` on every stock row in that warehouse that's below its reorder level, with one DML statement.",
    template:
      "public class ReorderJob implements Queueable {\n    private Id warehouseId;\n\n    public ReorderJob(Id warehouseId) {\n        this.warehouseId = warehouseId;\n    }\n\n    public void execute(QueueableContext context) {\n        \n    }\n}",
    hints: ["In a real org: System.enqueueJob(new ReorderJob(warehouseId))."],
    tests: [
      {
        setup:
          "ACM_Warehouse__c w = new ACM_Warehouse__c(Name = 'VNR M-Reorder');\nACM_Warehouse__c other = new ACM_Warehouse__c(Name = 'VNR M-Reorder Other');\ninsert new List<ACM_Warehouse__c>{w, other};\nACM_Stock__c low = new ACM_Stock__c(Warehouse__c = w.Id, Quantity__c = 3, Reorder_Level__c = 10);\nACM_Stock__c fine = new ACM_Stock__c(Warehouse__c = w.Id, Quantity__c = 50, Reorder_Level__c = 10);\nACM_Stock__c away = new ACM_Stock__c(Warehouse__c = other.Id, Quantity__c = 1, Reorder_Level__c = 10);\ninsert new List<ACM_Stock__c>{low, fine, away};\nnew ReorderJob(w.Id).execute(null);",
        expr: "[SELECT Quantity__c FROM ACM_Stock__c WHERE Id = :low.Id].Quantity__c == 20 && [SELECT Quantity__c FROM ACM_Stock__c WHERE Id = :fine.Id].Quantity__c == 50 && [SELECT Quantity__c FROM ACM_Stock__c WHERE Id = :away.Id].Quantity__c == 1",
        expected: "true",
      },
    ],
  },
  {
    title: "Auto-Absent Schedulable",
    topics: ["Schedulable", "HR", "Bulkification"],
    description:
      "Write `AutoAbsentJob`, a Schedulable whose `execute` creates today's attendance with `Status__c` = `Absent` for every active employee who has no attendance record for today. Use bulk-safe queries and one DML statement.",
    template: "public class AutoAbsentJob implements Schedulable {\n    public void execute(SchedulableContext context) {\n        \n    }\n}",
    hints: ["Query today's attendance employee Ids into a Set first, then loop over active employees."],
    tests: [
      {
        setup: `${EMP("e1", "VNR M-Absent 1")}\n${EMP("e2", "VNR M-Absent 2")}\nACM_Employee__c e3 = new ACM_Employee__c(Name = 'VNR M-Absent 3', Active__c = false);\ninsert e3;\ninsert new ACM_Attendance__c(Employee__c = e1.Id, Date__c = Date.today(), Status__c = 'Present');\nnew AutoAbsentJob().execute(null);`,
        expr: "'' + [SELECT COUNT() FROM ACM_Attendance__c WHERE Employee__c = :e1.Id AND Date__c = TODAY] + '|' + [SELECT COUNT() FROM ACM_Attendance__c WHERE Employee__c = :e2.Id AND Date__c = TODAY AND Status__c = 'Absent'] + '|' + [SELECT COUNT() FROM ACM_Attendance__c WHERE Employee__c = :e3.Id]",
        expected: "'1|1|0'",
      },
    ],
  },
  {
    title: "Overdue Invoice Batch",
    topics: ["Batch Apex", "Billing"],
    description:
      "Write `OverdueInvoiceBatch`. `start` returns a QueryLocator for `Sent` invoices whose `Due_Date__c` is before today; `execute` sets their status to `Overdue` with one DML statement.",
    template:
      "public class OverdueInvoiceBatch implements Database.Batchable<SObject> {\n    public Database.QueryLocator start(Database.BatchableContext bc) {\n        \n    }\n\n    public void execute(Database.BatchableContext bc, List<ACM_Invoice__c> scope) {\n        \n    }\n\n    public void finish(Database.BatchableContext bc) {\n    }\n}",
    hints: ["Due_Date__c < TODAY is a SOQL date literal."],
    tests: [
      {
        setup: `${ACC("a", "VNR M-Overdue")}\nACM_Invoice__c late = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Due_Date__c = Date.today().addDays(-5));\nACM_Invoice__c early = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Due_Date__c = Date.today().addDays(5));\ninsert new List<ACM_Invoice__c>{late, early};\nSet<Id> vnrIds = new Set<Id>();\nDatabase.QueryLocatorIterator vnrIt = new OverdueInvoiceBatch().start(null).iterator();\nwhile (vnrIt.hasNext()) { vnrIds.add(vnrIt.next().Id); }`,
        expr: "vnrIds.contains(late.Id) && !vnrIds.contains(early.Id)",
        expected: "true",
      },
      {
        setup: `${ACC("a", "VNR M-Overdue B")}\nACM_Invoice__c late = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Due_Date__c = Date.today().addDays(-5));\ninsert late;\nnew OverdueInvoiceBatch().execute(null, new List<ACM_Invoice__c>{late});`,
        expr: "[SELECT Status__c FROM ACM_Invoice__c WHERE Id = :late.Id].Status__c",
        expected: "'Overdue'",
      },
    ],
  },
  {
    title: "Cleanup Batch for Unenrolled Students",
    topics: ["Batch Apex", "DML: delete"],
    description:
      "Write `UnenrolledCleanupBatch`. `start` returns all students; `execute` deletes the students in its scope who have no enrollments, using one query and one DML statement.",
    template:
      "public class UnenrolledCleanupBatch implements Database.Batchable<SObject> {\n    public Database.QueryLocator start(Database.BatchableContext bc) {\n        return Database.getQueryLocator([SELECT Id FROM ACM_Student__c]);\n    }\n\n    public void execute(Database.BatchableContext bc, List<ACM_Student__c> scope) {\n        \n    }\n\n    public void finish(Database.BatchableContext bc) {\n    }\n}",
    hints: ["Find which scope students have enrollments with one query, then delete the rest."],
    tests: [
      {
        setup:
          "ACM_Student__c keep = new ACM_Student__c(Name = 'VNR M-Keep');\nACM_Student__c drop = new ACM_Student__c(Name = 'VNR M-Drop');\ninsert new List<ACM_Student__c>{keep, drop};\nACM_Course__c c = new ACM_Course__c(Name = 'VNR M-Clean');\ninsert c;\ninsert new ACM_Enrollment__c(Course__c = c.Id, Student__c = keep.Id);\nnew UnenrolledCleanupBatch().execute(null, new List<ACM_Student__c>{keep, drop});",
        expr: "'' + [SELECT COUNT() FROM ACM_Student__c WHERE Id = :keep.Id] + '|' + [SELECT COUNT() FROM ACM_Student__c WHERE Id = :drop.Id]",
        expected: "'1|0'",
      },
    ],
  },
  {
    title: "Payroll Batch",
    topics: ["Batch Apex", "Database.Stateful", "HR"],
    description:
      "Write `PayrollBatch`, a stateful batch over employees. `execute` adds the `Monthly_Salary__c` of active employees in the scope to the public `payroll` and counts them in `employeeCount`; `finish` sets `summary` to `Employees: <count>, Payroll: <payroll>`.",
    template:
      "public class PayrollBatch implements Database.Batchable<SObject>, Database.Stateful {\n    public Integer employeeCount = 0;\n    public Decimal payroll = 0;\n    public String summary;\n\n    public Database.QueryLocator start(Database.BatchableContext bc) {\n        return Database.getQueryLocator([SELECT Monthly_Salary__c, Active__c FROM ACM_Employee__c]);\n    }\n\n    public void execute(Database.BatchableContext bc, List<ACM_Employee__c> scope) {\n        \n    }\n\n    public void finish(Database.BatchableContext bc) {\n        \n    }\n}",
    hints: ["Treat a blank salary as 0."],
    tests: [
      {
        setup:
          "PayrollBatch b = new PayrollBatch();\nb.execute(null, new List<ACM_Employee__c>{new ACM_Employee__c(Monthly_Salary__c = 30000, Active__c = true), new ACM_Employee__c(Monthly_Salary__c = 20000, Active__c = false)});\nb.execute(null, new List<ACM_Employee__c>{new ACM_Employee__c(Monthly_Salary__c = 45000, Active__c = true)});\nb.finish(null);",
        expr: "b.summary",
        expected: "'Employees: 2, Payroll: 75000'",
      },
    ],
  },
  {
    title: "Payment Trigger: Settle Invoices",
    topics: ["Trigger handler", "after insert", "Bulkification"],
    description:
      "In a payment `after insert` trigger, set each affected invoice to `Paid` once all its payments add up to at least its `Total__c`. Use one aggregate query and at most one DML statement, however many payments arrive.",
    template: "public void settleInvoices(List<ACM_Payment__c> newPayments) {\n    \n}",
    hints: ["Collect the invoice Ids, SUM payments GROUP BY Invoice__c, compare with each invoice's total."],
    tests: [
      {
        setup: `${ACC("a", "VNR M-Settle")}\nACM_Invoice__c full = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Total__c = 1000);\nACM_Invoice__c part = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Total__c = 500);\ninsert new List<ACM_Invoice__c>{full, part};\ninsert new ACM_Payment__c(Invoice__c = full.Id, Amount__c = 400);\nList<ACM_Payment__c> fresh = new List<ACM_Payment__c>{new ACM_Payment__c(Invoice__c = full.Id, Amount__c = 600), new ACM_Payment__c(Invoice__c = part.Id, Amount__c = 100)};\ninsert fresh;\nsettleInvoices(fresh);`,
        expr: "[SELECT Status__c FROM ACM_Invoice__c WHERE Id = :full.Id].Status__c + '|' + [SELECT Status__c FROM ACM_Invoice__c WHERE Id = :part.Id].Status__c",
        expected: "'Paid|Sent'",
      },
      {
        setup: `${ACC("a", "VNR M-Settle B")}\nList<ACM_Invoice__c> invs = new List<ACM_Invoice__c>();\nfor (Integer i = 0; i < 5; i++) { invs.add(new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Total__c = 100)); }\ninsert invs;\nList<ACM_Payment__c> fresh = new List<ACM_Payment__c>();\nfor (ACM_Invoice__c inv : invs) { fresh.add(new ACM_Payment__c(Invoice__c = inv.Id, Amount__c = 100)); }\ninsert fresh;\nInteger vnrQ = Limits.getQueries();\nInteger vnrD = Limits.getDmlStatements();\nsettleInvoices(fresh);\nvnrQ = Limits.getQueries() - vnrQ;\nvnrD = Limits.getDmlStatements() - vnrD;`,
        expr: "vnrQ <= 2 && vnrD <= 1 && [SELECT COUNT() FROM ACM_Invoice__c WHERE Id IN :invs AND Status__c = 'Paid'] == 5",
        expected: "true",
      },
    ],
  },
  {
    title: "Won Opportunity to Invoice",
    topics: ["Trigger handler", "after update", "Billing"],
    description:
      "In an Opportunity `after update` trigger, create a `Draft` invoice for each Opportunity that has just moved to `Closed Won`: `Account__c` from the Opportunity, `Opportunity__c` set, `Total__c` = `Amount`, dated today and due in 30 days. Don't create a second invoice for an Opportunity that already has one.",
    template: "public void invoiceWonDeals(List<Opportunity> newList, Map<Id, Opportunity> oldMap) {\n    \n}",
    hints: ["Query existing invoices for these Opportunity Ids once and skip those that have one."],
    tests: [
      {
        setup: `${ACC("a", "VNR M-WonInv")}\nOpportunity o = new Opportunity(Name = 'VNR M-WonInv', AccountId = a.Id, StageName = 'Negotiation/Review', CloseDate = Date.today(), Amount = 50000);\ninsert o;\nOpportunity before = o.clone(true, true);\no.StageName = 'Closed Won';\nupdate o;\ninvoiceWonDeals(new List<Opportunity>{o}, new Map<Id, Opportunity>{o.Id => before});`,
        expr: "[SELECT Total__c FROM ACM_Invoice__c WHERE Opportunity__c = :o.Id].Total__c",
        expected: "50000",
      },
      {
        setup: `${ACC("a", "VNR M-WonInv B")}\nOpportunity o = new Opportunity(Name = 'VNR M-WonInv B', AccountId = a.Id, StageName = 'Negotiation/Review', CloseDate = Date.today(), Amount = 900);\ninsert o;\ninsert new ACM_Invoice__c(Account__c = a.Id, Opportunity__c = o.Id, Status__c = 'Draft', Total__c = 900);\nOpportunity before = o.clone(true, true);\no.StageName = 'Closed Won';\nupdate o;\ninvoiceWonDeals(new List<Opportunity>{o}, new Map<Id, Opportunity>{o.Id => before});`,
        expr: "[SELECT COUNT() FROM ACM_Invoice__c WHERE Opportunity__c = :o.Id]",
        expected: "1",
      },
    ],
  },
  {
    title: "Team Size",
    topics: ["Hierarchies", "SOQL"],
    description: "Return how many employees report to `managerId`, directly or indirectly. Use one query per level of the hierarchy, not one per employee.",
    template: "public Integer teamSize(Id managerId) {\n    \n}",
    hints: ["Keep a Set of the current level's Ids and query everyone whose Manager__c is in it, until a level comes back empty."],
    tests: [
      {
        setup: `${EMP("m", "VNR M-Team Lead")}\n${EMP("a", "VNR M-Team A", ", Manager__c = m.Id")}\n${EMP("b", "VNR M-Team B", ", Manager__c = m.Id")}\n${EMP("c", "VNR M-Team C", ", Manager__c = a.Id")}`,
        expr: "'' + teamSize(m.Id) + '|' + teamSize(b.Id)",
        expected: "'3|0'",
      },
    ],
  },
  {
    title: "Block Circular Managers",
    topics: ["Trigger handler", "Hierarchies", "addError"],
    description:
      "In an employee `before update` trigger, add the error `Circular reporting line` to any employee whose new `Manager__c` is the employee itself or leads back to it through the chain of managers (check up to 10 levels).",
    template: "public void blockCycles(List<ACM_Employee__c> newList) {\n    \n}",
    hints: ["Walk up from the new manager with a query per level, collecting Ids, and stop if you meet the employee's own Id."],
    tests: [
      {
        setup: `${EMP("m", "VNR M-Cycle Top")}\n${EMP("a", "VNR M-Cycle A", ", Manager__c = m.Id")}\nACM_Employee__c changed = new ACM_Employee__c(Id = m.Id, Name = 'VNR M-Cycle Top', Manager__c = a.Id);\nblockCycles(new List<ACM_Employee__c>{changed});`,
        expr: "changed.hasErrors()",
        expected: "true",
      },
      {
        setup: `${EMP("m", "VNR M-Cycle Top B")}\n${EMP("a", "VNR M-Cycle B")}\nACM_Employee__c changed = new ACM_Employee__c(Id = a.Id, Name = 'VNR M-Cycle B', Manager__c = m.Id);\nACM_Employee__c self = new ACM_Employee__c(Id = m.Id, Name = 'VNR M-Cycle Top B', Manager__c = m.Id);\nblockCycles(new List<ACM_Employee__c>{changed, self});`,
        expr: "!changed.hasErrors() && self.hasErrors()",
        expected: "true",
      },
    ],
  },
];
