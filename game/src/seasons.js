// BLOOMHAVEN v3 — seasons and the 28-day calendar. A year is 4 seasons of
// 7 days: Spring 1-7, Summer 8-14, Autumn 15-21, Winter 22-28.

import { SEASONS, TUNING } from './config.js';

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / TUNING.seasonDays));
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}

export function seasonTint(day) {
  return SEASONS[seasonOf(day)].tint;
}

export function dayInSeason(day) {
  return ((day - 1) % TUNING.seasonDays) + 1;
}

export function daysLeftInSeason(day) {
  return TUNING.seasonDays - dayInSeason(day) + 1;
}

export function daysToFestival(day) {
  return TUNING.yearDays - day;
}

// The calendar grid: 4 rows (seasons) x 7 days, each cell { day, season }.
export function calendarGrid() {
  const rows = [];
  for (let s = 0; s < 4; s++) {
    const row = [];
    for (let d = 1; d <= TUNING.seasonDays; d++) {
      row.push({ day: s * TUNING.seasonDays + d, season: s });
    }
    rows.push(row);
  }
  return rows;
}

