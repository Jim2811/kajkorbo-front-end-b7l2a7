"use client";

import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { createOrganization, uploadOrganizationLogo } from "@/app/(dashboardGroup)/_actions/organization-actions";
import { useAuthMeQuery } from "@/lib/auth-query";
import { useAuthStore } from "@/stores/auth-store";
import { useOrganizationStore } from "@/stores/organization-store";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const organizationSchema = z.object({
  name: z.string().trim().min(1, "Organization name is required"),
  email: z.string().trim().email("Enter a valid organization email"),
  description: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
});

type OrganizationForm = z.infer<typeof organizationSchema>;

export default function OrganizationOnboardingPage() {
  const user = useAuthStore((state) => state.user);
  const isSessionLoading = useAuthStore((state) => state.isLoading);
  const setUser = useAuthStore((state) => state.setUser);
  const setOrganization = useOrganizationStore((state) => state.setOrganization);
  const sessionQuery = useAuthMeQuery();
  const [createdOrganization, setCreatedOrganization] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } =
    useForm<OrganizationForm>({
      resolver: zodResolver(organizationSchema),
      defaultValues: { email: user?.email ?? "" },
    });
  const currentUser = user ?? sessionQuery.data?.data.profile;

  useEffect(() => {
    if (sessionQuery.data?.data.profile && !user) {
      setUser(sessionQuery.data.data.profile);
    }
    if (currentUser?.email) {
      setValue("email", currentUser.email);
    }
  }, [currentUser?.email, sessionQuery.data, setUser, setValue, user]);

  const onSubmit = async (values: OrganizationForm) => {
    try {
      const response = await createOrganization({
        ...values,
        description: values.description || undefined,
        phone: values.phone || undefined,
        address: values.address || undefined,
      });
      setCreatedOrganization(response.data.organization.name);
      setOrganization(response.data.organization);
      if (currentUser) {
        setUser({
          ...currentUser,
          role: "ORG_OWNER",
          canCreateOrganization: false,
        });
      }
      setCreatedOrganization(response.data.organization.name);
      toast.success("Organization created.");
      if (logoFile) {
        try {
          const logoResponse = await uploadOrganizationLogo(
            response.data.organization.id,
            logoFile,
          );
          setOrganization(logoResponse.data.organization);
          toast.success("Organization logo uploaded.");
        } catch (error) {
          toast.error(
            error instanceof Error
              ? `Organization created, but logo upload failed: ${error.message}`
              : "Organization created, but logo upload failed.",
          );
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create your organization.");
    }
  };

  const onLogoSelected = (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      toast.error("Choose a JPEG, PNG, WebP, or GIF logo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Logo image must be 5 MB or smaller.");
      return;
    }
    setLogoFile(file);
  };

  if (isSessionLoading || sessionQuery.isPending) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-lime-600" />
      </main>
    );
  }

  if (!currentUser) {
    return null;
  }

  if (
    (currentUser.role !== "USER" || currentUser.canCreateOrganization === false) &&
    !createdOrganization
  ) {
    return (
      <AuthShell
        description="This account is not eligible to create an organization."
        footer={
          <Link className="font-semibold text-slate-950 hover:text-lime-700" href="/">
            Return home
          </Link>
        }
        title="Onboarding is complete"
      >
        <p className="rounded-xl bg-lime-50 px-4 py-3 text-sm leading-6 text-lime-900">
          Choose the Organization owner account type when registering to create a workspace. Team-member accounts join through an owner invitation.
        </p>
      </AuthShell>
    );
  }

  if (createdOrganization) {
    return (
      <AuthShell
        description="Your workspace is ready. You are now the organization owner."
        footer={
          <Link className="font-semibold text-slate-950 hover:text-lime-700" href="/">
            Return home
          </Link>
        }
        title="Organization created"
      >
        <div className="rounded-2xl border border-lime-200 bg-lime-50 p-4">
          <p className="text-sm text-lime-800">Your organization</p>
          <p className="mt-1 text-lg font-semibold text-lime-950">{createdOrganization}</p>
        </div>
        <Link
          className="mt-6 block w-full rounded-xl bg-slate-950 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-slate-800"
          href="/"
        >
          Continue to Kajkorbo
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      description="Set up your organization to start managing teams and tasks in Kajkorbo."
      footer={
        <Link className="font-semibold text-slate-950 hover:text-lime-700" href="/">
          Do this later
        </Link>
      }
      title="Create your organization"
    >
      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
        <AuthField
          autoComplete="organization"
          error={errors.name?.message}
          label="Organization name"
          placeholder="Acme Studio"
          {...register("name")}
        />
        <AuthField
          autoComplete="email"
          error={errors.email?.message}
          label="Organization email"
          placeholder="hello@acme.com"
          type="email"
          {...register("email")}
        />
        <label className="block">
          <span className="text-sm font-medium text-slate-800">Description</span>
          <textarea
            className="mt-2 block min-h-24 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-lime-500 focus:ring-4 focus:ring-lime-100"
            placeholder="What does your organization do?"
            {...register("description")}
          />
          {errors.description ? (
            <span className="mt-1.5 block text-xs text-red-600">{errors.description.message}</span>
          ) : null}
        </label>
        <div>
          <label className="block text-sm font-medium text-slate-800" htmlFor="organization-logo">
            Organization logo (optional)
          </label>
          <input
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="mt-2 block max-w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-lime-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-lime-950"
            id="organization-logo"
            onChange={(event) => onLogoSelected(event.target.files?.[0])}
            type="file"
          />
          <p className="mt-1 text-xs text-slate-500">JPEG, PNG, WebP, or GIF. Maximum 5 MB.</p>
        </div>
        <AuthField
          autoComplete="tel"
          error={errors.phone?.message}
          label="Phone (optional)"
          placeholder="+880 1XXX XXXXXX"
          {...register("phone")}
        />
        <label className="block">
          <span className="text-sm font-medium text-slate-800">Address (optional)</span>
          <textarea
            className="mt-2 block min-h-20 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-lime-500 focus:ring-4 focus:ring-lime-100"
            placeholder="Organization address"
            {...register("address")}
          />
          {errors.address ? (
            <span className="mt-1.5 block text-xs text-red-600">{errors.address.message}</span>
          ) : null}
        </label>
        <button
          className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Creating organization..." : "Create organization"}
        </button>
      </form>
    </AuthShell>
  );
}
