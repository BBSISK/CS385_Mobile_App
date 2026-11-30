// src/components/MenuContext.tsx
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

type MenuState = {
  isOpen: boolean;
  openMenu: () => void;
  closeMenu: () => void;
};

// Default value does nothing, so components like TopBar still render in tests
// (or anywhere) without a MenuProvider around them.
const MenuContext = createContext<MenuState>({
  isOpen: false,
  openMenu: () => {},
  closeMenu: () => {},
});

/** Holds whether the side menu (navigation drawer) is open. Wraps the whole app in _layout. */
export function MenuProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const value = useMemo(
    () => ({
      isOpen,
      openMenu: () => setIsOpen(true),
      closeMenu: () => setIsOpen(false),
    }),
    [isOpen],
  );

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

/** Open or close the side menu from any screen. */
export function useMenu() {
  return useContext(MenuContext);
}
