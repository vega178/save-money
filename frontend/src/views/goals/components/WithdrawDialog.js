import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { IconBuildingCastle } from '@tabler/icons';
import { BOARD_RANKS, errorMessage, formatMoney } from '../utils/goalFormat';
import useLastDefined from '../utils/useLastDefined';
import { t, tx } from 'src/i18n';

const rankFor = (saved, target) =>
  target > 0 ? Math.max(0, Math.min(BOARD_RANKS, Math.floor((saved / target) * BOARD_RANKS))) : 0;
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Take money out of a goal. For the Castle (emergency fund) this is two steps:
 * amount and reason, then the Castle's name typed again before anything is saved.
 * `onSubmit({ amount, reason, confirmName })` returns a promise.
 */
const WithdrawDialog = ({ open, goal: selectedGoal, onClose, onSubmit }) => {
  const goal = useLastDefined(selectedGoal);
  const [step, setStep] = useState('amount'); // 'amount' | 'confirm'
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [confirmName, setConfirmName] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const confirmRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setStep('amount');
    setAmount('');
    setReason('');
    setConfirmName('');
    setErrors({});
    setSubmitError('');
    setSaving(false);
  }, [open]);

  // Move focus to the confirmation field when that step appears (autoFocus only works on mount).
  useEffect(() => {
    if (step === 'confirm') confirmRef.current?.focus();
  }, [step]);

  if (!goal) return null;

  const castle = goal.kind === 'castle';
  const { saved, rank } = goal.progress;
  const value = Number(amount);
  const valid = amount !== '' && Number.isFinite(value) && value > 0 && Math.round(value * 100) <= Math.round(saved * 100);
  const after = valid ? saved - value : saved;
  const rankAfter = rankFor(after, goal.targetAmount);

  const validate = () => {
    const next = {};
    if (!amount || !Number.isFinite(value) || value <= 0) next.amount = t('goalDialog.errAmount');
    else if (!valid) next.amount = t('withdraw.errHolds', { amount: formatMoney(saved, goal.currency) });
    if (castle && !reason.trim()) next.reason = t('withdraw.errReason');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit({ amount: value, reason: reason.trim(), confirmName: castle ? confirmName : undefined });
    } catch (err) {
      setSubmitError(errorMessage(err, t('withdraw.errSave')));
      setSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (step === 'amount') {
      if (!validate()) return;
      if (castle) setStep('confirm');
      else submit();
    } else if (sameName(confirmName, goal.name)) {
      submit();
    }
  };

  const rankLine =
    valid && rankAfter < rank
      ? t('withdraw.drops', { name: goal.name, from: rank, to: rankAfter })
      : valid
      ? t('withdraw.stays', { name: goal.name, rank: rankAfter })
      : '';

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle display="flex" alignItems="center" gap={1}>
          {castle && <IconBuildingCastle size={22} aria-hidden="true" />}
          {castle ? t('withdraw.titleCastle') : t('withdraw.title')}
        </DialogTitle>
        <DialogContent>
          {step === 'amount' ? (
            <Stack spacing={2.5} mt={0.5}>
              <Typography variant="body2" color="text.secondary">
                {tx('withdraw.intro', { name: <strong>{goal.name}</strong>, amount: formatMoney(saved, goal.currency) })}
              </Typography>
              {submitError && <Alert severity="error">{submitError}</Alert>}
              <TextField
                id="withdraw-amount"
                label={t('withdraw.amount', { currency: goal.currency })}
                type="number"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setErrors((er) => ({ ...er, amount: undefined }));
                }}
                error={Boolean(errors.amount)}
                helperText={errors.amount || rankLine || ' '}
                inputProps={{ min: 0, step: 'any', inputMode: 'decimal' }}
                autoFocus
                fullWidth
              />
              <TextField
                id="withdraw-reason"
                label={castle ? t('withdraw.reasonRequired') : t('withdraw.reasonOptional')}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setErrors((er) => ({ ...er, reason: undefined }));
                }}
                error={Boolean(errors.reason)}
                helperText={errors.reason}
                inputProps={{ maxLength: 200 }}
                fullWidth
              />
            </Stack>
          ) : (
            <Stack spacing={2.5} mt={0.5}>
              <Alert severity="warning" icon={false}>
                {tx('withdraw.confirmSummary', {
                  amount: <strong>{formatMoney(value, goal.currency)}</strong>,
                  reason: reason.trim(),
                  after: formatMoney(after, goal.currency),
                  rankLine,
                })}
              </Alert>
              {submitError && <Alert severity="error">{submitError}</Alert>}
              <TextField
                id="withdraw-confirm"
                label={t('withdraw.confirmLabel', { name: goal.name })}
                value={confirmName}
                onChange={(e) => setConfirmName(e.target.value)}
                inputRef={confirmRef}
                fullWidth
                autoComplete="off"
                inputProps={{ 'aria-describedby': 'castle-confirm-help' }}
              />
              <Typography id="castle-confirm-help" variant="caption" color="text.secondary" mt={-1.5}>
                {t('withdraw.confirmHelp')}
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          {step === 'confirm' ? (
            <Button onClick={() => setStep('amount')} disabled={saving} color="inherit" sx={{ mr: 'auto' }}>
              {t('common.back')}
            </Button>
          ) : null}
          <Button onClick={onClose} disabled={saving} color="inherit">
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="contained"
            color={step === 'confirm' ? 'error' : 'primary'}
            disabled={saving || (step === 'confirm' && !sameName(confirmName, goal.name))}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {step === 'amount' && castle ? t('withdraw.continue') : t('withdraw.title')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

WithdrawDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  goal: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
};

export default WithdrawDialog;
