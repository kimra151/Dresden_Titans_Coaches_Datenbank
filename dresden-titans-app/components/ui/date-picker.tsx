"use client"

import { useId, useRef, useState } from "react"
import { format, isValid, parseISO } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { de } from "react-day-picker/locale"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

interface DatePickerProps {
  /** Verbindet den Knopf mit <label htmlFor> */
  id?: string
  /** Feldname im Formular, geschickt wird JJJJ-MM-TT wie bei <input type="date"> */
  name?: string
  /** JJJJ-MM-TT, leer ohne Auswahl */
  defaultValue?: string
  onChange?: (value: string) => void
  disabled?: boolean
}

/** Datumswähler mit deutschem Kalender. Nochmal auf den gewählten Tag tippen entfernt das Datum. */
export function DatePicker({ id, name, defaultValue = "", onChange, disabled }: DatePickerProps) {
  const [value, setValue] = useState(defaultValue)
  const valueId = useId()
  const popupRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const parsed = parseISO(value)
  const selected = isValid(parsed) ? parsed : undefined

  function select(date: Date | undefined) {
    const next = date ? format(date, "yyyy-MM-dd") : ""
    setValue(next)
    onChange?.(next)
    setOpen(false)
  }

  return (
    <>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          disabled={disabled}
          // Das Label ersetzt den Knopftext, das Datum käme sonst bei Screenreadern nicht an
          aria-describedby={valueId}
          render={<Button variant="outline" className="w-full justify-between px-3 text-base font-normal md:text-sm" />}
        >
          <span id={valueId} className={selected ? undefined : "text-slate"}>
            {selected ? format(selected, "EEE, d. MMMM yyyy", { locale: de }) : "Datum wählen"}
          </span>
          <CalendarIcon aria-hidden className="text-slate" />
        </PopoverTrigger>
        <PopoverContent
          ref={popupRef}
          align="start"
          className="w-auto p-0"
          aria-label="Datum wählen"
          // Sonst stünde der Fokus auf „Voriger Monat“. tabindex 0 hat nur der gewählte oder heutige Tag.
          initialFocus={() => popupRef.current?.querySelector<HTMLElement>('button[data-day][tabindex="0"]')}
        >
          <Calendar mode="single" locale={de} selected={selected} defaultMonth={selected} onSelect={select} />
        </PopoverContent>
      </Popover>
    </>
  )
}
