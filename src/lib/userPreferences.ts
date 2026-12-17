export type FileViewMode = "grid" | "list";

const FILE_VIEW_PREFERENCE_KEY = "sfrs-default-file-view";

export const getDefaultFileView = (): FileViewMode =>
  localStorage.getItem(FILE_VIEW_PREFERENCE_KEY) === "list" ? "list" : "grid";

export const setDefaultFileView = (mode: FileViewMode): void => {
  localStorage.setItem(FILE_VIEW_PREFERENCE_KEY, mode);
};
