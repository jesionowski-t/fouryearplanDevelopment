import React, { useState, useMemo, useRef } from 'react';
import type { SetupData, CourseBank, PlanGrid, Course, DraggedCourseInfo, Semester } from '../types';
import { SEMESTERS } from '../types';

declare const html2canvas: any;
declare const jspdf: any;

const CATEGORY_STYLES: { [key in keyof CourseBank]: { border: string, tagBg: string, tagText: string } } = {
    major: { border: 'border-blue-500', tagBg: 'bg-blue-100 dark:bg-blue-900/50', tagText: 'text-blue-700 dark:text-blue-300' },
    minor: { border: 'border-green-500', tagBg: 'bg-green-100 dark:bg-green-900/50', tagText: 'text-green-700 dark:text-green-300' },
    genEd: { border: 'border-yellow-500', tagBg: 'bg-yellow-100 dark:bg-yellow-900/50', tagText: 'text-yellow-700 dark:text-yellow-300' },
    elective: { border: 'border-purple-500', tagBg: 'bg-purple-100 dark:bg-purple-900/50', tagText: 'text-purple-700 dark:text-purple-300' },
};

const MagicalAnimationOverlay: React.FC = () => {
    const sparkles = Array.from({ length: 40 });
    return (
        <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm rounded-lg z-20 overflow-hidden flex items-center justify-center">
            {sparkles.map((_, i) => {
                const style = {
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    animation: `sparkle-animation ${Math.random() * 1.5 + 0.8}s infinite`,
                    animationDelay: `${Math.random() * 2.3}s`,
                };
                return <div key={i} className="sparkle" style={style} />;
            })}
             <div className="text-center">
                <p className="text-3xl font-bold text-white drop-shadow-lg animate-pulse">✨ Let the magic happen... ✨</p>
                <p className="text-white/80 drop-shadow-lg mt-2">Our AI is building your perfect schedule.</p>
            </div>
        </div>
    );
};

