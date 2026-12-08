import { Outlet } from "react-router-dom";
import { Box } from "@mui/material";
import ColorModeToggle from "src/components/shared/ColorModeToggle";
import LanguageSwitcher from "src/components/shared/LanguageSwitcher";

// Sign-in, sign-up and error pages have no header, so the mode switch floats in the top corner.
// It sits on a paper chip because the auth pages put it over the dark board pattern.
const BlankLayout = () => (
  <>
    <Box sx={{ position: 'fixed', top: 16, right: 16, zIndex: 2, display: 'flex', gap: 1 }}>
      <LanguageSwitcher
        sx={{
          color: 'text.primary',
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 999,
          px: 1.5,
          '&:hover': { bgcolor: 'background.paper' },
        }}
      />
      <ColorModeToggle
        size="medium"
        sx={{
          color: 'text.primary',
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          '&:hover': { bgcolor: 'background.paper' },
        }}
      />
    </Box>
    <Outlet />
  </>
);

export default BlankLayout;
