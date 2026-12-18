import { useEffect, useState } from "react";
import { HardDrive } from "lucide-react";
import api from "@/lib/api";

interface StorageUsage {
  used: string;
  limit: string;
  percentage: number;
}

interface StorageUsageResponse {
  isSuccess: boolean;
  message?: string;
  data?: unknown;
}

const StorageUsageCard = () => {
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    api<StorageUsageResponse>("/storage/usage")
      .then((response) => {
        const data = response.data;
        if (
          !response.isSuccess ||
          typeof data !== "object" ||
          data === null ||
          !("used_bytes" in data) ||
          !("limit_bytes" in data) ||
          !("used_percent" in data) ||
          !("used_readable" in data) ||
          !("limit_readable" in data) ||
          typeof data.used_bytes !== "number" ||
          typeof data.limit_bytes !== "number" ||
          typeof data.used_percent !== "number" ||
          typeof data.used_readable !== "string" ||
          typeof data.limit_readable !== "string" ||
          !Number.isFinite(data.used_bytes) ||
          !Number.isFinite(data.limit_bytes) ||
          !Number.isFinite(data.used_percent) ||
          data.used_bytes < 0 ||
          data.limit_bytes <= 0
        ) {
          throw new Error(response.message || "Invalid storage usage response");
        }

        if (active) {
          setUsage({
            used: data.used_readable,
            limit: data.limit_readable,
            percentage: Math.min(100, Math.max(0, data.used_percent)),
          });
        }
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      aria-label="Storage usage"
      className="mx-3 mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
          <HardDrive aria-hidden="true" className="h-4 w-4 text-slate-500" />
          Storage
        </div>
      </div>
      {usage ? (
        <>
          <p className="mt-2 text-sm text-slate-700">
            <span className="font-semibold">{usage.used}</span> of{" "}
            {usage.limit} used
          </p>
          <div
            role="progressbar"
            aria-label="Storage used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={usage.percentage}
            aria-valuetext={`${usage.used} of ${usage.limit} used`}
            className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"
          >
            <div
              aria-hidden="true"
              className="h-full rounded-full bg-blue-600"
              style={{ width: `${usage.percentage}%` }}
            />
          </div>
        </>
      ) : (
        <p role={error ? "alert" : "status"} className="mt-2 text-xs text-slate-500">
          {error ? "Storage usage unavailable" : "Loading storage usage..."}
        </p>
      )}
    </section>
  );
};

export default StorageUsageCard;
