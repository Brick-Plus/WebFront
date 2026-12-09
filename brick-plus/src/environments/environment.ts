import envContents from '../../.env';

const apiUrl = envContents
  .split(/\r?\n/)
  .map((line) => line.trim())
  .find((line) => line.startsWith('API_URL='))
  ?.slice('API_URL='.length)
  .replace(/^(['"])(.*)\1$/, '$2');

if (!apiUrl) {
  throw new Error('API_URL must be set in the project .env file.');
}

export const environment = { apiUrl };
