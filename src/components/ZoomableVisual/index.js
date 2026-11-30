import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {TransformWrapper, TransformComponent} from 'react-zoom-pan-pinch';
import {Expand, ZoomIn, ZoomOut, Maximize, X, Download} from 'lucide-react';
import styles from './styles.module.css';

function captureVisual(container, label) {
  const svg = container.querySelector('svg');
  if (svg) {
    const copy = svg.cloneNode(true);
    const box = svg.viewBox.baseVal;
    const width = box.width || svg.getBoundingClientRect().width;
    const height = box.height || svg.getBoundingClientRect().height;
    copy.setAttribute('width', width);
    copy.setAttribute('height', height);
    copy.style.maxWidth = 'none';
    copy.style.background = getComputedStyle(document.documentElement).getPropertyValue('--ifm-background-color');
    const source = new XMLSerializer().serializeToString(copy);
    return {src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`, label, width, height, vector: true};
  }
  const image = container.querySelector('img');
  if (image) {
    return {src: image.currentSrc || image.src, label: image.alt || label,
      width: image.naturalWidth || 800, height: image.naturalHeight || 600};
  }
  return {html: container.innerHTML, label, width: Math.max(container.scrollWidth, 640)};
}

function VisualDialog({visual, onClose, opener}) {
  const dialog = useRef(null);
  const [scale, setScale] = useState(1);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current.showModal();
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [opener]);
  const width = Math.min(visual.width, Math.max(280, window.innerWidth - 40));
  const heightScale = visual.height ? Math.min(1, (window.innerHeight - 150) / (visual.height * width / visual.width)) : 1;
  const fittedWidth = width * heightScale;
  return createPortal(
    <dialog ref={dialog} className={styles.dialog} aria-label={`Enlarged visual: ${visual.label}`}
      onCancel={onClose} onClose={onClose} onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key !== 'Tab') return;
        const controls = [...event.currentTarget.querySelectorAll('button, a[href]')];
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}>
      <TransformWrapper minScale={0.25} maxScale={8} centerOnInit initialScale={1}
        onTransform={(_, state) => setScale(state.scale)}>
        {({zoomIn, zoomOut, resetTransform}) => (
          <>
            <header className={styles.toolbar}>
              <span className={styles.title}>{visual.label}</span>
              <div className={styles.controls}>
                <button type="button" onClick={() => zoomOut()} aria-label="Zoom out" title="Zoom out"><ZoomOut size={20} /></button>
                <output aria-label="Zoom level">{Math.round(scale * 100)}%</output>
                <button type="button" onClick={() => zoomIn()} aria-label="Zoom in" title="Zoom in"><ZoomIn size={20} /></button>
                <button type="button" onClick={() => resetTransform()} aria-label="Fit visual" title="Fit visual"><Maximize size={20} /></button>
                {visual.src && <a href={visual.src} download={visual.vector ? 'diagram.svg' : ''}
                  aria-label="Download original image" title="Download original image"><Download size={20} /></a>}
                <button type="button" onClick={onClose} aria-label="Close visual" title="Close visual"><X size={20} /></button>
              </div>
            </header>
            <div className={styles.viewport}>
              <TransformComponent wrapperClass={styles.transform} contentClass={styles.content}>
                {visual.src ? <img src={visual.src} alt={visual.label} draggable="false"
                  onError={() => setFailed(true)} style={{width: fittedWidth}} />
                  : <div style={{width: visual.width}} dangerouslySetInnerHTML={{__html: visual.html}} />}
              </TransformComponent>
              {failed && <p role="alert">This image could not be loaded.</p>}
            </div>
          </>
        )}
      </TransformWrapper>
    </dialog>, document.body,
  );
}

export default function ZoomableVisual({children, label = 'Study diagram', inline = false}) {
  const content = useRef(null);
  const trigger = useRef(null);
  const [visual, setVisual] = useState(null);
  const Container = inline ? 'span' : 'div';
  function open() {
    setVisual(captureVisual(content.current, label));
  }
  return (
    <Container className={styles.figure} data-zoomable-visual="true">
      <Container ref={content} className={styles.original} onClick={(event) => {
        if (!event.target.closest('a, button, input, select')) open();
      }}>{children}</Container>
      <button ref={trigger} className={styles.open} type="button" onClick={open}
        aria-label={`Enlarge ${label}`} title="Enlarge visual"><Expand size={18} /></button>
      {visual && <VisualDialog visual={visual} opener={trigger.current} onClose={() => setVisual(null)} />}
    </Container>
  );
}