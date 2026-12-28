export type PlaceProps = { x: number; y: number; size?: number };

export const at = ({ x, y, size = 1 }: PlaceProps) => `translate(${x} ${y}) scale(${size})`;
