import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, FlatList, TextInput } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../constants/theme';

interface Language {
  code: string;
  name: string;
  flag: string;
  region: string;
}

interface LanguagePickerProps {
  value: string;
  options: Language[];
  onChange: (code: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export const LanguagePicker: React.FC<LanguagePickerProps> = ({ value, options, onChange, placeholder = 'Select Language', disabled }) => {
  const colors = useThemeColors();
  const [modalVisible, setModalVisible] = useState(false);
  const [search, setSearch] = useState('');

  const selected = options.find(l => l.code === value);

  const filtered = options.filter(l =>
    l.name.toLowerCase().includes(search.toLowerCase()) ||
    l.code.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (code: string) => {
    onChange(code);
    setModalVisible(false);
    setSearch('');
  };

  return (
    <>
      <TouchableOpacity 
        style={[styles.button, { backgroundColor: colors.background, borderColor: colors.borderSubtle, opacity: disabled ? 0.6 : 1 }]}
        onPress={() => !disabled && setModalVisible(true)}
      >
        <Text style={{ fontSize: 18 }}>{selected?.flag === '🔍' ? '🔍' : (selected?.flag || '🌐')}</Text>
        <Text style={[styles.buttonText, { color: colors.textPrimary }]} numberOfLines={1}>
          {selected?.name || placeholder}
        </Text>
        <Feather name="chevron-down" size={16} color={colors.primary} />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Select Language</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <Feather name="x" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={[styles.searchContainer, { backgroundColor: colors.background, borderColor: colors.borderSubtle }]}>
              <Feather name="search" size={16} color={colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={[styles.searchInput, { color: colors.textPrimary }]}
                placeholder="Search language..."
                placeholderTextColor={colors.textMuted}
                value={search}
                onChangeText={setSearch}
              />
            </View>

            <FlatList
              data={filtered}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={[styles.langItem, { borderBottomColor: colors.borderSubtle }]}
                  onPress={() => handleSelect(item.code)}
                >
                  <Text style={{ fontSize: 20, marginRight: 12 }}>{item.flag}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.langName, { color: colors.textPrimary }]}>{item.name}</Text>
                    {item.region ? <Text style={[styles.langRegion, { color: colors.textMuted }]}>{item.region}</Text> : null}
                  </View>
                  {value === item.code && <Feather name="check" size={18} color={colors.primary} />}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.m,
    height: 44,
    borderRadius: BORDER_RADIUS.m,
    borderWidth: 1,
    flex: 1,
  },
  buttonText: {
    flex: 1,
    marginHorizontal: SPACING.s,
    fontWeight: '600',
    fontSize: TYPOGRAPHY.sizes.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    height: '75%',
    borderTopLeftRadius: BORDER_RADIUS.l,
    borderTopRightRadius: BORDER_RADIUS.l,
    padding: SPACING.m,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  modalTitle: {
    fontSize: TYPOGRAPHY.sizes.l,
    fontWeight: 'bold',
  },
  closeBtn: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.m,
    height: 40,
    borderRadius: BORDER_RADIUS.s,
    borderWidth: 1,
    marginBottom: SPACING.m,
  },
  searchInput: {
    flex: 1,
    height: '100%',
  },
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.m,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  langName: {
    fontWeight: '500',
    fontSize: TYPOGRAPHY.sizes.m,
  },
  langRegion: {
    fontSize: TYPOGRAPHY.sizes.xs,
    marginTop: 2,
  },
});
