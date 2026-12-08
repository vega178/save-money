import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { IconPlayerPause, IconPlayerPlay, IconTrash } from '@tabler/icons';
import { deleteAutoMove, saveAutoMove, setAutoMovePaused } from 'src/services/goalsService';
import { autoMoveText, errorMessage, weekdayName } from '../utils/goalFormat';
import useLastDefined from '../utils/useLastDefined';
import { t, tx } from 'src/i18n';

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
// Monday first, as a Colombian calendar reads.
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

const fromRule = (rule) =>
  rule
    ? {
        amount: String(rule.amount),
        frequency: rule.frequency,
        weekday: rule.weekday ?? 5,
        firstDay: rule.daysOfMonth?.[0] ?? 15,
        secondDay: rule.daysOfMonth?.[1] ?? '',
      }
    : { amount: '', frequency: 'monthly', weekday: 5, firstDay: 15, secondDay: 30 };

/**
 * Create, edit, pause or remove a goal's auto-move rule.
 * `onChanged(rule | null)` reports the saved state back to the page.
 */
const AutoMoveDialog = ({ open, goal: selectedGoal, onClose, onChanged }) => {
  const goal = useLastDefined(selectedGoal);
  const rule = goal?.autoMove ?? null;

  const [form, setForm] = useState(fromRule(null));
  const [amountError, setAmountError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [busy, setBusy] = useState(null); // 'save' | 'pause' | 'delete'

  useEffect(() => {
    if (!open) return;
    setForm(fromRule(rule));
    setAmountError('');
    setSubmitError('');
    setBusy(null);
  }, [open, rule]);

  if (!goal) return null;

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const run = async (kind, fn) => {
    setBusy(kind);
    setSubmitError('');
    try {
      await fn();
    } catch (err) {
      setSubmitError(errorMessage(err, t('autoDialog.errSave')));
      setBusy(null);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!form.amount || !Number.isFinite(amount) || amount <= 0) {
      setAmountError(t('goalDialog.errAmount'));
      return;
    }
    setAmountError('');
    const days = [Number(form.firstDay), form.secondDay === '' ? null : Number(form.secondDay)].filter(
      (d, i, all) => d !== null && all.indexOf(d) === i,
    );
    const payload =
      form.frequency === 'weekly'
        ? { amount, frequency: 'weekly', weekday: Number(form.weekday) }
        : { amount, frequency: 'monthly', daysOfMonth: days };
    run('save', async () => onChanged(await saveAutoMove(goal.id, payload)));
  };

  const handlePause = () => run('pause', async () => onChanged(await setAutoMovePaused(goal.id, !rule.paused)));

  const handleDelete = () =>
    run('delete', async () => {
      await deleteAutoMove(goal.id);
      onChanged(null);
    });

  const canResume = goal.status === 'active';

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSave} noValidate>
        <DialogTitle>{t('autoDialog.title')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} mt={0.5}>
            <Typography variant="body2" color="text.secondary">
              {tx('autoDialog.intro', { name: <strong>{goal.name}</strong> })}
            </Typography>

            {rule && (
              <Alert severity={rule.paused ? 'warning' : 'info'} icon={false}>
                {autoMoveText(rule, goal.currency)}
              </Alert>
            )}
            {submitError && <Alert severity="error">{submitError}</Alert>}

            <TextField
              label={t('autoDialog.amount', { currency: goal.currency })}
              type="number"
              value={form.amount}
              onChange={set('amount')}
              error={Boolean(amountError)}
              helperText={amountError}
              inputProps={{ min: 0, step: 'any', inputMode: 'decimal' }}
              autoFocus={!rule}
              fullWidth
            />

            <Box>
              <Typography variant="subtitle2" mb={1} id="auto-move-frequency">
                {t('autoDialog.when')}
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                color="primary"
                value={form.frequency}
                onChange={(_, v) => v && setForm((f) => ({ ...f, frequency: v }))}
                aria-labelledby="auto-move-frequency"
              >
                <ToggleButton value="monthly">{t('autoDialog.paydays')}</ToggleButton>
                <ToggleButton value="weekly">{t('autoDialog.weekly')}</ToggleButton>
              </ToggleButtonGroup>
            </Box>

            {form.frequency === 'weekly' ? (
              <TextField select label={t('autoDialog.every')} value={form.weekday} onChange={set('weekday')} fullWidth>
                {WEEKDAY_ORDER.map((d) => (
                  <MenuItem key={d} value={d}>
                    {weekdayName(d).charAt(0).toUpperCase() + weekdayName(d).slice(1)}
                  </MenuItem>
                ))}
              </TextField>
            ) : (
              <Stack direction="row" spacing={2}>
                <TextField select label={t('autoDialog.payday')} value={form.firstDay} onChange={set('firstDay')} fullWidth>
                  {DAYS.map((d) => (
                    <MenuItem key={d} value={d}>
                      {d}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  label={t('autoDialog.secondPayday')}
                  value={form.secondDay}
                  onChange={set('secondDay')}
                  fullWidth
                  helperText={t('autoDialog.lastDayHint')}
                >
                  <MenuItem value="">{t('autoDialog.none')}</MenuItem>
                  {DAYS.map((d) => (
                    <MenuItem key={d} value={d}>
                      {d}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap', gap: 1 }}>
          {rule && (
            <Stack direction="row" spacing={1} mr="auto">
              <Button
                color="inherit"
                onClick={handlePause}
                disabled={Boolean(busy) || (rule.paused && !canResume)}
                startIcon={rule.paused ? <IconPlayerPlay size={16} /> : <IconPlayerPause size={16} />}
              >
                {rule.paused ? t('autoDialog.resume') : t('autoDialog.pause')}
              </Button>
              <Button color="error" onClick={handleDelete} disabled={Boolean(busy)} startIcon={<IconTrash size={16} />}>
                {t('autoDialog.remove')}
              </Button>
            </Stack>
          )}
          <Button onClick={onClose} disabled={Boolean(busy)} color="inherit">
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={Boolean(busy) || !canResume}
            startIcon={busy === 'save' ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {rule ? t('common.save') : t('autoDialog.turnOn')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

AutoMoveDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  goal: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onChanged: PropTypes.func.isRequired,
};

export default AutoMoveDialog;
