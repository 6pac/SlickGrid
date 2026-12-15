import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Draggable, MouseWheel, reconcileColumnOrder, Resizable, setupColumnReorderDrag, setupDropzonePillDrag } from '../slick.interactions';

describe('Draggable class', () => {
  let containerElement: HTMLDivElement;
  let dg: any;

  beforeEach(() => {
    vi.resetAllMocks();
    containerElement = document.createElement('div');
  });

  afterEach(() => {
    containerElement?.remove();
    dg?.destroy();
  });

  it('should be able to instantiate the class', () => {
    dg = Draggable({ containerElement, allowDragFrom: 'div.slick-cell' });

    expect(dg).toBeTruthy();
  });

  it('should be able to instantiate the class even without a valid containerElement', () => {
    dg = Draggable({ allowDragFrom: 'div.slick-cell' });

    expect(dg).toBeTruthy();
  });

  it('should trigger mousedown but NOT expect a dragInit to happen since it was not triggered by an allowed element', () => {
    const dragInitSpy = vi.fn();

    dg = Draggable({ containerElement, allowDragFrom: 'div.slick-cell', onDrag: dragInitSpy });

    containerElement.dispatchEvent(new MouseEvent('mousedown'));

    expect(dg).toBeTruthy();
    expect(dragInitSpy).not.toHaveBeenCalled();
  });

  it('should trigger mousedown and expect a dragInit to happen since it was triggered by an allowed element but NOT expect a drag to actually happen since we did not move afterward', () => {
    const dragInitSpy = vi.fn();
    const dragSpy = vi.fn();
    containerElement.className = 'slick-cell';

    dg = Draggable({ containerElement, allowDragFrom: 'div.slick-cell', onDrag: dragSpy, onDragInit: dragInitSpy });

    containerElement.dispatchEvent(new MouseEvent('mousedown'));

    expect(dg).toBeTruthy();
    expect(dragInitSpy).toHaveBeenCalled();
    expect(dragSpy).not.toHaveBeenCalled();

    window.dispatchEvent(new MouseEvent('mouseup'));
    dg.destroy();
  });

  it('should NOT trigger dragInit event when user is pressing mousedown and mousemove + Ctrl key combo that we considered as forbidden via "preventDragFromKeys"', () => {
    const dragInitSpy = vi.fn();
    const dragSpy = vi.fn();
    containerElement.className = 'slick-cell';

    dg = Draggable({ containerElement, allowDragFrom: 'div.slick-cell', preventDragFromKeys: ['ctrlKey'], onDrag: dragSpy, onDragInit: dragInitSpy });

    containerElement.dispatchEvent(new MouseEvent('mousedown', { ctrlKey: true }));

    expect(dg).toBeTruthy();
    expect(dragInitSpy).not.toHaveBeenCalled();
    expect(dragSpy).not.toHaveBeenCalled();

    dg.destroy();
  });

  it('should ignore secondary-button mousedown events', () => {
    const dragInitSpy = vi.fn();
    const dragStartSpy = vi.fn();
    const dragSpy = vi.fn();
    const dragEndSpy = vi.fn();
    containerElement.className = 'slick-cell';

    dg = Draggable({
      containerElement,
      allowDragFrom: 'div.slick-cell',
      onDrag: dragSpy,
      onDragInit: dragInitSpy,
      onDragStart: dragStartSpy,
      onDragEnd: dragEndSpy,
    });

    const secondaryButtonEvent = new Event('mousedown');
    Object.defineProperty(secondaryButtonEvent, 'button', { value: 2 });
    containerElement.dispatchEvent(secondaryButtonEvent);

    expect(dragInitSpy).not.toHaveBeenCalled();
    expect(dragStartSpy).not.toHaveBeenCalled();
    expect(dragSpy).not.toHaveBeenCalled();
    expect(dragEndSpy).not.toHaveBeenCalled();
  });

  it('does not start a drag when the initialization callback cancels it', () => {
    const onDragInit = vi.fn(() => false);
    const onDragStart = vi.fn();
    const onDrag = vi.fn();
    dg = Draggable({ containerElement, onDragInit, onDragStart, onDrag });
    containerElement.dispatchEvent(new MouseEvent('mousedown', { clientX: 2 }));
    document.body.dispatchEvent(new MouseEvent('mousemove', { clientX: 20 }));
    window.dispatchEvent(new MouseEvent('mouseup'));
    expect(onDragInit).toHaveBeenCalledOnce();
    expect(onDragStart).not.toHaveBeenCalled();
    expect(onDrag).not.toHaveBeenCalled();
  });

  it('stops listening for new drag starts after destroy', () => {
    const onDragInit = vi.fn();
    dg = Draggable({ containerElement, onDragInit });
    dg.destroy();
    containerElement.dispatchEvent(new MouseEvent('mousedown'));
    expect(onDragInit).not.toHaveBeenCalled();
  });

  it('accepts a nested drag handle through allowDragFromClosest', () => {
    const handle = document.createElement('div');
    handle.className = 'handle';
    const child = document.createElement('span');
    handle.appendChild(child);
    containerElement.appendChild(handle);
    const onDragInit = vi.fn();
    dg = Draggable({ containerElement, allowDragFrom: '.handle', allowDragFromClosest: '.handle', onDragInit });
    child.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    window.dispatchEvent(new MouseEvent('mouseup'));
    expect(onDragInit).toHaveBeenCalledOnce();
  });

  it('should trigger mousedown and expect a dragInit and a dragStart and drag to all happen since it was triggered by an allowed element and we did move afterward', () => {
    const removeBodyListenerSpy = vi.spyOn(document.body, 'removeEventListener');
    const removeWindowListenerSpy = vi.spyOn(window, 'removeEventListener');
    const dragInitSpy = vi.fn();
    const dragSpy = vi.fn();
    // the drag position object is mutated in place, so snapshot it at call time to assert X/Y pos
    let dragInitPos: any;
    let dragStartPos: any;
    let dragPos: any;
    let dragEndPos: any;
    const dragStartSpy = vi.fn((_e, dd) => (dragStartPos = { ...dd }));
    const dragEndSpy = vi.fn((_e, dd) => (dragEndPos = { ...dd }));
    dragInitSpy.mockImplementation((_e, dd) => (dragInitPos = { ...dd }));
    dragSpy.mockImplementation((_e, dd) => (dragPos = { ...dd }));
    containerElement.className = 'slick-cell';

    dg = Draggable({
      containerElement,
      allowDragFrom: 'div.slick-cell',
      dragFromClassDetectArr: [{ cssSelector: '.slick-cell', tag: '.slick-cell' }],
      onDrag: dragSpy,
      onDragInit: dragInitSpy,
      onDragStart: dragStartSpy,
      onDragEnd: dragEndSpy,
    });

    const mdEvt = new MouseEvent('mousedown');
    Object.defineProperty(mdEvt, 'clientX', { writable: true, configurable: true, value: 10 });
    Object.defineProperty(mdEvt, 'clientY', { writable: true, configurable: true, value: 10 });
    containerElement.dispatchEvent(mdEvt);

    const mmEvt = new MouseEvent('mousemove');
    const muEvt = new MouseEvent('mouseup');
    Object.defineProperty(mmEvt, 'clientX', { writable: true, configurable: true, value: 12 });
    Object.defineProperty(mmEvt, 'clientY', { writable: true, configurable: true, value: 10 });
    Object.defineProperty(muEvt, 'clientX', { writable: true, configurable: true, value: 12 });
    Object.defineProperty(muEvt, 'clientY', { writable: true, configurable: true, value: 10 });
    document.body.dispatchEvent(mmEvt);
    window.dispatchEvent(muEvt);

    expect(dg).toBeTruthy();
    expect(dragInitSpy).toHaveBeenCalledWith(mdEvt, expect.anything());
    expect(dragInitPos).toEqual({
      startX: 10,
      startY: 10,
      deltaX: 0,
      deltaY: 0,
      dragHandle: containerElement,
      dragSource: containerElement,
      matchClassTag: '.slick-cell',
      target: containerElement,
    });
    expect(dragStartSpy).toHaveBeenCalledWith(mmEvt, expect.anything());
    expect(dragStartPos).toEqual({
      startX: 10,
      startY: 10,
      deltaX: 2,
      deltaY: 0,
      dragHandle: containerElement,
      dragSource: containerElement,
      matchClassTag: '.slick-cell',
      target: document.body,
    });
    expect(dragPos).toEqual(dragStartPos);
    expect(dragEndPos).toEqual({ ...dragStartPos, target: expect.any(Window) });
    expect(removeBodyListenerSpy).toHaveBeenCalledTimes(2);
    expect(removeWindowListenerSpy).toHaveBeenCalledTimes(3);
  });

  it('should NOT trigger dragInit,dragStart events when user is pressing mousedown and mousemove + Meta key combo that we considered as forbidden via "preventDragFromKeys"', async () => {
    const bodyRemoveListenerSpy = vi.spyOn(document.body, 'removeEventListener');
    const dragInitSpy = vi.fn();
    const dragSpy = vi.fn();
    const dragStartSpy = vi.fn();
    const dragEndSpy = vi.fn();
    containerElement.className = 'slick-cell';

    dg = Draggable({
      containerElement,
      allowDragFrom: 'div.slick-cell',
      preventDragFromKeys: ['metaKey'],
      onDrag: dragSpy,
      onDragInit: dragInitSpy,
      onDragStart: dragStartSpy,
      onDragEnd: dragEndSpy,
    });

    const mdEvt = new MouseEvent('mousedown', { metaKey: true });
    Object.defineProperty(mdEvt, 'clientX', { writable: true, configurable: true, value: 10 });
    Object.defineProperty(mdEvt, 'clientY', { writable: true, configurable: true, value: 10 });
    containerElement.dispatchEvent(mdEvt);

    const mmEvt = new MouseEvent('mousemove', { metaKey: true });
    const muEvt = new MouseEvent('mouseup', { metaKey: true });
    Object.defineProperty(mmEvt, 'clientX', { writable: true, configurable: true, value: 12 });
    Object.defineProperty(mmEvt, 'clientY', { writable: true, configurable: true, value: 10 });
    Object.defineProperty(muEvt, 'clientX', { writable: true, configurable: true, value: 12 });
    Object.defineProperty(muEvt, 'clientY', { writable: true, configurable: true, value: 10 });
    document.body.dispatchEvent(mmEvt);
    window.dispatchEvent(muEvt);

    expect(dg).toBeTruthy();
    expect(dragInitSpy).not.toHaveBeenCalledWith(mdEvt, {
      startX: 10,
      startY: 10,
      deltaX: 2,
      deltaY: 0,
      dragHandle: containerElement,
      dragSource: containerElement,
      target: document.body,
    });
    expect(dragStartSpy).not.toHaveBeenCalled();
    expect(dragSpy).not.toHaveBeenCalled();
    expect(dragEndSpy).not.toHaveBeenCalled();
    expect(bodyRemoveListenerSpy).not.toHaveBeenCalled();
  });
});

