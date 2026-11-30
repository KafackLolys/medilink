import nextEnv from '@next/env';

const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd(), false);

const required = [
  'NEXT_PUBLIC_API_BASE_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'NEXT_PUBLIC_FIREBASE_API_KEY',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  'NEXT_PUBLIC_FIREBASE_APP_ID',
  'NEXT_PUBLIC_FIREBASE_VAPID_KEY',
];
const placeholderPattern = /your[-_ ]|placeholder|example|<[^>]+>/i;
const missing = required.filter((key) => {
  const value = process.env[key]?.trim();
  return !value || placeholderPattern.test(value);
});

const strict = process.env.VERCEL === '1' || process.argv.includes('--strict');
if (!strict) {
  console.log(
    'Vérification de déploiement ignorée hors Vercel. Utilisez `npm run deploy:check` pour la lancer explicitement.',
  );
  process.exit(0);
}

for (const key of ['NEXT_PUBLIC_API_BASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']) {
  const value = process.env[key]?.trim();
  if (!value) continue;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !url.hostname) missing.push(`${key} (URL HTTPS)`);
  } catch {
    missing.push(`${key} (URL invalide)`);
  }
}

if (missing.length > 0) {
  console.error(
    `Déploiement bloqué : variables MediLink absentes ou exemples à configurer :\n- ${[...new Set(missing)].join('\n- ')}`,
  );
  process.exit(1);
}

console.log('Configuration de déploiement MediLink vérifiée.');
