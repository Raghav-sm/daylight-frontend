import { request } from '@/lib/api-client';
import type { DailyExperienceImport, DailyExperienceImportReport } from './types';

export const dailyExperienceApi = {
  importLegacy(payload: DailyExperienceImport) {
    return request<DailyExperienceImportReport>('/daily-experience/import', { method: 'POST', body: payload });
  },
};
