import React from 'react';
import PropTypes from 'prop-types';
import { Box, Button, Divider, Stack, Typography } from '@mui/material';
import { IconPlus } from '@tabler/icons';
import DashboardCard from 'src/components/shared/DashboardCard';
import { formatMoney } from 'src/views/goals/utils/goalFormat';
import { SectionLoading, SectionMessage } from './SectionState';
import { t } from 'src/i18n';

/** The cheapest rank-ups: how much to put where to advance a pawn. */
const NextMoves = ({ summary, loading, error, onAddMove }) => {
  let body;
  if (loading) body = <SectionLoading />;
  else if (error) body = <SectionMessage>{error}</SectionMessage>;
  else if (summary.nextMoves.length === 0) body = <SectionMessage>{t('next.empty')}</SectionMessage>;
  else {
    body = (
      <Stack divider={<Divider flexItem />} spacing={2}>
        {summary.nextMoves.map(({ goal, amount, toRank }) => (
          <Stack key={goal.id} direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
            <Box minWidth={0}>
              <Typography variant="h5" component="p">
                {formatMoney(amount, goal.currency)}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {toRank === 8 ? t('next.finishes', { name: goal.name }) : t('next.toRank', { name: goal.name, rank: toRank })}
              </Typography>
            </Box>
            <Button
              variant="outlined"
              size="small"
              startIcon={<IconPlus size={16} />}
              onClick={() => onAddMove(goal, amount)}
              aria-label={t('next.addTo', { name: goal.name })}
              sx={{ flexShrink: 0 }}
            >
              {t('next.move')}
            </Button>
          </Stack>
        ))}
      </Stack>
    );
  }

  return (
    <DashboardCard title={t('next.title')} subtitle={t('next.subtitle')}>
      {body}
    </DashboardCard>
  );
};

NextMoves.propTypes = {
  summary: PropTypes.object,
  loading: PropTypes.bool,
  error: PropTypes.string,
  onAddMove: PropTypes.func.isRequired,
};

export default NextMoves;
