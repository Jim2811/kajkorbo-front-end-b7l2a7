import {
  apiClient,
  clearApiAccessToken,
  setApiAccessToken,
  waitForBackend,
  type ApiResponse,
} from "@/lib/api-client";

export type SignupAccountType = "ORG_OWNER" | "USER";

export type UserRole =
  | "USER"
  | "SUPER_ADMIN"
  | "ORG_OWNER"
  | "ORG_MEMBER"
  | "TEAM_LEADER"
  | "TEAM_MEMBER"
  | "ADMIN"
  | "MANAGER"
  | "MEMBER";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar: string | null;
  provider: string;
  isVerified: boolean;
  canCreateOrganization?: boolean;
};

export type AuthPayload = {
  user: AuthUser;
  accessToken?: string;
  refreshToken?: string;
};

type GoogleLoginPayload = {
  result: AuthPayload;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  accountType: SignupAccountType;
};

export type ForgotPasswordInput = {
  email: string;
};

export type ResetPasswordInput = {
  email: string;
  otp: string;
  newPassword: string;
};

export async function login(input: LoginInput) {
  await waitForBackend();
  const response = await apiClient<ApiResponse<AuthPayload>>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (response.data.accessToken) {
    setApiAccessToken(response.data.accessToken);
  }
  return response;
}

export async function googleLogin(
  idToken: string,
  onProgress?: (message: string) => void,
  accountType?: SignupAccountType,
) {
  await waitForBackend(onProgress);
  onProgress?.("Verifying your Google account...");
  const response = await apiClient<ApiResponse<GoogleLoginPayload>>("/auth/google", {
    method: "POST",
    body: JSON.stringify({ idToken, ...(accountType ? { accountType } : {}) }),
  });
  if (response.data.result.accessToken) {
    setApiAccessToken(response.data.result.accessToken);
  }
  return response;
}

export async function logout() {
  try {
    await apiClient<ApiResponse<null>>("/auth/logout", { method: "POST" });
  } finally {
    clearApiAccessToken();
  }
}

export async function getPostLoginRoute(
  user: AuthUser,
  accountType?: SignupAccountType,
) {
  if (user.role === "SUPER_ADMIN") return "/admin";
  if (user.role !== "USER") return "/dashboard";
  if (user.canCreateOrganization === false) return "/dashboard";
  if (accountType === "ORG_OWNER") return "/onboarding/organization";
  if (accountType === "USER") return "/dashboard";

  const organizations = await apiClient<ApiResponse<{ organizations: Array<{ id: string }> }>>(
    "/users/me/organizations",
  );

  return organizations.data.organizations.length ? "/dashboard" : "/onboarding/organization";
}

export async function register(
  input: Omit<RegisterInput, "accountType"> & { accountType?: SignupAccountType },
  onProgress?: (message: string) => void,
) {
  await waitForBackend(onProgress);
  onProgress?.("Creating your account and sending the verification code...");
  return apiClient<ApiResponse<{ user: AuthUser }>>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function forgotPassword(input: ForgotPasswordInput) {
  return apiClient<ApiResponse<null>>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function resetPassword(input: ResetPasswordInput) {
  return apiClient<ApiResponse<null>>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function verifyEmail(input: { email: string; otp: string }) {
  const response = await apiClient<ApiResponse<AuthPayload>>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (response.data.accessToken) {
    setApiAccessToken(response.data.accessToken);
  }
  return response;
}

export async function resendVerificationCode(email: string) {
  return apiClient<ApiResponse<Record<string, never>>>("/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function getCurrentUser() {
  return apiClient<ApiResponse<{ profile: AuthUser }>>("/auth/me");
}

export async function updateProfile(input: { name?: string; avatar?: File }) {
  const formData = new FormData();
  if (input.name !== undefined) formData.set("name", input.name);
  if (input.avatar) formData.set("avatar", input.avatar);

  return apiClient<ApiResponse<{ user: AuthUser }>>("/auth/profile", {
    method: "PATCH",
    body: formData,
  });
}

export type DemoRole = "admin" | "owner" | "member";

export async function demoLogin(role: DemoRole) {
  await waitForBackend();
  const response = await fetch("/api/auth/demo-login", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
  const body = (await response.json().catch(() => null)) as
    | ApiResponse<AuthPayload>
    | { message?: string }
    | null;

  if (!response.ok) {
    throw new Error(
      body && "message" in body && body.message
        ? body.message
        : "Demo login is not available.",
    );
  }

  const responseData = body as ApiResponse<AuthPayload>;
  if (responseData.data.accessToken) {
    setApiAccessToken(responseData.data.accessToken);
  }
  return responseData;
}
