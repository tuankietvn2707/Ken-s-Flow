// Orthographic shadow maps for the flat bento tray. Coordinates are map
// texels, with +z toward the viewer. The tray receives at z = 0.
export type Tile = { x: number; y: number; w: number; h: number; radius: number; z: number };

function depthMap(width: number, height: number, tiles: Tile[], dx: number, dy: number) {
  const depth = new Uint8Array(width * height);
  for (const tile of tiles) {
    const left = Math.round(tile.x + dx * tile.z);
    const top = Math.round(tile.y + dy * tile.z);
    const bottom = top + tile.h;
    const r = Math.min(tile.radius, tile.w / 2, tile.h / 2);
    // Rasterize rounded faces in light space. Keep only the closest
    // occluder on each light ray, including where projections overlap.
    for (let y = Math.max(0, top); y < Math.min(bottom, height); y++) {
      const edge = Math.max(0, r - Math.min(y - top + 0.5, bottom - y - 0.5));
      const inset = Math.round(r - Math.sqrt(r * r - edge * edge));
      const end = Math.min(width, left + tile.w - inset);
      for (let x = Math.max(0, left + inset); x < end; x++) {
        const i = y * width + x;
        if (tile.z > depth[i]) depth[i] = tile.z;
      }
    }
  }
  return depth;
}

export function shadeTray(
  width: number,
  height: number,
  tiles: Tile[],
  night: boolean,
  rgba: Uint8ClampedArray,
) {
  const key = depthMap(width, height, tiles, night ? 1.15 : 0.68, night ? 0.7 : 1.15);
  const fill = night ? depthMap(width, height, tiles, -1.15, 0.56) : null;
  for (let i = 0; i < key.length; i++) {
    // The receiver plane maps 1:1 to light space. Each lantern contributes
    // independently, so an area hidden from both receives only ambient light.
    const alpha = (key[i] > 0 ? (night ? 112 : 51) : 0) + (fill && fill[i] > 0 ? 94 : 0);
    if (!alpha) continue;
    rgba[4 * i] = night ? 1 : 114;
    rgba[4 * i + 1] = night ? 5 : 50;
    rgba[4 * i + 2] = night ? 19 : 18;
    rgba[4 * i + 3] = alpha;
  }
}
