import type { BackgroundSettings, CollageSettings } from './types.js';

export function defaultBackground(): BackgroundSettings {
  return {
    type: 'color',
    color: '#ffffff',
    pattern: 'dots',
    patternColor: '#222222',
    patternScale: 1,
    image: null,
    imageFit: 'cover',
    imageBackdrop: '#ffffff',
  };
}

export function defaultCollage(): CollageSettings {
  return {
    layoutMode: 'structured',
    columns: 2,
    rows: 2,
    gap: 12,
    padding: 8,
    aspectRatio: '1:1',
    background: defaultBackground(),
    outputWidth: 2048,
    layout: null,
    activeFigure: null,
    figurePhotoCount: 6,
    figureScale: 1,
    borderWidth: 0,
    borderColor: '#000000',
    borderRadius: 0,
    shadowIntensity: 0,
  };
}
