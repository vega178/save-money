import React, { useCallback, useEffect, useState } from 'react';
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
  IconButton,
  List,
  ListItem,
  ListItemText,
  Typography,
} from '@mui/material';
import { IconTrash } from '@tabler/icons';
import { getMoves, deleteMove } from 'src/services/goalsService';
import { errorMessage, formatDate, formatMoney } from '../utils/goalFormat';
import useLastDefined from '../utils/useLastDefined';
import { t } from 'src/i18n';

const sourceLabel = (source) => (['manual', 'auto', 'roundup', 'withdrawal'].includes(source) ? t(`history.source.${source}`) : source);

/** Lists a goal's moves, newest first, and lets the user remove a wrong entry. */
const MovesHistoryDialog = ({ open, goal: selectedGoal, onClose, onChanged }) => {
  const goal = useLastDefined(selectedGoal);
  const [moves, setMoves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Only a failed load can be retried; a refused delete just explains why.
  const [canRetry, setCanRetry] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    if (!goal) return;
    setLoading(true);
    setError('');
    setCanRetry(false);
    try {
      setMoves(await getMoves(goal.id));
    } catch (err) {
      setError(errorMessage(err, t('history.errLoad')));
      setCanRetry(true);
    } finally {
      setLoading(false);
    }
  }, [goal]);

  useEffect(() => {
    if (!open) return;
    setMoves([]);
    load();
  }, [open, load]);

  const handleDelete = async (move) => {
    setDeletingId(move.id);
    setError('');
    setCanRetry(false);
    try {
      await deleteMove(goal.id, move.id);
      setMoves((list) => list.filter((m) => m.id !== move.id));
      onChanged();
    } catch (err) {
      setError(errorMessage(err, t('history.errRemove')));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('history.title', { name: goal?.name ?? '' })}</DialogTitle>
      <DialogContent dividers>
        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            action={canRetry ? <Button color="inherit" size="small" onClick={load}>{t('common.retry')}</Button> : null}
          >
            {error}
          </Alert>
        )}
        {loading ? (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress size={28} />
          </Box>
        ) : moves.length === 0 && !error ? (
          <Typography color="text.secondary" textAlign="center" py={4}>
            {t('history.empty')}
          </Typography>
        ) : (
          <List disablePadding>
            {moves.map((m) => (
              <ListItem
                key={m.id}
                divider
                secondaryAction={
                  <IconButton
                    edge="end"
                    aria-label={t(m.source === 'withdrawal' ? 'history.removeWithdrawal' : 'history.removeMove', {
                      amount: formatMoney(Math.abs(m.amount), goal.currency),
                      date: formatDate(m.date),
                    })}
                    onClick={() => handleDelete(m)}
                    disabled={deletingId !== null}
                  >
                    {deletingId === m.id ? <CircularProgress size={18} /> : <IconTrash size={18} />}
                  </IconButton>
                }
              >
                <ListItemText
                  primary={m.amount < 0 ? `− ${formatMoney(-m.amount, goal.currency)}` : formatMoney(m.amount, goal.currency)}
                  primaryTypographyProps={{ fontWeight: 600, color: m.amount < 0 ? 'error.dark' : 'text.primary' }}
                  secondary={`${formatDate(m.date)} · ${sourceLabel(m.source)}${m.note ? ` · ${m.note}` : ''}`}
                />
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
    </Dialog>
  );
};

MovesHistoryDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  goal: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onChanged: PropTypes.func.isRequired,
};

export default MovesHistoryDialog;
