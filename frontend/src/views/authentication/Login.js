import React from 'react';
import { Link } from 'react-router-dom';
import { Grid, Box, Card, Stack, Typography } from '@mui/material';

// components
import PageContainer from 'src/components/container/PageContainer';
import Logo from 'src/layouts/full/shared/logo/Logo';
import AuthLogin from './auth/AuthLogin';
import { t } from 'src/i18n';

const Login2 = () => {
  return (
    
    <PageContainer title={t('auth.loginTitle')} description={t('auth.tagline')}>
      <Box
        sx={{
          position: 'relative',
          '&:before': {
            content: '""',
            background: 'repeating-conic-gradient(#1F5C4D 0 25%, #0E2F2A 0 50%)',
            backgroundSize: '120px 120px',
            position: 'absolute',
            height: '100%',
            width: '100%',
            opacity: '1',
          },
        }}
      >
        <Grid container spacing={0} justifyContent="center" sx={{ height: '100vh' }}>
          <Grid
            item
            xs={12}
            sm={12}
            lg={4}
            xl={3}
            display="flex"
            justifyContent="center"
            alignItems="center"
          >
            <Card elevation={9} sx={{ p: 4, zIndex: 1, width: '100%', maxWidth: '500px' }}>
              <Box display="flex" alignItems="center" justifyContent="center">
                <Logo />
              </Box>
              <AuthLogin
                subtext={
                  <Typography variant="subtitle1" textAlign="center" color="textSecondary" mb={1}>
                    {t('auth.tagline')}
                  </Typography>
                }
                subtitle={
                  <Stack direction="row" justifyContent="center" alignItems="baseline" flexWrap="wrap" columnGap={1} mt={3}>
                    <Typography color="textSecondary" variant="h6" fontWeight="500">
                      {t('auth.newHere')}
                    </Typography>
                    <Typography
                      component={Link}
                      to="/auth/register"
                      fontWeight="500"
                      sx={{
                        textDecoration: 'none',
                        color: 'primary.main',
                      }}
                    >
                      {t('auth.createAccount')}
                    </Typography>
                  </Stack>
                }
              />
            </Card>
          </Grid>
        </Grid>
      </Box>
    </PageContainer>
  );
};

export default Login2;
