import React, { useId, useState } from 'react';
import PropTypes from 'prop-types';
import { IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Tooltip } from '@mui/material';
import { IconCheck, IconDeviceDesktop, IconMoon, IconSun } from '@tabler/icons';
import { useColorMode } from 'src/theme/ColorModeContext';
import { t } from 'src/i18n';

const OPTIONS = [
  { value: 'light', labelKey: 'theme.light', Icon: IconSun },
  { value: 'dark', labelKey: 'theme.dark', Icon: IconMoon },
  { value: 'system', labelKey: 'theme.system', Icon: IconDeviceDesktop },
];

/** Picks the design: light, dark, or follow the device's setting. The choice is saved in this browser. */
const ColorModeToggle = ({ sx, size = 'large' }) => {
  const { preference, setPreference } = useColorMode();
  const [anchor, setAnchor] = useState(null);
  const menuId = useId();
  const current = OPTIONS.find((o) => o.value === preference) ?? OPTIONS[2];
  const currentLabel = t(current.labelKey);

  const choose = (value) => {
    setPreference(value);
    setAnchor(null);
  };

  return (
    <>
      <Tooltip title={t('theme.tooltip', { theme: currentLabel })}>
        <IconButton
          color="inherit"
          size={size}
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-label={t('theme.button', { theme: currentLabel })}
          aria-haspopup="menu"
          aria-controls={anchor ? menuId : undefined}
          aria-expanded={anchor ? 'true' : undefined}
          sx={sx}
        >
          <current.Icon size={21} stroke={1.5} />
        </IconButton>
      </Tooltip>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { minWidth: 168, mt: 0.5 } }}
      >
        {OPTIONS.map(({ value, labelKey, Icon }) => {
          const selected = value === preference;
          return (
            <MenuItem
              key={value}
              role="menuitemradio"
              aria-checked={selected}
              selected={selected}
              onClick={() => choose(value)}
            >
              <ListItemIcon>
                <Icon size={18} stroke={1.5} />
              </ListItemIcon>
              <ListItemText primary={t(labelKey)} />
              {selected && <IconCheck size={16} aria-hidden="true" />}
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
};

ColorModeToggle.propTypes = {
  sx: PropTypes.object,
  size: PropTypes.oneOf(['small', 'medium', 'large']),
};

export default ColorModeToggle;
