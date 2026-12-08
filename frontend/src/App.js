import { useRoutes } from 'react-router-dom';
import Router from './routes/Router';
import { ColorModeProvider } from './theme/ColorModeContext';
import { LanguageProvider } from './i18n/LanguageContext';

function App() {
  const routing = useRoutes(Router);
  return (
    <ColorModeProvider>
      <LanguageProvider>{routing}</LanguageProvider>
    </ColorModeProvider>
  );
}

export default App;
