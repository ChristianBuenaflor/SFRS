// components/ContextMenu.tsx
import React from 'react';
import type { RepositoryItem } from '@/types/TeacherTypes';

interface ActivityMenuItem {
    type: 'file' | 'folder';
    name: string;
    originalData: { id: number | null };
}

interface ContextMenuProps {
    visible: boolean;
    x: number;
    y: number;
    item: any;
    onRename: (item: any) => void;
    onDownload: (item: any) => void;
    onDelete: (item: any) => void;
    onArchive?: (item: RepositoryItem) => void;
    onMove?: (item: RepositoryItem) => void;
    onActivity?: (item: ActivityMenuItem) => void;
    onOpen: (item: any) => void;
    onShare: (item: any) => void;
    onDetails: (item: any) => void;
    onClose: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
    visible,
    x,
    y,
    item,
    onRename,
    onDownload,
    onDelete,
    onArchive,
    onMove,
    onActivity,
    onOpen,
    onShare,
    onDetails,
    onClose,
}) => {
    if (!visible || !item) return null;

    const handleAction = (action: () => void) => {
        action();
        onClose();
    };

    return (
        <div
            className="fixed z-50 bg-white border border-gray-200 rounded-lg shadow-lg py-1 min-w-[160px]"
            style={{
                left: Math.min(x, window.innerWidth - 180),
                top: Math.min(y, window.innerHeight - 200)
            }}
            onClick={(e) => e.stopPropagation()}
        >
            <button
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
                onClick={() => handleAction(() => onOpen(item))}
            >
                {item.type === 'folder' ? (
                    <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
                        </svg>
                        Open
                    </>
                ) : (
                    <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Open Preview
                    </>
                )}
            </button>

            {item.type === 'file' && (
                <button
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
                    onClick={() => handleAction(() => onDownload(item))}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download
                </button>
            )}

            <button
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
                onClick={() => handleAction(() => onShare(item))}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4M12 4v12m0 0l-4-4m4 4l4-4" />
                </svg>
                Share
            </button>

            <button
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
                onClick={() => handleAction(() => onDetails(item))}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Details
            </button>

            {onActivity && (
                <button
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
                    onClick={() => handleAction(() => onActivity(item))}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Activity history
                </button>
            )}

            <div className="border-t border-gray-200 my-1"></div>

            <button
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
                onClick={() => handleAction(() => onRename(item))}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Rename
            </button>

            {onMove && (
                <button
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
                    onClick={() => handleAction(() => onMove(item))}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12h16m-6-6l6 6-6 6" />
                    </svg>
                    Move to
                </button>
            )}

            {onArchive && (
                <button
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
                    onClick={() => handleAction(() => onArchive(item))}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h18v4H3zM5 8v12h14V8m-9 4h4" />
                    </svg>
                    Archive
                </button>
            )}

            <div className="border-t border-gray-200 my-1"></div>

            <button
                className="w-full text-left px-4 py-2 hover:bg-red-50 text-red-600 flex items-center gap-2 text-sm"
                onClick={() => handleAction(() => onDelete(item))}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete
            </button>
        </div>
    );
};