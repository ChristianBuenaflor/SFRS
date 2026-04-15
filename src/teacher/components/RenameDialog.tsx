// components/RenameDialog.tsx
import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface RenameDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    item: any;
    onRename: (newName: string) => Promise<boolean>;
}

export const RenameDialog: React.FC<RenameDialogProps> = ({
    open,
    onOpenChange,
    item,
    onRename,
}) => {
    const [newName, setNewName] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (item) {
            setNewName(item.name);
        }
    }, [item]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim() || newName === item?.name) {
            onOpenChange(false);
            return;
        }

        setIsLoading(true);
        const success = await onRename(newName.trim());
        setIsLoading(false);

        if (success) {
            onOpenChange(false);
        }
    };

    const getFileExtension = (filename: string) => {
        return filename.includes('.') ? filename.split('.').pop() : '';
    };

    const handleNameChange = (value: string) => {
        if (item?.type === 'file') {
            const extension = getFileExtension(item.name);
            if (extension) {
                // Keep the extension, only change the name part
                setNewName(value + '.' + extension);
            } else {
                setNewName(value);
            }
        } else {
            setNewName(value);
        }
    };

    const getDisplayName = (name: string) => {
        if (item?.type === 'file') {
            const extension = getFileExtension(name);
            return extension ? name.slice(0, -extension.length - 1) : name;
        }
        return name;
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        Rename {item?.type === 'folder' ? 'Folder' : 'File'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <Label htmlFor="name">
                            New {item?.type === 'folder' ? 'Folder' : 'File'} Name
                        </Label>
                        <Input
                            id="name"
                            value={item ? getDisplayName(newName) : ''}
                            onChange={(e) => handleNameChange(e.target.value)}
                            placeholder={`Enter ${item?.type === 'folder' ? 'folder' : 'file'} name`}
                            autoFocus
                        />
                        {item?.type === 'file' && (
                            <p className="text-sm text-gray-500 mt-1">
                                File extension: .{getFileExtension(item.name)}
                            </p>
                        )}
                    </div>

                    <div className="flex gap-2 justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isLoading || !newName.trim() || newName === item?.name}
                        >
                            {isLoading ? 'Renaming...' : 'Rename'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};