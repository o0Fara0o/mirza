import { GoogleGenAI, Modality, GenerateContentResponse, Type, Chat } from "@google/genai";
import { SegmentationMask } from '../features/pixshop/types';
import { Asset, GeneratedCharacter, GeneratedScene, SeparationSuggestion } from "../types";

const GEMINI_API_KEY = process.env.VITE_GEMINI_API_KEY;

// Validate API key format
const isValidApiKey = (key: string | undefined): boolean => {
    return typeof key === 'string' && key.startsWith('AIza');
};

if (!isValidApiKey(GEMINI_API_KEY)) {
    console.error("Invalid or missing Gemini API key. Please check your .env file.");
    throw new Error("API key configuration error");
}

const ai = new GoogleGenAI({ 
    apiKey: GEMINI_API_KEY
});

// Health check function to verify API connection
export const checkApiConnection = async (): Promise<boolean> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: 'Respond with "OK" if you can read this.'
        });
        return response.text.includes('OK');
    } catch (error) {
        console.error('API Connection check failed:', error);
        return false;
    }
};

// Re-export Chat type for use in components
export type { Chat };

// --- FILE UTILS ---

/**
 * Reads a File object and returns its content as a Data URL.
 */
export const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Failed to read the selected file."));
        reader.readAsDataURL(file);
    });
};

/**
 * Reads a File object and returns its content as text.
 */
export const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Failed to read the selected file."));
        reader.readAsText(file);
    });
};


/**
 * Converts a Data URL string into a File object.
 */
export const dataUrlToFile = async (dataUrl: string, filename: string): Promise<File> => {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], filename, { type: blob.type });
};


// --- TEXT GENERATION ---

/**
 * Generates text from a prompt in a streaming fashion.
 */
export async function* generateTextStream(prompt: string, model: string, systemInstruction?: string) {
    if (!prompt || !prompt.trim()) {
        throw new Error("Prompt cannot be empty.");
    }
    const stream = await ai.models.generateContentStream({
        model: model,
        contents: prompt,
        config: {
            ...(systemInstruction && { systemInstruction }),
        }
    });

    for await (const chunk of stream) {
        yield chunk;
    }
}

/**
 * Generates structured JSON output from a prompt based on a provided schema.
 */
export const generateSuggestionsJSON = async (prompt: string, schema: any): Promise<any> => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema,
        },
    });
    return JSON.parse(response.text);
};

/**
 * Generates a script based on a collection of context assets (characters, scenes).
 */
