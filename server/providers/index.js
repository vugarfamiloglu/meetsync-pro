import { local } from './local.js';
import { google } from './google.js';
import { outlook } from './outlook.js';

const PROVIDERS = { local, google, outlook };

export function getProvider(name) {
  return PROVIDERS[name] || local;
}

export const PROVIDER_NAMES = ['local', 'google', 'outlook'];
