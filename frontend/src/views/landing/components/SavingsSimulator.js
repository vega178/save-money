import React, { useMemo, useState } from 'react';
import { Box, Card, CardContent, Chip, Grid, Slider, Stack, Typography } from '@mui/material';
import RankBar from 'src/components/goals/RankBar';
import { BOARD_RANKS, formatMoney } from 'src/views/goals/utils/goalFormat';
import { getLocale, t } from 'src/i18n';

const PRESETS = [
  { labelKey: 'sim.trip', target: 1200000, weekly: 100000 },
  { labelKey: 'sim.laptop', target: 4500000, weekly: 150000 },
  { labelKey: 'sim.emergency', target: 6000000, weekly: 200000 },
];

const money = (n) => formatMoney(n, 'COP');

const SliderField = ({ id, label, value, onChange, min, max, step }) => (
  <Box>
    <Stack direction="row" justifyContent="space-between" alignItems="baseline" mb={0.5}>
      <Typography id={id} variant="subtitle2" fontWeight={600}>
        {label}
      </Typography>
      <Typography variant="h5" component="p">
        {money(value)}
      </Typography>
    </Stack>
    <Slider
      value={value}
      onChange={(_, v) => onChange(v)}
      min={min}
      max={max}
      step={step}
      aria-labelledby={id}
      getAriaValueText={money}
      valueLabelDisplay="off"
    />
  </Box>
);

/** Try a goal before signing up: pick a target and a weekly move, then scrub through the weeks. */
const SavingsSimulator = () => {
  const [target, setTarget] = useState(4500000);
  const [weekly, setWeekly] = useState(150000);
  const [week, setWeek] = useState(10);

  const weeks = Math.ceil(target / weekly);
  const shownWeek = Math.min(week, weeks);
  const saved = Math.min(target, weekly * shownWeek);
  const rank = Math.min(BOARD_RANKS, Math.floor((saved / target) * BOARD_RANKS));
  const promoted = saved >= target;

  const finish = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + weeks * 7);
    return d.toLocaleDateString(getLocale(), { month: 'long', year: 'numeric' });
  }, [weeks]);

  const applyPreset = (p) => {
    setTarget(p.target);
    setWeekly(p.weekly);
    setWeek(Math.round(Math.ceil(p.target / p.weekly) / 2));
  };

  return (
    <Grid container spacing={3} alignItems="stretch">
      <Grid item xs={12} md={6}>
        <Card elevation={0} sx={{ height: '100%' }}>
          <CardContent sx={{ p: { xs: 3, md: 4 } }}>
            <Stack spacing={3}>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {PRESETS.map((p) => (
                  <Chip
                    key={p.labelKey}
                    label={t(p.labelKey)}
                    onClick={() => applyPreset(p)}
                    variant={target === p.target && weekly === p.weekly ? 'filled' : 'outlined'}
                    color={target === p.target && weekly === p.weekly ? 'primary' : 'default'}
                  />
                ))}
              </Stack>
              <SliderField id="sim-target" label={t('sim.goal')} value={target} onChange={setTarget} min={500000} max={20000000} step={100000} />
              <SliderField id="sim-weekly" label={t('sim.eachWeek')} value={weekly} onChange={setWeekly} min={10000} max={1000000} step={10000} />
              <Box>
                <Typography variant="body2" color="text.secondary">
                  {t('sim.reachIn')}
                </Typography>
                <Typography variant="h3" component="p" aria-live="polite">
                  {t('sim.weeks', { count: weeks })}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('sim.around', { date: finish })}
                </Typography>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={6}>
        <Card elevation={0} sx={{ height: '100%', bgcolor: 'board.main', color: 'board.contrastText' }}>
          <CardContent sx={{ p: { xs: 3, md: 4 }, height: '100%', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Box>
              <Typography id="sim-week" variant="subtitle2" sx={{ color: 'gold.main' }} fontWeight={600}>
                {t('sim.weekOf', { week: shownWeek, total: weeks })}
              </Typography>
              <Slider
                value={shownWeek}
                onChange={(_, v) => setWeek(v)}
                min={0}
                max={weeks}
                step={1}
                aria-labelledby="sim-week"
                getAriaValueText={(v) => t('sim.week', { week: v })}
                color="secondary"
              />
            </Box>
            <Box>
              <Typography variant="h2" component="p" sx={{ color: 'inherit' }}>
                {money(saved)}
              </Typography>
              <Typography sx={{ opacity: 0.85 }}>{t('sim.of', { amount: money(target) })}</Typography>
            </Box>
            {/* Rank labels need a light colour on the dark card. */}
            <Box
              sx={{
                bgcolor: 'rgba(247, 242, 230, 0.08)',
                borderRadius: 2,
                p: 1.5,
                '& .MuiTypography-root': { color: 'rgba(247, 242, 230, 0.85)' },
              }}
            >
              <RankBar rank={rank} promoted={promoted} />
            </Box>
            <Typography variant="h5" component="p" sx={{ color: 'inherit', mt: 'auto' }}>
              {promoted ? t('sim.promoted') : rank === 0 ? t('sim.ready') : t('rank.aria', { rank, total: BOARD_RANKS })}
            </Typography>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};

export default SavingsSimulator;
