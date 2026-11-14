// Additional Beginner problems. Problems that use ACM_ objects need the practice data model.
import type { Raw } from "./problemTypes";

export const beginnerExtra: Raw[] = [
  {
    title: "Read a Field by Name",
    topics: ["sObjects", "Dynamic Apex"],
    description: "Return the value of the field `fieldName` on any record, without knowing its object type in advance.",
    template: "public Object fieldValue(SObject record, String fieldName) {\n    \n}",
    hints: ["Every SObject has a get(fieldName) method."],
    tests: [
      { expr: "fieldValue(new Account(Name = 'Acme', Industry = 'Banking'), 'Industry')", expected: "'Banking'" },
      { expr: "fieldValue(new Contact(LastName = 'Rao'), 'LastName')", expected: "'Rao'" },
    ],
  },
  {
    title: "Set a Field by Name",
    topics: ["sObjects", "Dynamic Apex"],
    description: "Set `fieldName` to `value` on `record` and return the record.",
    template: "public SObject setField(SObject record, String fieldName, Object value) {\n    \n}",
    hints: ["Every SObject has a put(fieldName, value) method."],
    tests: [
      { expr: "((Account) setField(new Account(), 'Name', 'Vinnora')).Name", expected: "'Vinnora'" },
      { expr: "((Contact) setField(new Contact(), 'Email', 'hello@vinnora.com')).Email", expected: "'hello@vinnora.com'" },
    ],
  },
  {
    title: "Build a Course in Memory",
    topics: ["Custom objects", "Picklists"],
    description:
      "Return a new `ACM_Course__c` with the given `name`, `credits` and `fee`, without inserting it. `Credits__c` is a picklist, so it stores text.",
    template: "public ACM_Course__c buildCourse(String name, Integer credits, Decimal fee) {\n    \n}",
    hints: ["String.valueOf(credits) turns the Integer into the picklist text."],
    tests: [
      { expr: "buildCourse('Apex Basics', 3, 15000).Credits__c", expected: "'3'" },
      { expr: "buildCourse('Apex Basics', 3, 15000).Fee__c", expected: "15000" },
      { expr: "buildCourse('Apex Basics', 3, 15000).Id", expected: "null" },
    ],
  },
  {
    title: "Line Total with GST",
    topics: ["Custom objects", "Decimals"],
    description:
      "Return the total of an invoice line: `Quantity__c × Unit_Price__c × (1 + GST_Rate__c / 100)`, rounded to 2 decimal places. A blank GST rate counts as 0.",
    template: "public Decimal lineTotal(ACM_Invoice_Line__c line) {\n    \n}",
    hints: ["Use setScale(2) on the result."],
    tests: [
      { expr: "lineTotal(new ACM_Invoice_Line__c(Quantity__c = 2, Unit_Price__c = 500, GST_Rate__c = 18))", expected: "1180" },
      { expr: "lineTotal(new ACM_Invoice_Line__c(Quantity__c = 3, Unit_Price__c = 99.99, GST_Rate__c = 5))", expected: "314.97" },
      { expr: "lineTotal(new ACM_Invoice_Line__c(Quantity__c = 1, Unit_Price__c = 100))", expected: "100" },
    ],
  },
  {
    title: "Is the Invoice Overdue?",
    topics: ["Custom objects", "Dates"],
    description: "An invoice is overdue when its `Due_Date__c` is before today and its `Status__c` is neither `Paid` nor `Cancelled`. Return `true` if `inv` is overdue.",
    template: "public Boolean isOverdue(ACM_Invoice__c inv) {\n    \n}",
    hints: ["Compare dates with < and Date.today()."],
    tests: [
      { expr: "isOverdue(new ACM_Invoice__c(Status__c = 'Sent', Due_Date__c = Date.today().addDays(-1)))", expected: "true" },
      { expr: "isOverdue(new ACM_Invoice__c(Status__c = 'Paid', Due_Date__c = Date.today().addDays(-1)))", expected: "false" },
      { expr: "isOverdue(new ACM_Invoice__c(Status__c = 'Sent', Due_Date__c = Date.today()))", expected: "false" },
      { expr: "isOverdue(new ACM_Invoice__c(Status__c = 'Cancelled', Due_Date__c = Date.today().addDays(-9)))", expected: "false" },
    ],
  },
  {
    title: "Student's Age",
    topics: ["Custom objects", "Dates"],
    description: "Return the student's age in whole years on `onDate`, from `Date_of_Birth__c`. Return `null` if the date of birth is blank.",
    template: "public Integer ageOn(ACM_Student__c student, Date onDate) {\n    \n}",
    hints: ["Subtract the years, then take one off if the birthday hasn't come yet that year."],
    tests: [
      { expr: "ageOn(new ACM_Student__c(Date_of_Birth__c = Date.newInstance(2000, 5, 15)), Date.newInstance(2026, 5, 14))", expected: "25" },
      { expr: "ageOn(new ACM_Student__c(Date_of_Birth__c = Date.newInstance(2000, 5, 15)), Date.newInstance(2026, 5, 15))", expected: "26" },
      { expr: "ageOn(new ACM_Student__c(), Date.newInstance(2026, 5, 15))", expected: "null" },
    ],
  },
  {
    title: "Insert a Student",
    topics: ["DML: insert", "Custom objects"],
    description: "Insert an `ACM_Student__c` with `Name` and `Email__c` filled in, and return the new record's Id.",
    template: "public Id insertStudent(String name, String email) {\n    \n}",
    hints: ["After insert, the record's Id field is filled in."],
    tests: [
      { setup: "Id vnrId = insertStudent('Asha Rao', 'asha@vinnora.com');", expr: "[SELECT Email__c FROM ACM_Student__c WHERE Id = :vnrId].Email__c", expected: "'asha@vinnora.com'" },
      { setup: "Id vnrId = insertStudent('Ravi Kumar', 'ravi@vinnora.com');", expr: "[SELECT Name FROM ACM_Student__c WHERE Id = :vnrId].Name", expected: "'Ravi Kumar'" },
    ],
  },
  {
    title: "Insert a Course with Valid Credits",
    topics: ["DML: insert", "Restricted picklists"],
    description:
      "Insert an `ACM_Course__c` with `Name`, `Course_Details__c` and `Credits__c` and return its Id. `Credits__c` is a restricted picklist with values 1 to 4: if `credits` is outside that range, insert nothing and return `null`.",
    template: "public Id insertCourse(String name, String details, Integer credits) {\n    \n}",
    hints: ["Check the range before you build the record. A restricted picklist rejects any other value at insert."],
    tests: [
      { setup: "Id vnrId = insertCourse('Apex Basics', 'Variables and DML', 2);", expr: "[SELECT Credits__c FROM ACM_Course__c WHERE Id = :vnrId].Credits__c", expected: "'2'" },
      { setup: "Id vnrId = insertCourse('SOQL Deep Dive', 'Queries and joins', 4);", expr: "[SELECT Course_Details__c FROM ACM_Course__c WHERE Id = :vnrId].Course_Details__c", expected: "'Queries and joins'" },
      { expr: "insertCourse('Too Many', 'x', 5)", expected: "null" },
      { expr: "insertCourse('Too Few', 'x', 0)", expected: "null" },
    ],
  },
  {
    title: "Add a Product Item",
    topics: ["DML: insert", "Custom objects"],
    description: "Insert an `ACM_Product__c` with `Name`, `SKU__c`, `Unit_Price__c` and `GST_Rate__c`, and return its Id.",
    template: "public Id createProduct(String name, String sku, Decimal price, Decimal gstRate) {\n    \n}",
    hints: ["Percent fields store the number you see: 18 means 18%."],
    tests: [
      { setup: "Id vnrId = createProduct('VNR Phone', 'VNR-B11-A', 14999, 18);", expr: "[SELECT Unit_Price__c FROM ACM_Product__c WHERE Id = :vnrId].Unit_Price__c", expected: "14999" },
      { setup: "Id vnrId = createProduct('VNR Rice 5kg', 'VNR-B11-B', 450, 5);", expr: "[SELECT GST_Rate__c FROM ACM_Product__c WHERE Id = :vnrId].GST_Rate__c", expected: "5" },
    ],
  },
  {
    title: "Update a Student's Email",
    topics: ["DML: update", "Custom objects"],
    description: "Change the `Email__c` of the student `studentId` to `newEmail`.",
    template: "public void updateEmail(Id studentId, String newEmail) {\n    \n}",
    hints: ["update new ACM_Student__c(Id = studentId, Email__c = newEmail);"],
    tests: [
      {
        setup: "ACM_Student__c s = new ACM_Student__c(Name = 'VNR B14', Email__c = 'old@vinnora.com');\ninsert s;\nupdateEmail(s.Id, 'new@vinnora.com');",
        expr: "[SELECT Email__c FROM ACM_Student__c WHERE Id = :s.Id].Email__c",
        expected: "'new@vinnora.com'",
      },
    ],
  },
  {
    title: "Deactivate a Course",
    topics: ["DML: update", "Checkboxes"],
    description: "Uncheck `Active__c` on the course `courseId` so it stops taking enrollments.",
    template: "public void deactivate(Id courseId) {\n    \n}",
    hints: ["Checkbox fields hold true or false."],
    tests: [
      {
        setup: "ACM_Course__c c = new ACM_Course__c(Name = 'VNR B15', Active__c = true);\ninsert c;\ndeactivate(c.Id);",
        expr: "[SELECT Active__c FROM ACM_Course__c WHERE Id = :c.Id].Active__c",
        expected: "false",
      },
    ],
  },
  {
    title: "Delete Inactive Courses",
    topics: ["DML: delete", "Lists"],
    description: "From `courses` (already inserted), delete the ones where `Active__c` is false. Return how many you deleted.",
    template: "public Integer deleteInactive(List<ACM_Course__c> courses) {\n    \n}",
    hints: ["Collect the inactive ones in a new list and delete that list once."],
    tests: [
      {
        setup: "List<ACM_Course__c> cs = new List<ACM_Course__c>{new ACM_Course__c(Name = 'VNR B17 A', Active__c = false), new ACM_Course__c(Name = 'VNR B17 B', Active__c = true), new ACM_Course__c(Name = 'VNR B17 C', Active__c = false)};\ninsert cs;",
        expr: "deleteInactive(cs)",
        expected: "2",
      },
      {
        setup: "List<ACM_Course__c> cs = new List<ACM_Course__c>{new ACM_Course__c(Name = 'VNR B17 D', Active__c = false), new ACM_Course__c(Name = 'VNR B17 E', Active__c = true)};\ninsert cs;\ndeleteInactive(cs);",
        expr: "[SELECT COUNT() FROM ACM_Course__c WHERE Id IN :cs]",
        expected: "1",
      },
    ],
  },
  {
    title: "Upsert by SKU",
    topics: ["DML: upsert", "External Ids"],
    description:
      "Save a product identified by its `SKU__c` (an external Id): create it if the SKU is new, otherwise update its `Name` and `Unit_Price__c`. Return the saved record.",
    template: "public ACM_Product__c saveBySku(String sku, String name, Decimal price) {\n    \n}",
    hints: ["upsert record ACM_Product__c.SKU__c; matches on the SKU instead of the Id."],
    tests: [
      { expr: "saveBySku('VNR-B20-NEW', 'VNR Tablet', 9999).Id != null", expected: "true" },
      {
        setup: "insert new ACM_Product__c(Name = 'VNR Old', SKU__c = 'VNR-B20-OLD', Unit_Price__c = 100);\nsaveBySku('VNR-B20-OLD', 'VNR Renamed', 250);",
        expr: "[SELECT Unit_Price__c FROM ACM_Product__c WHERE SKU__c = 'VNR-B20-OLD'].Unit_Price__c",
        expected: "250",
      },
      {
        setup: "insert new ACM_Product__c(Name = 'VNR Once', SKU__c = 'VNR-B20-ONE', Unit_Price__c = 100);\nsaveBySku('VNR-B20-ONE', 'VNR Once', 120);",
        expr: "[SELECT COUNT() FROM ACM_Product__c WHERE SKU__c = 'VNR-B20-ONE']",
        expected: "1",
      },
    ],
  },
  {
    title: "Bulk Insert Students",
    topics: ["DML: insert", "Bulkification"],
    description: "Create one `ACM_Student__c` for each name in `names` and insert them all with one DML statement. Return the students.",
    template: "public List<ACM_Student__c> createStudents(List<String> names) {\n    \n}",
    hints: ["Build the list in the loop; insert after the loop."],
    tests: [
      { expr: "createStudents(new List<String>{'VNR B22 A', 'VNR B22 B', 'VNR B22 C'}).size()", expected: "3" },
      { setup: "Integer vnrBefore = Limits.getDmlStatements();\ncreateStudents(new List<String>{'VNR B22 D', 'VNR B22 E'});", expr: "Limits.getDmlStatements() - vnrBefore", expected: "1" },
    ],
  },
  {
    title: "Find a Student by Email",
    topics: ["SOQL", "Custom objects"],
    description: "Return the student whose `Email__c` is `email`, or `null` if there isn't one.",
    template: "public ACM_Student__c findStudent(String email) {\n    \n}",
    hints: ["Query into a list and check whether it's empty."],
    tests: [
      { setup: "insert new ACM_Student__c(Name = 'VNR B24', Email__c = 'vnr.b24@vinnora.com');", expr: "findStudent('vnr.b24@vinnora.com').Name", expected: "'VNR B24'" },
      { expr: "findStudent('nobody.b24@vinnora.com')", expected: "null" },
    ],
  },
  {
    title: "Count Courses by Credits",
    topics: ["SOQL", "COUNT()"],
    description: "Return how many courses have `Credits__c` equal to `credits`.",
    template: "public Integer countByCredits(String credits) {\n    \n}",
    hints: ["[SELECT COUNT() FROM ACM_Course__c WHERE Credits__c = :credits]"],
    tests: [
      {
        setup:
          "Integer vnrBefore = countByCredits('4');\ninsert new List<ACM_Course__c>{new ACM_Course__c(Name = 'VNR B26 A', Credits__c = '4'), new ACM_Course__c(Name = 'VNR B26 B', Credits__c = '4'), new ACM_Course__c(Name = 'VNR B26 C', Credits__c = '1')};",
        expr: "countByCredits('4') - vnrBefore",
        expected: "2",
      },
    ],
  },
  {
    title: "Products by Price",
    topics: ["SOQL", "ORDER BY", "LIKE"],
    description: "Return the names of products whose name starts with `namePrefix`, cheapest first.",
    template: "public List<String> productsByPrice(String namePrefix) {\n    \n}",
    hints: ["Bind a variable holding namePrefix + '%' to LIKE, and ORDER BY Unit_Price__c."],
    tests: [
      {
        setup:
          "insert new List<ACM_Product__c>{new ACM_Product__c(Name = 'VNR B28 A', SKU__c = 'VNR-B28-A', Unit_Price__c = 500), new ACM_Product__c(Name = 'VNR B28 B', SKU__c = 'VNR-B28-B', Unit_Price__c = 100), new ACM_Product__c(Name = 'VNR B28 C', SKU__c = 'VNR-B28-C', Unit_Price__c = 300)};",
        expr: "productsByPrice('VNR B28')",
        expected: "new List<String>{'VNR B28 B', 'VNR B28 C', 'VNR B28 A'}",
      },
    ],
  },
  {
    title: "List: Student Emails",
    topics: ["List", "Custom objects"],
    description: "Return the lower-cased `Email__c` of every student in `students`, in order. Skip students without an email.",
    template: "public List<String> emails(List<ACM_Student__c> students) {\n    \n}",
    hints: ["String.isBlank and toLowerCase."],
    tests: [
      {
        expr: "emails(new List<ACM_Student__c>{new ACM_Student__c(Email__c = 'Asha@Vinnora.com'), new ACM_Student__c(), new ACM_Student__c(Email__c = 'ravi@vinnora.com')})",
        expected: "new List<String>{'asha@vinnora.com', 'ravi@vinnora.com'}",
      },
    ],
  },
  {
    title: "Set: Student Cities",
    topics: ["Set", "Custom objects"],
    description: "Return the distinct cities of `students`, lower-cased so `Chennai` and `CHENNAI` count once. Skip blanks.",
    template: "public Set<String> cities(List<ACM_Student__c> students) {\n    \n}",
    hints: ["Add city.toLowerCase() to a Set<String>."],
    tests: [
      {
        expr: "cities(new List<ACM_Student__c>{new ACM_Student__c(City__c = 'Chennai'), new ACM_Student__c(City__c = 'CHENNAI'), new ACM_Student__c(City__c = 'Madurai'), new ACM_Student__c()}).size()",
        expected: "2",
      },
      { expr: "cities(new List<ACM_Student__c>{new ACM_Student__c(City__c = 'Dharmapuri')}).contains('dharmapuri')", expected: "true" },
    ],
  },
  {
    title: "Map: Products by SKU",
    topics: ["Map", "Custom objects"],
    description: "Return a map from upper-cased `SKU__c` to its product. Skip products without a SKU.",
    template: "public Map<String, ACM_Product__c> bySku(List<ACM_Product__c> products) {\n    \n}",
    hints: ["Upper-case the key so lookups don't depend on how the SKU was typed."],
    tests: [
      { expr: "bySku(new List<ACM_Product__c>{new ACM_Product__c(Name = 'Phone', SKU__c = 'vnr-1'), new ACM_Product__c(Name = 'Rice', SKU__c = 'VNR-2')}).get('VNR-1').Name", expected: "'Phone'" },
      { expr: "bySku(new List<ACM_Product__c>{new ACM_Product__c(Name = 'Phone', SKU__c = 'VNR-1'), new ACM_Product__c(Name = 'No SKU')}).size()", expected: "1" },
    ],
  },
  {
    title: "Map: Stock per Warehouse",
    topics: ["Map", "Custom objects"],
    description: "Return a map from `Warehouse__c` to the total `Quantity__c` of the stock rows in `stocks` (a blank quantity counts as 0).",
    template: "public Map<Id, Decimal> quantityByWarehouse(List<ACM_Stock__c> stocks) {\n    \n}",
    hints: ["Read the current total with get(), defaulting to 0."],
    tests: [
      {
        setup: "ACM_Warehouse__c w1 = new ACM_Warehouse__c(Name = 'VNR B37 Chennai');\nACM_Warehouse__c w2 = new ACM_Warehouse__c(Name = 'VNR B37 Salem');\ninsert new List<ACM_Warehouse__c>{w1, w2};\nList<ACM_Stock__c> rows = new List<ACM_Stock__c>{new ACM_Stock__c(Warehouse__c = w1.Id, Quantity__c = 10), new ACM_Stock__c(Warehouse__c = w1.Id, Quantity__c = 5), new ACM_Stock__c(Warehouse__c = w2.Id), new ACM_Stock__c(Warehouse__c = w2.Id, Quantity__c = 7)};",
        expr: "quantityByWarehouse(rows).get(w1.Id)",
        expected: "15",
      },
      {
        setup: "ACM_Warehouse__c w2 = new ACM_Warehouse__c(Name = 'VNR B37 Erode');\ninsert w2;\nList<ACM_Stock__c> rows = new List<ACM_Stock__c>{new ACM_Stock__c(Warehouse__c = w2.Id), new ACM_Stock__c(Warehouse__c = w2.Id, Quantity__c = 7)};",
        expr: "quantityByWarehouse(rows).get(w2.Id)",
        expected: "7",
      },
    ],
  },
  {
    title: "Mark Attendance",
    topics: ["DML: insert", "HR"],
    description: "Insert today's attendance for `employeeId` with `Status__c` = `Present` and the given `hours`. Return the record.",
    template: "public ACM_Attendance__c markPresent(Id employeeId, Decimal hours) {\n    \n}",
    hints: ["Date__c = Date.today()"],
    tests: [
      {
        setup: "ACM_Employee__c e = new ACM_Employee__c(Name = 'VNR B41');\ninsert e;\nACM_Attendance__c a = markPresent(e.Id, 8);",
        expr: "[SELECT Status__c FROM ACM_Attendance__c WHERE Id = :a.Id].Status__c",
        expected: "'Present'",
      },
      {
        setup: "ACM_Employee__c e = new ACM_Employee__c(Name = 'VNR B41 B');\ninsert e;\nACM_Attendance__c a = markPresent(e.Id, 7.5);",
        expr: "[SELECT Date__c FROM ACM_Attendance__c WHERE Id = :a.Id].Date__c",
        expected: "Date.today()",
      },
    ],
  },
  {
    title: "Apply for Leave",
    topics: ["DML: insert", "HR", "Validation"],
    description:
      "Insert a leave request for `employeeId` with the given dates and type, and `Status__c` = `Pending`. Return its Id. If `endDate` is before `startDate`, insert nothing and return `null`.",
    template: "public Id applyLeave(Id employeeId, Date startDate, Date endDate, String leaveType) {\n    \n}",
    hints: ["Check the dates before building the record."],
    tests: [
      {
        setup: "ACM_Employee__c e = new ACM_Employee__c(Name = 'VNR B42');\ninsert e;\nId vnrId = applyLeave(e.Id, Date.newInstance(2026, 12, 1), Date.newInstance(2026, 12, 3), 'Casual');",
        expr: "[SELECT Status__c FROM ACM_Leave_Request__c WHERE Id = :vnrId].Status__c",
        expected: "'Pending'",
      },
      {
        setup: "ACM_Employee__c e = new ACM_Employee__c(Name = 'VNR B42 B');\ninsert e;",
        expr: "applyLeave(e.Id, Date.newInstance(2026, 12, 5), Date.newInstance(2026, 12, 3), 'Sick')",
        expected: "null",
      },
    ],
  },
  {
    title: "Record a Payment",
    topics: ["DML: insert", "Billing"],
    description: "Insert a payment of `amount` by `mode` against the invoice `invoiceId`, paid today, and return its Id. Return `null` without inserting if `amount` is zero or less.",
    template: "public Id recordPayment(Id invoiceId, Decimal amount, String mode) {\n    \n}",
    hints: ["Paid_On__c = Date.today()"],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR B43');\ninsert a;\nACM_Invoice__c inv = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Total__c = 5000);\ninsert inv;\nId vnrId = recordPayment(inv.Id, 2000, 'UPI');",
        expr: "[SELECT Amount__c FROM ACM_Payment__c WHERE Id = :vnrId].Amount__c",
        expected: "2000",
      },
      {
        setup: "Account a = new Account(Name = 'VNR B43 B');\ninsert a;\nACM_Invoice__c inv = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Total__c = 5000);\ninsert inv;",
        expr: "recordPayment(inv.Id, 0, 'Cash')",
        expected: "null",
      },
    ],
  },
  {
    title: "Enroll a Student",
    topics: ["DML: insert", "Junction objects"],
    description: "Create an enrollment linking `studentId` to `courseId` with `Status__c` = `Enrolled` and `Enrolled_On__c` = today. Return its Id.",
    template: "public Id enroll(Id studentId, Id courseId) {\n    \n}",
    hints: ["ACM_Enrollment__c is a junction object: two lookups, one to each side."],
    tests: [
      {
        setup: "ACM_Student__c s = new ACM_Student__c(Name = 'VNR B44');\ninsert s;\nACM_Course__c c = new ACM_Course__c(Name = 'VNR B44 Course');\ninsert c;\nId vnrId = enroll(s.Id, c.Id);",
        expr: "[SELECT Course__c FROM ACM_Enrollment__c WHERE Id = :vnrId].Course__c == c.Id",
        expected: "true",
      },
      {
        setup: "ACM_Student__c s = new ACM_Student__c(Name = 'VNR B44 B');\ninsert s;\nACM_Course__c c = new ACM_Course__c(Name = 'VNR B44 Course B');\ninsert c;\nId vnrId = enroll(s.Id, c.Id);",
        expr: "[SELECT Status__c FROM ACM_Enrollment__c WHERE Id = :vnrId].Status__c",
        expected: "'Enrolled'",
      },
    ],
  },
  {
    title: "Courses of a Student",
    topics: ["Relationship SOQL", "Junction objects"],
    description: "Return the names of the courses `studentId` is enrolled in or has completed, alphabetically. Leave out dropped enrollments.",
    template: "public List<String> courseNames(Id studentId) {\n    \n}",
    hints: ["Query ACM_Enrollment__c and read Course__r.Name."],
    tests: [
      {
        setup:
          "ACM_Student__c s = new ACM_Student__c(Name = 'VNR B46');\ninsert s;\nList<ACM_Course__c> cs = new List<ACM_Course__c>{new ACM_Course__c(Name = 'VNR Zoology'), new ACM_Course__c(Name = 'VNR Apex'), new ACM_Course__c(Name = 'VNR Biology')};\ninsert cs;\ninsert new List<ACM_Enrollment__c>{new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[0].Id, Status__c = 'Completed'), new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[1].Id, Status__c = 'Enrolled'), new ACM_Enrollment__c(Student__c = s.Id, Course__c = cs[2].Id, Status__c = 'Dropped')};",
        expr: "courseNames(s.Id)",
        expected: "new List<String>{'VNR Apex', 'VNR Zoology'}",
      },
    ],
  },
  {
    title: "Low Stock in a Warehouse",
    topics: ["SOQL", "Field comparison"],
    description: "Return the Ids of stock rows in `warehouseId` whose `Quantity__c` is below their `Reorder_Level__c`. SOQL can't compare two fields, so filter in Apex.",
    template: "public List<Id> lowStock(Id warehouseId) {\n    \n}",
    hints: ["Query both fields for the warehouse, then compare them in a loop."],
    tests: [
      {
        setup:
          "ACM_Warehouse__c w = new ACM_Warehouse__c(Name = 'VNR B47');\nACM_Warehouse__c other = new ACM_Warehouse__c(Name = 'VNR B47 Other');\ninsert new List<ACM_Warehouse__c>{w, other};\nACM_Stock__c low = new ACM_Stock__c(Warehouse__c = w.Id, Quantity__c = 3, Reorder_Level__c = 10);\nACM_Stock__c ok = new ACM_Stock__c(Warehouse__c = w.Id, Quantity__c = 50, Reorder_Level__c = 10);\nACM_Stock__c elsewhere = new ACM_Stock__c(Warehouse__c = other.Id, Quantity__c = 1, Reorder_Level__c = 10);\ninsert new List<ACM_Stock__c>{low, ok, elsewhere};",
        expr: "lowStock(w.Id)",
        expected: "new List<Id>{low.Id}",
      },
    ],
  },
  {
    title: "Cancel an Invoice",
    topics: ["DML: update", "Billing"],
    description: "Set the invoice `invoiceId` to `Cancelled` and return `true`. A `Paid` invoice can't be cancelled: leave it unchanged and return `false`.",
    template: "public Boolean cancelInvoice(Id invoiceId) {\n    \n}",
    hints: ["Query the current status first."],
    tests: [
      {
        setup: "Account a = new Account(Name = 'VNR B48');\ninsert a;\nACM_Invoice__c inv = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Sent', Total__c = 100);\ninsert inv;\ncancelInvoice(inv.Id);",
        expr: "[SELECT Status__c FROM ACM_Invoice__c WHERE Id = :inv.Id].Status__c",
        expected: "'Cancelled'",
      },
      {
        setup: "Account a = new Account(Name = 'VNR B48 B');\ninsert a;\nACM_Invoice__c inv = new ACM_Invoice__c(Account__c = a.Id, Status__c = 'Paid', Total__c = 100);\ninsert inv;",
        expr: "'' + cancelInvoice(inv.Id) + '|' + [SELECT Status__c FROM ACM_Invoice__c WHERE Id = :inv.Id].Status__c",
        expected: "'false|Paid'",
      },
    ],
  },
  {
    title: "Prefix Account Names in Bulk",
    topics: ["DML: update", "Bulkification"],
    description: "Change each Account's name to `<prefix> <current name>` and save them all with one DML statement.",
    template: "public void addPrefix(List<Account> accounts, String prefix) {\n    \n}",
    hints: ["Change the records in the loop; update once after it."],
    tests: [
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'Acme B49'), new Account(Name = 'Globex B49')};\ninsert accs;\naddPrefix(accs, 'VNR');",
        expr: "[SELECT Name FROM Account WHERE Id = :accs[1].Id].Name",
        expected: "'VNR Globex B49'",
      },
      {
        setup: "List<Account> accs = new List<Account>{new Account(Name = 'One B49'), new Account(Name = 'Two B49'), new Account(Name = 'Three B49')};\ninsert accs;\nInteger vnrBefore = Limits.getDmlStatements();\naddPrefix(accs, 'X');",
        expr: "Limits.getDmlStatements() - vnrBefore",
        expected: "1",
      },
    ],
  },
  {
    title: "Clone a Course",
    topics: ["sObject clone", "DML: insert"],
    description: "Copy the course `courseId` as a new course named `<original name> (Copy)` with the same details, credits and fee. Return the new course's Id.",
    template: "public Id cloneCourse(Id courseId) {\n    \n}",
    hints: ["Query the fields you need, then record.clone(false) gives a copy without the Id."],
    tests: [
      {
        setup: "ACM_Course__c c = new ACM_Course__c(Name = 'VNR B50', Credits__c = '3', Fee__c = 12000);\ninsert c;\nId vnrId = cloneCourse(c.Id);",
        expr: "[SELECT Name FROM ACM_Course__c WHERE Id = :vnrId].Name",
        expected: "'VNR B50 (Copy)'",
      },
      {
        setup: "ACM_Course__c c = new ACM_Course__c(Name = 'VNR B50 B', Credits__c = '2', Fee__c = 8000);\ninsert c;\nId vnrId = cloneCourse(c.Id);",
        expr: "[SELECT Fee__c FROM ACM_Course__c WHERE Id = :vnrId].Fee__c",
        expected: "8000",
      },
    ],
  },
];
