import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Activity, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  activityLogsApi,
  type ActivityLogEntry,
  type ActivityLogParams,
  type ActivityTarget,
} from "@/services/activityLogsApi";

interface ActivityLogsPanelProps {
  scopeAll?: boolean;
  target?: ActivityTarget;
}

export const ActivityLogsPanel = ({
  scopeAll = false,
  target,
}: ActivityLogsPanelProps) => {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    action: "",
    user_id: "",
    from: "",
    to: "",
    per_page: 20,
  });
  const [draftFilters, setDraftFilters] = useState(filters);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    const params: ActivityLogParams = {
      ...filters,
      page,
      ...(scopeAll ? { scope: "all" as const } : {}),
      ...(target ? { user_id: undefined } : {}),
    };
    try {
      const response = target
        ? target.type === "file"
          ? await activityLogsApi.getFileActivity(target.id, params)
          : await activityLogsApi.getFolderActivity(target.id, params)
        : await activityLogsApi.getActivityLogs(params);
      if (!response.isSuccess || !response.data) {
        throw new Error(response.message || "Failed to load activity.");
      }
      setLogs(response.data.logs);
      setPage(response.data.current_page);
      setLastPage(response.data.last_page);
      setTotal(response.data.total);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Failed to load activity.",
      );
    } finally {
      setLoading(false);
    }
  }, [filters, page, scopeAll, target]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setFilters(draftFilters);
  };

  const formatDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{target ? `${target.name} activity` : "Activity Logs"}</CardTitle>
        <CardDescription>
          {target
            ? `History for this ${target.type}.`
            : scopeAll
              ? "Activity across all users and repository items."
              : "Your activity and activity on your files and folders."}
        </CardDescription>
        <form
          onSubmit={applyFilters}
          className="grid gap-3 pt-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          <Input
            placeholder="Actions (e.g. upload,download)"
            aria-label="Filter by action or comma-separated actions"
            value={draftFilters.action}
            onChange={(event) =>
              setDraftFilters((current) => ({
                ...current,
                action: event.target.value,
              }))
            }
          />
          {!target && (
            <Input
              type="number"
              min="1"
              placeholder="User ID"
              aria-label="Filter by user ID"
              value={draftFilters.user_id}
              onChange={(event) =>
                setDraftFilters((current) => ({
                  ...current,
                  user_id: event.target.value,
                }))
              }
            />
          )}
          <Input
            type="date"
            aria-label="Activity from date"
            value={draftFilters.from}
            onChange={(event) =>
              setDraftFilters((current) => ({
                ...current,
                from: event.target.value,
              }))
            }
          />
          <Input
            type="date"
            aria-label="Activity to date"
            value={draftFilters.to}
            onChange={(event) =>
              setDraftFilters((current) => ({
                ...current,
                to: event.target.value,
              }))
            }
          />
          <div className="flex gap-2">
            <Select
              value={String(draftFilters.per_page)}
              onValueChange={(perPage) =>
                setDraftFilters((current) => ({
                  ...current,
                  per_page: Number(perPage),
                }))
              }
            >
              <SelectTrigger aria-label="Results per page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 20, 50, 100].map((count) => (
                  <SelectItem key={count} value={String(count)}>
                    {count} per page
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="submit">Apply</Button>
          </div>
        </form>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p role="status" className="py-8 text-center text-sm text-slate-500">
            Loading activity…
          </p>
        ) : error ? (
          <div className="py-8 text-center">
            <p role="alert" className="text-sm text-red-600">{error}</p>
            <Button className="mt-3" variant="outline" onClick={() => void loadLogs()}>
              Try again
            </Button>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            <Activity aria-hidden="true" className="mx-auto mb-2 h-8 w-8" />
            No activity found for these filters.
          </div>
        ) : (
          <>
            <ul className="divide-y">
              {logs.map((log) => (
                <li key={log.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{log.description}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      {log.actor
                        ? `${log.actor.full_name} (${log.actor.email})`
                        : "System or unknown actor"}
                      {log.item_name ? ` · ${log.item_name}` : ""}
                    </p>
                    {log.details && (
                      <p className="mt-1 text-xs text-slate-500">
                        {Object.entries(log.details)
                          .map(([key, value]) => `${key.replaceAll("_", " ")}: ${String(value)}`)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                    <Badge variant="secondary">{log.action.replaceAll("_", " ")}</Badge>
                    <time className="text-xs text-slate-500" dateTime={log.created_at}>
                      {formatDate(log.created_at)}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t pt-4">
              <p className="text-sm text-slate-600">
                {total} events · Page {page} of {lastPage}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Next page"
                  disabled={page >= lastPage}
                  onClick={() => setPage((current) => current + 1)}
                >
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export const ActivityLogDialog = ({
  open,
  onOpenChange,
  target,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: ActivityTarget | null;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Activity History</DialogTitle>
        <DialogDescription>
          {target ? `Activity for ${target.name}.` : "Select an item to view its history."}
        </DialogDescription>
      </DialogHeader>
      {open && target && (
        <ActivityLogsPanel key={`${target.type}-${target.id}`} target={target} />
      )}
    </DialogContent>
  </Dialog>
);

const ActivityLogsPage = () => (
  <main className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
    <ActivityLogsPanel />
  </main>
);

export default ActivityLogsPage;
