import "server-only"

import type { SupabaseClient } from "@supabase/supabase-js"

import type { CalendarData } from "./calendar"

// Рабочие часы, выходные и занятое время указанных врачей за период, обе даты включительно.
export const loadCalendarData = async (
  supabase: SupabaseClient,
  doctors: string[],
  from: string,
  to: string
): Promise<CalendarData> => {
  const { data, error } = await supabase.rpc("calendar_data", { p_doctors: doctors, p_from: from, p_to: to })
  if (error) throw new Error(`Календарь не загружен, код ошибки: ${error.code || "нет"}`)
  return data as CalendarData
}
