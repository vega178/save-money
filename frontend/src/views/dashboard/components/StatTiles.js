import React from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, Grid, Skeleton, Stack, Typography } from '@mui/material';
import { IconArrowDownRight, IconArrowUpRight, IconChess, IconCoin, IconFlame, IconReceipt } from '@tabler/icons';
import { formatMoney } from 'src/views/goals/utils/goalFormat';
import { t } from 'src/i18n';

const Tile = ({ icon: Icon, label, value, detail, detailColor = 'text.secondary', loading }) => (
  <Card elevation={0} sx={{ height: '100%' }}>
    <CardContent sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1} mb={1}>
        <Icon size={18} aria-hidden="true" />
        <Typography variant="caption" color="text.secondary" textTransform="uppercase" letterSpacing="0.06em">
          {label}
        </Typography>
      </Stack>
      {loading ? (
        <>
          <Skeleton width="60%" height={40} />
          <Skeleton width="40%" />
        </>
      ) : (
        <>
          <Typography variant="h3" component="p">
            {value}
          </Typography>
          <Typography variant="body2" color={detailColor} mt={0.5} display="flex" alignItems="center" gap={0.5}>
            {detail}
          </Typography>
        </>
      )}
    </CardContent>
  </Card>
);

Tile.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.node,
  detail: PropTypes.node,
  detailColor: PropTypes.string,
  loading: PropTypes.bool,
};

/** Four headline numbers: total saved, goal counts, weekly tempo and this month's bills. */
const StatTiles = ({ summary, analytics, loading }) => {
  const primary = summary?.totals?.[0];
  const currency = summary?.currency ?? 'COP';

  const savedValue = summary ? formatMoney(primary?.saved ?? 0, currency) : '—';
  const savedDetail = summary
    ? t('tiles.thisMonth', { amount: formatMoney(primary?.savedThisMonth ?? 0, currency) }) +
      (summary.mixedCurrencies ? ` · ${t('tiles.currencyOnly', { currency })}` : '')
    : t('tiles.goalsUnavailable');

  const goalsValue = summary ? String(summary.activeCount + summary.promotedCount) : '—';
  const goalsDetail = summary
    ? t('tiles.goalsDetail', { active: summary.activeCount, promoted: summary.promotedCount })
    : t('tiles.goalsUnavailable');

  const tempo = summary?.tempo;
  let tempoValue = '—';
  let tempoDetail = t('tiles.goalsUnavailable');
  if (tempo) {
    tempoValue = t('tiles.weeks', { count: tempo.weeks });
    if (tempo.thisWeekDone) tempoDetail = t('tiles.tempoDone');
    else if (tempo.weeks > 0) tempoDetail = t('tiles.tempoKeep');
    else tempoDetail = t('tiles.tempoStart');
  }

  let billsDetail = t('tiles.billsUnavailable');
  let billsColor = 'text.secondary';
  if (analytics) {
    const pct = analytics.monthOverMonthPct;
    if (analytics.previousMonthTotal > 0 && pct !== 0) {
      const Arrow = pct > 0 ? IconArrowUpRight : IconArrowDownRight;
      // Spending going down is good news for a saver.
      billsColor = pct > 0 ? 'error.main' : 'success.main';
      billsDetail = (
        <>
          <Arrow size={16} aria-hidden="true" />
          {t(pct > 0 ? 'tiles.more' : 'tiles.less', { pct: Math.abs(pct) })}
        </>
      );
    } else {
      billsDetail = analytics.previousMonthTotal > 0 ? t('tiles.same') : t('tiles.noCompare');
    }
  }

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} sm={6} lg={3}>
        <Tile icon={IconCoin} label={t('tiles.totalSaved')} value={savedValue} detail={savedDetail} loading={loading} />
      </Grid>
      <Grid item xs={12} sm={6} lg={3}>
        <Tile icon={IconChess} label={t('tiles.goals')} value={goalsValue} detail={goalsDetail} loading={loading} />
      </Grid>
      <Grid item xs={12} sm={6} lg={3}>
        <Tile
          icon={IconFlame}
          label={t('tiles.tempo')}
          value={tempoValue}
          detail={tempoDetail}
          detailColor={tempo && !tempo.thisWeekDone && tempo.weeks > 0 ? 'gold.text' : 'text.secondary'}
          loading={loading}
        />
      </Grid>
      <Grid item xs={12} sm={6} lg={3}>
        <Tile
          icon={IconReceipt}
          label={t('tiles.bills')}
          value={analytics ? formatMoney(analytics.currentMonthTotal, 'COP') : '—'}
          detail={billsDetail}
          detailColor={billsColor}
          loading={loading}
        />
      </Grid>
    </Grid>
  );
};

StatTiles.propTypes = {
  summary: PropTypes.object,
  analytics: PropTypes.object,
  loading: PropTypes.bool,
};

export default StatTiles;
