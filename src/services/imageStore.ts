// Keep full-size image bytes out of React state and route URLs.
type Photo = { uri: string; width?: number; height?: number };
let pending: Photo | null = null;

export const imageStore = {
  set(uri: string, size?: Pick<Photo, 'width' | 'height'>) {
    pending = { uri, width: size?.width, height: size?.height };
  },
  get() {
    return pending ?? { uri: '' };
  },
  clear() {
    pending = null;
  },
};
