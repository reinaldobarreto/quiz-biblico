import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateFinalScenarioImage(type: 'paradise' | 'study', participantType: 'individual' | 'group'): Promise<string | null> {
  const prompt = type === 'paradise' 
    ? "A high-quality, realistic photograph of a diverse community of people of all ages (children, adults, elderly) living in harmony in a beautiful, lush paradise garden with vibrant flowers, trees, and a clear blue sky. Everyone is smiling and peaceful. Cinematic lighting, 4k resolution."
    : participantType === 'group'
      ? "A realistic photograph of a group of people sitting at a large wooden table in a study room. The table is covered with newspapers, various books, and Bibles (grey cover with 'Tradução do Novo Mundo' in Portuguese). The atmosphere is studious and calm. Natural lighting from a window."
      : "A realistic photograph of a person sitting at a wooden table in a study room. The table is covered with newspapers, various books, and a grey Bible with 'Tradução do Novo Mundo' written on it. The atmosphere is studious and calm. Natural lighting from a window.";

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: prompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9",
          imageSize: "1K"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Error generating image:", error);
    return null;
  }
}
