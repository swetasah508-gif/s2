import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: Request) {
  try {
    const { prompt } = await req.json();

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are an AI task assistant. Breakdown the goal: "${prompt}". 
Format EACH suggested subtask strictly as a single JSON object inside a JSON array. 
Each object must have these keys:
- "text": string description of the subtask
- "priority": one of ["High", "Medium", "Low"]
- "category": one of ["Work", "Personal", "Study", "Health"]

Return ONLY a raw JSON array like this without markdown block formatting:
[{"text": "Subtask 1", "priority": "High", "category": "Work"}]`,
    });

    return NextResponse.json({ result: response.text });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to generate AI response' }, { status: 500 });
  }
}