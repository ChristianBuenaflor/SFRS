import { HardDrive } from "lucide-react";

const StorageUsageCard = () => (
  <section
    aria-label="Storage usage"
    className="mx-3 mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
  >
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
        <HardDrive aria-hidden="true" className="h-4 w-4 text-slate-500" />
        Storage
      </div>
      <span className="text-xs text-slate-500">Static</span>
    </div>
    <p className="mt-2 text-sm text-slate-700">
      <span className="font-semibold">7.5 GB</span> of 15 GB used
    </p>
    <div
      role="progressbar"
      aria-label="Storage used"
      aria-valuemin={0}
      aria-valuemax={15}
      aria-valuenow={7.5}
      aria-valuetext="7.5 GB of 15 GB used"
      className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"
    >
      <div aria-hidden="true" className="h-full w-1/2 rounded-full bg-blue-600" />
    </div>
    <p className="mt-2 text-xs text-slate-500">Static storage preview</p>
  </section>
);

export default StorageUsageCard;
