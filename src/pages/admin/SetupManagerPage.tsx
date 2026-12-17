import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ClipboardCheck,
  School,
  Settings2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import StorageUsageCard from "@/components/StorageUsageCard";
import api from "@/lib/api";
import {
  getDefaultFileView,
  setDefaultFileView,
  type FileViewMode,
} from "@/lib/userPreferences";
import { toast } from "sonner";

interface SetupDraft {
  schoolName: string;
  schoolEmail: string;
  phone: string;
  address: string;
  academicYear: string;
  gradeLevels: string;
  departments: string;
}

interface CreateTeacherResponse {
  isSuccess?: boolean;
  message?: string;
}

const setupDraftKey = "sfrs-setup-manager-draft";
const emptyDraft: SetupDraft = {
  schoolName: "",
  schoolEmail: "",
  phone: "",
  address: "",
  academicYear: "",
  gradeLevels: "",
  departments: "",
};

const isSetupDraft = (value: unknown): value is SetupDraft => {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(emptyDraft).every((key) => typeof record[key] === "string");
};

const readSetupDraft = (): SetupDraft => {
  try {
    const saved = localStorage.getItem(setupDraftKey);
    if (!saved) return emptyDraft;
    const parsed: unknown = JSON.parse(saved);
    return isSetupDraft(parsed) ? parsed : emptyDraft;
  } catch {
    return emptyDraft;
  }
};

const setupSteps = [
  { title: "School profile", icon: School },
  { title: "Academic setup", icon: BookOpen },
  { title: "Staff accounts", icon: Users },
  { title: "Repository", icon: Settings2 },
  { title: "Review", icon: ClipboardCheck },
];

