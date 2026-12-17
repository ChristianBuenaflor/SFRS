import { useState, type FormEvent } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDefaultFileView, setDefaultFileView, type FileViewMode } from "@/lib/userPreferences";
import api from "@/lib/api";
import { toast } from "sonner";
import { Eye, EyeOff, Grid3x3, List, LockKeyhole, UserRound, UserPlus } from "lucide-react";

interface AccountProfile {
  name: string;
  email: string;
  role: string;
}

interface CreateAccountResponse {
  message?: string;
}

const readAccountProfile = (): AccountProfile => {
  try {
    const storedUser: unknown = JSON.parse(localStorage.getItem("user") || "{}");
    if (typeof storedUser !== "object" || storedUser === null) {
      return { name: "Account", email: "", role: "User" };
    }

    const user = storedUser as Record<string, unknown>;
    return {
      name:
        (typeof user.full_name === "string" && user.full_name) ||
        (typeof user.name === "string" && user.name) ||
        "Account",
      email: typeof user.email === "string" ? user.email : "",
      role: typeof user.role === "string" ? user.role : "User",
    };
  } catch {
    return { name: "Account", email: "", role: "User" };
  }
};

const SettingsPage = () => {
  const [profile] = useState(readAccountProfile);
  const [defaultView, setDefaultView] = useState(getDefaultFileView);
  const [activeSection, setActiveSection] = useState("profile");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const isAdmin = profile.role.toLowerCase() === "principal";

  const changeDefaultView = (mode: FileViewMode) => {
    setDefaultFileView(mode);
    setDefaultView(mode);
    toast.success("Default file view saved");
  };

  const handleCreateTeacherAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setIsCreatingAccount(true);
    try {
      const response = await api<CreateAccountResponse>("/create/users", {
        method: "POST",
        body: {
          full_name: fullName.trim(),
          email,
          password,
          password_confirmation: confirmPassword,
          role: "Teacher",
        },
      });

      toast.success(response.message || "Teacher account created");
      setFullName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Error creating teacher account:", error);
      toast.error(error instanceof Error ? error.message : "Failed to create account");
    } finally {
      setIsCreatingAccount(false);
    }
  };

  const handleResetPassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    if (formData.get("newPassword") !== formData.get("confirmPassword")) {
      setPasswordMismatch(true);
      const confirmPasswordInput = form.elements.namedItem("confirmPassword");
      if (confirmPasswordInput instanceof HTMLInputElement) {
        confirmPasswordInput.focus();
      }
      return;
    }

    toast.info("Password reset is not connected yet. Your password has not been changed.");
    form.reset();
    setPasswordMismatch(false);
  };

  return (
    <section aria-labelledby="settings-heading" className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6 lg:p-8">
      <header className="border-b pb-5">
        <h1 id="settings-heading" className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Settings
        </h1>
        <p className="mt-2 text-slate-600">
          Manage your profile and repository preferences.
        </p>
      </header>

      <Tabs
        orientation="vertical"
        value={activeSection}
        onValueChange={setActiveSection}
        className="grid items-start gap-6 md:grid-cols-[220px_minmax(0,1fr)]"
      >
        <TabsList className="h-auto w-full flex-col items-stretch justify-start gap-1 rounded-xl border bg-white p-2 shadow-sm md:sticky md:top-4">
          <TabsTrigger
            value="profile"
            className="min-h-11 w-full flex-none justify-start rounded-lg px-3 text-slate-700 transition-colors hover:bg-slate-50 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:hover:bg-slate-800"
          >
            <UserRound aria-hidden="true" className="mr-2 h-4 w-4" />
            Profile
          </TabsTrigger>
          <TabsTrigger
            value="account"
            className="min-h-11 w-full flex-none justify-start rounded-lg px-3 text-slate-700 transition-colors hover:bg-slate-50 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:hover:bg-slate-800"
          >
            <LockKeyhole aria-hidden="true" className="mr-2 h-4 w-4" />
            Account
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger
              value="account-setup"
              className="min-h-11 w-full flex-none justify-start rounded-lg px-3 text-slate-700 transition-colors hover:bg-slate-50 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:hover:bg-slate-800"
            >
              <UserPlus aria-hidden="true" className="mr-2 h-4 w-4" />
              Account Setup
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="profile" className="mt-0 space-y-6">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="py-5">
              <CardTitle className="text-lg">Profile</CardTitle>
              <CardDescription>Your account details used by SFRS.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 border-t bg-slate-50/60 py-5 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-700">Name</p>
                <p className="mt-1 text-slate-600">{profile.name}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-700">Email</p>
                <p className="mt-1 break-all text-slate-600">{profile.email || "Not provided"}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-700">Role</p>
                <p className="mt-1 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-sm font-medium capitalize text-blue-800">
                  {profile.role}
                </p>
              </div>
              <p className="text-sm text-slate-500 sm:col-span-2">
                Profile details are read-only here.
              </p>
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="py-5">
              <CardTitle className="text-lg">Repository preferences</CardTitle>
              <CardDescription>
                Choose the default layout for My Files and the admin repository.
              </CardDescription>
            </CardHeader>
            <CardContent className="border-t py-5">
              <div role="group" aria-label="Default file view" className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  className="min-h-11"
                  variant={defaultView === "grid" ? "default" : "outline"}
                  aria-pressed={defaultView === "grid"}
                  onClick={() => changeDefaultView("grid")}
                >
                  <Grid3x3 aria-hidden="true" className="mr-2 h-4 w-4" />
                  Grid view
                </Button>
                <Button
                  type="button"
                  className="min-h-11"
                  variant={defaultView === "list" ? "default" : "outline"}
                  aria-pressed={defaultView === "list"}
                  onClick={() => changeDefaultView("list")}
                >
                  <List aria-hidden="true" className="mr-2 h-4 w-4" />
                  List view
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account" className="mt-0">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="py-5">
              <CardTitle className="text-lg">Reset password</CardTitle>
              <CardDescription>
                Update the password for your SFRS account.
              </CardDescription>
            </CardHeader>
            <CardContent className="border-t py-5">
              <form
                onSubmit={handleResetPassword}
                className="max-w-4xl space-y-5"
              >
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  Password reset is a preview. The API is not connected, so submitting will not change your password.
                </p>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    aria-controls="password-fields"
                    aria-pressed={showPasswords}
                    onClick={() => setShowPasswords((visible) => !visible)}
                  >
                    {showPasswords ? (
                      <EyeOff aria-hidden="true" className="mr-2 h-4 w-4" />
                    ) : (
                      <Eye aria-hidden="true" className="mr-2 h-4 w-4" />
                    )}
                    {showPasswords ? "Hide passwords" : "Show passwords"}
                  </Button>
                </div>
                <div id="password-fields" className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="current-password">Current password</Label>
                    <Input
                      id="current-password"
                      name="currentPassword"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="current-password"
                      className="min-h-11"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-password">New password</Label>
                    <Input
                      id="new-password"
                      name="newPassword"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="new-password"
                      className="min-h-11"
                      required
                      onChange={() => setPasswordMismatch(false)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm new password</Label>
                    <Input
                      id="confirm-password"
                      name="confirmPassword"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="new-password"
                      className="min-h-11"
                      required
                      aria-invalid={passwordMismatch}
                      aria-describedby={passwordMismatch ? "password-mismatch" : undefined}
                      onChange={() => setPasswordMismatch(false)}
                    />
                    {passwordMismatch && (
                      <p id="password-mismatch" role="alert" className="text-sm text-red-600">
                        The new passwords do not match.
                      </p>
                    )}
                  </div>
                </div>
                <Button type="submit" className="min-h-11">
                  Reset password
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="account-setup" className="mt-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Create Teacher Account</CardTitle>
                <CardDescription>
                  New teacher accounts follow the existing approval workflow.
                </CardDescription>
              </CardHeader>
              <CardContent className="border-t py-5">
                <form onSubmit={handleCreateTeacherAccount} className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="account-full-name">Full name</Label>
                    <Input
                      id="account-full-name"
                      autoComplete="name"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      className="min-h-11"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="account-email">Email</Label>
                    <Input
                      id="account-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="min-h-11"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="account-password">Password</Label>
                    <Input
                      id="account-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={6}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="min-h-11"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="account-confirm-password">Confirm password</Label>
                    <Input
                      id="account-confirm-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={6}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      className="min-h-11"
                      required
                    />
                  </div>
                  <p className="text-sm text-slate-500 sm:col-span-2">
                    Password must be at least 6 characters. The account will be reviewed through Approvals.
                  </p>
                  <div className="sm:col-span-2">
                    <Button type="submit" className="min-h-11" disabled={isCreatingAccount}>
                      {isCreatingAccount ? "Creating account..." : "Create account"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </section>
  );
};

export default SettingsPage;
