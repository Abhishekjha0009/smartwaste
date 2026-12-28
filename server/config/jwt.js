export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

  if (!secret && isProd) {
    throw new Error('JWT_SECRET environment variable must be configured in production.');
  }

  return secret || 'smartwaste_dev_jwt_secret_change_in_prod';
};

export const getCorsOrigin = () => {
  const raw = process.env.CLIENT_URL;
  if (!raw) return '*';
  const origins = raw.split(',').map((s) => s.trim()).filter(Boolean);
  return origins.length <= 1 ? (origins[0] || '*') : origins;
};
