import React from 'react';
import PropTypes from 'prop-types';
import { useTheme } from '@mui/material/styles';
import Chart from 'react-apexcharts';
import DashboardCard from 'src/components/shared/DashboardCard';
import { formatMoney, formatMoneyCompact } from 'src/views/goals/utils/goalFormat';
import { SectionLoading, SectionMessage } from './SectionState';
import { getLocale, t } from 'src/i18n';

/** Money moved into goals per month, last six months. */
// Month names come from year/month so they follow the interface language (the API label is English).
const monthShort = (m) =>
  new Date(m.year, m.month - 1, 1).toLocaleDateString(getLocale(), { month: 'short' }).replace('.', '');

const MonthlyMovesChart = ({ summary, loading, error }) => {
  const theme = useTheme();
  const currency = summary?.currency ?? 'COP';
  const data = summary?.monthlyMoves ?? [];
  const hasMoves = data.some((m) => m.total > 0);

  let body;
  if (loading) body = <SectionLoading rows={2} />;
  else if (error) body = <SectionMessage>{error}</SectionMessage>;
  else if (!hasMoves) body = <SectionMessage>{t('chart.empty')}</SectionMessage>;
  else {
    const options = {
      chart: { type: 'bar', fontFamily: theme.typography.fontFamily, foreColor: theme.palette.grey[500], toolbar: { show: false } },
      colors: [theme.palette.primary.main],
      plotOptions: { bar: { borderRadius: 6, columnWidth: '45%' } },
      dataLabels: { enabled: false },
      grid: { borderColor: theme.palette.divider, strokeDashArray: 3, xaxis: { lines: { show: false } } },
      xaxis: { categories: data.map((m) => `${monthShort(m)} ${String(m.year).slice(2)}`), axisBorder: { show: false }, axisTicks: { show: false } },
      yaxis: { labels: { formatter: (v) => formatMoneyCompact(v, currency) }, tickAmount: 4 },
      tooltip: { theme: theme.palette.mode, y: { formatter: (v) => formatMoney(v, currency) } },
      states: { hover: { filter: { type: 'darken', value: 0.85 } } },
    };
    body = (
      <Chart
        options={options}
        series={[{ name: t('chart.series'), data: data.map((m) => m.total) }]}
        type="bar"
        height={280}
        width="100%"
      />
    );
  }

  return (
    <DashboardCard
      title={t('chart.title')}
      subtitle={summary?.mixedCurrencies ? t('chart.currencyOnly', { currency }) : t('chart.subtitle')}
    >
      {body}
    </DashboardCard>
  );
};

MonthlyMovesChart.propTypes = {
  summary: PropTypes.object,
  loading: PropTypes.bool,
  error: PropTypes.string,
};

export default MonthlyMovesChart;
