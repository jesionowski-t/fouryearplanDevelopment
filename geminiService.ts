import { GoogleGenAI, Type } from '@google/genai';
import type { Course, CourseBank, PlanGrid, Semester, SetupData } from '../types';

const courseSchema = {
    type: Type.OBJECT,
    properties: {
        id: { type: Type.STRING, description: "A unique course ID, e.g., 'CS101'" },
        name: { type: Type.STRING, description: "The full name of the course, e.g., 'Introduction to Computer Science'" },
        credits: { type: Type.INTEGER, description: "The number of credit hours for the course, typically 3 or 4." },
        category: { type: Type.STRING, description: "The category of the course: 'major', 'minor', 'genEd', or 'elective'." }
    },
    required: ['id', 'name', 'credits', 'category'],
};

const courseBankSchema = {
    type: Type.OBJECT,
    properties: {
        major: { type: Type.ARRAY, description: "List of required major courses.", items: courseSchema },
        minor: { type: Type.ARRAY, description: "List of required minor courses.", items: courseSchema },
        genEd: { type: Type.ARRAY, description: "List of general education requirements.", items: courseSchema },
        elective: { type: Type.ARRAY, description: "List of potential elective courses.", items: courseSchema },
    },
    required: ['major', 'minor', 'genEd', 'elective'],
};

const coursePlacementSchema = {
    type: Type.OBJECT,
    properties: {
        courseId: { type: Type.STRING, description: "The ID of the course to be placed." },
        year: { type: Type.INTEGER, description: "The academic year for placement (e.g., 2024)." },
        semester: { type: Type.STRING, description: "The semester for placement (e.g., 'Fall', 'Spring')." },
    },
    required: ['courseId', 'year', 'semester'],
};

export const generateCoursePlan = async (majors: string, minors: string): Promise<CourseBank> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `You are an expert academic advisor AI for universities in the United States. Based on the following major(s) and minor(s), generate a comprehensive and typical list of required courses for a 4-year undergraduate degree.
    
    Major(s): ${majors}
    Minor(s): ${minors || 'None'}

    Categorize the courses into four distinct groups: 'major', 'minor', 'genEd', and 'elective'. Provide a realistic number of courses for a full degree plan.`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: courseBankSchema,
            },
        });
        
        // FIX: Trim whitespace from the response text before parsing JSON.
        const parsedJson = JSON.parse(response.text.trim());
        
        const categorizedBank: CourseBank = {
            major: parsedJson.major.map((c: any) => ({ ...c, category: 'major' })),
            minor: parsedJson.minor.map((c: any) => ({ ...c, category: 'minor' })),
            genEd: parsedJson.genEd.map((c: any) => ({ ...c, category: 'genEd' })),
            elective: parsedJson.elective.map((c: any) => ({ ...c, category: 'elective' })),
        };
        return categorizedBank;

    } catch (error) {
        console.error("Error generating course plan:", error);
        throw new Error("Failed to generate course plan from AI.");
    }
};

export const generateAISchedule = async (
    courseBank: CourseBank,
    setupData: SetupData
): Promise<{ courseId: string; year: number; semester: string }[]> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const allCourses = Object.values(courseBank).flat();
    const years = Array.from({ length: 4 }, (_, i) => setupData.startYear + i);

    const prompt = `You are an expert academic advisor AI. Your task is to create a balanced 4-year schedule from a given list of university courses.

    **Instructions:**
    1.  Place ALL of the provided courses into a schedule spanning 4 years, starting from the year ${setupData.startYear}.
    2.  The available semesters for each year are: ${setupData.semesters.join(', ')}.
    3.  Distribute the courses logically. Place introductory courses (e.g., '101', '100-level') in the earlier years.
    4.  Distribute the credit load as evenly as possible across the semesters.
    5.  Return a JSON array where each object represents a course placement. Do not return any other text or explanation.

    **Course List:**
    ${JSON.stringify(allCourses, null, 2)}

    **Academic Calendar:**
    -   Years: ${years.join(', ')}
    -   Semesters per year: ${setupData.semesters.join(', ')}
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: coursePlacementSchema,
                },
            },
        });
        
        // FIX: Trim whitespace from the response text before parsing JSON.
        return JSON.parse(response.text.trim());

    } catch (error) {
        console.error("Error generating AI schedule:", error);
        throw new Error("The AI failed to generate a schedule. Please try again.");
    }
};