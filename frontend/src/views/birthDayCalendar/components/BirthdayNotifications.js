import React from 'react';
import { Alert, AlertTitle, Stack, IconButton, Collapse } from '@mui/material';
import { IconX } from '@tabler/icons';
import { useBirthdayContext } from '../context/BirthdayContext';
import { DISMISS_NOTIFICATION } from '../context/birthdayReducer';
import { t, tx } from 'src/i18n';

const isMemorialDate = (fullName) => /fallecimiento/i.test(fullName ?? '');

const BirthdayNotifications = () => {
  const { state, dispatch } = useBirthdayContext();
  const { todayBirthdays, upcomingBirthdays } = state.notifications;

  if (!todayBirthdays.length && !upcomingBirthdays.length) return null;

  const dismiss = (id) => dispatch({ type: DISMISS_NOTIFICATION, payload: id });

  return (
    <Stack spacing={1} sx={{ mb: 2 }}>
      {todayBirthdays.map((b) => {
        const memorial = isMemorialDate(b.fullName);
        return (
          <Collapse in key={b.id}>
            <Alert
              severity={memorial ? 'error' : 'success'}
              action={
                <IconButton size="small" onClick={() => dismiss(b.id)} aria-label={t('bday.dismiss')}>
                  <IconX size={16} />
                </IconButton>
              }
            >
              <AlertTitle>{memorial ? `❤️ ${t('bday.inMemoriam')}` : `🎂 ${t('bday.happy')}`}</AlertTitle>
              {memorial
                ? tx('bday.remember', { name: <strong>{b.fullName}</strong> })
                : tx('bday.todayIs', { name: <strong>{b.fullName}</strong> })}
            </Alert>
          </Collapse>
        );
      })}
      {upcomingBirthdays.map(({ birthday, daysUntil }) => {
        const memorial = isMemorialDate(birthday.fullName);
        return (
          <Collapse in key={birthday.id}>
            <Alert
              severity={memorial ? 'error' : 'info'}
              action={
                <IconButton size="small" onClick={() => dismiss(birthday.id)} aria-label={t('bday.dismiss')}>
                  <IconX size={16} />
                </IconButton>
              }
            >
              <AlertTitle>{memorial ? t('bday.upcomingMemorial') : t('bday.upcoming')}</AlertTitle>
              {memorial
                ? tx('bday.memorialIn', { name: <strong>{birthday.fullName}</strong>, days: <strong>{t('bday.days', { count: daysUntil })}</strong> })
                : tx('bday.birthdayIn', { name: <strong>{birthday.fullName}</strong>, days: <strong>{t('bday.days', { count: daysUntil })}</strong> })}
            </Alert>
          </Collapse>
        );
      })}
    </Stack>
  );
};

export default BirthdayNotifications;
