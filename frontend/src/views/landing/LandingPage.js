import React from 'react';
import PropTypes from 'prop-types';
import { Link as RouterLink } from 'react-router-dom';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { IconCheck, IconChevronDown, IconLock } from '@tabler/icons';
import PageContainer from 'src/components/container/PageContainer';
import Logo from 'src/layouts/full/shared/logo/Logo';
import ColorModeToggle from 'src/components/shared/ColorModeToggle';
import RankBar from 'src/components/goals/RankBar';
import SavingsSimulator from './components/SavingsSimulator';
import LanguageSwitcher from 'src/components/shared/LanguageSwitcher';
import { getLandingContent } from './landingContent';

const INK = '#0E2F2A';
const IVORY = '#F7F2E6';
const GOLD = '#F2B632';
// On ink backgrounds the default green focus ring disappears, so switch it to ivory.
const DARK_FOCUS = {
  '& a:focus-visible, & button:focus-visible, & .Mui-focusVisible': { outlineColor: IVORY },
};

const Section = ({ id, title, intro, children, sx }) => (
  <Box
    component="section"
    id={id}
    aria-labelledby={`${id}-title`}
    sx={{ py: { xs: 8, md: 11 }, scrollMarginTop: 72, ...sx }}
  >
    <Container maxWidth="lg">
      <Box maxWidth={640} mb={{ xs: 4, md: 6 }}>
        <Typography id={`${id}-title`} variant="h2" component="h2" gutterBottom>
          {title}
        </Typography>
        {intro && (
          <Typography color="text.secondary" fontSize="1.0625rem">
            {intro}
          </Typography>
        )}
      </Box>
      {children}
    </Container>
  </Box>
);

Section.propTypes = {
  id: PropTypes.string,
  title: PropTypes.string,
  intro: PropTypes.node,
  children: PropTypes.node,
  sx: PropTypes.object,
};

const signedIn = () => Boolean(sessionStorage.getItem('token'));

