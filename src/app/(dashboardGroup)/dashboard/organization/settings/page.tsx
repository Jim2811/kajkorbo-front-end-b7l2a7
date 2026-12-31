"use client";

import { AuthField } from "@/components/auth/auth-field";
import { OrganizationShell } from "@/components/organization/organization-shell";
import { OrganizationOwnerGuard } from "@/components/organization/organization-owner-guard";
import { Button } from "@/components/ui/button";
import { updateOrganization, uploadOrganizationLogo } from "@/app/(dashboardGroup)/_actions/organization-actions";
import { useOrganizationStore } from "@/stores/organization-store";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

const settingsSchema = z.object({
  name: z.string().trim().min(1, "Organization name is required"),
  email: z.string().trim().email("Enter a valid organization email"),
  description: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
});

type SettingsForm = z.infer<typeof settingsSchema>;

export default function OrganizationSettingsPage() {
  const organization = useOrganizationStore((state) => state.organization);
  const setOrganization = useOrganizationStore((state) => state.setOrganization);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    values: organization
      ? {
          name: organization.name,
          email: organization.email,
          description: organization.description ?? "",
          phone: organization.phone ?? "",
          address: organization.address ?? "",
        }
      : undefined,
  });

  if (!organization) {
    return (
      <OrganizationOwnerGuard>
        <OrganizationShell description="Connect an organization before changing its settings." title="Organization settings">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            No organization is available in this browser session.{" "}
            <Link className="font-semibold underline" href="/onboarding/organization">Open onboarding</Link>
          </div>
        </OrganizationShell>
      </OrganizationOwnerGuard>
    );
  }

  const onSubmit = async (values: SettingsForm) => {
    try {
      const response = await updateOrganization(organization.id, {
        ...values,
        description: values.description || undefined,
        phone: values.phone || null,
        address: values.address || null,
      });
      setOrganization(response.data.organization);
      toast.success("Organization settings saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save settings.");
    }
  };

  const onUploadLogo = async () => {
    if (!logoFile) {
      toast.error("Choose an organization logo first.");
      return;
    }
    setIsUploadingLogo(true);
    try {
      const response = await uploadOrganizationLogo(organization.id, logoFile);
      setOrganization(response.data.organization);
      setLogoFile(null);
      toast.success("Organization logo updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to upload the organization logo.");
    } finally {
      setIsUploadingLogo(false);
    }
  };

  return (
    <OrganizationOwnerGuard>
      <OrganizationShell description="Update the details your team and members see." title="Organization settings">
        <section className="mb-6 flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-slate-100">
            {organization.logo ? (
              <Image alt={`${organization.name} logo`} className="object-cover" fill sizes="80px" src={organization.logo} unoptimized />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-slate-400">
                {organization.name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <label className="block text-sm font-semibold text-slate-900" htmlFor="organization-logo">Organization logo</label>
            <input
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="mt-2 block max-w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-lime-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-lime-950"
              id="organization-logo"
              onChange={(event) => setLogoFile(event.target.files?.[0] ?? null)}
              type="file"
            />
            <p className="mt-1 text-xs text-slate-500">JPEG, PNG, WebP, or GIF. Maximum 5 MB.</p>
          </div>
          <Button disabled={!logoFile || isUploadingLogo} onClick={onUploadLogo} type="button">
            {isUploadingLogo ? "Uploading..." : "Upload logo"}
          </Button>
        </section>
        <form className="max-w-2xl space-y-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8" onSubmit={handleSubmit(onSubmit)}>
        <AuthField error={errors.name?.message} label="Organization name" {...register("name")} />
        <AuthField error={errors.email?.message} label="Organization email" type="email" {...register("email")} />
        <label className="block text-sm font-medium text-slate-800">
          Description
          <textarea className="mt-2 block min-h-28 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-lime-500 focus:ring-4 focus:ring-lime-100" {...register("description")} />
        </label>
        <AuthField error={errors.phone?.message} label="Phone" {...register("phone")} />
        <label className="block text-sm font-medium text-slate-800">
          Address
          <textarea className="mt-2 block min-h-24 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-lime-500 focus:ring-4 focus:ring-lime-100" {...register("address")} />
        </label>
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? "Saving..." : "Save changes"}
        </Button>
        </form>
      </OrganizationShell>
    </OrganizationOwnerGuard>
  );
}
