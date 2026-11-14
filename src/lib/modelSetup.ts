import { API_VERSION, sfErrorText, sfRest } from "./salesforce";
import type { SfSession } from "./session";
import { DATA_MODEL, PERMISSION_SET, fieldMetadata, objectMetadata } from "./dataModel";

// Sets up the practice data model in the connected org, one step per call so that each request
// stays short: steps 0..11 create one object and its fields (skipping anything that exists),
// the last step grants access through a permission set assigned to the current user.

const DATA = `/services/data/v${API_VERSION}`;
const TOOLING = `${DATA}/tooling`;
export const SETUP_STEPS = DATA_MODEL.length + 1;

type Ctx = { session: SfSession };

async function rest(ctx: Ctx, path: string, init?: { method?: string; body?: unknown }) {
  const r = await sfRest(ctx.session, path, init);
  ctx.session = r.session;
  return r;
}

async function query(ctx: Ctx, soql: string, tooling = false) {
  const r = await rest(ctx, `${tooling ? TOOLING : DATA}/query?q=${encodeURIComponent(soql)}`);
  if (r.status >= 300) throw new Error(sfErrorText(r.data));
  return r.data.records as any[];
}

export async function modelStatus(session: SfSession) {
  const ctx: Ctx = { session };
  const r = await rest(ctx, `${DATA}/composite/batch`, {
    method: "POST",
    body: { batchRequests: DATA_MODEL.map((o) => ({ method: "GET", url: `v${API_VERSION}/sobjects/${o.name}/describe` })) },
  });
  if (r.status >= 300) throw new Error(sfErrorText(r.data));
  const missing: string[] = [];
  DATA_MODEL.forEach((o, i) => {
    const res = r.data.results[i];
    if (res.statusCode !== 200) {
      missing.push(o.name);
      return;
    }
    const names = new Set((res.result.fields as { name: string }[]).map((f) => f.name.toLowerCase()));
    for (const f of o.fields) if (!names.has(f.name.toLowerCase())) missing.push(`${o.name}.${f.name}`);
  });
  return { installed: missing.length === 0, missing, session: ctx.session };
}

async function createObjectStep(ctx: Ctx, index: number) {
  const o = DATA_MODEL[index];
  const dev = o.name.replace(/__c$/, "");
  let existing = await query(ctx, `SELECT Id FROM CustomObject WHERE DeveloperName = '${dev}' AND NamespacePrefix = null`, true);
  if (!existing.length) {
    const r = await rest(ctx, `${TOOLING}/sobjects/CustomObject`, { method: "POST", body: objectMetadata(o) });
    if (r.status >= 300) throw new Error(`Couldn't create ${o.label}: ${sfErrorText(r.data)}`);
    existing = [{ Id: r.data.id }];
  }
  const objectId = existing[0].Id;
  const fields = await query(ctx, `SELECT DeveloperName FROM CustomField WHERE TableEnumOrId = '${objectId}'`, true);
  const have = new Set(fields.map((f) => String(f.DeveloperName).toLowerCase()));
  const created: string[] = [];
  for (const f of o.fields) {
    if (have.has(f.name.replace(/__c$/, "").toLowerCase())) continue;
    const r = await rest(ctx, `${TOOLING}/sobjects/CustomField`, { method: "POST", body: fieldMetadata(o, f) });
    if (r.status >= 300) throw new Error(`Couldn't create ${o.label}.${f.label}: ${sfErrorText(r.data)}`);
    created.push(f.name);
  }
  return `${o.label}: ${created.length ? `created ${created.length} field(s)` : "already set up"}`;
}

async function permissionStep(ctx: Ctx) {
  let userId = ctx.session.userId;
  if (!userId) {
    const u = await rest(ctx, `/services/oauth2/userinfo`);
    userId = u.data?.user_id;
    ctx.session = { ...ctx.session, userId };
  }

  let ps = await query(ctx, `SELECT Id FROM PermissionSet WHERE Name = '${PERMISSION_SET.name}'`);
  let psId: string;
  if (ps.length) psId = ps[0].Id;
  else {
    const r = await rest(ctx, `${DATA}/sobjects/PermissionSet`, {
      method: "POST",
      body: { Name: PERMISSION_SET.name, Label: PERMISSION_SET.label, Description: "Access to the Apex Code Master practice objects." },
    });
    if (r.status >= 300) throw new Error(`Couldn't create the permission set: ${sfErrorText(r.data)}`);
    psId = r.data.id;
  }

  const objPerms = await query(ctx, `SELECT SobjectType FROM ObjectPermissions WHERE ParentId = '${psId}'`);
  const fieldPerms = await query(ctx, `SELECT Field FROM FieldPermissions WHERE ParentId = '${psId}'`);
  const haveObj = new Set(objPerms.map((p) => String(p.SobjectType).toLowerCase()));
  const haveField = new Set(fieldPerms.map((p) => String(p.Field).toLowerCase()));

  const records: Record<string, unknown>[] = [];
  for (const o of DATA_MODEL) {
    if (!haveObj.has(o.name.toLowerCase()))
      records.push({
        attributes: { type: "ObjectPermissions" },
        ParentId: psId,
        SobjectType: o.name,
        PermissionsRead: true,
        PermissionsCreate: true,
        PermissionsEdit: true,
        PermissionsDelete: true,
        PermissionsViewAllRecords: true,
        PermissionsModifyAllRecords: true,
      });
  }
  for (const o of DATA_MODEL)
    for (const f of o.fields) {
      const full = `${o.name}.${f.name}`;
      if (!haveField.has(full.toLowerCase()))
        records.push({ attributes: { type: "FieldPermissions" }, ParentId: psId, SobjectType: o.name, Field: full, PermissionsRead: true, PermissionsEdit: true });
    }

  // Object permissions must exist before field permissions, and a call takes at most 200 records.
  for (let i = 0; i < records.length; i += 200) {
    const r = await rest(ctx, `${DATA}/composite/sobjects`, { method: "POST", body: { allOrNone: false, records: records.slice(i, i + 200) } });
    if (r.status >= 300) throw new Error(`Couldn't grant access: ${sfErrorText(r.data)}`);
    const failed = (r.data as any[]).filter((x) => !x.success && !String(sfErrorText(x.errors)).includes("DUPLICATE"));
    if (failed.length) throw new Error(`Couldn't grant access: ${sfErrorText(failed[0].errors)}`);
  }

  const assigned = await query(ctx, `SELECT Id FROM PermissionSetAssignment WHERE PermissionSetId = '${psId}' AND AssigneeId = '${userId}'`);
  if (!assigned.length) {
    const r = await rest(ctx, `${DATA}/sobjects/PermissionSetAssignment`, { method: "POST", body: { PermissionSetId: psId, AssigneeId: userId } });
    if (r.status >= 300) throw new Error(`Couldn't assign the permission set: ${sfErrorText(r.data)}`);
  }
  return "Access granted through the permission set";
}

export async function runSetupStep(session: SfSession, step: number) {
  const ctx: Ctx = { session };
  const message = step < DATA_MODEL.length ? await createObjectStep(ctx, step) : await permissionStep(ctx);
  return { message, session: ctx.session };
}
