import * as React from "react";
import { format } from "date-fns";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";

import { cn } from "@/lib/utils";
import { dateFnsLocale, t } from "@/i18n";
import { buttonVariants } from "@/components/ui/button";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

const formatMonth = (date: Date, pattern: string) => {
  const label = format(date, pattern, { locale: dateFnsLocale });
  return label.charAt(0).toUpperCase() + label.slice(1);
};

function Calendar({
  className,
  classNames,
  formatters,
  labels,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      // Sempre seis semanas, para o calendário não mudar de altura ao trocar de mês.
      fixedWeeks
      locale={dateFnsLocale}
      className={cn("p-3 select-none", className)}
      classNames={{
        months: "flex flex-col sm:flex-row gap-4",
        month: "space-y-1",
        caption: "relative flex h-10 items-center justify-center",
        caption_label:
          "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[15px] font-semibold tracking-tight text-foreground transition-colors peer-hover:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
        caption_dropdowns: "flex items-center",
        dropdown_month: "relative",
        dropdown_year: "relative",
        dropdown: "peer absolute inset-0 z-10 w-full cursor-pointer opacity-0 dark:[color-scheme:dark]",
        dropdown_icon: "h-3.5 w-3.5 text-muted-foreground",
        vhidden: "sr-only",
        nav: "flex items-center",
        nav_button: cn(
          buttonVariants({ variant: "ghost" }),
          "h-10 w-10 rounded-xl p-0 text-muted-foreground hover:text-foreground focus-visible:ring-offset-0 disabled:opacity-40",
        ),
        nav_button_previous: "absolute left-0 top-0",
        nav_button_next: "absolute right-0 top-0",
        table: "border-collapse",
        head_row: "flex",
        head_cell: "flex h-8 w-10 items-center justify-center text-[11px] font-semibold uppercase text-muted-foreground",
        row: "flex w-full mt-0.5",
        cell: "relative h-10 w-10 p-0 text-center focus-within:z-20",
        day: cn(
          buttonVariants({ variant: "ghost" }),
          "relative h-10 w-10 rounded-xl p-0 text-sm font-medium tabular-nums hover:bg-primary/10 hover:text-primary focus-visible:ring-offset-0 disabled:opacity-40",
        ),
        day_range_end: "day-range-end",
        day_selected:
          "bg-primary font-semibold text-primary-foreground shadow-[0_4px_12px_-4px_hsl(var(--primary)/0.6)] hover:bg-primary hover:text-primary-foreground",
        // O dia de hoje tem um ponto embaixo, visível também quando ele está selecionado.
        day_today:
          "font-bold after:absolute after:bottom-1.5 after:left-1/2 after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full after:bg-current [&:not([aria-selected=true])]:bg-primary/10 [&:not([aria-selected=true])]:text-primary",
        day_outside: "day-outside [&:not([aria-selected=true])]:text-muted-foreground/50",
        day_disabled: "cursor-not-allowed font-normal text-muted-foreground",
        day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
        day_hidden: "invisible",
        ...classNames,
      }}
      formatters={{
        formatWeekdayName: (day) => format(day, "EEEEE", { locale: dateFnsLocale }).toUpperCase(),
        formatCaption: (month) => formatMonth(month, "LLLL yyyy"),
        formatMonthCaption: (month) => formatMonth(month, "LLLL"),
        ...formatters,
      }}
      labels={{
        labelPrevious: () => t("Mês anterior"),
        labelNext: () => t("Próximo mês"),
        labelMonthDropdown: () => t("Mês"),
        labelYearDropdown: () => t("Ano"),
        ...labels,
      }}
      components={{
        IconLeft: () => <ChevronLeft className="h-4 w-4" />,
        IconRight: () => <ChevronRight className="h-4 w-4" />,
        IconDropdown: ({ className: iconClassName }) => <ChevronDown className={iconClassName} />,
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
