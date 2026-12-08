import React from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { Box, Button, Stack, Typography } from '@mui/material';
import DashboardCard from 'src/components/shared/DashboardCard';
import RankBar from 'src/components/goals/RankBar';
import { formatMoney } from 'src/views/goals/utils/goalFormat';
import { SectionLoading, SectionMessage } from './SectionState';
import { t } from 'src/i18n';

/** The three active goals nearest to their target. */
const ClosestGoals = ({ summary, loading, error }) => {
  let body;
  if (loading) body = <SectionLoading />;
  else if (error) body = <SectionMessage>{error}</SectionMessage>;
  else if (summary.closestToPromotion.length === 0) {
    const hasGoals = summary.promotedCount + summary.archivedCount > 0;
    body = (
      <SectionMessage
        action={
          <Button component={Link} to="/goals" variant="contained">
            {hasGoals ? t('closest.newGoal') : t('closest.firstGoal')}
          </Button>
        }
      >
        {hasGoals ? t('closest.allDone') : t('closest.none')}
      </SectionMessage>
    );
  } else {
    body = (
      <Stack spacing={3}>
        {summary.closestToPromotion.map((goal) => (
          <Box key={goal.id}>
            <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={2} mb={1}>
              <Typography variant="subtitle1" fontWeight={600} noWrap>
                {goal.name}
              </Typography>
              <Typography variant="subtitle2" color="text.secondary" flexShrink={0}>
                {goal.progress.percent}%
              </Typography>
            </Stack>
            <RankBar rank={goal.progress.rank} size="small" showLabels={false} />
            <Typography variant="body2" color="text.secondary" mt={1}>
              {formatMoney(goal.progress.saved, goal.currency)} of {formatMoney(goal.targetAmount, goal.currency)} · rank{' '}
              {goal.progress.rank} of 8
            </Typography>
          </Box>
        ))}
      </Stack>
    );
  }

  return (
    <DashboardCard
      title={t('closest.title')}
      subtitle={t('closest.subtitle')}
      action={
        !loading && !error && summary.closestToPromotion.length > 0 ? (
          <Button component={Link} to="/goals" size="small">
            {t('closest.all')}
          </Button>
        ) : null
      }
    >
      {body}
    </DashboardCard>
  );
};

ClosestGoals.propTypes = {
  summary: PropTypes.object,
  loading: PropTypes.bool,
  error: PropTypes.string,
};

export default ClosestGoals;
