import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  FormGroup,
  FormControlLabel,
  Button,
  Stack,
  Checkbox,
  OutlinedInput,
  TextField,
  InputAdornment,
  IconButton,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  useMediaQuery,
  Dialog,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { useTheme } from '@mui/material/styles';
import { Link } from 'react-router-dom';
import { login } from '../../../services/userService';
import { t } from 'src/i18n';

const initialFormData = {
  username: '',
  password: '',
};

const AuthLogin = ({ title, subtitle, subtext }) => {
  const [formData, setFormData] = useState(initialFormData);
  const [showPassword, setShowPassword] = React.useState(false);
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('md'));
  const [openModal, setOpenModal] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [expired, setExpired] = useState(false);

  // Show a "session expired" dialog when the user was auto-redirected here
  // by the API interceptor (the flag is written in api.js before the redirect).
  useEffect(() => {
    const expired = sessionStorage.getItem('sessionExpired');
    if (expired) {
      sessionStorage.removeItem('sessionExpired');
      setLoginError(t('auth.sessionExpired'));
      setExpired(true);
      setOpenModal(true);
    }
  }, []);
  const handleClickShowPassword = () => setShowPassword((show) => !show);
  const handleMouseDownPassword = (event) => {
    event.preventDefault();
  };

  const handlerLogin = async () => {
    try {
      const response = await login(formData);
      const token = response.data.token;
      //Decode a string in base 64 
      const claims = JSON.parse(window.atob(token.split('.')[1]));
      sessionStorage.setItem(
        'login',
        JSON.stringify({ isAdmin: claims.isAdmin, username: response.data.username }),
      );
      sessionStorage.setItem('token', `Bearer ${token}`);
      // The login response carries the caller's own id — no user list lookup needed.
      sessionStorage.setItem('userId', response.data.id);
      window.location.href = '/dashboard';
    } catch (error) {
      const msg = error?.message || t('auth.loginFailed');
      setExpired(false);
      setLoginError(msg);
      setOpenModal(true);
      console.error('Login error :', error);
    }
  };

  const handleClose = () => {
    setOpenModal(false);
  };

  return (
    <>
      {title ? (
        <Typography fontWeight="700" variant="h2" mb={1}>
          {title}
        </Typography>
      ) : null}
      {subtext}
      <Stack>
        <Box>
          <Typography
            variant="subtitle1"
            fontWeight={600}
            component="label"
            htmlFor="username"
            mb="5px"
          >
            {t('auth.usernameOrEmail')}
          </Typography>
          <TextField
            id="username"
            variant="outlined"
            onChange={(e) => setFormData((prevData) => ({ ...prevData, username: e.target.value }))}
            value={formData.username}
            fullWidth
          />
        </Box>
        <Box mt="25px">
          <Typography
            variant="subtitle1"
            fontWeight={600}
            component="label"
            htmlFor="password"
            mb="5px"
          >
            {t('auth.password')}
          </Typography>
          <OutlinedInput
            id="password"
            fullWidth
            type={showPassword ? 'text' : 'password'}
            onChange={(e) => setFormData((prevData) => ({ ...prevData, password: e.target.value }))}
            value={formData.password}
            endAdornment={
              <InputAdornment position="end">
                <IconButton
                  aria-label={t('auth.togglePassword')}
                  onClick={handleClickShowPassword}
                  onMouseDown={handleMouseDownPassword}
                  edge="end"
                >
                  {showPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            }
          />
        </Box>
        <Stack justifyContent="space-between" direction="row" alignItems="center" flexWrap="wrap" columnGap={2} my={2}>
          <FormGroup>
            <FormControlLabel control={<Checkbox defaultChecked />} label={t('auth.remember')} />
          </FormGroup>
          <Typography
            component={Link}
            to="/"
            fontWeight="500"
            sx={{
              textDecoration: 'none',
              color: 'primary.main',
            }}
          >
            {t('auth.forgot')}
          </Typography>
        </Stack>
      </Stack>
      <Box>
        <Button
          color="primary"
          variant="contained"
          size="large"
          fullWidth
          component={Link}
          type="submit"
          onClick={handlerLogin}
        >
          {t('auth.signIn')}
        </Button>
      </Box>
      {subtitle}
      <Dialog
        fullScreen={fullScreen}
        open={openModal}
        onClose={handleClose}
        aria-labelledby="responsive-dialog-title"
      >
        <DialogTitle id="responsive-dialog-title">
          {expired ? t('auth.sessionExpiredTitle') : t('auth.loginFailedTitle')}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>{loginError || t('auth.loginFailed')}</DialogContentText>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center' }}>
          <Button autoFocus onClick={handleClose} variant="contained" color="error">
            {t('auth.ok')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AuthLogin;
