"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { SendHorizonal } from "lucide-react";
import { sendMessage } from "@/actions/messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileInput, type UploadedFile } from "@/components/file-input";
import { EmptyState } from "@/components/empty-state";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type Message = {
  id: string;
  content: string;
  filePath: string | null;
  fileName: string | null;
  senderId: string;
  createdAt: string;
};

export function MessageThread({
  mentorshipId,
  currentUserId,
  initialMessages,
}: {
  mentorshipId: string;
  currentUserId: string;
  initialMessages: Message[];
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [body, setBody] = useState("");
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [pending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);
  const seen = useRef<string>(initialMessages.map((m) => m.id).join(","));

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/mentorships/${mentorshipId}/messages`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data: Message[] = await res.json();
        const key = data.map((m) => m.id).join(",");
        if (key !== seen.current) {
          seen.current = key;
          setMessages(data);
        }
      } catch {
        // transient polling failure — retry next tick
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [mentorshipId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend() {
    const trimmed = body.trim();
    if (!trimmed && !file) return;
    startTransition(async () => {
      const result = await sendMessage(
        mentorshipId,
        { content: trimmed },
        file
      );
      if (!result.ok) {
        toast.error(result.error ?? "Could not send message");
        return;
      }
      setBody("");
      setFile(null);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-3">
      <div className="grid max-h-[420px] gap-2 overflow-y-auto rounded-lg border bg-background p-3">
        {messages.length === 0 ? (
          <EmptyState
            title="No messages yet"
            description="Say hello and agree on your first session."
          />
        ) : (
          messages.map((message) => {
            const mine = message.senderId === currentUserId;
            return (
              <div
                key={message.id}
                className={cn("flex", mine ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[80%] rounded-lg px-3 py-2 text-sm",
                    mine
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  )}
                >
                  {message.content && (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  )}
                  {message.filePath && (
                    <a
                      href={message.filePath}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(
                        "mt-1 inline-block font-medium underline-offset-4 hover:underline",
                        mine
                          ? "text-primary-foreground underline"
                          : "text-primary"
                      )}
                    >
                      {message.fileName ?? "View file"}
                    </a>
                  )}
                  <p
                    className={cn(
                      "mt-0.5 text-[11px]",
                      mine ? "text-primary-foreground/70" : "text-muted-foreground"
                    )}
                  >
                    {formatDateTime(message.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FileInput value={file} onChange={setFile} disabled={pending} />
        <Input
          className="min-w-0 flex-1"
          placeholder="Write a message…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          disabled={pending}
        />
        <Button
          onClick={handleSend}
          disabled={pending || (!body.trim() && !file)}
          aria-label="Send message"
        >
          {pending ? "Sending…" : <SendHorizonal className="size-4" />}
        </Button>
      </div>
    </div>
  );
}