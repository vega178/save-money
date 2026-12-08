import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  Skeleton,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import { IconChevronDown, IconPlus, IconRefresh } from '@tabler/icons';
import PageContainer from 'src/components/container/PageContainer';
import PawnwiseMark from 'src/components/shared/PawnwiseMark';
import GoalCard from 'src/components/goals/GoalCard';
import { addMove, createGoal, deleteGoal, getGoals, updateGoal, withdraw } from 'src/services/goalsService';
import GoalDialog from './components/GoalDialog';
import MoveDialog from './components/MoveDialog';
import MovesHistoryDialog from './components/MovesHistoryDialog';
import AutoMoveDialog from './components/AutoMoveDialog';
import WithdrawDialog from './components/WithdrawDialog';
import { errorMessage, formatMoney } from './utils/goalFormat';
import { t } from 'src/i18n';

// ── Small presentational pieces ───────────────────────────────────────────────

const LoadingGrid = () => (
  <Grid container spacing={3} aria-busy="true" aria-label={t('goalsPage.loading')}>
    {[0, 1, 2].map((i) => (
      <Grid item xs={12} md={6} lg={4} key={i}>
        <Card elevation={0}>
          <CardContent sx={{ p: 3 }}>
            <Skeleton width="60%" height={32} />
            <Skeleton width="45%" height={48} sx={{ mt: 1 }} />
            <Skeleton variant="rounded" height={14} sx={{ mt: 2 }} />
            <Skeleton width="80%" sx={{ mt: 2 }} />
            <Skeleton variant="rounded" width={120} height={36} sx={{ mt: 2 }} />
          </CardContent>
        </Card>
      </Grid>
    ))}
  </Grid>
);

const EmptyState = ({ onCreate }) => (
  <Card elevation={0}>
    <CardContent sx={{ py: 8, px: 3, textAlign: 'center' }}>
      <Box display="flex" justifyContent="center" mb={2}>
        <PawnwiseMark size={64} />
      </Box>
      <Typography variant="h4" component="h2" gutterBottom>
        {t('goalsPage.emptyTitle')}
      </Typography>
      <Typography color="text.secondary" maxWidth={420} mx="auto" mb={3}>
        {t('goalsPage.emptyBody')}
      </Typography>
      <Button variant="contained" size="large" startIcon={<IconPlus size={18} />} onClick={onCreate}>
        {t('goalsPage.emptyCta')}
      </Button>
    </CardContent>
  </Card>
);

