// The Apex Code Master practice data model: one definition used by the in-app installer,
// the SFDX metadata generator and the Data Model page.
//
// Objects use the ACM_ prefix so they never collide with objects already in a learner's org.
// Field API names inside each object have no prefix: ACM_Course__c.Credits__c.

export type FieldType =
  | "Text"
  | "LongTextArea"
  | "Email"
  | "Phone"
  | "Date"
  | "DateTime"
  | "Time"
  | "Checkbox"
  | "Number"
  | "Currency"
  | "Percent"
  | "Picklist"
  | "Lookup";

export interface FieldDef {
  name: string; // API name without the object, e.g. "Credits__c"
  label: string;
  type: FieldType;
  description: string;
  values?: string[]; // picklist values
  restricted?: boolean; // restricted picklist
  referenceTo?: string; // lookup target
  relationshipName?: string; // child relationship name on the parent
  relationshipLabel?: string;
  length?: number;
  precision?: number;
  scale?: number;
  unique?: boolean;
  externalId?: boolean;
  defaultValue?: string;
}

export interface ObjectDef {
  name: string; // e.g. "ACM_Course__c"
  label: string;
  pluralLabel: string;
  description: string;
  area: "Learning" | "Sales & Billing" | "Inventory" | "HR";
  nameField: { label: string; type: "Text" | "AutoNumber"; displayFormat?: string };
  fields: FieldDef[];
}

const pick = (values: string[], restricted = true) => ({ type: "Picklist" as const, values, restricted });

