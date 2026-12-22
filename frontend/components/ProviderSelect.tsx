"use client";

import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PROVIDERS, Provider, getProvider } from "@/lib/providers";

interface ProviderSelectProps {
  value: Provider;
  onChange: (provider: Provider) => void;
  disabled?: boolean;
}

export default function ProviderSelect({ value, onChange, disabled }: ProviderSelectProps) {
  const active = getProvider(value)!;
  const ActiveIcon = active.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <Button id="provider-selector" variant="outline" size="sm" aria-label="AI provider">
          <ActiveIcon />
          <span className="hidden sm:inline">{active.label}</span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel>AI provider</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as Provider)}>
          {PROVIDERS.map((p) => (
            <DropdownMenuRadioItem key={p.value} value={p.value} className="items-start py-2">
              <span className="mr-3 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-background">
                <p.icon className="h-4 w-4" />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium">{p.label}</span>
                <span className="text-xs leading-snug text-muted-foreground">{p.description}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
