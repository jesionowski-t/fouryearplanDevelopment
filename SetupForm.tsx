import React, { useState } from 'react';
import type { SetupData, Semester } from '../types';
import { SEMESTERS } from '../types';

interface SetupFormProps {
    onSubmit: (data: SetupData) => void;
    isLoading: boolean;
}

const GraduationCapIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-indigo-500" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.342.119l3.396 2.037a.998.998 0 01.52.001l3.396-2.037a.999.999 0 01.342-.12l2.854-1.129a1 1 0 000-1.84l-7-3zM5 9.449l-3 1.125V15a1 1 0 001 1h2a1 1 0 001-1v-4.426l-1-.375zM15 9.449l-1 .375V15a1 1 0 001 1h2a1 1 0 001-1v-4.426l-3-1.125zM10 12.451l-3.396-2.037-.604.227L10 12.451l3.396-2.037-.604-.227L10 12.451zM10 15a1 1 0 00-1 1v.01a1 1 0 102 0V16a1 1 0 00-1-1z" />
    </svg>
);

export const SetupForm: React.FC<SetupFormProps> = ({ onSubmit, isLoading }) => {
    const [planName, setPlanName] = useState('');
    const [majors, setMajors] = useState('');
    const [minors, setMinors] = useState('');
    const [startYear, setStartYear] = useState(new Date().getFullYear());
    const [selectedSemesters, setSelectedSemesters] = useState<Set<Semester>>(new Set(['Fall', 'Spring']));

    const handleSemesterChange = (semester: Semester) => {
        setSelectedSemesters(prev => {
            const newSet = new Set(prev);
            if (newSet.has(semester)) {
                newSet.delete(semester);
            } else {
                newSet.add(semester);
            }
            return newSet;
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (planName && majors && startYear && selectedSemesters.size > 0) {
            // FIX: Explicitly type sort arguments to fix type inference issue.
            const sortedSemesters = Array.from(selectedSemesters).sort((a: Semester, b: Semester) => SEMESTERS.indexOf(a) - SEMESTERS.indexOf(b));
            onSubmit({
                planName,
                majors,
                minors,
                startYear,
                semesters: sortedSemesters,
            });
        } else {
            alert('Please fill in all required fields and select at least one semester.');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-2 sm:p-4">
            <div className="w-full max-w-lg bg-white dark:bg-gray-800 shadow-2xl rounded-2xl p-6 md:p-8 space-y-6 sm:space-y-8 transform transition-all hover:scale-105 duration-300">
                <div className="text-center space-y-4">
                    <div className="flex justify-center">
                        <GraduationCapIcon />
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Academic Path Planner</h1>
                    <p className="text-gray-600 dark:text-gray-400">Let's build your road to graduation. Fill out the details below to get started.</p>
                </div>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <input type="text" value={planName} onChange={e => setPlanName(e.target.value)} placeholder="e.g., My Engineering Degree" className="mt-1 block w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500" required />
                    <input type="text" value={majors} onChange={e => setMajors(e.target.value)} placeholder="e.g., Computer Science" className="mt-1 block w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500" required />
                    <input type="text" value={minors} onChange={e => setMinors(e.target.value)} placeholder="e.g., Mathematics (Optional)" className="mt-1 block w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500" />
                    <input type="number" value={startYear} onChange={e => setStartYear(parseInt(e.target.value))} placeholder="Starting Year" className="mt-1 block w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500" required />
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Semesters per Year</label>
                        <div className="flex flex-wrap gap-4">
                            {SEMESTERS.map(semester => (
                                <label key={semester} className="flex items-center p-3 w-auto bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 has-[:checked]:bg-indigo-50 has-[:checked]:border-indigo-400 dark:has-[:checked]:bg-indigo-900/50 dark:has-[:checked]:border-indigo-600 transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={selectedSemesters.has(semester)}
                                        onChange={() => handleSemesterChange(semester)}
                                        className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                                    />
                                    <span className="ml-3 text-sm font-medium text-gray-800 dark:text-gray-200">{semester}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed">
                        {isLoading ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        ) : (
                            'Generate My Course Plan'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};