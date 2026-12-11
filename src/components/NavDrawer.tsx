// src/components/NavDrawer.tsx
import { Href, usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Avatar, Drawer, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsAdmin } from '../api/admin';
import { useAuth } from '../api/auth';
import { useCarbonSummary } from '../api/carbon';
import { useMenu } from './MenuContext';

type MenuLink = {
  label: string;
  icon: string;
  href: Href;
  /** Highlight this item when the current path is this (only one item per path). */
  activePath?: string;
};

/** Everything in the menu, in order. Add a screen here and it appears in the drawer. */
export const MENU_SECTIONS: { title: string; links: MenuLink[] }[] = [
  {
    title: 'Your activity',
    links: [
      {
        label: 'My items',
        icon: 'hanger',
        href: { pathname: '/wardrobe', params: { section: 'My items' } },
        activePath: '/wardrobe',
      },
      {
        label: 'Scheduled swaps',
        icon: 'calendar-clock',
        href: { pathname: '/wardrobe', params: { section: 'Scheduled' } },
      },
      {
        label: 'Impact dashboard',
        icon: 'chart-box-outline',
        href: { pathname: '/profile', params: { section: 'Dashboard' } },
        activePath: '/profile',
      },
      {
        label: 'Reviews',
        icon: 'star-outline',
        href: { pathname: '/profile', params: { section: 'Reviews' } },
      },
      {
        label: 'Notifications',
        icon: 'bell-outline',
        href: { pathname: '/profile', params: { section: 'Notifications' } },
      },
    ],
  },
  {
    title: 'Learn',
    links: [
      {
        label: 'How carbon credits work',
        icon: 'leaf',
        href: '/carbon-info',
        activePath: '/carbon-info',
      },
    ],
  },
  {
    title: 'App',
    links: [
      { label: 'Settings', icon: 'cog-outline', href: '/settings', activePath: '/settings' },
      { label: 'Help & FAQ', icon: 'help-circle-outline', href: '/help', activePath: '/help' },
      {
        label: 'About MintedMU',
        icon: 'information-outline',
        href: '/about',
        activePath: '/about',
      },
    ],
  },
];

/** Shown at the end of the menu, to admins only. */
export const ADMIN_SECTION: { title: string; links: MenuLink[] } = {
  title: 'Admin',
  links: [
    {
      label: 'Admin dashboard',
      icon: 'shield-account',
      href: '/admin',
      activePath: '/admin',
    },
  ],
};

/**
 * Material 3 navigation drawer that slides in from the left when the hamburger icon is tapped.
 * Rendered once in _layout, above the tabs, and opened/closed through useMenu().
 */
export default function NavDrawer() {
  const theme = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { isOpen, closeMenu } = useMenu();
  const { user, signOut } = useAuth();
  const { data: carbon } = useCarbonSummary(user?.id ?? '');
  // Only admins see the Admin section. The dashboard and its Cloud Function check again.
  const { isAdmin } = useIsAdmin(user?.id ?? '');
  const sections = isAdmin ? [...MENU_SECTIONS, ADMIN_SECTION] : MENU_SECTIONS;

  const panelWidth = Math.min(320, width * 0.85);

  // Slide the panel in each time the menu opens. The Modal itself is shown and hidden
  // directly by `isOpen`, so nothing can race and leave it closed (the old exit animation
  // could set it back to hidden straight after opening).
  const [slide] = useState(() => new Animated.Value(0)); // 0 = off screen, 1 = in place

  useEffect(() => {
    if (!isOpen) return;
    slide.setValue(0);
    Animated.timing(slide, {
      toValue: 1,
      duration: 220,
      useNativeDriver: Platform.OS !== 'web', // the native driver doesn't exist on web
    }).start();
  }, [isOpen, slide]);

  const go = (href: Href) => {
    closeMenu();
    router.navigate(href);
  };

  const translateX = slide.interpolate({ inputRange: [0, 1], outputRange: [-panelWidth, 0] });

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeMenu} // Android back button closes the menu
    >
      {/* Dimmed background: tap anywhere outside the panel to close */}
      <Pressable
        style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.backdrop }]}
        onPress={closeMenu}
        accessibilityRole="button"
        accessibilityLabel="Close menu"
      />

      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: panelWidth,
          backgroundColor: theme.colors.surface,
          borderTopRightRadius: 16,
          borderBottomRightRadius: 16,
          transform: [{ translateX }],
        }}
        accessibilityViewIsModal
      >
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}>
          <View style={{ paddingTop: insets.top + 24, paddingHorizontal: 28, paddingBottom: 12 }}>
            <Avatar.Icon size={56} icon="account" />
            <Text variant="titleMedium" style={{ marginTop: 12 }}>
              @{user?.username}
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {carbon.points.toLocaleString()} points · {carbon.kgCo2e} kg CO₂e saved
            </Text>
          </View>

          {sections.map((section) => (
            <Drawer.Section key={section.title} title={section.title}>
              {section.links.map((link) => (
                <Drawer.Item
                  key={link.label}
                  label={link.label}
                  icon={link.icon}
                  active={link.activePath === pathname}
                  onPress={() => go(link.href)}
                />
              ))}
            </Drawer.Section>
          ))}

          <Drawer.Section showDivider={false}>
            <Drawer.Item
              label="Sign out"
              icon="logout"
              onPress={async () => {
                closeMenu();
                await signOut(); // the layout then sends everyone signed out to /login
                router.replace('/login');
              }}
            />
          </Drawer.Section>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}