export const generateScriptFromContext = async (contextAssets: Asset[]): Promise<string> => {
    let prompt = "You are an expert screenwriter. Write a short script scene based on the following elements.\n\n";

    const characters = contextAssets.filter(a => a.type === 'character');
    const scenes = contextAssets.filter(a => a.type === 'scene');

    if (scenes.length > 0) {
        prompt += `--- SCENE SETTING ---\n`;
        scenes.forEach(scene => {
            prompt += `Location: ${scene.name}\nDescription: ${scene.description}\n\n`;
        });
    }

    if (characters.length > 0) {
        prompt += `--- CHARACTERS INVOLVED ---\n`;
        characters.forEach(char => {
            prompt += `Name: ${char.name}\nDescription: ${char.description}\n\n`;
        });
    }

    prompt += `--- SCRIPT INSTRUCTIONS ---\nWrite a script where the characters interact within the scene. The script should be formatted correctly with character names, dialogue, and action lines. Keep it concise and focused on a single interaction.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });

    return response.text;
};


// --- IMAGE GENERATION & EDITING ---

/**
 * Generates a new image from a text prompt.
 */
export const generateImage = async (prompt: string): Promise<string> => {
    if (!prompt || !prompt.trim()) {
        throw new Error("Prompt cannot be empty for image generation.");
    }

    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/png',
            aspectRatio: '16:9',
        },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
        return `data:image/png;base64,${response.generatedImages[0].image.imageBytes}`;
    }

    throw new Error("Image generation failed to return an image.");
};

/**
 * Edits an existing image based on a text prompt.
 */
export const editImage = async (prompt: string, base64ImageData: string, mimeType: string, systemInstruction?: string): Promise<{ editedImage: string | null; responseText: string | null }> => {
    const contents: any = {
        parts: [
            {
                inlineData: {
                    data: base64ImageData,
                    mimeType: mimeType,
                },
            },
        ],
    };

    if (prompt) {
        contents.parts.push({ text: prompt });
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents,
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
            ...(systemInstruction && { systemInstruction }),
        },
    });

    let editedImage: string | null = null;
    let responseText: string | null = null;

    if (response.candidates && response.candidates.length > 0) {
        for (const part of response.candidates[0].content.parts) {
            // FIX: The `data` property of `inlineData` can be undefined. Added a check to prevent a runtime error where the base64 string could be "undefined".
            if (part.inlineData && part.inlineData.data) {
                editedImage = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            } else if (part.text) {
                responseText = part.text;
            }
        }
    }
    
    return { editedImage, responseText };
};


/**
 * Applies a local retouch to an image based on a prompt and coordinates.
 */
export const applyRetouch = async (imageFile: File, prompt: string, editPoint: { x: number; y: number }): Promise<string> => {
    const dataUrl = await readFileAsDataURL(imageFile);
    const base64 = dataUrl.split(',')[1];
    const mimeType = dataUrl.match(/data:(.+);base64/)?.[1] || 'image/png';
    const fullPrompt = `${prompt} at the coordinates x: ${editPoint.x}, y: ${editPoint.y}.`;

    const { editedImage } = await editImage(fullPrompt, base64, mimeType, "You are a helpful photo retouching assistant.");
    if (editedImage) return editedImage;
    throw new Error("Retouch operation failed to return an image.");
};

/**
 * Applies a global color/lighting adjustment to an image.
 */
export const applyAdjustment = async (imageFile: File, prompt: string): Promise<string> => {
    const dataUrl = await readFileAsDataURL(imageFile);
    const base64 = dataUrl.split(',')[1];
    const mimeType = dataUrl.match(/data:(.+);base64/)?.[1] || 'image/png';

    const { editedImage } = await editImage(prompt, base64, mimeType, "You are an expert photo editor. Apply only the requested global adjustment.");
    if (editedImage) return editedImage;
    throw new Error("Adjustment operation failed to return an image.");
};

/**
 * Applies a stylistic filter to an image.
 */
export const applyFilter = async (imageFile: File, prompt: string): Promise<string> => {
    const dataUrl = await readFileAsDataURL(imageFile);
    const base64 = dataUrl.split(',')[1];
    const mimeType = dataUrl.match(/data:(.+);base64/)?.[1] || 'image/png';

    const { editedImage } = await editImage(prompt, base64, mimeType, "You are an expert photo editor. Apply the requested stylistic filter to the entire image.");
    if (editedImage) return editedImage;
    throw new Error("Filter operation failed to return an image.");
};

/**
 * Performs co-drawing on an image based on user drawings and a prompt.
 */
export const coDrawImage = async (prompt: string, base64ImageData: string, mimeType: string): Promise<{ editedImage: string | null }> => {
    const { editedImage } = await editImage(prompt, base64ImageData, mimeType, "You are a helpful co-drawing assistant. The user has drawn on an image and provided instructions. Fulfill their request based on the drawings and text.");
    return { editedImage };
};

/**
 * Generates segmentation masks for objects in an image.
 */
export const segmentImage = async (imageFile: File): Promise<SegmentationMask[]> => {
    const dataUrl = await readFileAsDataURL(imageFile);
    const base64 = dataUrl.split(',')[1];
    const mimeType = dataUrl.match(/data:(.+);base64/)?.[1] || 'image/png';

    const prompt = "Identify the distinct objects in this image. For each object, provide its label, its normalized bounding box coordinates [xmin, ymin, xmax, ymax], and a black and white segmentation mask image where the object is white and the background is black. The response should contain a single text part with a JSON array of the labels and boxes, followed by the corresponding mask image parts in the same order.";
    
    // FIX: Using an `any` type for the `contents` object to bypass a complex TypeScript
    // type inference issue with the Gemini SDK's `generateContent` method, which is a
    // pattern used elsewhere in this service file.
    const contents: any = { parts: [{ inlineData: { data: base64, mimeType } }, { text: prompt }] };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents,
        config: { responseModalities: [Modality.IMAGE, Modality.TEXT] }
    });

    let textPartContent = '';
    const imageParts: {data: string, mimeType: string}[] = [];
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.text) textPartContent += part.text;
// FIX: The type of `part.inlineData` has an optional `data` property, which is not assignable to `imageParts` where `data` is required. Create a new object to satisfy the type.
        else if (part.inlineData && part.inlineData.data) imageParts.push({ data: part.inlineData.data, mimeType: part.inlineData.mimeType });
    }
    if (!textPartContent || imageParts.length === 0) return [];

    try {
        const jsonText = textPartContent.substring(textPartContent.indexOf('['), textPartContent.lastIndexOf(']') + 1);
        const metadata: { label: string, box_2d: [number, number, number, number] }[] = JSON.parse(jsonText);
        if (metadata.length !== imageParts.length) return [];
        return metadata.map((meta, index) => ({ ...meta, mask: `data:${imageParts[index].mimeType};base64,${imageParts[index].data}` }));
    } catch (e) {
        console.error("Failed to parse segmentation response:", e);
        return [];
    }
};

/**
 * Composites an object image onto a scene image at specific coordinates.
 */
export const generateCompositeImage = async (objectFile: File, sceneFile: File, coords: { xPercent: number; yPercent: number; }, additionalPrompt: string): Promise<string> => {
    const [objectDataUrl, sceneDataUrl] = await Promise.all([readFileAsDataURL(objectFile), readFileAsDataURL(sceneFile)]);
    const [sceneBase64, objectBase64] = [sceneDataUrl.split(',')[1], objectDataUrl.split(',')[1]];
    const [sceneMime, objectMime] = [sceneDataUrl.match(/data:(.+);base64/)?.[1] || 'image/png', objectDataUrl.match(/data:(.+);base64/)?.[1] || 'image/png'];
    const prompt = `Seamlessly composite the provided object image onto the scene image at coordinates ${coords.xPercent.toFixed(2)}% from the left and ${coords.yPercent.toFixed(2)}% from the top. The object should be realistically integrated, with appropriate lighting, shadows, and perspective. ${additionalPrompt}`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: { parts: [{ inlineData: { data: sceneBase64, mimeType: sceneMime } }, { inlineData: { data: objectBase64, mimeType: objectMime } }, { text: prompt }] },
        config: { responseModalities: [Modality.IMAGE, Modality.TEXT] }
    });

    // FIX: The `data` property of `inlineData` can be undefined. Added a check to prevent a runtime error where the base64 string could be "undefined".
    const imagePart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (imagePart?.inlineData?.data) return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
    throw new Error("Fusion failed to return an image.");
};


// --- VIDEO GENERATION ---

/**
 * Generates a video from a prompt and an optional starting image.
 */
export const generateVideo = async (prompt: string, imagePayload: { base64: string; mimeType: string } | null, onProgress: (message: string) => void, signal: AbortSignal): Promise<string> => {
    onProgress("Starting video generation job...");
    const generateVideosParams: any = { model: 'veo-2.0-generate-001', prompt, config: { numberOfVideos: 1 } };
    if (imagePayload) generateVideosParams.image = { imageBytes: imagePayload.base64, mimeType: imagePayload.mimeType };
    
    let operation = await ai.models.generateVideos(generateVideosParams);
    onProgress("Job submitted. Waiting for completion... This can take a few minutes.");

    const checkStatus = async (): Promise<string> => {
        if (signal.aborted) throw new Error("Operation cancelled by user.");
        await new Promise(resolve => setTimeout(resolve, 10000));
        if (signal.aborted) throw new Error("Operation cancelled by user.");

        operation = await ai.operations.getVideosOperation({ operation });

        if (operation.done) {
            const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
            if (!downloadLink) throw new Error("Video generation finished but no video URL was found.");
            
            onProgress("Fetching video data...");
            const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
            if (!response.ok) throw new Error(`Failed to download video: ${response.statusText}`);
            
            const blob = await response.blob();
            return URL.createObjectURL(blob);
        } else {
            onProgress(`Still processing... (${((operation.metadata?.progressPercentage as number) || 0).toFixed(0)}%)`);
            return checkStatus();
        }
    };
    return checkStatus();
};

// --- CHAT & VOICE ---

/**
 * Creates a new chat session with a system instruction.
 */
export const createChatSession = (model: string, systemInstruction: string): Chat => {
    return ai.chats.create({ model, config: { systemInstruction } });
};

// --- PAST FORWARD ---

export const generateAlbumCardPrompts = async (themePrompt: string): Promise<{ title: string; prompt: string }[]> => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Based on the theme "${themePrompt}", generate 3 creative and distinct photo prompts for the "Past Forward" experience. For each, provide a short, catchy title and a detailed visual prompt. The visual prompt must include the phrase "The person from the photo" to indicate where the user's uploaded image should be inserted.`,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    prompts: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                title: { type: Type.STRING },
                                prompt: { type: Type.STRING }
                            }
                        }
                    }
                }
            }
        }
    });
    return JSON.parse(response.text).prompts || [];
};

