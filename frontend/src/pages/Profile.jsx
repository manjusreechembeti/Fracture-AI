import React, { useState } from "react";
import { User, Mail, Building, Save } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { PulseButton, UiverseInput, UiverseRoleSwitch, Toast } from "../components/UiverseComponents";

export default function Profile() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [institution, setInstitution] = useState(user?.institution || "");
  const [role, setRole] = useState(user?.role || "Doctor");
  const [toastMessage, setToastMessage] = useState(null);

  const handleSave = (e) => {
    e.preventDefault();
    updateUser({
      name: name.trim(),
      institution: institution.trim(),
      role,
      patientId: role === "Patient" ? user?.patientId || "PT-8821" : undefined,
    });
    setToastMessage({
      title: "Profile Updated",
      message: "Account preferences saved successfully.",
      type: "success",
    });
  };

  const handleRoleSwitch = (nextRole) => {
    setRole(nextRole);
    updateUser({
      role: nextRole,
      patientId: nextRole === "Patient" ? user?.patientId || "PT-8821" : undefined,
    });
    setToastMessage({
      title: "Workspace Role Updated",
      message: `Switched active workspace view to ${nextRole}.`,
      type: "info",
    });
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {toastMessage && (
        <Toast
          title={toastMessage.title}
          message={toastMessage.message}
          type={toastMessage.type}
          onClose={() => setToastMessage(null)}
        />
      )}

      <div className="pb-5 border-b border-[var(--border-subtle)]">
        <AnimatedSectionHeading
          badge="USER PROFILE"
          title="Account & Role Preferences"
          subtitle="Manage your display name, affiliation, and active FractureAI portal role."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-4 fracture-card rounded-3xl p-6 text-center space-y-4">
          <div className="w-20 h-20 rounded-2xl bg-[#178582] text-white flex items-center justify-center text-2xl font-extrabold mx-auto border border-[#BFA181]/45">
            {user?.avatar || (user?.name || "FR").slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">{user?.name}</h3>
            <span className="text-xs text-[#178582] font-mono">
              {user?.title || `${role} Portal`}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-xs space-y-1">
            <span className="text-[var(--text-muted)] block font-mono">Active Portal</span>
            <span className="font-bold text-[var(--text-primary)] uppercase block">
              {role}
            </span>
            {role === "Patient" && (
              <span className="text-[11px] font-mono text-[#BFA181] block">
                ID: {user?.patientId || "PT-8821"}
              </span>
            )}
          </div>
        </div>

        <div className="md:col-span-8 fracture-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] block">
              Switch Active Workspace Role
            </label>
            <UiverseRoleSwitch role={role} onChange={handleRoleSwitch} />
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <UiverseInput
                label="Full Name"
                id="profileName"
                type="text"
                icon={User}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <UiverseInput
                label="Email Address"
                id="profileEmail"
                type="email"
                icon={Mail}
                value={user?.email || ""}
                disabled
              />
            </div>

            <UiverseInput
              label="Institution / Clinic"
              id="profileInstitution"
              type="text"
              icon={Building}
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
            />

            <PulseButton type="submit" variant="primary">
              <Save className="w-4 h-4" />
              <span>Save Profile Changes</span>
            </PulseButton>
          </form>
        </div>
      </div>
    </div>
  );
}