export const DATA_MODEL: ObjectDef[] = [
  {
    name: "ACM_Course__c",
    label: "Course",
    pluralLabel: "Courses",
    area: "Learning",
    description: "A training course offered by an institute.",
    nameField: { label: "Course Name", type: "Text" },
    fields: [
      { name: "Course_Details__c", label: "Course Details", type: "LongTextArea", length: 32768, description: "What the course covers." },
      { name: "Credits__c", label: "Credits", ...pick(["1", "2", "3", "4"]), description: "Restricted picklist: 1, 2, 3 or 4." },
      { name: "Fee__c", label: "Fee", type: "Currency", precision: 16, scale: 2, description: "Course fee in INR." },
      { name: "Active__c", label: "Active", type: "Checkbox", defaultValue: "true", description: "Whether the course accepts enrollments." },
    ],
  },
  {
    name: "ACM_Student__c",
    label: "Student",
    pluralLabel: "Students",
    area: "Learning",
    description: "A learner who enrolls in courses.",
    nameField: { label: "Student Name", type: "Text" },
    fields: [
      { name: "Email__c", label: "Email", type: "Email", description: "Student's email address." },
      { name: "Phone__c", label: "Phone", type: "Phone", description: "Mobile number." },
      { name: "City__c", label: "City", type: "Text", length: 80, description: "City of residence." },
      { name: "Date_of_Birth__c", label: "Date of Birth", type: "Date", description: "Used to work out age." },
    ],
  },
  {
    name: "ACM_Enrollment__c",
    label: "Enrollment",
    pluralLabel: "Enrollments",
    area: "Learning",
    description: "Junction between a Student and a Course.",
    nameField: { label: "Enrollment Number", type: "AutoNumber", displayFormat: "ENR-{00000}" },
    fields: [
      { name: "Student__c", label: "Student", type: "Lookup", referenceTo: "ACM_Student__c", relationshipName: "Enrollments", relationshipLabel: "Enrollments", description: "The enrolled student." },
      { name: "Course__c", label: "Course", type: "Lookup", referenceTo: "ACM_Course__c", relationshipName: "Enrollments", relationshipLabel: "Enrollments", description: "The course." },
      { name: "Status__c", label: "Status", ...pick(["Enrolled", "Completed", "Dropped"]), description: "Enrolled, Completed or Dropped." },
      { name: "Grade__c", label: "Grade", ...pick(["A", "B", "C", "D", "F"]), description: "Final grade; A = 4 points down to F = 0." },
      { name: "Enrolled_On__c", label: "Enrolled On", type: "Date", description: "Date of enrollment." },
    ],
  },
  {
    name: "ACM_Product__c",
    label: "Product Item",
    pluralLabel: "Product Items",
    area: "Inventory",
    description: "A sellable item with GST details.",
    nameField: { label: "Item Name", type: "Text" },
    fields: [
      { name: "SKU__c", label: "SKU", type: "Text", length: 40, unique: true, externalId: true, description: "Unique stock-keeping unit; external Id for upserts." },
      { name: "HSN_Code__c", label: "HSN Code", type: "Text", length: 8, description: "GST HSN code." },
      { name: "GST_Rate__c", label: "GST Rate", type: "Percent", precision: 5, scale: 2, description: "GST rate, for example 18." },
      { name: "Unit_Price__c", label: "Unit Price", type: "Currency", precision: 16, scale: 2, description: "Price before tax in INR." },
      { name: "Category__c", label: "Category", ...pick(["Electronics", "Grocery", "Apparel", "Stationery"]), description: "Product category." },
    ],
  },
  {
    name: "ACM_Warehouse__c",
    label: "Warehouse",
    pluralLabel: "Warehouses",
    area: "Inventory",
    description: "A stock location.",
    nameField: { label: "Warehouse Name", type: "Text" },
    fields: [
      { name: "City__c", label: "City", type: "Text", length: 80, description: "City." },
      { name: "State__c", label: "State", type: "Text", length: 80, description: "State, used for inter-state GST." },
    ],
  },
  {
    name: "ACM_Stock__c",
    label: "Stock",
    pluralLabel: "Stock",
    area: "Inventory",
    description: "Quantity of one product in one warehouse.",
    nameField: { label: "Stock Number", type: "AutoNumber", displayFormat: "STK-{00000}" },
    fields: [
      { name: "Product__c", label: "Product", type: "Lookup", referenceTo: "ACM_Product__c", relationshipName: "Stocks", relationshipLabel: "Stock", description: "The product." },
      { name: "Warehouse__c", label: "Warehouse", type: "Lookup", referenceTo: "ACM_Warehouse__c", relationshipName: "Stocks", relationshipLabel: "Stock", description: "The warehouse." },
      { name: "Quantity__c", label: "Quantity", type: "Number", precision: 18, scale: 0, description: "Units on hand." },
      { name: "Reorder_Level__c", label: "Reorder Level", type: "Number", precision: 18, scale: 0, description: "Reorder when quantity falls below this." },
    ],
  },
  {
    name: "ACM_Invoice__c",
    label: "Invoice",
    pluralLabel: "Invoices",
    area: "Sales & Billing",
    description: "A GST invoice raised to a customer Account.",
    nameField: { label: "Invoice Number", type: "AutoNumber", displayFormat: "INV-{00000}" },
    fields: [
      { name: "Account__c", label: "Customer", type: "Lookup", referenceTo: "Account", relationshipName: "ACM_Invoices", relationshipLabel: "Invoices", description: "The customer Account." },
      { name: "Opportunity__c", label: "Opportunity", type: "Lookup", referenceTo: "Opportunity", relationshipName: "ACM_Invoices", relationshipLabel: "Invoices", description: "The won Opportunity, if any." },
      { name: "Invoice_Date__c", label: "Invoice Date", type: "Date", description: "Date of issue." },
      { name: "Due_Date__c", label: "Due Date", type: "Date", description: "Payment due date." },
      { name: "Status__c", label: "Status", ...pick(["Draft", "Sent", "Paid", "Overdue", "Cancelled"]), description: "Draft, Sent, Paid, Overdue or Cancelled." },
      { name: "Inter_State__c", label: "Inter-State", type: "Checkbox", defaultValue: "false", description: "Checked for IGST; unchecked for CGST + SGST." },
      { name: "Total__c", label: "Total", type: "Currency", precision: 16, scale: 2, description: "Grand total including GST, maintained by Apex." },
    ],
  },
  {
    name: "ACM_Invoice_Line__c",
    label: "Invoice Line",
    pluralLabel: "Invoice Lines",
    area: "Sales & Billing",
    description: "One product line on an invoice.",
    nameField: { label: "Line Number", type: "AutoNumber", displayFormat: "LINE-{00000}" },
    fields: [
      { name: "Invoice__c", label: "Invoice", type: "Lookup", referenceTo: "ACM_Invoice__c", relationshipName: "Lines", relationshipLabel: "Lines", description: "The invoice." },
      { name: "Product__c", label: "Product", type: "Lookup", referenceTo: "ACM_Product__c", relationshipName: "Invoice_Lines", relationshipLabel: "Invoice Lines", description: "The product sold." },
      { name: "Quantity__c", label: "Quantity", type: "Number", precision: 18, scale: 0, description: "Units sold." },
      { name: "Unit_Price__c", label: "Unit Price", type: "Currency", precision: 16, scale: 2, description: "Price per unit before tax." },
      { name: "GST_Rate__c", label: "GST Rate", type: "Percent", precision: 5, scale: 2, description: "GST rate for this line." },
      { name: "Line_Total__c", label: "Line Total", type: "Currency", precision: 16, scale: 2, description: "Quantity x price x (1 + GST), maintained by Apex." },
    ],
  },
  {
    name: "ACM_Payment__c",
    label: "Payment",
    pluralLabel: "Payments",
    area: "Sales & Billing",
    description: "Money received against an invoice.",
    nameField: { label: "Payment Number", type: "AutoNumber", displayFormat: "PAY-{00000}" },
    fields: [
      { name: "Invoice__c", label: "Invoice", type: "Lookup", referenceTo: "ACM_Invoice__c", relationshipName: "Payments", relationshipLabel: "Payments", description: "The invoice paid." },
      { name: "Amount__c", label: "Amount", type: "Currency", precision: 16, scale: 2, description: "Amount received." },
      { name: "Mode__c", label: "Mode", ...pick(["UPI", "Card", "Cash", "NEFT"]), description: "UPI, Card, Cash or NEFT." },
      { name: "Paid_On__c", label: "Paid On", type: "Date", description: "Date received." },
      { name: "Reference__c", label: "Reference", type: "Text", length: 50, description: "UTR or transaction reference." },
    ],
  },
  {
    name: "ACM_Employee__c",
    label: "Employee",
    pluralLabel: "Employees",
    area: "HR",
    description: "A person on the payroll.",
    nameField: { label: "Employee Name", type: "Text" },
    fields: [
      { name: "Email__c", label: "Email", type: "Email", description: "Work email." },
      { name: "Department__c", label: "Department", ...pick(["Sales", "Support", "Finance", "Operations"]), description: "Department." },
      { name: "Manager__c", label: "Manager", type: "Lookup", referenceTo: "ACM_Employee__c", relationshipName: "Direct_Reports", relationshipLabel: "Direct Reports", description: "Reporting manager." },
      { name: "Joining_Date__c", label: "Joining Date", type: "Date", description: "Date of joining." },
      { name: "Monthly_Salary__c", label: "Monthly Salary", type: "Currency", precision: 16, scale: 2, description: "Gross monthly salary in INR." },
      { name: "Active__c", label: "Active", type: "Checkbox", defaultValue: "true", description: "Currently employed." },
    ],
  },
  {
    name: "ACM_Attendance__c",
    label: "Attendance",
    pluralLabel: "Attendance",
    area: "HR",
    description: "One employee's attendance for one day.",
    nameField: { label: "Attendance Number", type: "AutoNumber", displayFormat: "ATT-{00000}" },
    fields: [
      { name: "Employee__c", label: "Employee", type: "Lookup", referenceTo: "ACM_Employee__c", relationshipName: "Attendance", relationshipLabel: "Attendance", description: "The employee." },
      { name: "Date__c", label: "Date", type: "Date", description: "The day." },
      { name: "Status__c", label: "Status", ...pick(["Present", "Absent", "Half Day", "Leave"]), description: "Present, Absent, Half Day or Leave." },
      { name: "Hours__c", label: "Hours Worked", type: "Number", precision: 4, scale: 2, description: "Hours worked that day." },
    ],
  },
  {
    name: "ACM_Leave_Request__c",
    label: "Leave Request",
    pluralLabel: "Leave Requests",
    area: "HR",
    description: "A request for time off.",
    nameField: { label: "Leave Number", type: "AutoNumber", displayFormat: "LV-{00000}" },
    fields: [
      { name: "Employee__c", label: "Employee", type: "Lookup", referenceTo: "ACM_Employee__c", relationshipName: "Leave_Requests", relationshipLabel: "Leave Requests", description: "The employee." },
      { name: "Start_Date__c", label: "Start Date", type: "Date", description: "First day of leave." },
      { name: "End_Date__c", label: "End Date", type: "Date", description: "Last day of leave." },
      { name: "Type__c", label: "Type", ...pick(["Casual", "Sick", "Earned"]), description: "Casual, Sick or Earned." },
      { name: "Status__c", label: "Status", ...pick(["Pending", "Approved", "Rejected"]), description: "Pending, Approved or Rejected." },
    ],
  },
];

