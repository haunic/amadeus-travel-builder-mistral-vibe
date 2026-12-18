export function parseDurationMinutes(value: string): number {
  const clock = value.match(/^(\d+):(\d{2})$/);
  if (clock) {
    return Number(clock[1]) * 60 + Number(clock[2]);
  }

  const iso = value.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/);
  if (!iso) {
    return 0;
  }
  return Number(iso[1] ?? 0) * 1440 + Number(iso[2] ?? 0) * 60 + Number(iso[3] ?? 0);
}
