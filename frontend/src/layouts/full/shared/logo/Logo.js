import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { styled, Box } from '@mui/material';
import PawnwiseMark from 'src/components/shared/PawnwiseMark';
import { t } from 'src/i18n';

const LinkStyled = styled(Link)(() => ({
  height: '80px',
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  textDecoration: 'none',
}));

// onDark: wordmark for the dark sidebar. Default: wordmark for light surfaces.
// `to`: where the logo links; inside the app it goes to the dashboard rather than the public landing page.
const Logo = ({ onDark = false, to = '/' }) => {
  return (
    <LinkStyled to={to} aria-label={to === '/' ? t('logo.home') : t('logo.dashboard')}>
      <PawnwiseMark size={40} />
      <Box
        component="span"
        sx={{
          fontFamily: "'Fraunces', Georgia, serif",
          fontWeight: 600,
          fontSize: '26px',
          letterSpacing: '-0.02em',
          lineHeight: 1,
          color: onDark ? '#F7F2E6' : 'text.primary',
        }}
      >
        pawn
        <Box component="span" sx={{ color: onDark ? '#F2B632' : 'gold.text' }}>
          wise
        </Box>
      </Box>
    </LinkStyled>
  );
};

Logo.propTypes = { onDark: PropTypes.bool, to: PropTypes.string };

export default Logo;
