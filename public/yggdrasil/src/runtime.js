export const engine = { name: 'Rootlight Engine', version: '1.0.0' };

export function startRuntime(frame, onVisibility) {
  let request = 0;
  const draw = (time) => {
    frame(time);
    request = requestAnimationFrame(draw);
  };
  const update = () => {
    cancelAnimationFrame(request);
    const active = !document.hidden;
    onVisibility(active);
    if (active) request = requestAnimationFrame(draw);
  };
  document.addEventListener('visibilitychange', update);
  update();
}
