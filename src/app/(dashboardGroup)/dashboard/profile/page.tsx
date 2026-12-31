"use client";

import { Button } from "@/components/ui/button";
import { AuthField } from "@/components/auth/auth-field";
import { useAuthMeQuery } from "@/lib/auth-query";
import { updateProfile } from "@/lib/auth";
import { useAuthStore } from "@/stores/auth-store";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
});

type ProfileForm = z.infer<typeof profileSchema>;
const allowedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const maximumImageSize = 5 * 1024 * 1024;

export default function ProfilePage() {
  const sessionQuery = useAuthMeQuery();
  const user = useAuthStore((state) => state.user) ?? sessionQuery.data?.data.profile;
  const setUser = useAuthStore((state) => state.setUser);
  const queryClient = useQueryClient();
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    values: user ? { name: user.name } : undefined,
  });

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview(null);
      return;
    }
    const previewUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [avatarFile]);

  const onAvatarSelected = (file: File | undefined) => {
    if (!file) return;
    if (!allowedImageTypes.includes(file.type)) {
      toast.error("Choose a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > maximumImageSize) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }
    setAvatarFile(file);
  };

  const onSubmit = async (values: ProfileForm) => {
    try {
      const response = await updateProfile({
        name: values.name,
        ...(avatarFile ? { avatar: avatarFile } : {}),
      });
      setUser(response.data.user);
      queryClient.setQueryData(["auth", "me"], {
        ...sessionQuery.data,
        success: true,
        statusCode: 200,
        message: response.message,
        data: { profile: response.data.user },
      });
      setAvatarFile(null);
      reset({ name: response.data.user.name });
      toast.success("Your profile has been updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update your profile.");
    }
  };

  if (!user) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-12">
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          {sessionQuery.isPending ? "Loading your profile..." : "Profile is unavailable. Please try again or sign in again."}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-lime-700">Account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">My profile</h1>
        <p className="mt-2 text-sm text-slate-600">Update the name and profile photo associated with your account.</p>
      </header>

      <form className="space-y-7 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative h-24 w-24 overflow-hidden rounded-full bg-lime-100">
            {avatarPreview || user.avatar ? (
              <Image
                alt="Profile photo preview"
                className="object-cover"
                fill
                sizes="96px"
                src={avatarPreview ?? user.avatar ?? ""}
                unoptimized
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-3xl font-bold text-lime-950">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-slate-900" htmlFor="avatar">
              Profile photo
            </label>
            <input
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="block max-w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-lime-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-lime-950"
              id="avatar"
              onChange={(event) => onAvatarSelected(event.target.files?.[0])}
              type="file"
            />
            <p className="text-xs text-slate-500">JPEG, PNG, WebP, or GIF. Maximum 5 MB.</p>
          </div>
        </div>

        <AuthField autoComplete="name" error={errors.name?.message} label="Full name" {...register("name")} />
        <div>
          <p className="text-sm font-medium text-slate-800">Email address</p>
          <p className="mt-2 rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-600">{user.email}</p>
          <p className="mt-1 text-xs text-slate-500">Email address changes are not supported.</p>
        </div>
        <div>
          <p className="text-sm font-medium text-slate-800">Account role</p>
          <p className="mt-2 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {user.role.replaceAll("_", " ")}
          </p>
        </div>
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? "Saving profile..." : "Save profile"}
        </Button>
      </form>
    </main>
  );
}
