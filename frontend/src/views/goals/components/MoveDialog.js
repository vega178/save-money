import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { amountToNextRank, errorMessage, formatMoney, todayIso } from '../utils/goalFormat';
import useLastDefined from '../utils/useLastDefined';
import { t, tx } from 'src/i18n';

/** Record money saved toward a goal. `onSubmit` returns a promise. */
const MoveDialog = ({ open, goal: selectedGoal, initialAmount, onClose, onSubmit }) => {
  const goal = useLastDefined(selectedGoal);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayIso());
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAmount(initialAmount ? String(initialAmount) : '');
    setDate(todayIso());
    setError('');
    setSubmitError('');
    setSaving(false);
  }, [open, initialAmount]);

  if (!goal) return null;

  const nextRank = amountToNextRank(goal);
  const remaining = goal.progress.remaining;
  const suggestions = [
    nextRank > 0 && { label: t('moveDialog.nextRank', { amount: formatMoney(nextRank, goal.currency) }), value: nextRank },
    remaining > 0 && remaining !== nextRank && { label: t('moveDialog.finish', { amount: formatMoney(remaining, goal.currency) }), value: remaining },
  ].filter(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const value = Number(amount);
    if (!amount || !Number.isFinite(value) || value <= 0) {
      setError(t('goalDialog.errAmount'));
      return;
    }
    if (date > todayIso()) {
      setError('');
      setSubmitError(t('moveDialog.errFuture'));
      return;
    }
    setError('');
    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit({ amount: value, date });
    } catch (err) {
      setSubmitError(errorMessage(err, t('moveDialog.errSave')));
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>{t('moveDialog.title')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} mt={0.5}>
            <Typography variant="body2" color="text.secondary">
              {tx('moveDialog.intro', { name: <strong>{goal.name}</strong> })}
            </Typography>
            {submitError && <Alert severity="error">{submitError}</Alert>}
            <TextField
              label={t('moveDialog.amount', { currency: goal.currency })}
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              error={Boolean(error)}
              helperText={error}
              inputProps={{ min: 0, step: 'any', inputMode: 'decimal' }}
              autoFocus
              fullWidth
            />
            {suggestions.length > 0 && (
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {suggestions.map((s) => (
                  <Chip key={s.label} label={s.label} variant="outlined" onClick={() => setAmount(String(s.value))} />
                ))}
              </Stack>
            )}
            <TextField
              label={t('moveDialog.date')}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: todayIso() }}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={saving} color="inherit">
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {t('moveDialog.submit')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

MoveDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  goal: PropTypes.object,
  initialAmount: PropTypes.number,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
};

export default MoveDialog;