const SetupManagerPage = ({
  onOpenApprovals,
}: {
  onOpenApprovals: () => void;
}) => {
  const [draft, setDraft] = useState(readSetupDraft);
  const [currentStep, setCurrentStep] = useState(0);
  const [defaultView, setDefaultView] = useState(getDefaultFileView);
  const [hasSavedDraft, setHasSavedDraft] = useState(() => {
    try {
      return localStorage.getItem(setupDraftKey) !== null;
    } catch {
      return false;
    }
  });
  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [confirmTeacherPassword, setConfirmTeacherPassword] = useState("");
  const [createdTeacherCount, setCreatedTeacherCount] = useState(0);
  const [isCreatingTeacher, setIsCreatingTeacher] = useState(false);

  const updateDraft = (key: keyof SetupDraft, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setHasSavedDraft(false);
  };

  const saveDraft = (): boolean => {
    try {
      localStorage.setItem(setupDraftKey, JSON.stringify(draft));
      setHasSavedDraft(true);
      return true;
    } catch (error) {
      console.error("Could not save setup draft:", error);
      toast.error("Could not save setup details in this browser.");
      return false;
    }
  };

  const handleNext = () => {
    if (currentStep === 0 && !draft.schoolName.trim()) {
      toast.error("Enter the school name to continue.");
      return;
    }
    if (currentStep === 0) {
      const schoolEmailInput = document.getElementById("setup-school-email");
      if (
        schoolEmailInput instanceof HTMLInputElement &&
        !schoolEmailInput.checkValidity()
      ) {
        schoolEmailInput.reportValidity();
        return;
      }
    }
    if (saveDraft()) {
      setCurrentStep((step) => Math.min(step + 1, setupSteps.length - 1));
    }
  };

  const handleCreateTeacher = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (teacherPassword.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    if (teacherPassword !== confirmTeacherPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setIsCreatingTeacher(true);
    try {
      const response = await api<CreateTeacherResponse>("/create/users", {
        method: "POST",
        body: {
          full_name: teacherName.trim(),
          email: teacherEmail,
          password: teacherPassword,
          password_confirmation: confirmTeacherPassword,
          role: "Teacher",
        },
      });

      if (response.isSuccess === false) {
        throw new Error(response.message || "Could not create teacher account.");
      }

      toast.success(response.message || "Teacher account created for approval.");
      setCreatedTeacherCount((count) => count + 1);
      setTeacherName("");
      setTeacherEmail("");
      setTeacherPassword("");
      setConfirmTeacherPassword("");
    } catch (error) {
      console.error("Error creating teacher account:", error);
      toast.error(
        error instanceof Error ? error.message : "Could not create teacher account.",
      );
    } finally {
      setIsCreatingTeacher(false);
    }
  };

  const handleChangeDefaultView = (mode: FileViewMode) => {
    setDefaultFileView(mode);
    setDefaultView(mode);
    toast.success("Default file view saved.");
  };

  const handleFinish = () => {
    if (saveDraft()) {
      toast.success("Setup details saved in this browser.");
    }
  };

  const progress = ((currentStep + 1) / setupSteps.length) * 100;
  const CurrentStepIcon = setupSteps[currentStep].icon;

  return (
    <section
      aria-labelledby="setup-manager-heading"
      className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8"
    >
      <header className="border-b pb-5">
        <p className="text-sm font-medium text-blue-700">Administration</p>
        <h1
          id="setup-manager-heading"
          className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
        >
          Setup Manager
        </h1>
        <p className="mt-2 text-slate-600">
          Set up school details, staff access, and repository defaults step by step.
        </p>
      </header>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <CurrentStepIcon aria-hidden="true" className="h-4 w-4 text-blue-700" />
            <span>Step {currentStep + 1} of {setupSteps.length}</span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span>{setupSteps[currentStep].title}</span>
          </div>
          {hasSavedDraft && (
            <span className="text-sm text-emerald-700">Draft saved on this device</span>
          )}
        </div>
        <div
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-2 overflow-hidden rounded-full bg-slate-200"
        >
          <div
            aria-hidden="true"
            className="h-full rounded-full bg-blue-700 transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {setupSteps.map(({ title, icon: StepIcon }, index) => {
            const isCurrent = currentStep === index;
            const isComplete = currentStep > index;
            return (
              <li
                key={title}
                aria-current={isCurrent ? "step" : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                  isCurrent
                    ? "border-slate-800 bg-slate-800 font-medium text-white"
                    : isComplete
                      ? "border-blue-200 bg-blue-50 text-blue-900"
                      : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {isComplete ? (
                  <Check aria-hidden="true" className="h-4 w-4 shrink-0" />
                ) : (
                  <StepIcon aria-hidden="true" className="h-4 w-4 shrink-0" />
                )}
                <span>{title}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {currentStep === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>School profile</CardTitle>
            <CardDescription>
              Add the basic details staff will use to identify the school.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              School profile settings are saved in this browser until a school settings API is available.
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="setup-school-name">School name</Label>
                <Input
                  id="setup-school-name"
                  value={draft.schoolName}
                  onChange={(event) => updateDraft("schoolName", event.target.value)}
                  autoComplete="organization"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="setup-school-email">School email</Label>
                <Input
                  id="setup-school-email"
                  type="email"
                  value={draft.schoolEmail}
                  onChange={(event) => updateDraft("schoolEmail", event.target.value)}
                  autoComplete="email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="setup-school-phone">Contact number</Label>
                <Input
                  id="setup-school-phone"
                  type="tel"
                  value={draft.phone}
                  onChange={(event) => updateDraft("phone", event.target.value)}
                  autoComplete="tel"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="setup-school-address">School address</Label>
                <Input
                  id="setup-school-address"
                  value={draft.address}
                  onChange={(event) => updateDraft("address", event.target.value)}
                  autoComplete="street-address"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {currentStep === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Academic setup</CardTitle>
            <CardDescription>
              Record the current school year, levels, and departments.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              These academic details are saved locally; the current project has no academic structure API.
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="setup-academic-year">Academic year</Label>
                <Input
                  id="setup-academic-year"
                  placeholder="e.g. 2026-2027"
                  value={draft.academicYear}
                  onChange={(event) => updateDraft("academicYear", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="setup-grade-levels">Grade levels</Label>
                <Input
                  id="setup-grade-levels"
                  placeholder="e.g. Grade 7, Grade 8"
                  value={draft.gradeLevels}
                  onChange={(event) => updateDraft("gradeLevels", event.target.value)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="setup-departments">Departments</Label>
                <Input
                  id="setup-departments"
                  placeholder="e.g. Mathematics, Science, English"
                  value={draft.departments}
                  onChange={(event) => updateDraft("departments", event.target.value)}
                />
                <p className="text-sm text-slate-500">Separate entries with commas.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {currentStep === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Staff accounts</CardTitle>
            <CardDescription>
              Create teacher accounts using the existing SFRS registration workflow.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-slate-50 p-4">
              <p className="text-sm text-slate-700">
                {createdTeacherCount} teacher {createdTeacherCount === 1 ? "account" : "accounts"} created in this session.
                New accounts must be approved before access is granted.
              </p>
              <Button type="button" variant="outline" className="min-h-11" onClick={onOpenApprovals}>
                Review approvals
              </Button>
            </div>
            <form onSubmit={handleCreateTeacher} className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="setup-teacher-name">Teacher full name</Label>
                <Input
                  id="setup-teacher-name"
                  autoComplete="name"
                  value={teacherName}
                  onChange={(event) => setTeacherName(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="setup-teacher-email">Teacher email</Label>
                <Input
                  id="setup-teacher-email"
                  type="email"
                  autoComplete="email"
                  value={teacherEmail}
                  onChange={(event) => setTeacherEmail(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="setup-teacher-password">Temporary password</Label>
                <Input
                  id="setup-teacher-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  value={teacherPassword}
                  onChange={(event) => setTeacherPassword(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="setup-teacher-confirm">Confirm password</Label>
                <Input
                  id="setup-teacher-confirm"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  value={confirmTeacherPassword}
                  onChange={(event) => setConfirmTeacherPassword(event.target.value)}
                  required
                />
              </div>
              <p className="text-sm text-slate-500 sm:col-span-2">
                Passwords must match and contain at least 6 characters.
              </p>
              <div className="sm:col-span-2">
                <Button type="submit" className="min-h-11" disabled={isCreatingTeacher}>
                  {isCreatingTeacher ? "Creating account..." : "Create teacher account"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {currentStep === 3 && (
        <div className="grid gap-5 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Repository defaults</CardTitle>
              <CardDescription>
                Set the default file layout used in repository views.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div role="group" aria-label="Default file view" className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  className="min-h-11"
                  variant={defaultView === "grid" ? "default" : "outline"}
                  aria-pressed={defaultView === "grid"}
                  onClick={() => handleChangeDefaultView("grid")}
                >
                  Grid view
                </Button>
                <Button
                  type="button"
                  className="min-h-11"
                  variant={defaultView === "list" ? "default" : "outline"}
                  aria-pressed={defaultView === "list"}
                  onClick={() => handleChangeDefaultView("list")}
                >
                  List view
                </Button>
              </div>
            </CardContent>
          </Card>
          <StorageUsageCard />
          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle>Roles and approvals</CardTitle>
              <CardDescription>
                SFRS currently supports Principal and Teacher roles.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <p className="max-w-3xl text-sm text-slate-600">
                Teacher accounts created in this wizard follow the existing approval process. Repository permissions are managed by the current role-based access.
              </p>
              <Button type="button" variant="outline" className="min-h-11" onClick={onOpenApprovals}>
                Open account approvals
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {currentStep === 4 && (
        <Card>
          <CardHeader>
            <CardTitle>Review setup</CardTitle>
            <CardDescription>
              Check the details before saving this setup draft.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <div className="rounded-lg border p-4">
                <p className="text-sm font-medium text-slate-800">School profile</p>
                <p className="mt-2 text-sm text-slate-600">{draft.schoolName || "Not provided"}</p>
                <p className="mt-1 break-all text-sm text-slate-600">{draft.schoolEmail || "No email provided"}</p>
                <p className="mt-1 text-sm text-slate-600">{draft.phone || "No contact number provided"}</p>
                <p className="mt-1 text-sm text-slate-600">{draft.address || "No address provided"}</p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-sm font-medium text-slate-800">Academic setup</p>
                <p className="mt-2 text-sm text-slate-600">Year: {draft.academicYear || "Not provided"}</p>
                <p className="mt-1 text-sm text-slate-600">Levels: {draft.gradeLevels || "Not provided"}</p>
                <p className="mt-1 text-sm text-slate-600">Departments: {draft.departments || "Not provided"}</p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-sm font-medium text-slate-800">Access and repository</p>
                <p className="mt-2 text-sm text-slate-600">Default view: {defaultView}</p>
                <p className="mt-1 text-sm text-slate-600">Storage preview: 7.5 GB of 15 GB</p>
                <p className="mt-1 text-sm text-slate-600">
                  Teacher accounts created: {createdTeacherCount}
                </p>
              </div>
            </div>
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              School and academic details are saved only in this browser. Teacher accounts use the existing API and still require approval.
            </p>
            {hasSavedDraft && (
              <p role="status" className="text-sm text-emerald-700">
                Your setup draft is saved on this device.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-between border-t pt-4">
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          disabled={currentStep === 0}
          onClick={() => setCurrentStep((step) => Math.max(step - 1, 0))}
        >
          <ArrowLeft aria-hidden="true" className="mr-2 h-4 w-4" />
          Back
        </Button>
        {currentStep < setupSteps.length - 1 ? (
          <Button type="button" className="min-h-11" onClick={handleNext}>
            Continue
            <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button type="button" className="min-h-11" onClick={handleFinish}>
            <Check aria-hidden="true" className="mr-2 h-4 w-4" />
            Save setup draft
          </Button>
        )}
      </div>
    </section>
  );
};

export default SetupManagerPage;
