import React, { useId, useState } from 'react';
import PropTypes from 'prop-types';
import { Button, ListItemText, Menu, MenuItem, Tooltip } from '@mui/material';
import { IconCheck, IconLanguage } from '@tabler/icons';
import { LANGUAGES } from 'src/i18n';
import { useLanguage } from 'src/i18n/LanguageContext';

/** Switches the interface between English and Spanish. The choice is saved in this browser. */
const LanguageSwitcher = ({ sx, compact = false }) => {
  const { language, setLanguage, t } = useLanguage();
  const [anchor, setAnchor] = useState(null);
  const menuId = useId();
  const current = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];
  const label = t('language.button', { language: current.label });

  return (
    <>
      <Tooltip title={label}>
        <Button
          color="inherit"
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-label={label}
          aria-haspopup="menu"
          aria-controls={anchor ? menuId : undefined}
          aria-expanded={anchor ? 'true' : undefined}
          startIcon={<IconLanguage size={19} stroke={1.5} />}
          sx={{
            minWidth: 0,
            px: 1,
            fontWeight: 600,
            // `compact` drops the icon on phones, where header space is tight.
            ...(compact && { '& .MuiButton-startIcon': { display: { xs: 'none', sm: 'inherit' } } }),
            ...sx,
          }}
        >
          {current.short}
        </Button>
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
        {LANGUAGES.map((l) => {
          const selected = l.code === language;
          return (
            <MenuItem
              key={l.code}
              lang={l.code}
              role="menuitemradio"
              aria-checked={selected}
              selected={selected}
              onClick={() => {
                setAnchor(null);
                setLanguage(l.code);
              }}
            >
              <ListItemText primary={l.label} />
              {selected && <IconCheck size={16} aria-hidden="true" />}
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
};

LanguageSwitcher.propTypes = { sx: PropTypes.object, compact: PropTypes.bool };

export default LanguageSwitcher;