/** Totals for goals that are not archived, grouped by currency. */
const Summary = ({ goals }) => {
  const live = goals.filter((g) => g.status !== 'archived');
  const totals = live.reduce((acc, g) => {
    acc[g.currency] = (acc[g.currency] || 0) + g.progress.saved;
    return acc;
  }, {});
  const promoted = live.filter((g) => g.status === 'promoted').length;
  const items = [
    ...Object.entries(totals).map(([currency, total]) => ({
      label: Object.keys(totals).length > 1 ? t('goalsPage.savedCurrency', { currency }) : t('goalsPage.savedAll'),
      value: formatMoney(total, currency),
    })),
    { label: t('goalsPage.active'), value: String(live.length - promoted) },
    { label: t('goalsPage.promoted'), value: String(promoted) },
  ];

  return (
    <Stack direction="row" flexWrap="wrap" useFlexGap columnGap={{ xs: 3, sm: 5 }} rowGap={1.5} mb={3}>
      {items.map((item) => (
        <Box key={item.label}>
          <Typography variant="caption" color="text.secondary" textTransform="uppercase" letterSpacing="0.06em">
            {item.label}
          </Typography>
          <Typography variant="h4" component="p">
            {item.value}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
};

// ── Page ──────────────────────────────────────────────────────────────────────

const GoalsPage = () => {
  const userId = sessionStorage.getItem('userId');

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const [goalDialog, setGoalDialog] = useState({ open: false, goal: null, castle: false });
  const [withdrawGoal, setWithdrawGoal] = useState(null);
  const [moveGoal, setMoveGoal] = useState(null);
  const [historyGoal, setHistoryGoal] = useState(null);
  const [autoGoal, setAutoGoal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  const notify = (message, severity = 'success') => setToast({ open: true, message, severity });

  const load = useCallback(async ({ quiet = false } = {}) => {
    if (!userId) {
      setLoading(false);
      setLoadError(t('common.signInAgain'));
      return;
    }
    if (!quiet) setLoading(true);
    setLoadError('');
    try {
      setGoals(await getGoals(userId));
    } catch (err) {
      setLoadError(errorMessage(err, t('goalsPage.errLoad')));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  // /goals?castle=new (from the dashboard's "Build a Castle" tip) opens the create dialog as a Castle.
  useEffect(() => {
    if (loading || searchParams.get('castle') !== 'new') return;
    const target = Number(searchParams.get('target'));
    setGoalDialog({ open: true, goal: null, castle: true, target: Number.isFinite(target) && target > 0 ? target : undefined });
    setSearchParams({}, { replace: true });
  }, [loading, searchParams, setSearchParams]);

  // update/move responses carry no autoMove, so keep the one already loaded.
  const replaceGoal = (updated) =>
    setGoals((list) => list.map((g) => (g.id === updated.id ? { autoMove: g.autoMove, ...updated } : g)));

  const { activeGoals, archivedGoals, hasCastle } = useMemo(
    () => ({
      // The Castle leads the board.
      activeGoals: goals
        .filter((g) => g.status !== 'archived')
        .sort((a, b) => (b.kind === 'castle') - (a.kind === 'castle')),
      archivedGoals: goals.filter((g) => g.status === 'archived'),
      hasCastle: goals.some((g) => g.kind === 'castle'),
    }),
    [goals],
  );

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleGoalSubmit = async (values) => {
    if (goalDialog.goal) {
      replaceGoal(await updateGoal(goalDialog.goal.id, values));
      notify(t('goalsPage.updated'));
    } else {
      const created = await createGoal(userId, values);
      setGoals((list) => [...list, created]);
      notify(created.kind === 'castle' ? t('goalsPage.castleBuilt') : t('goalsPage.created'));
    }
    setGoalDialog({ open: false, goal: null, castle: false });
  };

  const handleMoveSubmit = async (values) => {
    const before = moveGoal;
    const { goal } = await addMove(before.id, values);
    replaceGoal(goal);
    setMoveGoal(null);
    if (goal.status === 'promoted' && before.status !== 'promoted') {
      notify(t('goalsPage.promotion', { name: goal.name }));
    } else if (goal.progress.rank > before.progress.rank) {
      notify(t('goalsPage.advanced', { rank: goal.progress.rank }));
    } else {
      notify(t('goalsPage.moveSaved'));
    }
  };

  const handleWithdraw = async (values) => {
    const before = withdrawGoal;
    await withdraw(before.id, values);
    setWithdrawGoal(null);
    notify(before.kind === 'castle' ? t('goalsPage.withdrawCastle') : t('goalsPage.withdraw'));
    // Reload so a restarted auto-move shows on the card.
    load({ quiet: true });
  };

  const handleAutoMoveChanged = (rule) => {
    const goal = autoGoal;
    setGoals((list) => list.map((g) => (g.id === goal.id ? { ...g, autoMove: rule } : g)));
    setAutoGoal(null);
    if (!rule) notify(t('goalsPage.autoRemoved'));
    else if (goal.autoMove && rule.paused !== goal.autoMove.paused) notify(rule.paused ? t('goalsPage.autoPaused') : t('goalsPage.autoResumed'));
    else notify(goal.autoMove ? t('goalsPage.autoUpdated') : t('goalsPage.autoOn'));
  };

  const handleToggleArchive = async (goal) => {
    try {
      // A restored goal goes back to 'promoted' if its target is already met, otherwise 'active'.
      const status = goal.status === 'archived' ? (goal.progress.saved >= goal.targetAmount ? 'promoted' : 'active') : 'archived';
      replaceGoal(await updateGoal(goal.id, { status }));
      notify(status === 'archived' ? t('goalsPage.archivedDone') : t('goalsPage.restored'));
    } catch (err) {
      notify(errorMessage(err, t('goalsPage.errUpdate')), 'error');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteGoal(deleteTarget.id);
      setGoals((list) => list.filter((g) => g.id !== deleteTarget.id));
      notify(t('goalsPage.deleted'));
      setDeleteTarget(null);
    } catch (err) {
      notify(errorMessage(err, t('goalsPage.errDelete')), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const cardHandlers = {
    onAddMove: setMoveGoal,
    onEdit: (goal) => setGoalDialog({ open: true, goal, castle: false }),
    onHistory: setHistoryGoal,
    onToggleArchive: handleToggleArchive,
    onDelete: setDeleteTarget,
    onAutoMove: setAutoGoal,
    onWithdraw: setWithdrawGoal,
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  let body;
  if (loading) {
    body = <LoadingGrid />;
  } else if (loadError) {
    body = (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" startIcon={<IconRefresh size={16} />} onClick={() => load()}>
            {t('common.retry')}
          </Button>
        }
      >
        {loadError}
      </Alert>
    );
  } else if (goals.length === 0) {
    body = <EmptyState onCreate={() => setGoalDialog({ open: true, goal: null, castle: false })} />;
  } else {
    body = (
      <>
        <Summary goals={goals} />
        {activeGoals.length === 0 ? (
          <Typography color="text.secondary" mb={3}>
            {t('goalsPage.allArchived')}
          </Typography>
        ) : (
          <Grid container spacing={3}>
            {activeGoals.map((goal) => (
              <Grid item xs={12} md={6} lg={4} key={goal.id}>
                <GoalCard goal={goal} {...cardHandlers} />
              </Grid>
            ))}
          </Grid>
        )}

        {archivedGoals.length > 0 && (
          <Box mt={4}>
            <Button
              color="inherit"
              onClick={() => setShowArchived((v) => !v)}
              aria-expanded={showArchived}
              endIcon={
                <IconChevronDown
                  size={18}
                  style={{ transform: showArchived ? 'rotate(180deg)' : 'none', transition: 'transform 200ms' }}
                />
              }
            >
              {t('goalsPage.archived', { count: archivedGoals.length })}
            </Button>
            <Collapse in={showArchived}>
              <Grid container spacing={3} mt={0}>
                {archivedGoals.map((goal) => (
                  <Grid item xs={12} md={6} lg={4} key={goal.id}>
                    <GoalCard goal={goal} {...cardHandlers} />
                  </Grid>
                ))}
              </Grid>
            </Collapse>
          </Box>
        )}
      </>
    );
  }

  return (
    <PageContainer title={t('goalsPage.title')} description={t('goalsPage.description')}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h2" component="h1">
            {t('goalsPage.title')}
          </Typography>
          <Typography color="text.secondary">{t('goalsPage.tagline')}</Typography>
        </Box>
        {!loading && !loadError && goals.length > 0 && (
          <Button variant="contained" startIcon={<IconPlus size={18} />} onClick={() => setGoalDialog({ open: true, goal: null, castle: false })}>
            {t('goalsPage.new')}
          </Button>
        )}
      </Stack>

      {body}

      <GoalDialog
        open={goalDialog.open}
        goal={goalDialog.goal}
        canBuildCastle={!hasCastle}
        startAsCastle={goalDialog.castle}
        suggestedTarget={goalDialog.target}
        onClose={() => setGoalDialog({ open: false, goal: null, castle: false })}
        onSubmit={handleGoalSubmit}
      />
      <WithdrawDialog
        open={Boolean(withdrawGoal)}
        goal={withdrawGoal}
        onClose={() => setWithdrawGoal(null)}
        onSubmit={handleWithdraw}
      />
      <MoveDialog open={Boolean(moveGoal)} goal={moveGoal} onClose={() => setMoveGoal(null)} onSubmit={handleMoveSubmit} />
      <AutoMoveDialog
        open={Boolean(autoGoal)}
        goal={autoGoal}
        onClose={() => setAutoGoal(null)}
        onChanged={handleAutoMoveChanged}
      />
      <MovesHistoryDialog
        open={Boolean(historyGoal)}
        goal={historyGoal}
        onClose={() => setHistoryGoal(null)}
        onChanged={() => load({ quiet: true })}
      />

      <Dialog open={Boolean(deleteTarget)} onClose={deleting ? undefined : () => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{t('goalsPage.deleteTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {t('goalsPage.deleteBody', { name: deleteTarget?.name ?? '' })}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting} color="inherit">
            {t('common.cancel')}
          </Button>
          <Button onClick={handleDelete} disabled={deleting} variant="contained" color="error">
            {t('goalsPage.deleteConfirm')}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={toast.severity} variant="filled" onClose={() => setToast((t) => ({ ...t, open: false }))}>
          {toast.message}
        </Alert>
      </Snackbar>
    </PageContainer>
  );
};

export default GoalsPage;
