// Revisa el .env al arrancar. Si falta algo, el backend no arranca y dice qué falta,
// en vez de fallar más tarde (por ejemplo, en el primer login si no hay JWT_SECRET).

const REQUIRED = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
const NUMERIC = ['DB_PORT', 'PORT'];
const NODE_ENVS = ['development', 'production', 'test'];

export function validateEnv(config: Record<string, unknown>) {
  const errors: string[] = [];

  for (const key of REQUIRED) {
    if (!config[key]) {
      errors.push(`Falta ${key}`);
    }
  }

  // Una variable opcional vacía (ej. "PORT=") cuenta como no definida
  for (const key of NUMERIC) {
    if (config[key] && Number.isNaN(Number(config[key]))) {
      errors.push(`${key} debe ser un número`);
    }
  }

  const nodeEnv = config.NODE_ENV;
  if (typeof nodeEnv === 'string' && nodeEnv && !NODE_ENVS.includes(nodeEnv)) {
    errors.push(`NODE_ENV debe ser uno de: ${NODE_ENVS.join(', ')}`);
  }

  const timeZone = config.APP_TIMEZONE;
  if (typeof timeZone === 'string' && timeZone) {
    try {
      new Intl.DateTimeFormat('en-CA', { timeZone });
    } catch {
      errors.push(
        `APP_TIMEZONE "${timeZone}" no es una zona horaria válida (ej. America/Argentina/Buenos_Aires)`,
      );
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Revisa el archivo .env (ver .env.example):\n- ${errors.join('\n- ')}`,
    );
  }
  return config;
}
