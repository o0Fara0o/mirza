export enum Tab {
    Retouch = 'retouch',
    Adjust = 'adjust',
    Filters = 'filters',
    Crop = 'crop',
    Mask = 'mask',
    Transform = 'transform',
    Fusion = 'fusion',
}

export interface Hotspot {
    display: { x: number; y: number }; // Coordinates for UI display
    edit: { x: number; y: number }; // Coordinates scaled for the original image
}

export interface Preset {
    id: string;
    name: string;
    prompt: string;
}

export interface SegmentationMask {
    box_2d: [number, number, number, number]; // [xmin, ymin, xmax, ymax] normalized
    mask: string; // data:image/png;base64,...
    label: string;
}
