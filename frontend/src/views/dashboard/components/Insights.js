import React from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { Box, Button, Grid, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { IconAlertTriangle, IconBulb, IconCircleCheck } from '@tabler/icons';
import DashboardCard from 'src/components/shared/DashboardCard';
import { SectionLoading, SectionMessage } from './SectionState';
import { t } from 'src/i18n';

// `gold.text` for warnings: plain gold is too light for an icon on a light card.
const TONES = {
  good: { Icon: IconCircleCheck, color: 'success.dark', bg: (t) => alpha(t.palette.success.main, 0.1), labelKey: 'insights.good' },
  warning: { Icon: IconAlertTriangle, color: 'gold.text', bg: (t) => alpha(t.palette.secondary.main, 0.14), labelKey: 'insights.warning' },
  info: { Icon: IconBulb, color: 'primary.main', bg: (t) => alpha(t.palette.primary.main, 0.08), labelKey: 'insights.info' },
};

const Tip = ({ insight }) => {
  const tone = TONES[insight.tone] ?? TONES.info;
  return (
    <Box component="li" sx={{ listStyle: 'none', height: '100%', p: 2.5, borderRadius: 3, bgcolor: tone.bg }}>
      <Stack spacing={1} height="100%">
        <Stack direction="row" spacing={1} alignItems="flex-start">
          <Box color={tone.color} display="flex" mt="2px" flexShrink={0}>
            <tone.Icon size={20} aria-label={t(tone.labelKey)} role="img" />
          </Box>
          <Typography variant="subtitle1" component="h3" fontWeight={600} lineHeight={1.35}>
            {insight.title}
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {insight.body}
        </Typography>
        {insight.action && (
          <Box mt="auto" pt={0.5}>
            <Button component={Link} to={insight.action.to} size="small" sx={{ px: 0, minWidth: 0 }}>
              {insight.action.label}
            </Button>
          </Box>
        )}
      </Stack>
    </Box>
  );
};

Tip.propTypes = {
  insight: PropTypes.shape({
    id: PropTypes.string.isRequired,
    tone: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    body: PropTypes.string.isRequired,
    action: PropTypes.shape({ label: PropTypes.string, to: PropTypes.string }),
  }).isRequired,
};

/** Plain-language tips from the insights endpoint (bills and goals). */
const Insights = ({ insights, loading, error }) => {
  let body;
  if (loading) body = <SectionLoading rows={2} />;
  else if (error) body = <SectionMessage>{error}</SectionMessage>;
  else if (!insights || insights.length === 0) {
    body = (
      <SectionMessage
        action={
          <Button component={Link} to="/bills" variant="outlined" size="small">
            {t('insights.addBills')}
          </Button>
        }
      >
        {t('insights.empty')}
      </SectionMessage>
    );
  } else {
    body = (
      <Grid container spacing={2} component="ul" sx={{ pl: 0, mb: 0 }}>
        {insights.map((insight) => (
          <Grid item xs={12} sm={6} lg={12 / Math.min(insights.length, 4)} key={insight.id} sx={{ listStyle: 'none' }}>
            <Tip insight={insight} />
          </Grid>
        ))}
      </Grid>
    );
  }

  return (
    <DashboardCard title={t('insights.title')} subtitle={t('insights.subtitle')}>
      {body}
    </DashboardCard>
  );
};

Insights.propTypes = {
  insights: PropTypes.array,
  loading: PropTypes.bool,
  error: PropTypes.string,
};

export default Insights;
