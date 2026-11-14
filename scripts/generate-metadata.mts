// Generates SFDX source for the practice data model from src/lib/dataModel.ts.
// Run with: node --experimental-strip-types scripts/generate-metadata.mts
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DATA_MODEL, PERMISSION_SET, type FieldDef } from "../src/lib/dataModel.ts";

const root = join(import.meta.dirname, "..", "salesforce");
const base = join(root, "force-app", "main", "default");
rmSync(join(base, "objects"), { recursive: true, force: true });
rmSync(join(base, "permissionsets"), { recursive: true, force: true });

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const head = '<?xml version="1.0" encoding="UTF-8"?>\n';

function fieldXml(f: FieldDef) {
  const lines = [`    <fullName>${f.name}</fullName>`, `    <label>${esc(f.label)}</label>`, `    <description>${esc(f.description)}</description>`];
  switch (f.type) {
    case "Text":
      lines.push(`    <length>${f.length ?? 255}</length>`, `    <unique>${!!f.unique}</unique>`, `    <externalId>${!!f.externalId}</externalId>`);
      if (f.unique) lines.push("    <caseSensitive>false</caseSensitive>");
      break;
    case "LongTextArea":
      lines.push(`    <length>${f.length ?? 32768}</length>`, "    <visibleLines>5</visibleLines>");
      break;
    case "Number":
    case "Currency":
    case "Percent":
      lines.push(`    <precision>${f.precision ?? 18}</precision>`, `    <scale>${f.scale ?? 0}</scale>`);
      break;
    case "Checkbox":
      lines.push(`    <defaultValue>${f.defaultValue ?? "false"}</defaultValue>`);
      break;
    case "Picklist":
      lines.push(
        "    <valueSet>",
        `        <restricted>${!!f.restricted}</restricted>`,
        "        <valueSetDefinition>",
        "            <sorted>false</sorted>",
        ...(f.values ?? []).map(
          (v) => `            <value>\n                <fullName>${esc(v)}</fullName>\n                <default>false</default>\n                <label>${esc(v)}</label>\n            </value>`
        ),
        "        </valueSetDefinition>",
        "    </valueSet>"
      );
      break;
    case "Lookup":
      lines.push(
        `    <referenceTo>${f.referenceTo}</referenceTo>`,
        `    <relationshipName>${f.relationshipName}</relationshipName>`,
        `    <relationshipLabel>${esc(f.relationshipLabel ?? f.label)}</relationshipLabel>`,
        "    <deleteConstraint>SetNull</deleteConstraint>"
      );
      break;
  }
  lines.push(`    <type>${f.type}</type>`);
  return `${head}<CustomField xmlns="http://soap.sforce.com/2006/04/metadata">\n${lines.join("\n")}\n</CustomField>\n`;
}

for (const o of DATA_MODEL) {
  const dir = join(base, "objects", o.name);
  mkdirSync(join(dir, "fields"), { recursive: true });
  const nameField =
    o.nameField.type === "AutoNumber"
      ? `    <nameField>\n        <label>${esc(o.nameField.label)}</label>\n        <displayFormat>${o.nameField.displayFormat}</displayFormat>\n        <type>AutoNumber</type>\n    </nameField>\n    <startingNumber>1</startingNumber>`
      : `    <nameField>\n        <label>${esc(o.nameField.label)}</label>\n        <type>Text</type>\n    </nameField>`;
  writeFileSync(
    join(dir, `${o.name}.object-meta.xml`),
    `${head}<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata">\n    <label>${esc(o.label)}</label>\n    <pluralLabel>${esc(o.pluralLabel)}</pluralLabel>\n    <description>${esc(o.description)}</description>\n    <deploymentStatus>Deployed</deploymentStatus>\n    <sharingModel>ReadWrite</sharingModel>\n${nameField}\n</CustomObject>\n`
  );
  for (const f of o.fields) writeFileSync(join(dir, "fields", `${f.name}.field-meta.xml`), fieldXml(f));
}

mkdirSync(join(base, "permissionsets"), { recursive: true });
const objectPerms = DATA_MODEL.map(
  (o) =>
    `    <objectPermissions>\n        <allowCreate>true</allowCreate>\n        <allowDelete>true</allowDelete>\n        <allowEdit>true</allowEdit>\n        <allowRead>true</allowRead>\n        <modifyAllRecords>true</modifyAllRecords>\n        <object>${o.name}</object>\n        <viewAllRecords>true</viewAllRecords>\n    </objectPermissions>`
);
const fieldPerms = DATA_MODEL.flatMap((o) =>
  o.fields.map((f) => `    <fieldPermissions>\n        <editable>true</editable>\n        <field>${o.name}.${f.name}</field>\n        <readable>true</readable>\n    </fieldPermissions>`)
);
writeFileSync(
  join(base, "permissionsets", `${PERMISSION_SET.name}.permissionset-meta.xml`),
  `${head}<PermissionSet xmlns="http://soap.sforce.com/2006/04/metadata">\n    <label>${esc(PERMISSION_SET.label)}</label>\n    <description>Access to the Apex Code Master practice objects.</description>\n${[...fieldPerms, ...objectPerms].join("\n")}\n</PermissionSet>\n`
);

writeFileSync(
  join(root, "sfdx-project.json"),
  JSON.stringify(
    {
      packageDirectories: [{ path: "force-app", default: true, package: "Apex Code Master Data Model", versionName: "Version 1.0", versionNumber: "1.0.0.NEXT" }],
      name: "apex-code-master-data-model",
      namespace: "",
      sourceApiVersion: "62.0",
    },
    null,
    2
  ) + "\n"
);
console.log(`Wrote ${DATA_MODEL.length} objects, ${DATA_MODEL.reduce((n, o) => n + o.fields.length, 0)} fields and 1 permission set.`);
