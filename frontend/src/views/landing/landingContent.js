/**
 * Copy for the public landing page, in English and Spanish.
 *
 * Everything here describes what the app does today. Three areas are PLACEHOLDERS and need
 * real content before a public launch (search for "PLACEHOLDER"):
 *   - PLANS: whether Pawn / Rook / Queen are real plans, and their prices, is still an open decision.
 *   - SECURITY: a short, true summary; a full security page is still to be written.
 *   - LEGAL_NOTE: needs review for Colombian consumer and financial-services rules.
 */
import {
  IconBuildingCastle,
  IconBulb,
  IconChess,
  IconFlame,
  IconReceipt,
  IconRepeat,
} from '@tabler/icons';
import { getLanguage } from 'src/i18n';

const FEATURE_ICONS = [IconChess, IconRepeat, IconFlame, IconBuildingCastle, IconBulb, IconReceipt];
const NAV_IDS = ['how-it-works', 'simulator', 'features', 'plans', 'faq'];

const en = {
  UI: {
    pageTitle: 'Pawnwise · Small moves. Big endgame.',
    pageDescription: 'Turn every savings goal into a chessboard.',
    skip: 'Skip to content',
    navLabel: 'Page sections',
    signIn: 'Sign in',
    createAccount: 'Create account',
    openDashboard: 'Open dashboard',
    howTitle: 'How it works',
    howIntro: 'Three steps, the same on every goal.',
    simTitle: 'Try a board',
    simIntro: 'Pick a goal and a weekly move, then drag through the weeks to watch the pawn advance. Amounts in Colombian pesos.',
    featuresTitle: 'Everything on one board',
    featuresIntro: 'Built for steady savers, not spreadsheets.',
    plansTitle: 'Plans',
    securityTitle: 'Your money stays yours',
    faqTitle: 'Questions',
    ctaTitle: 'Make your first move',
    ctaBody: 'Set up a board in under a minute. The pawn takes care of the motivation.',
    heroBoard: {
      name: 'Trip to Cartagena',
      rank: 'Rank 6',
      of: 'of $ 1.200.000 · 75%',
      next: 'Next rank in $ 150.000',
      pace: 'About 3 weeks to go at this pace',
    },
  },
  NAV_LINKS: ['How it works', 'Simulator', 'Features', 'Plans', 'FAQ'],
  HERO: {
    eyebrow: 'Savings, one move at a time',
    title: 'Small moves. Big endgame.',
    body:
      'Pawnwise turns every savings goal into a chessboard. Each move you make pushes your pawn forward, ' +
      'rank by rank, until it reaches the last row and becomes a queen.',
    primary: 'Create your first board',
    secondary: 'Try the simulator',
  },
  STEPS: [
    {
      title: 'Set up a board',
      body: 'Name a goal and a target. The board has eight ranks, so every eighth of the way is a visible step.',
    },
    {
      title: 'Make your moves',
      body: 'Log what you set aside, or let an auto-move add it every payday or every week.',
    },
    {
      title: 'Get promoted',
      body: 'When the pawn reaches the last rank, the goal is promoted. Start the next board.',
    },
  ],
  FEATURES: [
    {
      title: 'A board for every goal',
      body: 'See saved, remaining and your rank at a glance, with an honest estimate of how many weeks are left at your pace.',
    },
    {
      title: 'Auto-moves',
      body: 'Pick the 15th and 30th, or a weekday. Moves are added on schedule and stop on their own when the goal is reached.',
    },
    {
      title: 'Weekly tempo',
      body: 'Your streak of weeks with at least one move. Small and steady beats big and rare.',
    },
    {
      title: 'The Castle',
      body: 'A protected emergency fund. Taking money out needs a reason and a second confirmation.',
    },
    {
      title: 'Plain-language insights',
      body: 'Tips from your bills: a cheaper month, your top card, what subscriptions cost in a year.',
    },
    {
      title: 'Bills and due dates',
      body: 'Keep monthly bills next to your goals and see what is due in the next two weeks.',
    },
  ],
  // PLACEHOLDER: plans and prices are an open decision. Only Pawn describes what exists today.
  PLANS_NOTE: 'Plans and prices are not final yet.',
  PLANS: [
    {
      name: 'Pawn',
      price: 'Free during the beta',
      body: 'Everything Pawnwise does today.',
      items: ['Unlimited goal boards', 'Auto-moves and weekly tempo', 'The Castle', 'Bills and insights'],
      cta: 'Start free',
      highlighted: true,
    },
    { name: 'Rook', price: 'Coming later', body: 'We are still shaping this plan.', items: [] },
    { name: 'Queen', price: 'Coming later', body: 'We are still shaping this plan.', items: [] },
  ],
  // PLACEHOLDER: short and true today; replace with a reviewed security summary and link to a full page.
  SECURITY: [
    'Pawnwise tracks your savings. It never holds, moves or invests your money.',
    'Passwords are stored as one-way hashes, never as plain text.',
    'Your goals, moves and bills are visible only to your account.',
  ],
  FAQ: [
    {
      q: 'Does Pawnwise move my money?',
      a: 'No. Pawnwise is a tracker. You move money in your own bank, then record the move here. Auto-moves record a planned move on schedule; they do not touch your bank account.',
    },
    {
      q: 'What is a rank?',
      a: 'Each goal is split into eight equal ranks. Saving one eighth of the target moves your pawn up one rank. At rank eight the goal is promoted.',
    },
    {
      q: 'What is the Castle?',
      a: 'Your emergency fund, protected by an extra step: to take money out you give a reason and type its name to confirm. Insights tell you how many months of bills it covers.',
    },
    {
      q: 'Which currencies can I use?',
      a: 'Colombian pesos by default, plus US dollars and euros. Each goal keeps its own currency.',
    },
    {
      q: 'What does it cost?',
      // PLACEHOLDER: depends on the plans decision.
      a: 'Pawnwise is free while it is in beta. Paid plans are not decided yet.',
    },
  ],
  // PLACEHOLDER: needs legal review before launch.
  LEGAL_NOTE:
    'Pawnwise is a personal savings tracker. It is not a bank, does not hold deposits and does not give financial advice.',
};

