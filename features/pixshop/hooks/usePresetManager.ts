import { useState, useEffect, useCallback } from 'react';
import { Preset } from '../types';

// Function to generate a unique ID
const generateId = () => `preset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const usePresetManager = (storageKey: string, defaultPresets: Omit<Preset, 'id'>[]) => {
    const [presets, setPresets] = useState<Preset[]>(() => {
        try {
            const item = window.localStorage.getItem(storageKey);
            if (item) {
                return JSON.parse(item);
            }
            // Add IDs to default presets if no stored data
            return defaultPresets.map(p => ({ ...p, id: generateId() }));
        } catch (error) {
            console.error(`Error reading from localStorage key “${storageKey}”:`, error);
            return defaultPresets.map(p => ({ ...p, id: generateId() }));
        }
    });

    useEffect(() => {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(presets));
        } catch (error) {
            console.error(`Error writing to localStorage key “${storageKey}”:`, error);
        }
    }, [presets, storageKey]);

    const addPreset = useCallback((): Preset => {
        const newPreset: Preset = {
            id: generateId(),
            name: 'New Preset',
            prompt: 'A new custom prompt.',
        };
        setPresets(currentPresets => [...currentPresets, newPreset]);
        return newPreset;
    }, []);
    
    const updatePreset = useCallback((id: string, name: string, prompt: string) => {
        setPresets(currentPresets =>
            currentPresets.map(p => (p.id === id ? { ...p, name, prompt } : p))
        );
    }, []);

    const deletePreset = useCallback((id: string) => {
        setPresets(currentPresets => currentPresets.filter(p => p.id !== id));
    }, []);

    return { presets, addPreset, updatePreset, deletePreset };
};