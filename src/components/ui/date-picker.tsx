import { useState } from "react";
import { format, isValid, parseISO } from "date-fns";
import { CalendarDays } from "lucide-react";

import { cn } from "@/lib/utils";
import { t } from "@/i18n";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface DatePickerProps {
  /** Data no formato yyyy-MM-dd, o mesmo de um input type="date". Vazio quando não há data. */
  value: string;
  onChange: (value: string) => void;
  /** Nome do campo para leitores de tela. */
  label: string;
  className?: string;
  /** Mostra o botão para apagar a data. */
  clearable?: boolean;
  /** Para datas de nascimento: escolha de mês e ano em lista, sem datas futuras. */
  birthdate?: boolean;
}

const DatePicker = ({ value, onChange, label, className, clearable, birthdate }: DatePickerProps) => {
  const [open, setOpen] = useState(false);
  const parsed = value ? parseISO(value) : undefined;
  const selected = parsed && isValid(parsed) ? parsed : undefined;
  const text = selected ? format(selected, t("dd/MM/yyyy")) : birthdate ? label : t("Selecione uma data");

  const choose = (date?: Date) => {
    onChange(date ? format(date, "yyyy-MM-dd") : "");
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${text}`}
          className={cn(
            "flex h-11 w-full items-center gap-2.5 rounded-xl border border-border/60 bg-card px-3.5 text-left text-sm font-medium text-foreground outline-none transition-colors hover:border-border hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-primary/40 data-[state=open]:border-primary/60 data-[state=open]:ring-2 data-[state=open]:ring-primary/20",
            !selected && "font-normal text-muted-foreground",
            className,
          )}
        >
          <CalendarDays className={cn("h-4 w-4 shrink-0", selected ? "text-primary" : "text-muted-foreground")} />
          <span className="tabular-nums">{text}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        collisionPadding={8}
        className="w-auto rounded-2xl border-border/60 p-0 shadow-xl"
      >
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => choose(date ?? selected)}
          initialFocus
          {...(birthdate && { captionLayout: "dropdown-buttons" as const, fromYear: 1920, toDate: new Date() })}
        />
        {!birthdate && (
          <div className="flex items-center justify-between border-t border-border/50 px-3 py-2">
            <button
              type="button"
              onClick={() => choose(new Date())}
              className="h-9 rounded-lg px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
            >
              {t("Hoje")}
            </button>
            {clearable && selected && (
              <button
                type="button"
                onClick={() => choose()}
                className="h-9 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {t("Limpar")}
              </button>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

export { DatePicker };
