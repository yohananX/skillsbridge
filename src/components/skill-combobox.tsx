"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type SkillOption = { id: string; name: string };

export function SkillCombobox({
  skills,
  value,
  onChange,
  onCreate,
  disabled,
}: {
  skills: SkillOption[];
  value: string;
  onChange: (skillId: string) => void;
  onCreate?: (name: string) => Promise<{ ok: boolean; skillId?: string; error?: string }>;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = skills.find((s) => s.id === value);

  const filtered = query.trim()
    ? skills.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()))
    : skills;

  const canCreate = !!onCreate && query.trim().length >= 2 &&
    !skills.some((s) => s.name.toLowerCase() === query.trim().toLowerCase());

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function handleCreate() {
    if (!onCreate) return;
    setCreating(true);
    const result = await onCreate(query.trim());
    setCreating(false);
    if (result.ok && result.skillId) {
      onChange(result.skillId);
      setQuery("");
      setOpen(false);
    } else if (result.ok) {
      setQuery("");
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
      >
        <span className={cn("truncate", !selected && "text-muted-foreground")}>
          {selected ? selected.name : "Choose a skill…"}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-lg border bg-popover p-1 text-popover-foreground shadow-md">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills…"
              className="h-7 pl-7"
            />
          </div>
          <div className="mt-1 max-h-56 overflow-y-auto">
            {filtered.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => {
                  onChange(skill.id);
                  setOpen(false);
                  setQuery("");
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-accent hover:text-accent-foreground"
              >
                <Check
                  className={cn(
                    "size-3.5 shrink-0",
                    skill.id === value ? "opacity-100" : "opacity-0"
                  )}
                />
                <span className="truncate">{skill.name}</span>
              </button>
            ))}
            {filtered.length === 0 && !canCreate && (
              <p className="px-2 py-2 text-sm text-muted-foreground">
                No skills found.
              </p>
            )}
          </div>
          {canCreate && (
            <div className="border-t pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                disabled={creating}
                onClick={handleCreate}
              >
                <Plus className="size-3.5" />
                {creating ? "Creating…" : `Create "${query.trim()}"`}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}