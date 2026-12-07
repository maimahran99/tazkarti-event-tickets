import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function ThemedSelect({ id, value, options, onChange, dir = 'ltr' }) {
  const generatedId = useId();
  const listId = `${id || generatedId}-options`;
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState(null);
  const selectedIndex = options.findIndex(option => String(option.value) === String(value));
  const selectedOption = options[selectedIndex];

  function updatePosition() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const maxHeight = Math.min(260, window.innerHeight - 24);
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const placeBelow = below >= Math.min(190, maxHeight) || below >= above;
    const availableSpace = placeBelow ? below : above;
    const menuHeight = Math.min(maxHeight, Math.max(120, availableSpace));
    setPosition({
      top: placeBelow ? rect.bottom + 5 : Math.max(12, rect.top - menuHeight - 5),
      left: dir === 'rtl' ? 'auto' : rect.left,
      right: dir === 'rtl' ? window.innerWidth - rect.right : 'auto',
      width: rect.width,
      maxHeight: menuHeight,
    });
  }

  function openMenu(index = selectedIndex >= 0 ? selectedIndex : 0) {
    if (!options.length) return;
    setActiveIndex(Math.max(0, Math.min(index, options.length - 1)));
    updatePosition();
    setOpen(true);
  }

  function closeMenu(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }

  function choose(option) {
    onChange(option.value);
    closeMenu(true);
  }

  function handleKeyDown(event) {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(event.key)) event.preventDefault();
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) openMenu();
      return;
    }
    if (event.key === 'Escape' || event.key === 'Tab') {
      closeMenu(event.key === 'Escape');
      return;
    }
    if (event.key === 'ArrowDown') setActiveIndex(index => (index + 1) % options.length);
    if (event.key === 'ArrowUp') setActiveIndex(index => (index - 1 + options.length) % options.length);
    if (event.key === 'Home') setActiveIndex(0);
    if (event.key === 'End') setActiveIndex(options.length - 1);
    if (event.key === 'Enter' || event.key === ' ') choose(options[activeIndex]);
  }

  useEffect(() => {
    if (!open) return undefined;
    updatePosition();
    const onPointerDown = event => {
      if (!buttonRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) closeMenu();
    };
    const onViewportChange = () => updatePosition();
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open, dir]);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  return <div className="themed-select" dir={dir}>
    <button
      ref={buttonRef}
      id={id}
      type="button"
      className="themed-select-trigger"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={open ? listId : undefined}
      aria-activedescendant={open ? `${listId}-${activeIndex}` : undefined}
      onClick={() => open ? closeMenu() : openMenu()}
      onKeyDown={handleKeyDown}
    >
      <span>{selectedOption?.label ?? ''}</span>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
    </button>
    {open && position && createPortal(
      <div ref={menuRef} id={listId} className="themed-select-menu" role="listbox" dir={dir} style={position}>
        {options.map((option, index) => <div
          id={`${listId}-${index}`}
          key={String(option.value)}
          role="option"
          aria-selected={String(option.value) === String(value)}
          className={`themed-select-option${activeIndex === index ? ' is-active' : ''}`}
          onMouseEnter={() => setActiveIndex(index)}
          onMouseDown={event => event.preventDefault()}
          onClick={() => choose(option)}
        >{option.label}</div>)}
      </div>,
      document.body,
    )}
  </div>;
}
