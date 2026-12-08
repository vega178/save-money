import React from 'react';
import PropTypes from 'prop-types';
import { Box, Stack, Typography } from '@mui/material';
import { BOARD_RANKS } from 'src/views/goals/utils/goalFormat';
import { t } from 'src/i18n';

/**
 * Eight board squares from pawn (rank 1) to queen (rank 8).
 * Reached ranks fill in board green; a promoted goal turns every square gold.
 */
const RankBar = ({ rank, promoted = false, size = 'medium', showLabels = true }) => {
  const height = size === 'small' ? 8 : 14;
  const clamped = Math.max(0, Math.min(BOARD_RANKS, rank));

  return (
    <Box>
      <Box
        role="progressbar"
        aria-label={t('rank.aria', { rank: clamped, total: BOARD_RANKS })}
        aria-valuemin={0}
        aria-valuemax={BOARD_RANKS}
        aria-valuenow={clamped}
        sx={{ display: 'grid', gridTemplateColumns: `repeat(${BOARD_RANKS}, 1fr)`, gap: '4px' }}
      >
        {Array.from({ length: BOARD_RANKS }, (_, i) => {
          const filled = promoted || i < clamped;
          const current = !promoted && i === clamped - 1;
          return (
            <Box
              key={i}
              sx={{
                height,
                borderRadius: '4px',
                bgcolor: promoted ? 'secondary.main' : filled ? 'primary.main' : 'grey.200',
                position: 'relative',
                transition: 'background-color 240ms ease',
                // The coin marks the square the pawn stands on.
                '&::after': current
                  ? {
                      content: '""',
                      position: 'absolute',
                      top: '50%',
                      right: 3,
                      width: height - 6,
                      height: height - 6,
                      transform: 'translateY(-50%)',
                      borderRadius: '50%',
                      bgcolor: 'secondary.main',
                    }
                  : undefined,
              }}
            />
          );
        })}
      </Box>
      {showLabels && (
        <Stack direction="row" justifyContent="space-between" mt={0.75}>
          <Typography variant="caption" color="text.secondary">
            {t('rank.pawn')}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {t('rank.queen')}
          </Typography>
        </Stack>
      )}
    </Box>
  );
};

RankBar.propTypes = {
  rank: PropTypes.number.isRequired,
  promoted: PropTypes.bool,
  size: PropTypes.oneOf(['small', 'medium']),
  showLabels: PropTypes.bool,
};

export default RankBar;
