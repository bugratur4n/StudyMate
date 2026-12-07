import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Switch,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config/api';

type FeedbackType = {
  type: 'error' | 'success' | 'info';
  text: string;
} | null;

type MatchedUserOption = {
  id: string;
  name: string;
  courseName?: string;
};

const SETTINGS_STORAGE_KEY = 'studymate_user_settings';
const USER_REPORT_REASONS = [
  'Uygunsuz Davranış',
  'Oturuma Katılmama',
  'Yanıltıcı Profil',
  'Diğer',
];

export default function SettingsScreen() {
  const { user, token, logout } = useAuth();

  const [studyReminder, setStudyReminder] = useState(true);
  const [matchNotifications, setMatchNotifications] = useState(true);
  const [sessionAlert, setSessionAlert] = useState(true);
  const [feedback, setFeedback] = useState<FeedbackType>(null);

  // Kullanıcı Şikayet Modalı durumları (POST /api/reports)
  const [isUserReportModalVisible, setIsUserReportModalVisible] = useState(false);
  const [matchedUsers, setMatchedUsers] = useState<MatchedUserOption[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [selectedReportedUserId, setSelectedReportedUserId] = useState('');
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState('Uygunsuz Davranış');
  const [reportReasonDetail, setReportReasonDetail] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [reportModalFeedback, setReportModalFeedback] = useState<FeedbackType>(null);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const saved = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (typeof parsed.studyReminder === 'boolean') setStudyReminder(parsed.studyReminder);
          if (typeof parsed.matchNotifications === 'boolean')
            setMatchNotifications(parsed.matchNotifications);
          if (typeof parsed.sessionAlert === 'boolean') setSessionAlert(parsed.sessionAlert);
        }
      } catch (error) {
        console.log('Ayarlar yüklenirken hata:', error);
      }
    };
    loadSettings();
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 3500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const handleToggleSetting = async (
    key: 'studyReminder' | 'matchNotifications' | 'sessionAlert',
    value: boolean
  ) => {
    const updated = {
      studyReminder,
      matchNotifications,
      sessionAlert,
      [key]: value,
    };

    if (key === 'studyReminder') setStudyReminder(value);
    if (key === 'matchNotifications') setMatchNotifications(value);
    if (key === 'sessionAlert') setSessionAlert(value);

    try {
      await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
      setFeedback({
        type: 'success',
        text: 'Tercihiniz kaydedildi.',
      });
    } catch (error) {
      console.log('Ayar kaydedilirken hata:', error);
    }
  };

  // Kullanıcı Şikayet Et modalını aç ve eşleşilen kullanıcıları çek
  const handleOpenUserReportModal = async () => {
    setReportModalFeedback(null);
    setReportCategory('Uygunsuz Davranış');
    setReportReasonDetail('');
    setSelectedReportedUserId('');
    setIsUserDropdownOpen(false);
    setIsUserReportModalVisible(true);

    if (!token) return;
    setMatchesLoading(true);
    try {
      const matchRes = await fetch(`${API_BASE_URL}/matches`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (matchRes.ok) {
        const matchData = await matchRes.json();
        const rawList: any[] = Array.isArray(matchData)
          ? matchData
          : Array.isArray(matchData?.matches)
          ? matchData.matches
          : Array.isArray(matchData?.data)
          ? matchData.data
          : [];

        const currentUserId = user?.id ? String(user.id) : '';

        const options: MatchedUserOption[] = rawList
          .map((item: any): MatchedUserOption | null => {
            const partner = item?.partner || item?.matched_user || item?.user || {};
            let pId =
              partner?.id ||
              item?.partner_id ||
              item?.matched_user_id ||
              item?.user_id;

            if (!pId && (item?.user1_id || item?.user2_id)) {
              pId =
                String(item.user1_id) === currentUserId
                  ? item.user2_id
                  : item.user1_id;
            }

            if (!pId || String(pId) === currentUserId) return null;

            const pFirst = partner?.first_name || partner?.firstName || '';
            const pLast = partner?.last_name || partner?.lastName || '';
            const pName =
              `${pFirst} ${pLast}`.trim() ||
              partner?.name ||
              item?.partner_name ||
              'StudyMate Kullanıcısı';

            return {
              id: String(pId),
              name: String(pName),
              courseName: item?.course?.name || item?.course_name || '',
            };
          })
          .filter((u): u is MatchedUserOption => u !== null);

        setMatchedUsers(options);
        if (options.length > 0) {
          setSelectedReportedUserId(options[0].id);
        }
      }
    } catch (e) {
      console.log('Eşleşmeler alınırken hata:', e);
    } finally {
      setMatchesLoading(false);
    }
  };

  // POST /api/reports (Eşleşilen kullanıcı şikayeti)
  const handleSendUserReport = async () => {
    setReportModalFeedback(null);

    if (!selectedReportedUserId) {
      setReportModalFeedback({
        type: 'error',
        text: 'Lütfen şikayet edilecek kullanıcıyı seçiniz.',
      });
      return;
    }

    if (!reportReasonDetail.trim()) {
      setReportModalFeedback({
        type: 'error',
        text: 'Lütfen şikayet sebebini açıklayınız.',
      });
      return;
    }

    setReportLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          reported_id: selectedReportedUserId,
          reason: `[${reportCategory}] ${reportReasonDetail.trim()}`,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setIsUserReportModalVisible(false);
        setFeedback({
          type: 'success',
          text: data.message || 'Kullanıcı bildiriminiz başarıyla kaydedildi.',
        });
      } else {
        setReportModalFeedback({
          type: 'error',
          text: data.message || data.error || 'Bildirim gönderilirken bir hata oluştu.',
        });
      }
    } catch (error) {
      setReportModalFeedback({
        type: 'error',
        text: 'Sunucuya ulaşılamadı. Lütfen bağlantınızı kontrol edin.',
      });
    } finally {
      setReportLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/welcome');
  };

  const selectedMatchedUser = matchedUsers.find((u) => u.id === selectedReportedUserId);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Üst Bar */}
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.circleButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color="#0F2C3D" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Ayarlar</Text>

          <View style={{ width: 42 }} />
        </View>

        {/* Bildirim Kutusu */}
        {feedback && (
          <View
            style={[
              styles.feedbackBox,
              feedback.type === 'error' && styles.errorBox,
              feedback.type === 'success' && styles.successBox,
              feedback.type === 'info' && styles.infoBox,
              { marginBottom: 16 },
            ]}
          >
            <Ionicons
              name={
                feedback.type === 'error'
                  ? 'alert-circle-outline'
                  : feedback.type === 'success'
                  ? 'checkmark-circle-outline'
                  : 'information-circle-outline'
              }
              size={18}
              color={
                feedback.type === 'error'
                  ? '#B91C1C'
                  : feedback.type === 'success'
                  ? '#15803D'
                  : '#0F766E'
              }
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.feedbackText,
                feedback.type === 'error' && styles.errorText,
                feedback.type === 'success' && styles.successText,
                feedback.type === 'info' && styles.infoText,
              ]}
            >
              {feedback.text}
            </Text>
          </View>
        )}

        {/* Hesap Özeti Kartı */}
        <Text style={styles.sectionLabel}>HESAP BİLGİLERİ</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Ad Soyad</Text>
            <Text style={styles.infoVal}>{user?.name || 'Kullanıcı'}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>E-posta</Text>
            <Text style={styles.infoVal}>{user?.email || '-'}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Bölüm</Text>
            <Text style={styles.infoVal}>{user?.department || 'Bilgisayar Mühendisliği'}</Text>
          </View>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow} onPress={() => router.push('/profile')}>
            <Text style={styles.actionText}>Profil Bilgilerini Düzenle</Text>
            <Ionicons name="chevron-forward" size={18} color="#1A9893" />
          </TouchableOpacity>
        </View>

        {/* Çalışma Hatırlatıcıları Kartı */}
        <Text style={styles.sectionLabel}>ÇALIŞMA HATIRLATICILARI</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.switchTitle}>Günlük Çalışma Hatırlatıcısı</Text>
              <Text style={styles.switchSub}>Her gün belirlenen saatte çalışma bildirimi al</Text>
            </View>
            <Switch
              value={studyReminder}
              onValueChange={(val) => handleToggleSetting('studyReminder', val)}
              trackColor={{ false: '#C8DDD7', true: '#1A9893' }}
              thumbColor="#FFF"
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.switchTitle}>Eşleşme Bildirimleri</Text>
              <Text style={styles.switchSub}>Uygun çalışma arkadaşı bulunduğunda haber ver</Text>
            </View>
            <Switch
              value={matchNotifications}
              onValueChange={(val) => handleToggleSetting('matchNotifications', val)}
              trackColor={{ false: '#C8DDD7', true: '#1A9893' }}
              thumbColor="#FFF"
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.switchTitle}>20 Dakika Oturum Uyarısı</Text>
              <Text style={styles.switchSub}>Oturum süresi bitmeden 2 dakika önce uyar</Text>
            </View>
            <Switch
              value={sessionAlert}
              onValueChange={(val) => handleToggleSetting('sessionAlert', val)}
              trackColor={{ false: '#C8DDD7', true: '#1A9893' }}
              thumbColor="#FFF"
            />
          </View>
        </View>

        {/* Güvenlik ve Uygulama Kartı */}
        <Text style={styles.sectionLabel}>GÜVENLİK VE UYGULAMA</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.actionRow} onPress={handleOpenUserReportModal}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="flag-outline" size={18} color="#B91C1C" style={{ marginRight: 10 }} />
              <Text style={styles.actionText}>Kullanıcı Şikayet Et</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#8A9A9D" />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() =>
              setFeedback({
                type: 'info',
                text: 'Şifre sıfırlama bağlantısı kayıtlı e-posta adresinize gönderildi.',
              })
            }
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="key-outline" size={18} color="#1A9893" style={{ marginRight: 10 }} />
              <Text style={styles.actionText}>Şifre Sıfırlama Bağlantısı Gönder</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#8A9A9D" />
          </TouchableOpacity>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Uygulama Sürümü</Text>
            <Text style={styles.infoVal}>v1.0.0</Text>
          </View>
        </View>

        {/* Çıkış Yap Butonu */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color="#FFF" style={{ marginRight: 8 }} />
          <Text style={styles.logoutButtonText}>Hesaptan Çıkış Yap</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Kullanıcı Şikayet Et Modalı (POST /api/reports) */}
      <Modal visible={isUserReportModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Kullanıcı Şikayet Et</Text>
              <TouchableOpacity onPress={() => setIsUserReportModalVisible(false)}>
                <Ionicons name="close" size={24} color="#0F2C3D" />
              </TouchableOpacity>
            </View>

            {matchesLoading ? (
              <View style={{ paddingVertical: 24, alignItems: 'center', gap: 8 }}>
                <ActivityIndicator size="small" color="#1A9893" />
                <Text style={{ fontSize: 13, color: '#5C7074' }}>Eşleşmeler kontrol ediliyor...</Text>
              </View>
            ) : matchedUsers.length === 0 ? (
              <View style={[styles.feedbackBox, styles.infoBox, { marginVertical: 12 }]}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color="#0F766E"
                  style={{ marginRight: 8 }}
                />
                <Text style={[styles.feedbackText, styles.infoText]}>
                  Şu anda şikayet edebileceğiniz bir çalışma eşleşmeniz bulunmuyor.
                </Text>
              </View>
            ) : (
              <>
                <Text style={styles.inputLabel}>Şikayet Edilecek Kullanıcı</Text>
                <TouchableOpacity
                  style={styles.dropdownTrigger}
                  onPress={() => setIsUserDropdownOpen((prev) => !prev)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.dropdownTriggerText} numberOfLines={1}>
                    {selectedMatchedUser
                      ? `${selectedMatchedUser.name}${
                          selectedMatchedUser.courseName ? ` (${selectedMatchedUser.courseName})` : ''
                        }`
                      : 'Kullanıcı seçiniz'}
                  </Text>
                  <Ionicons
                    name={isUserDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#0F2C3D"
                  />
                </TouchableOpacity>

                {isUserDropdownOpen && (
                  <View style={styles.dropdownMenu}>
                    <ScrollView style={{ maxHeight: 140 }} nestedScrollEnabled={true}>
                      {matchedUsers.map((u) => {
                        const isSelected = selectedReportedUserId === u.id;
                        return (
                          <TouchableOpacity
                            key={u.id}
                            style={[
                              styles.dropdownOption,
                              isSelected && styles.dropdownOptionSelected,
                            ]}
                            onPress={() => {
                              setSelectedReportedUserId(u.id);
                              setIsUserDropdownOpen(false);
                            }}
                          >
                            <Text
                              style={[
                                styles.dropdownOptionText,
                                isSelected && styles.dropdownOptionTextSelected,
                              ]}
                            >
                              {u.name}
                              {u.courseName ? ` · ${u.courseName}` : ''}
                            </Text>
                            {isSelected && <Ionicons name="checkmark" size={16} color="#1A9893" />}
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}

                <Text style={styles.inputLabel}>Şikayet Kategorisi</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
                >
                  {USER_REPORT_REASONS.map((cat) => {
                    const selected = reportCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        style={[styles.catChip, selected && styles.catChipSelected]}
                        onPress={() => {
                          setReportCategory(cat);
                          if (reportModalFeedback) setReportModalFeedback(null);
                        }}
                      >
                        <Text style={[styles.catChipText, selected && styles.catChipTextSelected]}>
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <Text style={styles.inputLabel}>Açıklama</Text>
                <TextInput
                  style={[styles.modalInput, { height: 88, textAlignVertical: 'top' }]}
                  value={reportReasonDetail}
                  onChangeText={(text) => {
                    setReportReasonDetail(text);
                    if (reportModalFeedback) setReportModalFeedback(null);
                  }}
                  placeholder="Yaşadığınız durumu kısaca açıklayınız..."
                  multiline
                />
              </>
            )}

            {reportModalFeedback && (
              <View style={[styles.feedbackBox, styles.errorBox, { marginTop: 14 }]}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color="#B91C1C"
                  style={{ marginRight: 8 }}
                />
                <Text style={[styles.feedbackText, styles.errorText]}>
                  {reportModalFeedback.text}
                </Text>
              </View>
            )}

            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setIsUserReportModalVisible(false)}
                disabled={reportLoading}
              >
                <Text style={styles.cancelBtnText}>Kapat</Text>
              </TouchableOpacity>

              {matchedUsers.length > 0 && (
                <TouchableOpacity
                  style={[styles.modalBtn, styles.saveBtn]}
                  onPress={handleSendUserReport}
                  disabled={reportLoading}
                >
                  {reportLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.saveBtnText}>Bildir</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E4F2EE' },
  scrollContent: { paddingHorizontal: 20, paddingVertical: 16, flexGrow: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  circleButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F2C3D',
  },

  // Bildirim Kutuları
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorBox: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  successBox: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  infoBox: { backgroundColor: '#F0FDFA', borderColor: '#99F6E4' },
  feedbackText: { flex: 1, fontSize: 13, fontWeight: '600' },
  errorText: { color: '#B91C1C' },
  successText: { color: '#15803D' },
  infoText: { color: '#0F766E' },

  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#5C7074',
    letterSpacing: 1,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#F3F9F7',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E1EFEA',
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
  },
  infoKey: { fontSize: 14, color: '#5C7074', fontWeight: '500' },
  infoVal: { fontSize: 14, color: '#0F2C3D', fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#E1EFEA' },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  actionText: { fontSize: 14, fontWeight: '600', color: '#0F2C3D' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  switchTitle: { fontSize: 14, fontWeight: '700', color: '#0F2C3D', marginBottom: 2 },
  switchSub: { fontSize: 12, color: '#5C7074', lineHeight: 16 },

  logoutButton: {
    flexDirection: 'row',
    backgroundColor: '#0B4754',
    borderRadius: 20,
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 'auto',
    marginBottom: 12,
  },
  logoutButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 20, padding: 22 },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#0F2C3D' },
  inputLabel: { fontSize: 12, color: '#5C7074', marginBottom: 4, marginTop: 8 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#C8DDD7',
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    backgroundColor: '#F3F9F7',
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F3F9F7',
    borderWidth: 1,
    borderColor: '#C8DDD7',
  },
  catChipSelected: {
    backgroundColor: '#1A9893',
    borderColor: '#1A9893',
  },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#5C7074' },
  catChipTextSelected: { color: '#FFF' },

  // Açılır Liste (Dropdown) Stilleri
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#C8DDD7',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#F3F9F7',
  },
  dropdownTriggerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#0F2C3D',
    marginRight: 8,
  },
  dropdownMenu: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#C8DDD7',
    borderRadius: 12,
    backgroundColor: '#FFF',
    overflow: 'hidden',
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF5F3',
  },
  dropdownOptionSelected: {
    backgroundColor: '#E4F2EE',
  },
  dropdownOptionText: {
    flex: 1,
    fontSize: 13,
    color: '#0F2C3D',
    marginRight: 8,
  },
  dropdownOptionTextSelected: {
    fontWeight: '700',
  },

  modalButtonContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 },
  modalBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center', marginHorizontal: 4 },
  cancelBtn: { backgroundColor: '#E4F2EE' },
  cancelBtnText: { color: '#0F2C3D', fontWeight: '600' },
  saveBtn: { backgroundColor: '#0B4754' },
  saveBtnText: { color: '#FFF', fontWeight: '600' },
});