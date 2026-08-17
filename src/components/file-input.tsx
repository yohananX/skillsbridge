"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export type UploadedFile = {
  filePath: string;
  fileName: string;
};

export function FileInput({
  value,
  onChange,
  disabled,
}: {
  value: UploadedFile | null;
  onChange: (file: UploadedFile | null) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Upload failed");
        return;
      }
      onChange({ filePath: data.url, fileName: data.fileName });
      toast.success("File attached");
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={handleChange}
        disabled={disabled || uploading}
      />
      {value ? (
        <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-2 py-1 text-sm">
          <a
            href={value.filePath}
            target="_blank"
            rel="noreferrer"
            className="max-w-40 truncate font-medium underline-offset-4 hover:underline"
          >
            {value.fileName}
          </a>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Remove file"
            disabled={disabled}
            onClick={() => onChange(null)}
          >
            <X className="size-3" />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
        >
          <Paperclip className="size-3.5" />
          {uploading ? "Uploading…" : "Attach file"}
        </Button>
      )}
    </div>
  );
}