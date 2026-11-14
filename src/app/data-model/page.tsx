import type { Metadata } from "next";
import DataModelSetup from "@/components/DataModelSetup";
import { DATA_MODEL, FieldDef, PERMISSION_SET } from "@/lib/dataModel";

export const metadata: Metadata = { title: "Data Model · Apex Code Master" };

const AREAS = ["Learning", "Sales & Billing", "Inventory", "HR"] as const;

function typeLabel(f: FieldDef) {
  if (f.type === "Lookup") return `Lookup → ${f.referenceTo}`;
  if (f.type === "Picklist") return `${f.restricted ? "Restricted picklist" : "Picklist"}: ${f.values?.join(", ")}`;
  if (f.type === "Text") return `Text(${f.length ?? 255})${f.unique ? ", unique, external Id" : ""}`;
  if (f.type === "Currency" || f.type === "Number" || f.type === "Percent") return `${f.type}(${(f.precision ?? 18) - (f.scale ?? 0)}, ${f.scale ?? 0})`;
  if (f.type === "LongTextArea") return "Long text area";
  return f.type;
}

export default function Page() {
  return (
    <main className="home dm">
      <section className="intro">
        <div className="intro-copy">
          <p className="eyebrow">Practice objects</p>
          <h1>The Apex Code Master data model</h1>
          <p>
            Many problems use a small business data model alongside standard objects such as Account and Opportunity: courses and
            students, GST invoices and payments, stock across warehouses, and employees with attendance and leave. Every object
            starts with <code>ACM_</code> so it never clashes with what's already in your org.
          </p>
        </div>
      </section>

      <DataModelSetup packageId={process.env.MODEL_PACKAGE_ID} />

      <div className="dm-areas">
        {AREAS.map((area) => (
          <section key={area} className="dm-area">
            <h2>{area}</h2>
            {DATA_MODEL.filter((o) => o.area === area).map((o) => (
              <article key={o.name} className="dm-object">
                <header>
                  <h3>{o.label}</h3>
                  <code>{o.name}</code>
                </header>
                <p>{o.description}</p>
                <div className="dm-table-wrap">
                  <table className="dm-table">
                    <thead>
                      <tr>
                        <th>Field</th>
                        <th>Type</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>
                          <code>Name</code>
                        </td>
                        <td>{o.nameField.type === "AutoNumber" ? `Auto number ${o.nameField.displayFormat}` : "Text(80)"}</td>
                        <td>{o.nameField.label}{o.nameField.type === "AutoNumber" ? " (set by Salesforce, read-only)" : ""}</td>
                      </tr>
                      {o.fields.map((f) => (
                        <tr key={f.name}>
                          <td>
                            <code>{f.name}</code>
                          </td>
                          <td>{typeLabel(f)}</td>
                          <td>
                            {f.description}
                            {f.relationshipName ? ` Child relationship: ${f.relationshipName}__r.` : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>

      <section className="dm-cli">
        <h2>Other ways to install</h2>
        <p>
          The same objects ship as Salesforce DX source in the <code>salesforce/</code> folder of the project. With the Salesforce CLI:
        </p>
        <pre>{`sf project deploy start --source-dir salesforce/force-app --target-org my-dev-org
sf org assign permset --name ${PERMISSION_SET.name} --target-org my-dev-org`}</pre>
      </section>
    </main>
  );
}
