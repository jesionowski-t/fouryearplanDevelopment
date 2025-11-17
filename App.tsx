import React, { useState } from 'react';
import { SetupForm } from './components/SetupForm';
import { Planner } from './components/Planner';
import type { SetupData, CourseBank, PlanGrid, Course, DraggedCourseInfo } from './types';
import { generateCoursePlan, generateAISchedule } from './services/geminiService';

const LoadingSpinner: React.FC<{ message?: string, subMessage?: string }> = ({ message, subMessage }) => (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 space-y-4">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-500"></div>
        <p className="text-xl font-semibold text-gray-700 dark:text-gray-300">{message || 'Loading...'}</p>
        {subMessage && <p className="text-gray-500 dark:text-gray-400">{subMessage}</p>}
    </div>
);

const ErrorDisplay: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
    <div className="min-h-screen flex flex-col items-center justify-center bg-red-50 dark:bg-gray-900 text-center p-4">
        <div className="max-w-md bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold text-red-600 dark:text-red-400">Oops! Something went wrong.</h2>
            <p className="mt-2 text-gray-600 dark:text-gray-300">{message}</p>
            <button onClick={onRetry} className="mt-6 px-6 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition">
                Try Again
            </button>
        </div>
    </div>
);

const createEmptyGrid = (data: SetupData): PlanGrid => {
    const grid: PlanGrid = {};
    for (let i = 0; i < 4; i++) {
        const year = data.startYear + i;
        grid[year] = {};
        data.semesters.forEach(semester => {
            grid[year][semester] = [];
        });
    }
    return grid;
};

function App() {
    const [view, setView] = useState<'setup' | 'planner'>('setup');
    const [isLoading, setIsLoading] = useState(false);
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [setupData, setSetupData] = useState<SetupData | null>(null);
    const [courseBank, setCourseBank] = useState<CourseBank | null>(null);
    const [planGrid, setPlanGrid] = useState<PlanGrid>({});
    
    const handleReset = () => {
        setView('setup');
        setSetupData(null);
        setCourseBank(null);
        setPlanGrid({});
        setError(null);
        setIsLoading(false);
        setIsAiLoading(false);
    }

    const handleSetupSubmit = async (data: SetupData) => {
        setIsLoading(true);
        setError(null);
        try {
            const courses = await generateCoursePlan(data.majors, data.minors);
            setSetupData(data);
            setCourseBank(courses);
            setPlanGrid(createEmptyGrid(data));
            setView('planner');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdateSetupData = (updatedData: Partial<SetupData>) => {
        setSetupData(prev => {
            if (!prev) return null;
            const newSetupData = { ...prev, ...updatedData };
            
            const yearChanged = 'startYear' in updatedData && updatedData.startYear !== prev.startYear;
            const semestersChanged = 'semesters' in updatedData && JSON.stringify(updatedData.semesters?.sort()) !== JSON.stringify(prev.semesters.sort());

            if ((yearChanged || semestersChanged) && courseBank) {
                // FIX: Cast result of JSON.parse to ensure strong types.
                const newBank = JSON.parse(JSON.stringify(courseBank)) as CourseBank;
                // FIX: Explicitly cast flattened array to Course[] to handle type loss from JSON.parse.
                const coursesFromGrid = Object.values(planGrid).flatMap(s => Object.values(s)).flat() as Course[];
                coursesFromGrid.forEach((course: Course) => {
                    newBank[course.category].push(course);
                });
                setCourseBank(newBank);
                setPlanGrid(createEmptyGrid(newSetupData));
            }
            return newSetupData;
        });
    };
    
    const handleMoveCourse = (draggedInfo: DraggedCourseInfo, destination: { type: 'bank'; category: keyof CourseBank } | { type: 'grid'; year: string; semester: string }) => {
        const { course, source } = draggedInfo;
        
        // FIX: Cast result of JSON.parse to ensure strong types for newBank and newGrid.
        // This resolves type inference issues where array elements were treated as 'unknown',
        // causing errors when accessing properties or pushing to arrays.
        const newBank = JSON.parse(JSON.stringify(courseBank!)) as CourseBank;
        const newGrid = JSON.parse(JSON.stringify(planGrid)) as PlanGrid;

        if (source.type === 'bank') {
            // FIX: Explicitly cast to Course[] to allow safe property access on elements after JSON.parse.
            const courses = newBank[source.category] as Course[];
            const index = courses.findIndex((c) => c.id === course.id);
            if (index > -1) courses.splice(index, 1);
        } else {
            // FIX: Explicitly cast to Course[] to allow safe property access on elements after JSON.parse.
            const courses = newGrid[source.year][source.semester] as Course[];
            const index = courses.findIndex((c) => c.id === course.id);
            if (index > -1) courses.splice(index, 1);
        }
        
        if (destination.type === 'bank') {
            newBank[course.category].push(course);
        } else {
            newGrid[destination.year][destination.semester].push(course);
        }

        setCourseBank(newBank);
        setPlanGrid(newGrid);
    };

    const handleClearPlan = () => {
        if (!courseBank || !setupData) return;
        // FIX: Cast result of JSON.parse to ensure strong types.
        const newBank = JSON.parse(JSON.stringify(courseBank)) as CourseBank;
        // FIX: Explicitly cast flattened array to Course[] to handle type loss from JSON.parse.
        const coursesFromGrid = Object.values(planGrid).flatMap(s => Object.values(s)).flat() as Course[];
        coursesFromGrid.forEach((course: Course) => {
            newBank[course.category].push(course);
        });
        setCourseBank(newBank);
        setPlanGrid(createEmptyGrid(setupData));
    };

    const handleFillWithAI = async () => {
        if (!courseBank || !setupData) return;
        setIsAiLoading(true);
        setError(null);
        try {
            const allCourses = Object.values(courseBank).flat() as Course[];
            const courseMap = new Map(allCourses.map(c => [c.id, c]));
            const placements = await generateAISchedule(courseBank, setupData);
            
            const newGrid = createEmptyGrid(setupData);
            placements.forEach(p => {
                const course = courseMap.get(p.courseId);
                if (course && newGrid[p.year] && newGrid[p.year][p.semester]) {
                    newGrid[p.year][p.semester].push(course);
                }
            });
            setPlanGrid(newGrid);
            setCourseBank({ major: [], minor: [], genEd: [], elective: [] });

        } catch (err) {
            setError(err instanceof Error ? err.message : 'AI scheduling failed.');
        } finally {
            setIsAiLoading(false);
        }
    };

    const handleRegeneratePlan = async () => {
        if (!setupData) return;
        setIsLoading(true);
        setError(null);
        try {
            const courses = await generateCoursePlan(setupData.majors, setupData.minors);
            setCourseBank(courses);
            setPlanGrid(createEmptyGrid(setupData));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred during regeneration.');
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return <LoadingSpinner message="Generating your course list..." subMessage="This might take a moment." />;
    }
    if (error) {
        return <ErrorDisplay message={error} onRetry={handleReset} />;
    }
    if (view === 'planner' && setupData && courseBank) {
        return <Planner 
            setupData={setupData} 
            courseBank={courseBank} 
            planGrid={planGrid} 
            onMoveCourse={handleMoveCourse} 
            onUpdateSetupData={handleUpdateSetupData}
            onClearPlan={handleClearPlan}
            onFillWithAI={handleFillWithAI}
            isAiLoading={isAiLoading}
            onRegeneratePlan={handleRegeneratePlan}
            isLoading={isLoading}
        />;
    }

    return <SetupForm onSubmit={handleSetupSubmit} isLoading={isLoading} />;
}

export default App;
