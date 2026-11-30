// src/components/TopBar.tsx
import { Appbar, Avatar } from 'react-native-paper';
import { useMenu } from './MenuContext';

type Props = {
  title: string;
  leftIcon?: string;
  /** Defaults to opening the side menu when leftIcon is "menu". */
  onLeftPress?: () => void;
  showAvatar?: boolean;
  onAvatarPress?: () => void;
};

const leftLabels: Record<string, string> = {
  menu: 'Open menu',
  'arrow-left': 'Go back',
};

export default function TopBar({ title, leftIcon, onLeftPress, showAvatar, onAvatarPress }: Props) {
  const { openMenu } = useMenu();
  const handleLeftPress = onLeftPress ?? (leftIcon === 'menu' ? openMenu : undefined);

  return (
    <Appbar.Header mode="center-aligned">
      {leftIcon && (
        <Appbar.Action
          icon={leftIcon}
          onPress={handleLeftPress}
          accessibilityLabel={leftLabels[leftIcon]}
        />
      )}
      <Appbar.Content title={title} />
      {showAvatar && (
        <Appbar.Action
          icon={() => <Avatar.Icon size={32} icon="account" />}
          onPress={onAvatarPress}
        />
      )}
    </Appbar.Header>
  );
}