export const PERMISSION_SET = { name: "ACM_Practice_Data_Model", label: "Apex Code Master Practice Data Model" };

// Tooling API Metadata payloads -------------------------------------------------------------

export function objectMetadata(o: ObjectDef) {
  return {
    FullName: o.name,
    Metadata: {
      label: o.label,
      pluralLabel: o.pluralLabel,
      description: o.description,
      deploymentStatus: "Deployed",
      sharingModel: "ReadWrite",
      nameField:
        o.nameField.type === "AutoNumber"
          ? { type: "AutoNumber", label: o.nameField.label, displayFormat: o.nameField.displayFormat, startingNumber: 1 }
          : { type: "Text", label: o.nameField.label },
    },
  };
}

export function fieldMetadata(o: ObjectDef, f: FieldDef) {
  const m: Record<string, unknown> = { label: f.label, type: f.type, description: f.description };
  switch (f.type) {
    case "Text":
      Object.assign(m, { length: f.length ?? 255, unique: !!f.unique, externalId: !!f.externalId, caseSensitive: false });
      break;
    case "LongTextArea":
      Object.assign(m, { length: f.length ?? 32768, visibleLines: 5 });
      break;
    case "Number":
    case "Currency":
    case "Percent":
      Object.assign(m, { precision: f.precision ?? 18, scale: f.scale ?? 0 });
      break;
    case "Checkbox":
      m.defaultValue = f.defaultValue ?? "false";
      break;
    case "Picklist":
      m.valueSet = {
        restricted: !!f.restricted,
        valueSetDefinition: { sorted: false, value: (f.values ?? []).map((v) => ({ fullName: v, label: v, default: false })) },
      };
      break;
    case "Lookup":
      Object.assign(m, {
        referenceTo: f.referenceTo,
        relationshipName: f.relationshipName,
        relationshipLabel: f.relationshipLabel,
        deleteConstraint: "SetNull",
      });
      break;
  }
  return { FullName: `${o.name}.${f.name}`, Metadata: m };
}