export const generateAlbumImage = async (baseImage: string, prompt: string): Promise<string> => {
    const base64 = baseImage.split(',')[1];
    const mimeType = baseImage.match(/data:(.+);base64/)?.[1] || 'image/png';
    const { editedImage } = await editImage(prompt, base64, mimeType);
    if (editedImage) return editedImage;
    throw new Error("Failed to generate album image.");
};

// --- STORY CREATOR ---

export const describeImageForStory = async (base64ImageData: string, mimeType: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                {
                    inlineData: { data: base64ImageData, mimeType },
                },
                {
                    text: 'Describe this image vividly, focusing on elements that could inspire a story. What is happening? What could happen next? Who might be involved? Write it as a "braindump" of creative ideas.',
                },
            ],
        },
    });
    return response.text;
};

export const proposeSeparationPlan = async (base64ImageData: string, mimeType: string): Promise<SeparationSuggestion[]> => {
    const prompt = "Analyze the provided image and propose a plan for separating the main characters AND key objects into distinct assets. Identify up to 2 characters and 2 objects. For each, provide a creative name, a one-sentence descriptive summary, and classify it as either a 'character' or an 'object'.";
    const schema = {
        type: Type.OBJECT,
        properties: {
            suggestions: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING },
                        description: { type: Type.STRING },
                        type: { type: Type.STRING, enum: ['character', 'object'] }
                    }
                }
            }
        }
    };
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                { inlineData: { data: base64ImageData, mimeType } },
                { text: prompt },
            ],
        },
        config: {
            responseMimeType: "application/json",
            responseSchema: schema,
        },
    });
    return (JSON.parse(response.text).suggestions || []).map((s: any) => ({ ...s, id: `sugg_${Date.now()}_${Math.random()}` }));
};