const CourseCard: React.FC<{ course: Course, onDragStart: (e: React.DragEvent<HTMLDivElement>, info: DraggedCourseInfo) => void, sourceInfo: DraggedCourseInfo['source'] }> = ({ course, onDragStart, sourceInfo }) => {
    const style = CATEGORY_STYLES[course.category];
    const categoryNames = {
        major: 'Major',
        minor: 'Minor',
        genEd: 'General Ed',
        elective: 'Elective'
    };

    return (
        <div
            draggable
            onDragStart={(e) => onDragStart(e, { course, source: sourceInfo })}
            className={`p-3 rounded-lg shadow-sm cursor-grab active:cursor-grabbing mb-2 bg-white dark:bg-gray-700/60 border-l-4 ${style.border} transition-transform transform hover:scale-105`}
        >
            <div className="font-bold text-sm text-gray-900 dark:text-gray-100">{course.name}</div>
            <div className="flex justify-between items-center mt-2">
                <span className="text-xs text-gray-600 dark:text-gray-400">{course.id} | {course.credits} Credits</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${style.tagBg} ${style.tagText}`}>
                    {categoryNames[course.category]}
                </span>
            </div>
        </div>
    );
};

const AvailableCourses: React.FC<{
    bank: CourseBank,
    onDragStart: (e: React.DragEvent<HTMLDivElement>, info: DraggedCourseInfo) => void,
    onDrop: (e: React.DragEvent<HTMLDivElement>) => void,
    onDragOver: (e: React.DragEvent<HTMLDivElement>) => void,
    onClose: () => void,
}> = ({ bank, onDragStart, onDrop, onDragOver, onClose }) => (
    <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-800 rounded-r-lg lg:rounded-lg shadow-inner flex flex-col h-full overflow-hidden">
         <div className="flex justify-between items-center mb-4 flex-shrink-0">
            <h2 className="text-xl font-bold">Available Courses</h2>
            <button onClick={onClose} className="lg:hidden p-1 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
        <div 
          className="flex-grow overflow-y-auto"
          onDrop={onDrop}
          onDragOver={onDragOver}
          data-drop-type="bank"
        >
            {Object.entries(bank).map(([category, courses]) => (
                <div key={category}>
                    <h3 className="font-semibold text-lg capitalize mb-2 text-gray-700 dark:text-gray-300 sticky top-0 bg-gray-50 dark:bg-gray-800 py-1 z-10">{category.replace('genEd', 'General Ed')}</h3>
                    <div className="mb-4 min-h-[50px]">
                    {(courses as Course[]).map(course => (
                        <CourseCard key={course.id} course={course} onDragStart={onDragStart} sourceInfo={{ type: 'bank', category: category as keyof CourseBank }}/>
                    ))}
                    </div>
                </div>
            ))}
        </div>
    </div>
);

const PlanDetails: React.FC<{ 
    setupData: SetupData, 
    onUpdateSetupData: (data: Partial<SetupData>) => void,
    onRegeneratePlan: () => void,
    isLoading: boolean,
}> = ({ setupData, onUpdateSetupData, onRegeneratePlan, isLoading }) => {
    const [isOpen, setIsOpen] = useState(false);

    const handleSemesterChange = (semester: Semester) => {
        const newSemesters = new Set(setupData.semesters);
        if (newSemesters.has(semester)) {
            newSemesters.delete(semester);
        } else {
            newSemesters.add(semester);
        }
        // FIX: Explicitly type sort arguments to fix type inference issue.
        const sortedSemesters = Array.from(newSemesters).sort((a: Semester, b: Semester) => SEMESTERS.indexOf(a) - SEMESTERS.indexOf(b));
        onUpdateSetupData({ semesters: sortedSemesters });
    };

    return (
        <div className="bg-white dark:bg-gray-800/50 rounded-lg shadow-md mb-4 sm:mb-6">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full text-left p-4 font-bold text-lg flex justify-between items-center">
                Plan Details
                <svg className={`w-5 h-5 transition-transform transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
            {isOpen && (
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Plan Name</label>
                        <input type="text" value={setupData.planName} onChange={e => onUpdateSetupData({ planName: e.target.value })} className="mt-1 block w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"/>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Major(s)</label>
                        <input type="text" value={setupData.majors} onChange={e => onUpdateSetupData({ majors: e.target.value })} className="mt-1 block w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"/>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Minor(s)</label>
                        <input type="text" value={setupData.minors} onChange={e => onUpdateSetupData({ minors: e.target.value })} className="mt-1 block w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"/>
                    </div>
                     <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Year</label>
                        <input type="number" value={setupData.startYear} onChange={e => onUpdateSetupData({ startYear: parseInt(e.target.value) })} className="mt-1 block w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"/>
                    </div>
                    <div className="md:col-span-2">
                         <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Semesters</label>
                        <div className="flex flex-wrap gap-4">
                            {SEMESTERS.map(semester => (
                                <label key={semester} className="flex items-center p-3 w-auto bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 has-[:checked]:bg-indigo-50 has-[:checked]:border-indigo-400 dark:has-[:checked]:bg-indigo-900/50 dark:has-[:checked]:border-indigo-600 transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={setupData.semesters.includes(semester)}
                                        onChange={() => handleSemesterChange(semester)}
                                        className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                                    />
                                    <span className="ml-3 text-sm font-medium text-gray-800 dark:text-gray-200">{semester}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                     <button onClick={onRegeneratePlan} disabled={isLoading} className="md:col-span-2 w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed">
                        {isLoading ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        ) : (
                            'Regenerate Course List'
                        )}
                    </button>
                </div>
            )}
        </div>
    );
};

interface PlannerProps {
    setupData: SetupData;
    courseBank: CourseBank;
    planGrid: PlanGrid;
    onMoveCourse: (info: DraggedCourseInfo, destination: { type: 'bank'; category: keyof CourseBank } | { type: 'grid'; year: string; semester: string }) => void;
    onUpdateSetupData: (data: Partial<SetupData>) => void;
    onClearPlan: () => void;
    onFillWithAI: () => void;
    isAiLoading: boolean;
    onRegeneratePlan: () => void;
    isLoading: boolean;
}

export const Planner: React.FC<PlannerProps> = ({ setupData, courseBank, planGrid, onMoveCourse, onUpdateSetupData, onClearPlan, onFillWithAI, isAiLoading, onRegeneratePlan, isLoading }) => {
    const [draggedItem, setDraggedItem] = useState<DraggedCourseInfo | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const [isCourseBankOpen, setIsCourseBankOpen] = useState(false);
    const plannerGridRef = useRef<HTMLDivElement>(null);

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, info: DraggedCourseInfo) => {
        setDraggedItem(info);
        e.dataTransfer.effectAllowed = 'move';
        // When a drag starts on mobile, close the sidebar to reveal the drop targets.
        if (isCourseBankOpen) {
            setIsCourseBankOpen(false);
        }
    };
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (!draggedItem) return;
        const target = e.currentTarget;
        const dropType = target.dataset.dropType;
        if (dropType === 'grid') {
            onMoveCourse(draggedItem, { type: 'grid', year: target.dataset.year!, semester: target.dataset.semester! });
        } else if (dropType === 'bank') {
            onMoveCourse(draggedItem, { type: 'bank', category: draggedItem.course.category });
        }
        setDraggedItem(null);
    };

    const { totalCreditsInGrid, totalCreditsInBank } = useMemo(() => {
        // FIX: Explicitly type reduce arguments 'sum' and 'course' to fix type inference issue.
        const inGrid = Object.values(planGrid).flatMap(s => Object.values(s)).flat().reduce((sum: number, course: Course) => sum + course.credits, 0);
        const inBank = Object.values(courseBank).flat().reduce((sum: number, course: Course) => sum + course.credits, 0);
        return { totalCreditsInGrid: inGrid, totalCreditsInBank: inBank };
    }, [planGrid, courseBank]);
    
    const totalCredits = totalCreditsInGrid + totalCreditsInBank;
    const progress = totalCredits > 0 ? (totalCreditsInGrid / totalCredits) * 100 : 0;

    const handleExportPDF = async () => {
        setIsExporting(true);
        try {
            const { jsPDF } = jspdf;
            const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    
            let y = 20;
            const pageHeight = doc.internal.pageSize.height;
            const pageWidth = doc.internal.pageSize.width;
            const margin = 15;
            const lineHeight = 5;
            const titleFontSize = 18;
            const headerFontSize = 14;
            const subHeaderFontSize = 12;
            const bodyFontSize = 10;
    
            const checkPageBreak = (spaceNeeded: number) => {
                if (y + spaceNeeded > pageHeight - margin) {
                    doc.addPage();
                    y = margin;
                }
            };
    
            // Title
            doc.setFontSize(titleFontSize);
            doc.setFont('helvetica', 'bold');
            doc.text(setupData.planName, pageWidth / 2, y, { align: 'center' });
            y += 8;
    
            // Subtitle
            doc.setFontSize(bodyFontSize);
            doc.setFont('helvetica', 'normal');
            doc.text(`${setupData.majors} | ${setupData.minors || 'No Minor'}`, pageWidth / 2, y, { align: 'center' });
            y += 15;
            
            // Plan Grid
            for (const [year, yearData] of Object.entries(planGrid)) {
                checkPageBreak(15);
                doc.setFontSize(headerFontSize);
                doc.setFont('helvetica', 'bold');
                doc.text(`Year ${parseInt(year) - setupData.startYear + 1} (${year}-${parseInt(year) + 1})`, margin, y);
                y += 8;
    
                for (const semester of setupData.semesters) {
                    const courses = yearData[semester] || [];
                    if (courses.length > 0) {
                        checkPageBreak(10 + courses.length * lineHeight);
                        doc.setFontSize(subHeaderFontSize);
                        doc.setFont('helvetica', 'italic');
                        doc.text(semester, margin + 5, y);
                        y += 7;
    
                        doc.setFontSize(bodyFontSize);
                        doc.setFont('helvetica', 'normal');
                        for (const course of courses) {
                            checkPageBreak(lineHeight);
                            const courseText = `• ${course.id}: ${course.name} (${course.credits} Credits)`;
                            doc.text(courseText, margin + 10, y);
                            y += lineHeight;
                        }
                        y += 5; // Add space after semester block
                    }
                }
                y += 5; // Add space after year block
            }
            
            doc.save(`${setupData.planName.replace(/\s+/g, '_')}_plan.pdf`);
    
        } catch (error) {
            console.error("Failed to export PDF:", error);
            alert("There was an error creating the PDF.");
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="h-screen w-full flex flex-col p-2 sm:p-4 md:p-6 lg:p-8 bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
            <header className="flex-shrink-0 mb-4 sm:mb-6 flex flex-wrap justify-between items-center gap-4">
                <h1 className="text-2xl sm:text-3xl font-bold">Four-Year Plan</h1>
                <div className="flex items-center gap-2 sm:gap-4">
                     <button 
                        onClick={() => setIsCourseBankOpen(true)}
                        className="lg:hidden inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-800 dark:text-gray-200 bg-gray-200 dark:bg-gray-700 rounded-lg shadow-md hover:bg-gray-300 dark:hover:bg-gray-600 transition"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                           <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a1 1 0 011-1h14a1 1 0 110 2H3a1 1 0 01-1-1z" />
                        </svg>
                        Courses
                    </button>
                     <button onClick={handleExportPDF} disabled={isExporting} className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg shadow-md hover:bg-indigo-700 transition disabled:bg-indigo-400">
                         {isExporting ? 'Exporting...' : 'Export PDF'}
                    </button>
                </div>
            </header>
            <main className="flex-grow flex flex-col lg:flex-row gap-4 md:gap-6 lg:gap-8 overflow-hidden">
                <aside className={`
                    fixed inset-y-0 left-0 z-40
                    w-full max-w-xs sm:max-w-sm
                    lg:w-1/4 lg:max-w-none
                    xl:w-1/5
                    lg:static lg:inset-auto 
                    transform transition-transform duration-300 ease-in-out
                    ${isCourseBankOpen ? 'translate-x-0' : '-translate-x-full'}
                    lg:translate-x-0
                `}>
                    <AvailableCourses 
                        bank={courseBank} 
                        onDragStart={handleDragStart} 
                        onDrop={handleDrop} 
                        onDragOver={handleDragOver}
                        onClose={() => setIsCourseBankOpen(false)}
                    />
                </aside>
                 {isCourseBankOpen && (
                    <div 
                        onClick={() => setIsCourseBankOpen(false)}
                        className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                        aria-hidden="true"
                    ></div>
                )}
                <div className="flex-grow w-full lg:w-3/4 xl:w-4/5 flex flex-col overflow-hidden">
                    <PlanDetails setupData={setupData} onUpdateSetupData={onUpdateSetupData} onRegeneratePlan={onRegeneratePlan} isLoading={isLoading} />
                    <div className="flex-grow overflow-y-auto relative" id="planner-grid-container">
                        {isAiLoading && <MagicalAnimationOverlay />}
                        <div ref={plannerGridRef} className={`space-y-6 md:space-y-8 p-1 transition-all duration-300 ${isAiLoading ? 'blur-sm pointer-events-none' : ''}`}>
                            {/* Plan Header */}
                            <div className="bg-white dark:bg-gray-800/50 p-4 rounded-lg shadow-md">
                                <h2 className="text-xl sm:text-2xl font-bold">{setupData.planName}</h2>
                                <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">
                                    <span className="font-semibold">Major(s):</span> {setupData.majors} | <span className="font-semibold">Minor(s):</span> {setupData.minors || 'None'}
                                </p>
                                <div className="mt-4">
                                    <div className="flex justify-between mb-1">
                                        <span className="text-base font-medium text-indigo-700 dark:text-white">Plan Progress</span>
                                        <span className="text-sm font-medium text-indigo-700 dark:text-white">{totalCreditsInGrid} / {totalCredits} Credits</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                                        <div className="bg-indigo-600 h-2.5 rounded-full" style={{ width: `${progress}%` }}></div>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-4 mt-4">
                                    <button onClick={onClearPlan} className="px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-lg shadow-md hover:bg-red-700 transition">Clear Plan</button>
                                    <button
                                        onClick={onFillWithAI}
                                        disabled={isAiLoading}
                                        className="inline-flex items-center justify-center px-5 py-2 text-sm font-semibold text-white rounded-lg shadow-md transition hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed
                                                   bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500"
                                    >
                                        <span className="relative flex items-center gap-2">
                                            {isAiLoading ? (
                                                <>
                                                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                    AI is Scheduling...
                                                </>
                                            ) : (
                                                '✨ Auto-fill with AI'
                                            )}
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* Years Grid */}
                            {Object.entries(planGrid).map(([year, yearData]) => (
                                <div key={year} className="p-3 sm:p-4 rounded-lg bg-white dark:bg-gray-800/50 shadow-md">
                                    <h3 className="text-lg sm:text-xl font-bold mb-4">
                                        Year {parseInt(year) - setupData.startYear + 1} <span className="text-base font-normal text-gray-500 dark:text-gray-400">({year} - {parseInt(year) + 1})</span>
                                    </h3>
                                    <div className={`grid grid-cols-1 md:grid-cols-2 ${setupData.semesters.length > 2 ? 'xl:grid-cols-3' : 'lg:grid-cols-2'} gap-4 md:gap-6`}>
                                        {setupData.semesters.map(semester => {
                                            const courses = yearData[semester] || [];
                                            const totalCredits = courses.reduce((sum, course) => sum + course.credits, 0);
                                            return (
                                                <div
                                                    key={semester}
                                                    className="p-3 sm:p-4 rounded-lg bg-gray-100 dark:bg-gray-700/50 shadow-inner"
                                                    onDrop={handleDrop}
                                                    onDragOver={handleDragOver}
                                                    data-drop-type="grid"
                                                    data-year={year}
                                                    data-semester={semester}
                                                >
                                                    <div className="flex justify-between items-center mb-3">
                                                        <h4 className="text-base sm:text-lg font-semibold">{semester}</h4>
                                                        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{totalCredits} Credits</span>
                                                    </div>
                                                    <div className="min-h-[100px] space-y-2">
                                                        {courses.map(course => (
                                                            <CourseCard
                                                                key={course.id}
                                                                course={course}
                                                                onDragStart={handleDragStart}
                                                                sourceInfo={{ type: 'grid', year, semester }}
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};