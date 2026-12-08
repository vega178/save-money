import { Box, Container, Typography, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import ErrorImg from 'src/assets/images/backgrounds/404-error-idea.gif';
import { t } from 'src/i18n';

const Error = () => (
  <Box
    display="flex"
    flexDirection="column"
    height="100vh"
    textAlign="center"
    justifyContent="center"
  >
    <Container maxWidth="md">
      <img src={ErrorImg} alt="" style={{ width: '100%', maxWidth: '500px' }} />
      <Typography align="center" variant="h1" mb={4}>
        {t('error.title')}
      </Typography>
      <Typography align="center" variant="h4" mb={4}>
        {t('error.body')}
      </Typography>
      <Button color="primary" variant="contained" component={Link} to="/" disableElevation>
        {t('error.home')}
      </Button>
    </Container>
  </Box>
);

export default Error;