describe('column and grouping drag interactions', () => {
  const dragEvent = (type: string, x = 0) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clientX', { value: x });
    Object.defineProperty(event, 'clientY', { value: 10 });
    return event;
  };

  afterEach(() => { document.body.innerHTML = ''; vi.restoreAllMocks(); });

  it('reconciles reordered columns while retaining hidden and fixed positions', () => {
    const columns = [{ id: 'a' }, { id: 'fixed', reorderable: false }, { id: 'hidden', hidden: true }, { id: 'b' }];
    expect(reconcileColumnOrder(columns, ['b', 'a'])).toEqual([columns[3], columns[1], columns[2], columns[0]]);
    expect(reconcileColumnOrder(columns, ['a', 'a'])).toEqual(columns);
    expect(reconcileColumnOrder(columns, ['b'])).toEqual(columns);
  });

  it('reorders native dragged headers and reports the original and new order', () => {
    const header = document.createElement('div');
    const a = document.createElement('div');
    const b = document.createElement('div');
    a.className = b.className = 'slick-header-column';
    a.dataset.id = 'a';
    b.dataset.id = 'b';
    header.append(a, b);
    document.body.appendChild(header);
    vi.spyOn(a, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 20));
    vi.spyOn(b, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 100, 20));
    const onDragEnd = vi.fn();
    const instance = setupColumnReorderDrag({ headers: [header], container: header, viewportScrollContainerX: header, onDragEnd });
    a.dispatchEvent(dragEvent('dragstart', 50));
    b.dispatchEvent(dragEvent('dragover', 190));
    expect([...header.children]).toEqual([b, a]);
    a.dispatchEvent(dragEvent('dragend'));
    expect(onDragEnd).toHaveBeenCalledWith(['b', 'a'], ['a', 'b']);
    instance.destroy();
    expect(a.draggable).toBe(false);
  });

  it('reorders grouping pills and notifies after the drag ends', () => {
    const dropzone = document.createElement('div');
    const a = document.createElement('div');
    const b = document.createElement('div');
    a.className = b.className = 'slick-dropped-grouping';
    dropzone.append(a, b);
    document.body.appendChild(dropzone);
    vi.spyOn(b, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 100, 20));
    const onPillDragEnd = vi.fn();
    const instance = setupDropzonePillDrag({ dropzoneElm: dropzone, onPillDragEnd });
    a.dispatchEvent(dragEvent('dragstart', 10));
    b.dispatchEvent(dragEvent('dragover', 190));
    expect([...dropzone.children]).toEqual([b, a]);
    a.dispatchEvent(dragEvent('dragend'));
    expect(onPillDragEnd).toHaveBeenCalledWith(a);
    instance.destroy();
  });

  it('handles column drops and drag feedback when no grouping pill is being dragged', () => {
    const dropzone = document.createElement('div');
    document.body.appendChild(dropzone);
    const onColumnDragEnter = vi.fn();
    const onColumnDragLeave = vi.fn();
    const onColumnDrop = vi.fn();
    const instance = setupDropzonePillDrag({ dropzoneElm: dropzone, onColumnDragEnter, onColumnDragLeave, onColumnDrop });
    const dragEnter = dragEvent('dragenter');
    const dragLeave = dragEvent('dragleave');
    const drop = dragEvent('drop');
    Object.defineProperty(drop, 'dataTransfer', { value: { getData: vi.fn().mockReturnValue('column-a') } });

    dropzone.dispatchEvent(dragEnter);
    dropzone.dispatchEvent(dragLeave);
    dropzone.dispatchEvent(drop);

    expect(onColumnDragEnter).toHaveBeenCalledWith(dragEnter);
    expect(onColumnDragLeave).toHaveBeenCalledWith(dragLeave);
    expect(onColumnDrop).toHaveBeenCalledWith('column-a', drop);
    instance.destroy();
  });

  it('supports touch fallback reordering after the movement threshold', () => {
    const dropzone = document.createElement('div');
    const a = document.createElement('div');
    const b = document.createElement('div');
    a.className = b.className = 'slick-dropped-grouping';
    dropzone.append(a, b);
    document.body.appendChild(dropzone);
    vi.spyOn(b, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 100, 20));
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: vi.fn().mockReturnValue(b) });
    const onPillDragEnd = vi.fn();
    const instance = setupDropzonePillDrag({ dropzoneElm: dropzone, onPillDragEnd, draggingCssClass: 'dragging' });
    const touch = (clientX: number, clientY: number) => ({ clientX, clientY, pageX: clientX });
    const touchStart = Object.assign(new Event('touchstart', { bubbles: true }), { touches: [touch(10, 10)], changedTouches: [touch(10, 10)] });
    a.dispatchEvent(touchStart);
    expect(a.classList.contains('dragging')).toBe(true);
    document.dispatchEvent(Object.assign(new Event('touchmove', { cancelable: true }), { touches: [touch(180, 10)], changedTouches: [touch(180, 10)] }));
    expect([...dropzone.children]).toEqual([b, a]);
    document.dispatchEvent(Object.assign(new Event('touchend'), { touches: [], changedTouches: [touch(180, 10)] }));
    expect(a.classList.contains('dragging')).toBe(false);
    expect(onPillDragEnd).toHaveBeenCalledWith(a);
    instance.destroy();
  });
});

