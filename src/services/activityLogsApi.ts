import api from "@/lib/api";

export interface ActivityActor {
  id: number;
  full_name: string;
  email: string;
}

export interface ActivityLogEntry {
  id: number;
  action: string;
  description: string;
  actor: ActivityActor | null;
  owner_id: number | null;
  file_id: number | null;
  folder_id: number | null;
  item_name: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface ActivityLogParams {
  action?: string;
  user_id?: string;
  scope?: "all";
  from?: string;
  to?: string;
  per_page: number;
  page: number;
}

export interface ActivityLogsResponse {
  isSuccess: boolean;
  message?: string;
  data?: {
    logs: ActivityLogEntry[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface ActivityTarget {
  type: "file" | "folder";
  id: number;
  name: string;
}

const queryString = (params: ActivityLogParams) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return query.toString();
};

export const activityLogsApi = {
  getActivityLogs: (params: ActivityLogParams) =>
    api<ActivityLogsResponse>(`/activity-logs?${queryString(params)}`),
  getFileActivity: (fileId: number, params: ActivityLogParams) =>
    api<ActivityLogsResponse>(
      `/files/${fileId}/activity?${queryString(params)}`,
    ),
  getFolderActivity: (folderId: number, params: ActivityLogParams) =>
    api<ActivityLogsResponse>(
      `/folders/${folderId}/activity?${queryString(params)}`,
    ),
};
