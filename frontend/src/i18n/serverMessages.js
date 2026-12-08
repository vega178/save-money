/**
 * The API answers in English. When the interface is in Spanish, known API messages are
 * translated here; anything not listed is shown as the server sent it.
 */
import { getLanguage } from './index';

const EXACT = {
  'Username or password is incorrect.': 'El usuario o la contraseña no son correctos.',
  'Username or email already in use': 'El usuario o el correo ya están en uso.',
  'Password must be at least 10 characters long': 'La contraseña debe tener al menos 10 caracteres.',
  'Password must contain at least one lowercase letter': 'La contraseña debe tener al menos una letra minúscula.',
  'Password must contain at least one uppercase letter': 'La contraseña debe tener al menos una letra mayúscula.',
  'Password must contain at least one number': 'La contraseña debe tener al menos un número.',
  'Password must contain at least one special character': 'La contraseña debe tener al menos un carácter especial.',
  'No photo uploaded for this birthday.': 'Este cumpleaños no tiene foto.',
  'Only active goals can resume auto-moves.': 'Solo las metas activas pueden reanudar las jugadas automáticas.',
  'Remove the withdrawal first: this move paid for money already taken out.':
    'Primero elimina el retiro: esta jugada cubre dinero que ya se sacó.',
  'Say what the money from your Castle is for.': 'Cuenta para qué es el dinero de tu Castillo.',
  'You already have a Castle. Raise its target instead of building a second one.':
    'Ya tienes un Castillo. Sube su meta en lugar de construir otro.',
  'Your Castle still holds money. Withdraw it before deleting the Castle.':
    'Tu Castillo todavía tiene dinero. Retíralo antes de eliminar el Castillo.',
  'You do not have permission to access this bill.': 'No tienes permiso para ver esta cuenta.',
  'You do not have permission to access this birthday.': 'No tienes permiso para ver este cumpleaños.',
  'You do not have permission to access this goal.': 'No tienes permiso para ver esta meta.',
  'You do not have permission to access this resource.': 'No tienes permiso para ver este recurso.',
  'You do not have permission to perform this action': 'No tienes permiso para hacer esta acción.',
  'You do not have permission to reorder one or more of these bills.':
    'No tienes permiso para reordenar una o más de estas cuentas.',
  Unauthorized: 'No autorizado. Inicia sesión de nuevo.',
  'Internal server error': 'Error interno del servidor.',
};

const PATTERNS = [
  [/^Account is temporarily locked\. Try again in (\d+) minute\(s\)\.$/, (m) => `La cuenta está bloqueada temporalmente. Inténtalo de nuevo en ${m[1]} minuto(s).`],
  [/^Type "(.*)" to confirm the withdrawal\.$/, (m) => `Escribe "${m[1]}" para confirmar el retiro.`],
  [/^You can withdraw at most (.+) from this goal\.$/, (m) => `Puedes retirar como máximo ${m[1]} de esta meta.`],
  [/^Goal with id (\d+) not found$/, (m) => `No se encontró la meta ${m[1]}.`],
  [/^Bill with id (\d+) not found$/, (m) => `No se encontró la cuenta ${m[1]}.`],
  [/^Birthday with id (\d+) not found$/, (m) => `No se encontró el cumpleaños ${m[1]}.`],
  [/^User with id (\d+) not found$/, (m) => `No se encontró el usuario ${m[1]}.`],
  [/^Move with id (\d+) not found on goal (\d+)$/, (m) => `No se encontró la jugada ${m[1]} en la meta ${m[2]}.`],
  [/^Goal (\d+) has no auto-move$/, (m) => `La meta ${m[1]} no tiene jugada automática.`],
  [/^Document (\d+) not found on bill (\d+)$/, (m) => `No se encontró el documento ${m[1]} en la cuenta ${m[2]}.`],
];

const translateOne = (msg) => {
  if (typeof msg !== 'string') return msg;
  if (EXACT[msg]) return EXACT[msg];
  for (const [re, fn] of PATTERNS) {
    const m = msg.match(re);
    if (m) return fn(m);
  }
  return msg;
};

export const translateServerMessage = (message) => {
  if (getLanguage() !== 'es') return message;
  return Array.isArray(message) ? message.map(translateOne) : translateOne(message);
};
