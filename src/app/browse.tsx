// src/app/browse.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Searchbar, Text } from 'react-native-paper';
import CategoryTile from '../components/CategoryTile';
import TopBar from '../components/TopBar';
import { DEPARTMENT_ICONS, iconForType } from '../constants/itemTypes';
import { categoryImages } from '../constants/mockData';
import { DEPARTMENTS, TYPES_BY_DEPARTMENT } from '../lib/carbon';

/** Item types grouped under the four headings. Searching matches a type or a heading name. */
export default function Browse() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const sections = DEPARTMENTS.map((department) => ({
    department,
    types: TYPES_BY_DEPARTMENT[department].filter(
      (t) => !q || t.toLowerCase().includes(q) || department.toLowerCase().includes(q),
    ),
  })).filter((s) => s.types.length > 0);

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="MintedMU" leftIcon="menu" showAvatar />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <Searchbar
          placeholder="Search for an item"
          value={query}
          onChangeText={setQuery}
          style={{ margin: 16 }}
        />
        {sections.length === 0 && (
          <Text variant="bodyMedium" style={{ textAlign: 'center', marginTop: 24 }}>
            Nothing matches “{query}”
          </Text>
        )}
        {sections.map(({ department, types }) => (
          <View key={department}>
            <Text
              variant="titleMedium"
              accessibilityRole="header"
              style={{ paddingHorizontal: 16, marginBottom: 12 }}
            >
              {department}
            </Text>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
              }}
            >
              {types.map((type) => (
                <CategoryTile
                  key={type}
                  label={type}
                  image={categoryImages[type]?.image}
                  icon={iconForType(type) ?? DEPARTMENT_ICONS[department]}
                  onPress={() =>
                    router.push({ pathname: '/category/[name]', params: { name: type } })
                  }
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
