/**
 * Hra se kreslí do plátna 960×540. Svět je přiblížený 2×, takže dlaždice 16 px
 * vypadá jako 32 px a pixel-art zůstává ostrý. HUD a texty se kreslí 1:1, aby byly čitelné.
 */
export const TILE = 16;
export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 540;
/** Přiblížení světa (ADR-039): postavy větší a čitelnější. Hospoda má svoje (celá místnost na obrazovce). */
export const WORLD_ZOOM = 2.5;
export const PUB_ZOOM = 2;
