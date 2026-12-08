import React from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { Box, Button, Chip, Divider, Stack, Typography } from '@mui/material';
import DashboardCard from 'src/components/shared/DashboardCard';
import { formatMoney } from 'src/views/goals/utils/goalFormat';
import { SectionLoading, SectionMessage } from './SectionState';
import { t } from 'src/i18n';

const dueLabel = (days) => {
  if (days < 0) return { label: t('due.overdue', { count: Math.abs(days) }), color: 'error' };
  if (days === 0) return { label: t('due.today'), color: 'warning' };
  if (days === 1) return { label: t('due.tomorrow'), color: 'warning' };
  return { label: t('due.inDays', { count: days }), color: 'default' };
};

/** Unpaid bills from the analytics endpoint, overdue first. */
const BillsDueSoon = ({ bills, loading, error }) => {
  let body;
  if (loading) body = <SectionLoading />;
  else if (error) body = <SectionMessage>{error}</SectionMessage>;
  else if (!bills || bills.length === 0) body = <SectionMessage>{t('due.empty')}</SectionMessage>;
  else {
    body = (
      <Stack divider={<Divider flexItem />} spacing={1.5}>
        {bills.map((bill) => {
          const due = dueLabel(bill.daysUntil);
          return (
            <Stack key={bill.id} direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
              <Box minWidth={0}>
                <Typography variant="subtitle1" fontWeight={600} noWrap>
                  {bill.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatMoney(bill.amount, 'COP')}
                </Typography>
              </Box>
              <Chip
                size="small"
                label={due.label}
                color={due.color === 'default' ? 'default' : due.color}
                variant={due.color === 'default' ? 'outlined' : 'filled'}
                sx={{ flexShrink: 0, fontWeight: 600 }}
              />
            </Stack>
          );
        })}
      </Stack>
    );
  }

  return (
    <DashboardCard
      title={t('due.title')}
      subtitle={t('due.subtitle')}
      action={
        <Button component={Link} to="/bills" size="small">
          {t('due.all')}
        </Button>
      }
    >
      {body}
    </DashboardCard>
  );
};

BillsDueSoon.propTypes = {
  bills: PropTypes.array,
  loading: PropTypes.bool,
  error: PropTypes.string,
};

export default BillsDueSoon;
