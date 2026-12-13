export function bindVerticalScroll(surface, chooseScroller = () => surface) {
  let gesture;
  let suppressClick = false;

  surface.addEventListener('wheel', (event) => {
    if (!event.deltaY || event.ctrlKey || event.target.closest('select, input[type="range"], .creature-stage')) return;
    const scroller = chooseScroller();
    if (scroller.scrollHeight <= scroller.clientHeight) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroller.clientHeight : 1;
    scroller.scrollTop += event.deltaY * unit;
    event.preventDefault();
  }, { passive: false });

  surface.addEventListener('pointerdown', (event) => {
    if (gesture || event.pointerType !== 'touch' || event.target.closest('input, select, textarea, .creature-stage')) return;
    suppressClick = false;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, scroller: chooseScroller() };
    gesture.top = gesture.scroller.scrollTop;
  });

  surface.addEventListener('pointermove', (event) => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const x = Math.abs(event.clientX - gesture.x);
    const y = event.clientY - gesture.y;
    if (!gesture.axis) {
      if (Math.max(x, Math.abs(y)) < 7) return;
      gesture.axis = Math.abs(y) >= x ? 'vertical' : 'horizontal';
      if (surface.hasPointerCapture(event.pointerId) || event.isTrusted) surface.setPointerCapture(event.pointerId);
    }
    if (gesture.axis === 'vertical') gesture.scroller.scrollTop = gesture.top - y;
  });

  function release(event) {
    if (!gesture || gesture.id !== event.pointerId) return;
    suppressClick = Boolean(gesture.axis);
    gesture = undefined;
  }
  surface.addEventListener('pointerup', release);
  surface.addEventListener('pointercancel', release);
  surface.addEventListener('click', (event) => {
    if (!suppressClick || !event.detail) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, { capture: true });
}