describe('MouseWheel class', () => {
  let mw: any;

  afterEach(() => {
    mw?.destroy();
  });

  it('should be able to instantiate the class', () => {
    mw = MouseWheel({ element: document.createElement('div') });

    expect(mw).toBeTruthy();
  });

  it('should trigger mouse wheel event and expect onMouseWheel handler to be called old school way with regular mouse and WebKit browser event', () => {
    const wheelSpy = vi.fn();

    const element = document.createElement('div');
    mw = MouseWheel({ element, onMouseWheel: wheelSpy });

    const mdEvt = new Event('wheel');
    Object.defineProperty(mdEvt, 'wheelDelta', { writable: true, configurable: true, value: -120 });
    Object.defineProperty(mdEvt, 'wheelDeltaX', { writable: true, configurable: true, value: 0 });
    Object.defineProperty(mdEvt, 'wheelDeltaY', { writable: true, configurable: true, value: -120 });
    element.dispatchEvent(mdEvt);

    expect(mw).toBeTruthy();
    expect(wheelSpy).toHaveBeenCalledWith(mdEvt, -1, -0, -1);
  });

  it('should trigger mouse wheel event and expect onMouseWheel handler to be called new school way with touchpad multidimensional scroll', () => {
    const wheelSpy = vi.fn();

    const element = document.createElement('div');
    mw = MouseWheel({ element, onMouseWheel: wheelSpy });

    const mdEvt = new Event('wheel');
    Object.defineProperty(mdEvt, 'detail', { writable: true, configurable: true, value: 3 });
    Object.defineProperty(mdEvt, 'wheelDeltaX', { writable: true, configurable: true, value: 0 });
    Object.defineProperty(mdEvt, 'wheelDeltaY', { writable: true, configurable: true, value: -120 });
    element.dispatchEvent(mdEvt);

    expect(mw).toBeTruthy();
    expect(wheelSpy).toHaveBeenCalledWith(mdEvt, -1, -0, -1);
  });

  it('should trigger mouse wheel event and expect onMouseWheel handler to be called old school way with regular mouse and Gecko browser event', () => {
    const wheelSpy = vi.fn();

    const element = document.createElement('div');
    mw = MouseWheel({ element, onMouseWheel: wheelSpy });

    const mdEvt = new Event('wheel');
    Object.defineProperty(mdEvt, 'wheelDelta', { writable: true, configurable: true, value: -120 });
    Object.defineProperty(mdEvt, 'axis', { writable: true, configurable: true, value: 3 });
    Object.defineProperty(mdEvt, 'HORIZONTAL_AXIS', { writable: true, configurable: true, value: 3 });
    element.dispatchEvent(mdEvt);

    expect(mw).toBeTruthy();
    expect(wheelSpy).toHaveBeenCalledWith(mdEvt, -1, 1, 0);
  });
});

