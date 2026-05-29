import { useEffect, useCallback } from 'react';

interface ShortcutConfig {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  description: string;
  action: () => void;
  disabled?: boolean;
}

export const useKeyboardShortcuts = (shortcuts: ShortcutConfig[]) => {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Don't fire on input/textarea unless it's a function key
      const tag = (e.target as HTMLElement).tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      for (const shortcut of shortcuts) {
        if (shortcut.disabled) continue;

        const keyMatch   = e.key.toLowerCase() === shortcut.key.toLowerCase();
        const ctrlMatch  = !!shortcut.ctrl  === (e.ctrlKey || e.metaKey);
        const shiftMatch = !!shortcut.shift === e.shiftKey;
        const altMatch   = !!shortcut.alt   === e.altKey;

        if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
          // Allow Ctrl+F even in inputs (focus search)
          if (isInput && !shortcut.ctrl && !shortcut.key.startsWith('F')) continue;

          e.preventDefault();
          shortcut.action();
          return;
        }
      }
    },
    [shortcuts]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
};

// ── Global POS shortcuts ───────────────────────────────────────────────────
export const POS_SHORTCUTS = {
  FOCUS_SEARCH:  { key: 'f',          ctrl: true,  description: 'Focus product search' },
  CLEAR_CART:    { key: 'Backspace',  ctrl: true,  description: 'Clear cart'           },
  CHECKOUT:      { key: 'F2',                       description: 'Open checkout'        },
  NEXT_ITEM:     { key: 'ArrowDown',               description: 'Next product'          },
  PREV_ITEM:     { key: 'ArrowUp',                 description: 'Previous product'      },
  ADD_SELECTED:  { key: 'Enter',                   description: 'Add selected product'  },
  TOGGLE_THEME:  { key: 'd',          ctrl: true,  description: 'Toggle dark mode'      },
} as const;