const es = {
  UI: {
    pageTitle: 'Pawnwise · Pequeñas jugadas. Gran final.',
    pageDescription: 'Convierte cada meta de ahorro en un tablero de ajedrez.',
    skip: 'Saltar al contenido',
    navLabel: 'Secciones de la página',
    signIn: 'Iniciar sesión',
    createAccount: 'Crear cuenta',
    openDashboard: 'Abrir el panel',
    howTitle: 'Cómo funciona',
    howIntro: 'Tres pasos, los mismos en cada meta.',
    simTitle: 'Prueba un tablero',
    simIntro: 'Elige una meta y un aporte semanal, y avanza por las semanas para ver cómo sube el peón. Montos en pesos colombianos.',
    featuresTitle: 'Todo en un solo tablero',
    featuresIntro: 'Hecho para quienes ahorran con constancia, no para hojas de cálculo.',
    plansTitle: 'Planes',
    securityTitle: 'Tu dinero sigue siendo tuyo',
    faqTitle: 'Preguntas',
    ctaTitle: 'Haz tu primera jugada',
    ctaBody: 'Arma un tablero en menos de un minuto. El peón se encarga de la motivación.',
    heroBoard: {
      name: 'Viaje a Cartagena',
      rank: 'Fila 6',
      of: 'de $ 1.200.000 · 75 %',
      next: 'Siguiente fila en $ 150.000',
      pace: 'Faltan unas 3 semanas a este ritmo',
    },
  },
  NAV_LINKS: ['Cómo funciona', 'Simulador', 'Funciones', 'Planes', 'Preguntas'],
  HERO: {
    eyebrow: 'Ahorra una jugada a la vez',
    title: 'Pequeñas jugadas. Gran final.',
    body:
      'Pawnwise convierte cada meta de ahorro en un tablero de ajedrez. Cada jugada empuja tu peón hacia adelante, ' +
      'fila por fila, hasta llegar a la última y convertirse en reina.',
    primary: 'Crea tu primer tablero',
    secondary: 'Prueba el simulador',
  },
  STEPS: [
    {
      title: 'Arma un tablero',
      body: 'Ponle nombre y monto a tu meta. El tablero tiene ocho filas, así que cada octavo del camino es un paso visible.',
    },
    {
      title: 'Haz tus jugadas',
      body: 'Registra lo que apartas, o deja que una jugada automática lo sume cada quincena o cada semana.',
    },
    {
      title: 'Corona tu meta',
      body: 'Cuando el peón llega a la última fila, la meta se corona. Empieza el siguiente tablero.',
    },
  ],
  FEATURES: [
    {
      title: 'Un tablero para cada meta',
      body: 'Ve lo ahorrado, lo que falta y tu fila de un vistazo, con un cálculo honesto de cuántas semanas faltan a tu ritmo.',
    },
    {
      title: 'Jugadas automáticas',
      body: 'Elige el 15 y el 30, o un día de la semana. Las jugadas se suman a tiempo y se detienen solas al llegar a la meta.',
    },
    {
      title: 'Ritmo semanal',
      body: 'Tu racha de semanas con al menos una jugada. Poco y constante gana a mucho y de vez en cuando.',
    },
    {
      title: 'El Castillo',
      body: 'Un fondo de emergencia protegido. Para sacar dinero necesitas un motivo y una segunda confirmación.',
    },
    {
      title: 'Consejos en palabras simples',
      body: 'Ideas a partir de tus cuentas: un mes más barato, tu tarjeta principal, cuánto cuestan tus suscripciones al año.',
    },
    {
      title: 'Cuentas y vencimientos',
      body: 'Ten tus cuentas mensuales junto a tus metas y mira qué vence en las próximas dos semanas.',
    },
  ],
  // PLACEHOLDER: plans and prices are an open decision. Only Pawn describes what exists today.
  PLANS_NOTE: 'Los planes y precios aún no son definitivos.',
  PLANS: [
    {
      name: 'Peón',
      price: 'Gratis durante la beta',
      body: 'Todo lo que Pawnwise hace hoy.',
      items: ['Tableros de metas ilimitados', 'Jugadas automáticas y ritmo semanal', 'El Castillo', 'Cuentas y consejos'],
      cta: 'Empieza gratis',
      highlighted: true,
    },
    { name: 'Torre', price: 'Próximamente', body: 'Todavía estamos definiendo este plan.', items: [] },
    { name: 'Reina', price: 'Próximamente', body: 'Todavía estamos definiendo este plan.', items: [] },
  ],
  // PLACEHOLDER: short and true today; replace with a reviewed security summary and link to a full page.
  SECURITY: [
    'Pawnwise registra tus ahorros. Nunca guarda, mueve ni invierte tu dinero.',
    'Las contraseñas se guardan con un hash de una sola vía, nunca como texto plano.',
    'Tus metas, jugadas y cuentas solo las ve tu cuenta.',
  ],
  FAQ: [
    {
      q: '¿Pawnwise mueve mi dinero?',
      a: 'No. Pawnwise es un registro. Tú mueves el dinero en tu banco y luego anotas la jugada aquí. Las jugadas automáticas registran un aporte planeado; no tocan tu cuenta bancaria.',
    },
    {
      q: '¿Qué es una fila?',
      a: 'Cada meta se divide en ocho filas iguales. Ahorrar un octavo del monto sube tu peón una fila. En la fila ocho la meta se corona.',
    },
    {
      q: '¿Qué es el Castillo?',
      a: 'Tu fondo de emergencia, protegido con un paso extra: para sacar dinero das un motivo y escribes su nombre para confirmar. Los consejos te dicen cuántos meses de cuentas cubre.',
    },
    {
      q: '¿Qué monedas puedo usar?',
      a: 'Pesos colombianos por defecto, además de dólares y euros. Cada meta conserva su propia moneda.',
    },
    {
      q: '¿Cuánto cuesta?',
      // PLACEHOLDER: depends on the plans decision.
      a: 'Pawnwise es gratis mientras está en beta. Los planes pagos aún no están decididos.',
    },
  ],
  // PLACEHOLDER: needs legal review before launch.
  LEGAL_NOTE:
    'Pawnwise es una herramienta personal para registrar ahorros. No es un banco, no recibe depósitos y no da asesoría financiera.',
};

const CONTENT = { en, es };

/** Landing copy for the current language, with icons and section ids attached. */
export const getLandingContent = () => {
  const c = CONTENT[getLanguage()] || en;
  return {
    ...c,
    NAV_LINKS: c.NAV_LINKS.map((label, i) => ({ id: NAV_IDS[i], label })),
    FEATURES: c.FEATURES.map((f, i) => ({ ...f, icon: FEATURE_ICONS[i] })),
  };
};
