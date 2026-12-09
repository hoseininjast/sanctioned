import raw from '../../data/services.json';
import { buildIndex } from './lookup';
import type { ServicesFile } from './types';

export const servicesFile = raw as ServicesFile;
export const serviceIndex = buildIndex(servicesFile.services);
