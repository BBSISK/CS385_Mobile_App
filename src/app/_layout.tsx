// src/app/_layout.tsx
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs, usePathname, useRootNavigationState, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { PaperProvider, useTheme } from 'react-native-paper';
import { useAuth } from '../api/auth';
import IntroVideo from '../components/IntroVideo';
import { MenuProvider } from '../components/MenuContext';
import NavDrawer from '../components/NavDrawer';
import { paperTheme } from '../constants/paperTheme';

const tabs = [
  { name: 'index', title: 'Home', icon: 'home-outline' },
  { name: 'browse', title: 'Browse', icon: 'dots-grid' },
  { name: 'list', title: 'List', icon: 'plus-box-outline' },
  { name: 'wardrobe', title: 'Wardrobe', icon: 'briefcase-outline' },
  { name: 'profile', title: 'Profile', icon: 'chart-box-outline' },
] as const;

// Screens reached from cards or the side menu, not from the tab bar.
const hiddenScreens = [
  'category/[name]',
  'carbon-info',
  'settings',
  'help',
  'about',
  'login',
  'signup',
  'edit/[id]',
  'admin',
] as const;

function TabsLayout() {
  const t = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { user, ready } = useAuth();
  const navigationReady = Boolean(useRootNavigationState()?.key);

  // Signed out (or never signed in): send them to the login screen, unless they're already on
  // it or on Create account. Wait until navigation is mounted, because navigating any earlier
  // is an error on phones.
  useEffect(() => {
    const signedOutScreen = pathname === '/login' || pathname === '/signup';
    if (navigationReady && ready && !user && !signedOutScreen) router.replace('/login');
  }, [navigationReady, ready, user, pathname, router]);

  return (
    <Tabs
      // "history" makes the back button return to the previous screen (e.g. a category list)
      // instead of always jumping to the first tab.
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.colors.primary,
        tabBarStyle: { backgroundColor: t.colors.elevation.level2 },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            // The tab bar always passes a plain colour string; SDK 58's wider type allows null.
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons name={tab.icon} color={color as string} size={size} />
            ),
          }}
        />
      ))}
      {/*
        Item detail, category lists and the side-menu pages are not tabs.
        Hide only their tab button: `href: null` would hide the button but also make the
        route unreachable, so tapping a card did nothing. `tabBarItemStyle: display none`
        stops the hidden screens taking up empty space, so the five visible tabs spread evenly.
      */}
      <Tabs.Screen
        name="item/[id]"
        options={{
          tabBarButton: () => null,
          tabBarItemStyle: { display: 'none' }, // don't reserve an empty slot in the tab bar
          tabBarStyle: { display: 'none' },
        }}
      />
      {hiddenScreens.map((name) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
          }}
        />
      ))}
    </Tabs>
  );
}

export default function RootLayout() {
  return (
    <PaperProvider theme={paperTheme}>
      <MenuProvider>
        <TabsLayout />
        <NavDrawer />
        {/* Web only: the 30-second intro a new visitor sees first (renders nothing on phones). */}
        <IntroVideo />
      </MenuProvider>
    </PaperProvider>
  );
}
