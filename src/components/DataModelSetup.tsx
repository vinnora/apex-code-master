"use client";
import { useOrg } from "@/lib/progress";
import ModelSetup from "./ModelSetup";

export default function DataModelSetup({ packageId }: { packageId?: string }) {
  const { org } = useOrg();
  return (
    <div className="dm-setup">
      <ModelSetup org={org} standalone />
      {packageId && org?.connected && org.host && (
        <p className="model-note">
          Prefer a package install?{" "}
          <a href={`https://${org.host}/packaging/installPackage.apexp?p0=${packageId}`} target="_blank" rel="noreferrer">
            Install the Apex Code Master data model package in your org
          </a>
          , then come back and click <strong>Set up practice objects</strong> to grant yourself access.
        </p>
      )}
    </div>
  );
}
