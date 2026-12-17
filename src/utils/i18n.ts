import en from '../locales/en.json';
import he from '../locales/he.json';

const hebrew: Record<keyof typeof en, string> = he;
export const translations = { en, he: hebrew };
