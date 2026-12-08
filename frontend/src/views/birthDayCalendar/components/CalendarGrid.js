import React, { useMemo } from 'react';
import { Grid, Box, Typography } from '@mui/material';
import CalendarDay from './CalendarDay';
import useCalendarDays from '../hooks/useCalendarDays';
import { buildBirthdayMap } from '../utils/birthdayMapUtils';
import { useBirthdayContext } from '../context/BirthdayContext';
import { getLocale } from 'src/i18n';

// Short weekday names, Sunday first (the grid starts on Sunday). 2023-01-01 was a Sunday.
const weekdaysShort = () =>
  Array.from({ length: 7 }, (_, d) =>
    new Date(2023, 0, 1 + d).toLocaleDateString(getLocale(), { weekday: 'short' }).replace('.', ''),
  );

const CalendarGrid = () => {
  const { state } = useBirthdayContext();
  const { year, month } = state.viewMonth;

  const calendarDays = useCalendarDays(year, month);

  const birthdayMap = useMemo(
    () => buildBirthdayMap(state.birthdays),
    [state.birthdays],
  );

  return (
    <Box>
      {/* Weekday headers */}
      <Grid container columns={7} sx={{ mb: 0.5 }}>
        {weekdaysShort().map((d) => (
          <Grid item xs={1} key={d}>
            <Typography
              variant="caption"
              fontWeight={600}
              color="text.secondary"
              align="center"
              display="block"
            >
              {d}
            </Typography>
          </Grid>
        ))}
      </Grid>

      {/* Day cells — 6 rows × 7 cols = 42 */}
      <Grid container columns={7} spacing={0.5}>
        {calendarDays.map((date, idx) => {
          const mm = String(date.getMonth() + 1).padStart(2, '0');
          const dd = String(date.getDate()).padStart(2, '0');
          const key = `${mm}-${dd}`;
          return (
            <Grid item xs={1} key={idx}>
              <CalendarDay
                date={date}
                currentMonth={month}
                birthdaysForDay={birthdayMap[key] || []}
              />
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

export default CalendarGrid;
