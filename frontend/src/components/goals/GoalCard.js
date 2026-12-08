import React, { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import {
  IconArchive,
  IconArrowBackUp,
  IconBuildingCastle,
  IconCashBanknoteOff,
  IconCrown,
  IconDotsVertical,
  IconHistory,
  IconPencil,
  IconPlus,
  IconRepeat,
  IconTrash,
} from '@tabler/icons';
import RankBar from './RankBar';
import {
  BOARD_RANKS,
  amountToNextRank,
  autoMoveText,
  formatDate,
  formatMoney,
  paceText,
} from 'src/views/goals/utils/goalFormat';
import { t } from 'src/i18n';

const StatusChip = ({ status, castle }) => {
  if (castle && status !== 'archived') {
    return (
      <Chip
        size="small"
        icon={<IconBuildingCastle size={14} />}
        label={status === 'promoted' ? t('goalCard.castleFull') : t('goalCard.castle')}
        sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, '& .MuiChip-icon': { color: 'inherit' } }}
      />
    );
  }
  if (status === 'promoted') {
    return (
      <Chip
        size="small"
        icon={<IconCrown size={14} />}
        label={t('goalCard.promoted')}
        sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', fontWeight: 600, '& .MuiChip-icon': { color: 'inherit' } }}
      />
    );
  }
  if (status === 'archived') {
    return <Chip size="small" label={t('goalCard.archived')} variant="outlined" />;
  }
  return null;
};

StatusChip.propTypes = { status: PropTypes.string, castle: PropTypes.bool };

const GoalCard = ({ goal, onAddMove, onEdit, onHistory, onToggleArchive, onDelete, onAutoMove, onWithdraw }) => {
  const [menuAnchor, setMenuAnchor] = useState(null);
  const { progress, currency, status } = goal;
  const archived = status === 'archived';
  const promoted = status === 'promoted' || progress.rank >= BOARD_RANKS;
  const nextRank = amountToNextRank(goal);
  const castle = goal.kind === 'castle';
  // Money leaves the Castle only through a confirmed withdrawal.
  const deleteLocked = castle && progress.saved > 0;

  const closeMenu = () => setMenuAnchor(null);
  const runAndClose = (fn) => () => {
    closeMenu();
    fn(goal);
  };

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', opacity: archived ? 0.75 : 1 }} elevation={0}>
      <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2, flexGrow: 1 }}>
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1}>
          <Box minWidth={0}>
            <Typography variant="h5" component="h3" sx={{ overflowWrap: 'anywhere' }}>
              {goal.name}
            </Typography>
            {goal.targetDate && (
              <Typography variant="caption" color="text.secondary">
                {t('goalCard.target', { date: formatDate(goal.targetDate) })}
              </Typography>
            )}
          </Box>
          <Stack direction="row" alignItems="center" spacing={0.5} flexShrink={0}>
            <StatusChip status={status} castle={castle} />
            <IconButton
              size="small"
              aria-label={t('goalCard.moreActions', { name: goal.name })}
              aria-haspopup="true"
              onClick={(e) => setMenuAnchor(e.currentTarget)}
            >
              <IconDotsVertical size={18} />
            </IconButton>
          </Stack>
        </Stack>

        <Box>
          <Typography variant="h3" component="p" sx={{ lineHeight: 1.1 }}>
            {formatMoney(progress.saved, currency)}
          </Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            {t('goalCard.of', { target: formatMoney(goal.targetAmount, currency), percent: progress.percent })}
          </Typography>
        </Box>

        <RankBar rank={progress.rank} promoted={promoted} />

        <Box>
          <Typography variant="subtitle2" fontWeight={600}>
            {promoted
              ? castle
                ? t('goalCard.castleFullLine')
                : t('goalCard.lastRank')
              : t('goalCard.rankLine', { rank: progress.rank, total: BOARD_RANKS, amount: formatMoney(nextRank, currency) })}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {paceText(goal)}
          </Typography>
          {goal.autoMove && (
            <Typography
              variant="body2"
              color={goal.autoMove.paused ? 'text.secondary' : 'primary.main'}
              mt={0.75}
              display="flex"
              alignItems="center"
              gap={0.75}
            >
              <IconRepeat size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
              {autoMoveText(goal.autoMove, currency)}
            </Typography>
          )}
        </Box>

        <Stack direction="row" spacing={1} mt="auto" pt={1}>
          {!archived && (
            <Button variant="contained" startIcon={<IconPlus size={18} />} onClick={() => onAddMove(goal)}>
              {t('goalCard.addMove')}
            </Button>
          )}
          <Button variant="text" startIcon={<IconHistory size={18} />} onClick={() => onHistory(goal)}>
            {t('goalCard.moves', { count: progress.moveCount })}
          </Button>
        </Stack>
      </CardContent>

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={closeMenu}>
        <MenuItem onClick={runAndClose(onEdit)}>
          <ListItemIcon>
            <IconPencil size={18} />
          </ListItemIcon>
          <ListItemText>{t('goalCard.edit')}</ListItemText>
        </MenuItem>
        {!archived && onAutoMove && (
          <MenuItem onClick={runAndClose(onAutoMove)}>
            <ListItemIcon>
              <IconRepeat size={18} />
            </ListItemIcon>
            <ListItemText>{goal.autoMove ? t('goalCard.autoSettings') : t('goalCard.autoSetup')}</ListItemText>
          </MenuItem>
        )}
        {onWithdraw && progress.saved > 0 && (
          <MenuItem onClick={runAndClose(onWithdraw)}>
            <ListItemIcon>
              <IconCashBanknoteOff size={18} />
            </ListItemIcon>
            <ListItemText>{t('goalCard.withdraw')}</ListItemText>
          </MenuItem>
        )}
        <MenuItem onClick={runAndClose(onToggleArchive)}>
          <ListItemIcon>{archived ? <IconArrowBackUp size={18} /> : <IconArchive size={18} />}</ListItemIcon>
          <ListItemText>{archived ? t('goalCard.restore') : t('goalCard.archive')}</ListItemText>
        </MenuItem>
        <MenuItem onClick={runAndClose(onDelete)} sx={{ color: 'error.main' }} disabled={deleteLocked}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <IconTrash size={18} />
          </ListItemIcon>
          <ListItemText
            primary={castle ? t('goalCard.deleteCastle') : t('goalCard.delete')}
            secondary={deleteLocked ? t('goalCard.withdrawFirst') : null}
          />
        </MenuItem>
      </Menu>
    </Card>
  );
};

GoalCard.propTypes = {
  goal: PropTypes.shape({
    id: PropTypes.number.isRequired,
    name: PropTypes.string.isRequired,
    targetAmount: PropTypes.number.isRequired,
    currency: PropTypes.string.isRequired,
    targetDate: PropTypes.string,
    autoMove: PropTypes.object,
    kind: PropTypes.oneOf(['standard', 'castle']),
    status: PropTypes.oneOf(['active', 'promoted', 'archived']).isRequired,
    progress: PropTypes.shape({
      saved: PropTypes.number.isRequired,
      percent: PropTypes.number.isRequired,
      rank: PropTypes.number.isRequired,
      moveCount: PropTypes.number.isRequired,
      weeksToTarget: PropTypes.number,
    }).isRequired,
  }).isRequired,
  onAddMove: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onHistory: PropTypes.func.isRequired,
  onToggleArchive: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onAutoMove: PropTypes.func,
  onWithdraw: PropTypes.func,
};

export default GoalCard;
