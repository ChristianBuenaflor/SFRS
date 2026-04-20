import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Folder as FolderIcon, FileText } from "lucide-react";
import type { RepositoryItem, File, Folder } from "@/types/TeacherTypes";

interface DetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: RepositoryItem | null;
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

const formatDate = (date: string): string => {
  return new Date(date).toLocaleString();
};

export const DetailsDialog: React.FC<DetailsDialogProps> = ({
  open,
  onOpenChange,
  item,
}) => {
  if (!item) return null;

  const isFolder = item.type === "folder";
  const data = isFolder ? (item.originalData as Folder) : (item.originalData as File);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isFolder ? (
              <FolderIcon className="w-5 h-5 text-amber-500" />
            ) : (
              <FileText className="w-5 h-5 text-blue-500" />
            )}
            {item.name}
          </DialogTitle>
          <DialogDescription>
            {isFolder ? "Folder Details" : "File Details"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Type */}
          <div className="flex justify-between items-start border-b pb-3">
            <span className="font-semibold text-slate-700">Type:</span>
            <span className="text-slate-600">
              {isFolder ? "Folder" : item.fileType || "File"}
            </span>
          </div>

          {/* Name */}
          <div className="flex justify-between items-start border-b pb-3">
            <span className="font-semibold text-slate-700">Name:</span>
            <span className="text-slate-600 break-words text-right max-w-xs">
              {item.name}
            </span>
          </div>

          {/* Size or Item Count */}
          <div className="flex justify-between items-start border-b pb-3">
            <span className="font-semibold text-slate-700">
              {isFolder ? "Contains:" : "Size:"}
            </span>
            <span className="text-slate-600">
              {isFolder
                ? `${item.itemCount} item${item.itemCount !== 1 ? "s" : ""}`
                : formatFileSize(item.fileSize || 0)}
            </span>
          </div>

          {/* Created At */}
          <div className="flex justify-between items-start border-b pb-3">
            <span className="font-semibold text-slate-700">Created:</span>
            <span className="text-slate-600 text-sm">
              {formatDate(item.createdAt)}
            </span>
          </div>

          {/* Updated At */}
          <div className="flex justify-between items-start border-b pb-3">
            <span className="font-semibold text-slate-700">Modified:</span>
            <span className="text-slate-600 text-sm">
              {formatDate(item.updatedAt)}
            </span>
          </div>

          {/* ID */}
          <div className="flex justify-between items-start border-b pb-3">
            <span className="font-semibold text-slate-700">ID:</span>
            <span className="text-slate-600 text-sm font-mono">{data.id}</span>
          </div>

          {/* File Type Details */}
          {!isFolder && (
            <>
              <div className="flex justify-between items-start border-b pb-3">
                <span className="font-semibold text-slate-700">File Type:</span>
                <span className="text-slate-600 text-sm">
                  {(data as File).file_type || "Unknown"}
                </span>
              </div>

              <div className="flex justify-between items-start border-b pb-3">
                <span className="font-semibold text-slate-700">Full Path:</span>
                <span className="text-slate-600 text-sm font-mono break-words text-right max-w-xs">
                  {(data as File).file_path || "N/A"}
                </span>
              </div>
            </>
          )}

          {/* Archived Status */}
          <div className="flex justify-between items-start pb-3">
            <span className="font-semibold text-slate-700">Status:</span>
            <span className={`text-sm font-medium ${
              data.is_archived
                ? "text-red-600 bg-red-50 px-2 py-1 rounded"
                : "text-green-600 bg-green-50 px-2 py-1 rounded"
            }`}>
              {data.is_archived ? "Archived" : "Active"}
            </span>
          </div>
        </div>

        <Button
          onClick={() => onOpenChange(false)}
          className="w-full"
        >
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
};
