import rawData from './courseData.json';
import type { CourseData } from './types';

export const courseData: CourseData = rawData as CourseData;

export const TOTAL_DAYS = courseData.days.length;

export const TOTAL_PHRASES = courseData.days.reduce(
  (acc, d) => acc + d.phrases.length,
  0
);