describe('Resizable class', () => {
  let rsz: any;
  let containerElement: HTMLDivElement;

  beforeEach(() => {
    containerElement = document.createElement('div');
    containerElement.className = 'slick-container';
  });

  afterEach(() => {
    rsz?.destroy();
  });

  it('should be able to instantiate the class', () => {
    rsz = Resizable({
      resizeableElement: document.createElement('div'),
      resizeableHandleElement: document.createElement('div'),
    });

    expect(rsz).toBeTruthy();
  });

  it.each(['pointerup', 'pointercancel', 'destroy'])('batches pointer moves and handles %s before the next frame', (end) => {
    const frames: FrameRequestCallback[] = [];
    const request = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback) - 1);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    const calls: Array<number | string> = [];
    const dispatch = (type: string, clientX: number, pointerId = 1) => {
      const event = new PointerEvent(type, { clientX, pointerId, isPrimary: true });
      (type === 'pointerdown' ? containerElement : document).dispatchEvent(event);
    };
    try {
      rsz = Resizable({
        resizeableElement: containerElement,
        resizeableHandleElement: containerElement,
        batchPointerMoves: true,
        onResize: (event) => { calls.push((event as PointerEvent).clientX); },
        onResizeEnd: () => { calls.push('end'); },
      });
      dispatch('pointerdown', 10);
      dispatch('pointermove', 20);
      dispatch('pointermove', 30);
      dispatch('pointermove', 90, 2);
      expect(frames).toHaveLength(1);
      expect(calls).toEqual([]);
      frames[0](0);
      expect(calls).toEqual([30]);

      dispatch('pointermove', 40);
      dispatch('pointermove', 50);
      if (end === 'destroy') {
        rsz.destroy();
      } else {
        dispatch(end, 50);
      }
      expect(cancel).toHaveBeenCalledWith(1);
      expect(calls).toEqual(end === 'destroy' ? [30] : [30, 50, 'end']);
      dispatch('pointermove', 60);
      expect(frames).toHaveLength(2);
    } finally {
      rsz?.destroy();
      request.mockRestore();
      cancel.mockRestore();
    }
  });

  it('should throw when instantiating without a valid handle resizeable element', () => {
    expect(() => Resizable({} as any)).toThrow('[Slick.Resizable] You did not provide a valid html element that will be used for the handle to resize.');
  });

  it('ignores rejected and unrelated pointer interactions and releases capture', () => {
    const start = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
    const move = vi.fn();
    const end = vi.fn();
    const release = vi.fn();
    containerElement.hasPointerCapture = vi.fn().mockReturnValue(true);
    containerElement.releasePointerCapture = release;
    rsz = Resizable({ resizeableElement: containerElement, resizeableHandleElement: containerElement, batchPointerMoves: true, onResizeStart: start, onResize: move, onResizeEnd: end });
    const pointer = (type: string, pointerId: number, options: PointerEventInit = {}) =>
      new PointerEvent(type, { pointerId, isPrimary: true, ...options });
    containerElement.dispatchEvent(pointer('pointerdown', 1, { button: 2 }));
    containerElement.dispatchEvent(pointer('pointerdown', 1, { isPrimary: false }));
    expect(start).not.toHaveBeenCalled();
    containerElement.dispatchEvent(pointer('pointerdown', 1));
    document.dispatchEvent(pointer('pointermove', 1));
    expect(move).not.toHaveBeenCalled();
    containerElement.dispatchEvent(pointer('pointerdown', 1));
    containerElement.dispatchEvent(pointer('pointerdown', 2));
    containerElement.dispatchEvent(new MouseEvent('mousedown'));
    document.dispatchEvent(pointer('pointerup', 2));
    expect(end).not.toHaveBeenCalled();
    document.dispatchEvent(pointer('pointerup', 1));
    expect(release).toHaveBeenCalledWith(1);
    expect(end).toHaveBeenCalledOnce();
  });

  it('delivers pointer movement immediately when animation frames are unavailable', () => {
    const request = window.requestAnimationFrame;
    Object.defineProperty(window, 'requestAnimationFrame', { configurable: true, value: undefined });
    const move = vi.fn();
    try {
      rsz = Resizable({ resizeableElement: containerElement, resizeableHandleElement: containerElement, batchPointerMoves: true, onResize: move });
      containerElement.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, isPrimary: true }));
      document.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, pointerType: 'touch', clientX: 25 }));
      expect(move).toHaveBeenCalledOnce();
      expect(move.mock.calls[0][0].clientX).toBe(25);
      document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }));
    } finally {
      rsz?.destroy();
      Object.defineProperty(window, 'requestAnimationFrame', { configurable: true, writable: true, value: request });
    }
  });

  it('does not start legacy resizing when the start callback rejects it', () => {
    const move = vi.fn();
    rsz = Resizable({ resizeableElement: containerElement, resizeableHandleElement: containerElement, onResizeStart: () => false, onResize: move });
    containerElement.dispatchEvent(new MouseEvent('mousedown'));
    document.body.dispatchEvent(new MouseEvent('mousemove'));
    expect(move).not.toHaveBeenCalled();
  });

  it('should trigger resize callbacks on start, move and end interactions', () => {
    const resizeSpy = vi.fn();
    const resizeStartSpy = vi.fn();
    const resizeEndSpy = vi.fn();
    containerElement.className = 'slick-cell';

    rsz = Resizable({
      resizeableElement: containerElement,
      resizeableHandleElement: containerElement,
      onResize: resizeSpy,
      onResizeStart: resizeStartSpy,
      onResizeEnd: resizeEndSpy,
    });

    containerElement.dispatchEvent(new MouseEvent('mousedown', { clientX: 10, clientY: 10 }));
    document.body.dispatchEvent(new MouseEvent('mousemove', { clientX: 12, clientY: 10 }));
    document.body.dispatchEvent(new MouseEvent('mouseup', { clientX: 12, clientY: 10 }));

    expect(rsz).toBeTruthy();
    expect(resizeStartSpy).toHaveBeenCalledTimes(1);
    expect(resizeSpy).toHaveBeenCalled();
    expect(resizeEndSpy).toHaveBeenCalled();
  });

  it('should handle mouse and touch resize with the appropriate default prevention', () => {
    const resizeSpy = vi.fn();
    const touch = { clientX: 10, clientY: 20 };
    const touchEvent = (type: string, touches = [touch]) => Object.assign(new Event(type), { touches, changedTouches: [touch] });

    rsz = Resizable({
      resizeableElement: containerElement,
      resizeableHandleElement: containerElement,
      onResize: resizeSpy,
    });

    containerElement.dispatchEvent(touchEvent('touchstart'));
    const touchMoveEvt = touchEvent('touchmove');
    const preventDefaultSpy = vi.spyOn(touchMoveEvt, 'preventDefault');
    document.body.dispatchEvent(touchMoveEvt);
    document.body.dispatchEvent(touchEvent('touchend', []));

    containerElement.dispatchEvent(new MouseEvent('mousedown'));
    const mouseMoveEvt = new MouseEvent('mousemove');
    const mousePreventDefaultSpy = vi.spyOn(mouseMoveEvt, 'preventDefault');
    document.body.dispatchEvent(mouseMoveEvt);
    document.body.dispatchEvent(new MouseEvent('mouseup'));

    expect(preventDefaultSpy).not.toHaveBeenCalled();
    expect(mousePreventDefaultSpy).toHaveBeenCalled();
    expect(resizeSpy).toHaveBeenCalledWith(touch, expect.any(Object));
  });
});
