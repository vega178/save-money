import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Grid, Snackbar, Stack, Typography } from '@mui/material';
import PageContainer from 'src/components/container/PageContainer';
import { getAnalytics } from 'src/services/analyticsService';
import { addMove, getGoalsSummary, getInsights } from 'src/services/goalsService';
import MoveDialog from 'src/views/goals/components/MoveDialog';
import { errorMessage } from 'src/views/goals/utils/goalFormat';

import StatTiles from './components/StatTiles';
import ClosestGoals from './components/ClosestGoals';
import NextMoves from './components/NextMoves';
import MonthlyMovesChart from './components/MonthlyMovesChart';
import BillsDueSoon from './components/BillsDueSoon';
import Insights from './components/Insights';
import { t } from 'src/i18n';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return t('dash.morning');
  if (h < 18) return t('dash.afternoon');
  return t('dash.evening');
};

const Dashboard = () => {
  const userId = sessionStorage.getItem('userId');

  const [summary, setSummary] = useState(null);
  const [summaryError, setSummaryError] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [analyticsError, setAnalyticsError] = useState('');
  const [insights, setInsights] = useState(null);
  const [insightsError, setInsightsError] = useState('');
  const [loading, setLoading] = useState(true);

  const [move, setMove] = useState({ goal: null, amount: undefined });
  const [toast, setToast] = useState('');

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await getGoalsSummary(userId));
      setSummaryError('');
    } catch (err) {
      setSummaryError(errorMessage(err, t('dash.errGoals')));
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setSummaryError(t('common.signInAgain'));
      setAnalyticsError(t('common.signInAgain'));
      setInsightsError(t('common.signInAgain'));
      setLoading(false);
      return;
    }
    // Goals and bills load independently so one failing does not blank the page.
    Promise.all([
      loadSummary(),
      getAnalytics(userId).then((res) => {
        if (res?.data) setAnalytics(res.data);
        else setAnalyticsError(t('dash.errBills'));
      }),
      getInsights(userId)
        .then(setInsights)
        .catch((err) => setInsightsError(errorMessage(err, t('dash.errInsights')))),
    ]).finally(() => setLoading(false));
  }, [userId, loadSummary]);

  const handleMoveSubmit = async (values) => {
    const before = move.goal;
    const { goal } = await addMove(before.id, values);
    setMove({ goal: null, amount: undefined });
    setToast(
      goal.status === 'promoted' && before.status !== 'promoted'
        ? t('goalsPage.promotion', { name: goal.name })
        : goal.progress.rank > before.progress.rank
        ? t('dash.advanced', { name: goal.name, rank: goal.progress.rank })
        : t('goalsPage.moveSaved'),
    );
    loadSummary();
  };

  const goalsProps = { summary, loading, error: summaryError };

  return (
    <PageContainer title={t('dash.title')} description={t('dash.description')}>
      <Stack mb={3}>
        <Typography variant="h2" component="h1">
          {greeting()}
        </Typography>
        <Typography color="text.secondary">{t('dash.subtitle')}</Typography>
      </Stack>

      <Box mb={3}>
        <StatTiles summary={summary} analytics={analytics} loading={loading} />
      </Box>

      <Box mb={3}>
        <Insights insights={insights} loading={loading} error={insightsError} />
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} lg={7}>
          <ClosestGoals {...goalsProps} />
        </Grid>
        <Grid item xs={12} lg={5}>
          <NextMoves {...goalsProps} onAddMove={(goal, amount) => setMove({ goal, amount })} />
        </Grid>
        <Grid item xs={12} lg={7}>
          <MonthlyMovesChart {...goalsProps} />
        </Grid>
        <Grid item xs={12} lg={5}>
          <BillsDueSoon bills={analytics?.billsDueSoon} loading={loading} error={analyticsError} />
        </Grid>
      </Grid>

      <MoveDialog
        open={Boolean(move.goal)}
        goal={move.goal}
        initialAmount={move.amount}
        onClose={() => setMove({ goal: null, amount: undefined })}
        onSubmit={handleMoveSubmit}
      />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={4000}
        onClose={() => setToast('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setToast('')}>
          {toast}
        </Alert>
      </Snackbar>
    </PageContainer>
  );
};

export default Dashboard;