const Header = () => {
  const { NAV_LINKS, UI } = getLandingContent();
  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        bgcolor: (t) => alpha(t.palette.background.default, 0.92),
        backdropFilter: 'blur(8px)',
        borderBottom: '1px solid',
        borderColor: 'grey.200',
      }}
    >
      <Container maxWidth="lg">
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          height={72}
          spacing={{ xs: 1, sm: 2 }}
        >
          {/* A slightly smaller wordmark on phones leaves room for the language, theme and sign-in buttons. */}
          <Box sx={{ '& a': { height: 'auto' }, '& a > span': { fontSize: { xs: '22px', sm: '26px' } } }}>
            <Logo />
          </Box>
          <Box
            component="nav"
            aria-label={UI.navLabel}
            // Shown only on wide screens: the Spanish labels are longer and crowd the header sooner.
            sx={{ display: { xs: 'none', lg: 'block' } }}
          >
            <Stack
              direction="row"
              spacing={3}
              component="ul"
              sx={{ listStyle: 'none', m: 0, p: 0 }}
            >
              {NAV_LINKS.map((l) => (
                <li key={l.id}>
                  <Link href={`#${l.id}`} underline="hover" color="text.primary" fontWeight={500} sx={{ whiteSpace: 'nowrap' }}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </Stack>
          </Box>
          <Stack
            direction="row"
            spacing={{ xs: 0, sm: 1 }}
            alignItems="center"
            sx={{ '& .MuiButton-root': { whiteSpace: 'nowrap' } }}
          >
            <LanguageSwitcher compact sx={{ color: 'text.primary' }} />
            <ColorModeToggle size="medium" sx={{ color: 'text.primary' }} />
            {signedIn() ? (
              <Button component={RouterLink} to="/dashboard" variant="contained">
                {UI.openDashboard}
              </Button>
            ) : (
              <Stack direction="row" spacing={1}>
                <Button component={RouterLink} to="/auth/login" color="inherit" sx={{ px: { xs: 1, sm: 2 } }}>
                  {UI.signIn}
                </Button>
                <Button
                  component={RouterLink}
                  to="/auth/register"
                  variant="contained"
                  sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                >
                  {UI.createAccount}
                </Button>
              </Stack>
            )}
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
};

/** A sample goal card for the hero, built from the same RankBar the app uses. */
const HeroBoard = () => {
  const { heroBoard: b } = getLandingContent().UI;
  return (
    <Card
      elevation={0}
      sx={{ maxWidth: 420, mx: 'auto', boxShadow: '0 24px 48px rgba(0,0,0,0.25)' }}
      aria-hidden="true"
    >
      <CardContent sx={{ p: 3.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h5" component="p">
            {b.name}
          </Typography>
          <Chip
            size="small"
            label={b.rank}
            sx={{ bgcolor: 'primary.light', color: 'primary.main', fontWeight: 600 }}
          />
        </Stack>
        <Typography variant="h2" component="p">
          $ 900.000
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={2.5}>
          {b.of}
        </Typography>
        <RankBar rank={6} />
        <Typography variant="subtitle2" fontWeight={600} mt={2.5}>
          {b.next}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {b.pace}
        </Typography>
      </CardContent>
    </Card>
  );
};

const Hero = () => {
  const { HERO } = getLandingContent();
  return (
    <Box
      component="section"
      aria-labelledby="hero-title"
      sx={{ bgcolor: INK, color: IVORY, overflow: 'hidden', position: 'relative', ...DARK_FOCUS }}
    >
      {/* Faint board pattern behind the hero. */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          opacity: 0.06,
          backgroundImage: `conic-gradient(${IVORY} 25%, transparent 0 50%, ${IVORY} 0 75%, transparent 0)`,
          backgroundSize: '96px 96px',
        }}
      />
      <Container maxWidth="lg" sx={{ position: 'relative', py: { xs: 8, md: 12 } }}>
        <Grid container spacing={{ xs: 6, md: 8 }} alignItems="center">
          <Grid item xs={12} md={6}>
            <Typography
              variant="overline"
              sx={{ color: GOLD, letterSpacing: '0.12em', fontWeight: 600 }}
            >
              {HERO.eyebrow}
            </Typography>
            <Typography
              id="hero-title"
              variant="h1"
              component="h1"
              sx={{
                color: IVORY,
                fontSize: { xs: '2.6rem', md: '3.6rem' },
                lineHeight: 1.05,
                mt: 1,
                mb: 3,
              }}
            >
              {HERO.title}
            </Typography>
            <Typography
              sx={{
                color: 'rgba(247, 242, 230, 0.85)',
                fontSize: '1.125rem',
                maxWidth: 520,
                mb: 4,
              }}
            >
              {HERO.body}
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Button
                component={RouterLink}
                to="/auth/register"
                variant="contained"
                color="secondary"
                size="large"
              >
                {HERO.primary}
              </Button>
              <Button
                href="#simulator"
                variant="outlined"
                size="large"
                sx={{
                  color: IVORY,
                  borderColor: 'rgba(247, 242, 230, 0.5)',
                  '&:hover': { borderColor: IVORY },
                }}
              >
                {HERO.secondary}
              </Button>
            </Stack>
          </Grid>
          <Grid item xs={12} md={6}>
            <HeroBoard />
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

const LandingPage = () => {
  const { UI, HERO, STEPS, FEATURES, PLANS, PLANS_NOTE, SECURITY, FAQ, LEGAL_NOTE } =
    getLandingContent();
  return (
    <PageContainer title={UI.pageTitle} description={UI.pageDescription}>
      <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
        <Link
          href="#main"
          sx={{
            position: 'absolute',
            left: 16,
            top: -48,
            zIndex: 20,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            px: 2,
            py: 1,
            borderRadius: 2,
            '&:focus': { top: 12 },
          }}
        >
          {UI.skip}
        </Link>
        <Header />

        <Box component="main" id="main" tabIndex={-1} sx={{ outline: 'none' }}>
          <Hero />

          <Section id="how-it-works" title={UI.howTitle} intro={UI.howIntro}>
            <Grid container spacing={3} component="ol" sx={{ listStyle: 'none', pl: 0 }}>
              {STEPS.map((step, i) => (
                <Grid item xs={12} md={4} key={step.title} component="li">
                  <Card elevation={0} sx={{ height: '100%' }}>
                    <CardContent sx={{ p: 3.5 }}>
                      <Box
                        aria-hidden="true"
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: '12px',
                          bgcolor: i === 2 ? 'secondary.main' : 'primary.main',
                          color: i === 2 ? 'secondary.contrastText' : 'primary.contrastText',
                          display: 'grid',
                          placeItems: 'center',
                          fontFamily: "'Fraunces', Georgia, serif",
                          fontWeight: 600,
                          fontSize: '1.25rem',
                          mb: 2,
                        }}
                      >
                        {i + 1}
                      </Box>
                      <Typography variant="h4" component="h3" gutterBottom>
                        {step.title}
                      </Typography>
                      <Typography color="text.secondary">{step.body}</Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Section>

          <Section
            id="simulator"
            title={UI.simTitle}
            intro={UI.simIntro}
            sx={{ bgcolor: 'grey.100' }}
          >
            <SavingsSimulator />
          </Section>

          <Section id="features" title={UI.featuresTitle} intro={UI.featuresIntro}>
            <Grid container spacing={3}>
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <Grid item xs={12} sm={6} md={4} key={title}>
                  <Box sx={{ height: '100%' }}>
                    <Box
                      aria-hidden="true"
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: '12px',
                        bgcolor: 'primary.light',
                        color: 'primary.main',
                        display: 'grid',
                        placeItems: 'center',
                        mb: 2,
                      }}
                    >
                      <Icon size={22} />
                    </Box>
                    <Typography variant="h5" component="h3" gutterBottom>
                      {title}
                    </Typography>
                    <Typography color="text.secondary">{body}</Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Section>

          <Section id="plans" title={UI.plansTitle} intro={PLANS_NOTE} sx={{ bgcolor: 'grey.100' }}>
            <Grid container spacing={3}>
              {PLANS.map((plan) => (
                <Grid item xs={12} md={4} key={plan.name}>
                  <Card
                    elevation={0}
                    sx={{
                      height: '100%',
                      border: '2px solid',
                      borderColor: plan.highlighted ? 'primary.main' : 'transparent',
                    }}
                  >
                    <CardContent
                      sx={{
                        p: 3.5,
                        display: 'flex',
                        flexDirection: 'column',
                        height: '100%',
                        gap: 2,
                      }}
                    >
                      <Box>
                        <Typography variant="h4" component="h3">
                          {plan.name}
                        </Typography>
                        <Typography
                          variant="subtitle1"
                          fontWeight={600}
                          sx={{ color: plan.highlighted ? 'primary.main' : 'text.secondary' }}
                        >
                          {plan.price}
                        </Typography>
                      </Box>
                      <Typography color="text.secondary">{plan.body}</Typography>
                      {plan.items.length > 0 && (
                        <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0 }}>
                          {plan.items.map((item) => (
                            <Stack
                              component="li"
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              key={item}
                            >
                              <Box color="primary.main" display="flex" aria-hidden="true">
                                <IconCheck size={18} />
                              </Box>
                              <Typography>{item}</Typography>
                            </Stack>
                          ))}
                        </Stack>
                      )}
                      {plan.cta && (
                        <Button
                          component={RouterLink}
                          to="/auth/register"
                          variant="contained"
                          sx={{ mt: 'auto', alignSelf: 'flex-start' }}
                        >
                          {plan.cta}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            <Card elevation={0} sx={{ mt: 4, bgcolor: 'board.main', color: IVORY }}>
              <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  spacing={{ xs: 2, md: 4 }}
                  alignItems={{ md: 'center' }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center" flexShrink={0}>
                    <Box sx={{ color: GOLD, display: 'flex' }} aria-hidden="true">
                      <IconLock size={26} />
                    </Box>
                    <Typography variant="h4" component="h3" sx={{ color: IVORY }}>
                      {UI.securityTitle}
                    </Typography>
                  </Stack>
                  <Stack component="ul" spacing={0.75} sx={{ m: 0, pl: { xs: 2.5, md: 3 } }}>
                    {SECURITY.map((line) => (
                      <Typography
                        component="li"
                        key={line}
                        sx={{ color: 'rgba(247, 242, 230, 0.9)' }}
                      >
                        {line}
                      </Typography>
                    ))}
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Section>

          <Section id="faq" title={UI.faqTitle}>
            <Box maxWidth={760}>
              {FAQ.map((item, i) => (
                <Accordion
                  key={item.q}
                  disableGutters
                  elevation={0}
                  sx={{
                    bgcolor: 'transparent',
                    borderBottom: '1px solid',
                    borderColor: 'grey.300',
                    '&::before': { display: 'none' },
                  }}
                >
                  <AccordionSummary
                    expandIcon={<IconChevronDown size={20} />}
                    id={`faq-${i}-header`}
                    aria-controls={`faq-${i}-content`}
                    sx={{ px: 0 }}
                  >
                    <Typography variant="h6" component="h3" fontWeight={600}>
                      {item.q}
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: 0, pt: 0 }}>
                    <Typography color="text.secondary">{item.a}</Typography>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>
          </Section>

          <Box
            component="section"
            aria-labelledby="cta-title"
            sx={{
              bgcolor: INK,
              color: IVORY,
              py: { xs: 8, md: 10 },
              textAlign: 'center',
              ...DARK_FOCUS,
            }}
          >
            <Container maxWidth="sm">
              <Typography
                id="cta-title"
                variant="h2"
                component="h2"
                sx={{ color: IVORY }}
                gutterBottom
              >
                {UI.ctaTitle}
              </Typography>
              <Typography sx={{ color: 'rgba(247, 242, 230, 0.85)', mb: 4 }}>
                {UI.ctaBody}
              </Typography>
              <Button
                component={RouterLink}
                to="/auth/register"
                variant="contained"
                color="secondary"
                size="large"
              >
                {HERO.primary}
              </Button>
            </Container>
          </Box>
        </Box>

        <Box component="footer" sx={{ py: 5, borderTop: '1px solid', borderColor: 'grey.200' }}>
          <Container maxWidth="lg">
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={3}
              justifyContent="space-between"
              alignItems={{ md: 'center' }}
            >
              <Box sx={{ '& a': { height: 'auto' } }}>
                <Logo />
              </Box>
              <Typography variant="body2" color="text.secondary" maxWidth={560}>
                {LEGAL_NOTE}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                © {new Date().getFullYear()} Pawnwise
              </Typography>
            </Stack>
          </Container>
        </Box>
      </Box>
    </PageContainer>
  );
};

export default LandingPage;
