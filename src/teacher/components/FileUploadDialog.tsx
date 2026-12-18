import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { Upload } from 'lucide-react';
import type { Folder } from '@/types/fileRepository';

interface FileUploadDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onUploadSuccess: (formData: FormData) => Promise<boolean>;
    selectedFolderId?: number | null;
    folders?: Folder[];
    hideFolderSelection?: boolean;
}

export const FileUploadDialog: React.FC<FileUploadDialogProps> = ({
    open,
    onOpenChange,
    onUploadSuccess,
    selectedFolderId,
    folders = [],
    hideFolderSelection = false,
}) => {
    const [description, setDescription] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [remarks, setRemarks] = useState('');
    const [folderId, setFolderId] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (open && selectedFolderId) {
            setFolderId(selectedFolderId.toString());
        }
    }, [open, selectedFolderId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!file) {
            toast.error('Please select a file to upload');
            return;
        }

        setIsLoading(true);

        try {
            const formData = new FormData();
            formData.append('description', description);
            formData.append('file', file);
            formData.append('remarks', remarks);
            if (folderId && folderId !== 'none') {
                formData.append('folder_id', folderId);
            }

            const success = await onUploadSuccess(formData);
            if (success) {
                setDescription('');
                setFile(null);
                setRemarks('');
                setFolderId('');
                onOpenChange(false);
            }
        } catch (error: any) {
            toast.error(error.message || 'Failed to upload file');
        } finally {
            setIsLoading(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0] || null;
        setFile(selectedFile);
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen && isLoading) return;
                onOpenChange(nextOpen);
            }}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Upload File</DialogTitle>
                    <DialogDescription>Add a new file to the repository</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <div className="space-y-4 py-4">
                        {/* Folder Selection */}
                        {!hideFolderSelection && <div className="space-y-2">
                            <Label htmlFor="folder">Folder</Label>
                            <Select value={folderId} onValueChange={setFolderId}>
                                <SelectTrigger id="folder">
                                    <SelectValue placeholder="Select a folder (optional)" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">No Folder</SelectItem>
                                    {folders.map((folder: Folder) => (
                                        <SelectItem key={folder.id} value={folder.id ? folder.id.toString() : ""}>
                                            {folder.folder_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>}

                        {/* Description */}
                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Input
                                id="description"
                                placeholder="Enter file description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                required
                            />
                        </div>

                        {/* File Upload */}
                        <div className="space-y-2">
                            <Label htmlFor="file">File</Label>
                            <Input id="file" type="file" onChange={handleFileChange} required />
                            {file && (
                                <p className="text-sm text-slate-600 mt-1">
                                    Selected: {file.name}
                                </p>
                            )}
                        </div>

                        {/* Remarks */}
                        <div className="space-y-2">
                            <Label htmlFor="remarks">Remarks (Optional)</Label>
                            <Textarea
                                id="remarks"
                                placeholder="Add any additional notes"
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                rows={3}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={isLoading}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? (
                                <>Uploading...</>
                            ) : (
                                <>
                                    <Upload className="w-4 h-4 mr-2" />
                                    Upload
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
