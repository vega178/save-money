import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { IconBuildingCastle } from '@tabler/icons';
import { CURRENCIES, errorMessage } from '../utils/goalFormat';
import { t } from 'src/i18n';

const EMPTY = { name: '', targetAmount: '', currency: 'COP', targetDate: '', castle: false };

/**
 * Create or edit a goal. `goal` null means create. `onSubmit` returns a promise.
 * `canBuildCastle` offers the Castle option on create; `startAsCastle` pre-selects it.
 */
const GoalDialog = ({ open, goal, onClose, onSubmit, canBuildCastle = false, startAsCastle = false, suggestedTarget }) => {
  const editing = Boolean(goal);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (!open) return;
    setForm(
      goal
        ? {
            name: goal.name,
            targetAmount: String(goal.targetAmount),
            currency: goal.currency,
            targetDate: goal.targetDate ? goal.targetDate.slice(0, 10) : '',
            castle: goal.kind === 'castle',
          }
        : {
            ...EMPTY,
            castle: canBuildCastle && startAsCastle,
            name: canBuildCastle && startAsCastle ? t('goalDialog.castleDefaultName') : '',
            targetAmount: suggestedTarget ? String(suggestedTarget) : '',
          },
    );
    setErrors({});
    setSubmitError('');
    setSaving(false);
  }, [open, goal, canBuildCastle, startAsCastle, suggestedTarget]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = t('goalDialog.errName');
    else if (form.name.trim().length > 120) next.name = t('goalDialog.errNameLong');
    const amount = Number(form.targetAmount);
    if (!form.targetAmount || !Number.isFinite(amount) || amount <= 0) next.targetAmount = t('goalDialog.errAmount');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit({
        name: form.name.trim(),
        targetAmount: Number(form.targetAmount),
        currency: form.currency,
        targetDate: form.targetDate || (editing ? null : undefined),
        ...(editing ? {} : { kind: form.castle ? 'castle' : 'standard' }),
      });
    } catch (err) {
      setSubmitError(errorMessage(err, t('goalDialog.errSave')));
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>{editing
            ? t(form.castle ? 'goalDialog.editCastle' : 'goalDialog.edit')
            : t(form.castle ? 'goalDialog.buildCastle' : 'goalDialog.new')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} mt={1}>
            {submitError && <Alert severity="error">{submitError}</Alert>}
            <TextField
              label={t('goalDialog.name')}
              placeholder={t('goalDialog.namePlaceholder')}
              value={form.name}
              onChange={set('name')}
              error={Boolean(errors.name)}
              helperText={errors.name}
              autoFocus
              fullWidth
              inputProps={{ maxLength: 120 }}
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label={t('goalDialog.target')}
                type="number"
                value={form.targetAmount}
                onChange={set('targetAmount')}
                error={Boolean(errors.targetAmount)}
                helperText={errors.targetAmount || (!editing && suggestedTarget && form.castle ? t('goalDialog.castleHint') : '')}
                inputProps={{ min: 0, step: 'any', inputMode: 'decimal' }}
                fullWidth
              />
              <TextField
                select
                label={t('goalDialog.currency')}
                value={form.currency}
                onChange={set('currency')}
                sx={{ minWidth: 104 }}
              >
                {CURRENCIES.map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            <TextField
              label={t('goalDialog.date')}
              type="date"
              value={form.targetDate}
              onChange={set('targetDate')}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
            {!editing && canBuildCastle && (
              <FormControlLabel
                sx={{ alignItems: 'flex-start', mx: 0, gap: 1 }}
                control={
                  <Checkbox
                    checked={form.castle}
                    onChange={(e) => setForm((f) => ({ ...f, castle: e.target.checked }))}
                    sx={{ p: 0.25 }}
                  />
                }
                label={
                  <Box>
                    <Typography fontWeight={600} display="flex" alignItems="center" gap={0.75}>
                      <IconBuildingCastle size={18} aria-hidden="true" /> {t('goalDialog.makeCastle')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t('goalDialog.castleExplain')}
                    </Typography>
                  </Box>
                }
              />
            )}
            {editing && form.castle && (
              <Typography variant="body2" color="text.secondary" display="flex" alignItems="center" gap={0.75}>
                <IconBuildingCastle size={18} aria-hidden="true" /> {t('goalDialog.isCastle')}
              </Typography>
            )}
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
            {editing ? t('common.save') : t(form.castle ? 'goalDialog.submitCastle' : 'goalDialog.submitNew')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

GoalDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  goal: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  canBuildCastle: PropTypes.bool,
  startAsCastle: PropTypes.bool,
  suggestedTarget: PropTypes.number,
};

export default GoalDialog;