export const summarizeTextForCard = async (text: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Summarize the following text in one short sentence for display on a card.\n\nTEXT:\n"""${text}"""`,
    });
    return response.text;
};

export const generateSynopsisSuggestions = async (braindump: string): Promise<string[]> => {
    const prompt = `You are an expert storyteller. Based on the user's braindump, generate 3 compelling, one-paragraph story synopses. Each synopsis should establish the main character, the central conflict, and the story's stakes.\n\nBraindump: "${braindump}"`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    synopses: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                    }
                }
            },
        },
    });
    return JSON.parse(response.text).synopses || [];
};

export const generateStoryOutlineSuggestions = async (synopsis: string): Promise<any[]> => {
    const prompt = `You are an expert storyteller. Based on this synopsis, generate 2 distinct 3-act story outlines.\n\nSynopsis: "${synopsis}"`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    outlines: {
                        type: Type.ARRAY,
                        description: "An array containing 2 distinct story outlines.",
                        items: {
                            type: Type.ARRAY,
                            description: "An array representing a single 3-act outline.",
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    title: { type: Type.STRING, description: "The title of the act (e.g., 'Act I: The Call to Adventure')." },
                                    summary: { type: Type.STRING, description: "A brief summary of this act." }
                                }
                            }
                        }
                    }
                }
            }
        }
    });
    return JSON.parse(response.text).outlines || [];
};

export const generateCharactersJSONSuggestions = async (outline: any[]): Promise<GeneratedCharacter[][]> => {
    const outlineText = outline.map(o => `${o.title}: ${o.summary}`).join('\n');
    const prompt = `You are a master character designer. Based on the story outline below, generate 2 distinct sets of 2-3 key characters. For each character, provide a name, a one-sentence description, and a detailed visual prompt for an AI image generator.\n\nOutline:\n${outlineText}`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    characterSets: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    name: { type: Type.STRING },
                                    description: { type: Type.STRING },
                                    visualPrompt: { type: Type.STRING }
                                }
                            }
                        }
                    }
                }
            }
        }
    });
    return JSON.parse(response.text).characterSets || [];
};

export const generateScenesJSONSuggestions = async (outline: any[], characters: any[]): Promise<GeneratedScene[][]> => {
    const outlineText = outline.map(o => `${o.title}: ${o.summary}`).join('\n');
    const charactersText = characters.map((c: any) => `${c.name}: ${c.description}`).join('\n');
    const prompt = `You are a visionary director. Based on the story outline and characters below, generate 2 distinct sets of 3-5 key scenes. For each scene, provide a detailed description and a detailed visual prompt for an AI image generator.\n\nOutline:\n${outlineText}\n\nCharacters:\n${charactersText}`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    sceneSets: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    description: { type: Type.STRING },
                                    visualPrompt: { type: Type.STRING }
                                }
                            }
                        }
                    }
                }
            }
        }
    });
    return JSON.parse(response.text).sceneSets || [];
};

export const generateNarrationSuggestions = async (outline: any[], characters: any[], scenes: any[]): Promise<string[]> => {
    const outlineText = outline.map((o: any) => `${o.title}: ${o.summary}`).join('\n');
    const charactersText = characters.map((c: any) => `${c.name}: ${c.description}`).join('\n');
    const scenesText = scenes.map((s: any) => s.description).join('\n---\n');
    const prompt = `You are a master narrator. Based on all the provided story elements, write 2 different complete, engaging narrations for the story. The narration should be suitable for a voiceover.\n\nOutline:\n${outlineText}\n\nCharacters:\n${charactersText}\n\nScenes:\n${scenesText}`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    narrations: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                    }
                }
            }
        }
    });
    return JSON.parse(response.text).narrations || [];
};