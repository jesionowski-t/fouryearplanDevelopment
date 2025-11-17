
export interface Course {
  id: string;
  name: string;
  credits: number;
  category: keyof CourseBank;
}

export interface CourseBank {
  major: Course[];
  minor: Course[];
  genEd: Course[];
  elective: Course[];
}

export interface SetupData {
  planName: string;
  majors: string;
  minors: string;
  startYear: number;
  semesters: Semester[];
}

export interface PlanGrid {
  [year: string]: {
    [semester: string]: Course[];
  };
}

export const SEMESTERS = ['Fall', 'Spring', 'Summer'] as const;
export type Semester = typeof SEMESTERS[number];

export interface DraggedCourseInfo {
  course: Course;
  source: 
    | { type: 'bank'; category: keyof CourseBank }
    | { type: 'grid'; year: string; semester: string };
}
