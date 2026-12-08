import React from 'react';
import PropTypes from 'prop-types';
import { Box, Skeleton, Stack, Typography } from '@mui/material';

/** Loading skeleton or centred message for a dashboard card body. */
export const SectionLoading = ({ rows = 3 }) => (
  <Stack spacing={2} aria-busy="true">
    {Array.from({ length: rows }, (_, i) => (
      <Box key={i}>
        <Skeleton width="50%" />
        <Skeleton variant="rounded" height={10} sx={{ mt: 1 }} />
      </Box>
    ))}
  </Stack>
);

SectionLoading.propTypes = { rows: PropTypes.number };

export const SectionMessage = ({ children, action }) => (
  <Box textAlign="center" py={4}>
    <Typography color="text.secondary" mb={action ? 2 : 0}>
      {children}
    </Typography>
    {action}
  </Box>
);

SectionMessage.propTypes = { children: PropTypes.node, action: PropTypes.node };
