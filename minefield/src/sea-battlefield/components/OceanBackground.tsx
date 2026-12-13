/**
 * Three swells rolling along the bottom of the screen. They only ever move
 * sideways, which the browser can do without repainting anything.
 */
export function OceanBackground() {
  return (
    <div className="ocean" aria-hidden="true">
      <span className="wave wave-far" />
      <span className="wave wave-middle" />
      <span className="wave wave-near" />
    </div>
  );
}
