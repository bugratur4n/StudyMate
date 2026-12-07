import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config/api';

type FeedbackType = {
  type: 'error' | 'success' | 'info';
  text: string;
} | null;

type CourseItem = {
  id: string;
  name: string;
  code?: string;
};

type MatchItem = {
  id: string;
  partnerName: string;
  partnerDepartment: string;
  courseName: string;
  level?: string;
  status: string;
};

export default function ProfileScreen() {
  const { user, token, logout, updateUser } = useAuth();

  // Profil Düzenleme Modalı durumları
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [department, setDepartment] = useState('');
  const [loading, setLoading] = useState(false);

  // Canlı Profil, Oturum Kotası ve Premium durumları
  const [profileLoading, setProfileLoading] = useState(false);
  const [userCourses, setUserCourses] = useState<CourseItem[]>([]);
  const [isPremium, setIsPremium] = useState(false);
  const [premiumLoading, setPremiumLoading] = useState(false);
  const [quotaLabel, setQuotaLabel] = useState('3 / Gün');

  // Eşleşmelerim durumları (GET /api/matches)
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(false);

  // Ders Ekleme Modalı durumları
  const [isCourseModalVisible, setIsCourseModalVisible] = useState(false);
  const [allCourses, setAllCourses] = useState<CourseItem[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [addingCourseId, setAddingCourseId] = useState<string | null>(null);
  const [courseSearch, setCourseSearch] = useState('');

  // Ekran içi bildirim durumları
  const [pageFeedback, setPageFeedback] = useState<FeedbackType>(null);
  const [modalFeedback, setModalFeedback] = useState<FeedbackType>(null);
  const [courseModalFeedback, setCourseModalFeedback] = useState<FeedbackType>(null);

  // Ana ekrandaki bildirim kutusunu 3.5 saniye sonra otomatik gizle
  useEffect(() => {
    if (!pageFeedback) return;
    const timer = setTimeout(() => {
      setPageFeedback(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, [pageFeedback]);

  // Ders listesi normalizasyonu
  const normalizeCourses = (rawList: any[]): CourseItem[] => {
    if (!Array.isArray(rawList)) return [];
    return rawList
      .map((item: any): CourseItem | null => {
        const courseObj = item?.course || item;
        const id = courseObj?.id || item?.course_id;
        if (!id) return null;
        return {
          id: String(id),
          name: String(
            courseObj?.name ||
              courseObj?.course_name ||
              courseObj?.title ||
              'İsimsiz Ders'
          ),
          code: String(courseObj?.code || courseObj?.course_code || ''),
        };
      })
      .filter((c): c is CourseItem => c !== null);
  };

  // Eşleşme listesi normalizasyonu
  const normalizeMatches = (rawList: any[]): MatchItem[] => {
    if (!Array.isArray(rawList)) return [];
    return rawList
      .map((item: any, index: number): MatchItem | null => {
        if (!item) return null;
        const partner = item?.partner || item?.matched_user || item?.user || {};
        const pFirst = partner?.first_name || partner?.firstName || '';
        const pLast = partner?.last_name || partner?.lastName || '';
        const partnerName =
          `${pFirst} ${pLast}`.trim() ||
          partner?.name ||
          item?.partner_name ||
          'StudyMate Öğrencisi';

        const courseObj = item?.course || {};
        const courseName =
          courseObj?.name ||
          courseObj?.course_name ||
          item?.course_name ||
          'Çalışma Dersi';

        return {
          id: String(item?.id || item?.match_id || index),
          partnerName: String(partnerName),
          partnerDepartment: String(partner?.department || 'Bilgisayar Mühendisliği'),
          courseName: String(courseName),
          level: item?.preferred_level || item?.level || undefined,
          status: String(item?.status || 'active'),
        };
      })
      .filter((m): m is MatchItem => m !== null);
  };

  // GET /api/users/profile
  const fetchUserProfile = useCallback(async () => {
    if (!token) return;
    setProfileLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/users/profile`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) return;
      const data = await response.json();

      const profileUser = data?.user || data?.data?.user || data;
      const fName = profileUser?.first_name || profileUser?.firstName || '';
      const lName = profileUser?.last_name || profileUser?.lastName || '';
      const fullName = `${fName} ${lName}`.trim() || profileUser?.name;

      if (fullName || profileUser?.department) {
        await updateUser({
          ...(fullName ? { name: fullName } : {}),
          ...(profileUser?.department ? { department: profileUser.department } : {}),
        });
      }

      const premiumStatus = Boolean(
        profileUser?.is_premium ??
          profileUser?.isPremium ??
          data?.is_premium ??
          data?.isPremium ??
          profileUser?.plan === 'premium'
      );
      setIsPremium(premiumStatus);

      if (premiumStatus) {
        setQuotaLabel('Sınırsız');
      } else {
        const remaining =
          profileUser?.remaining_sessions ??
          data?.remaining_sessions ??
          data?.quota?.remaining;
        const used =
          profileUser?.used_sessions ??
          profileUser?.daily_sessions_used ??
          data?.used_sessions;

        if (typeof remaining === 'number') {
          setQuotaLabel(`${Math.max(0, remaining)} / 3 Kalan`);
        } else if (typeof used === 'number') {
          setQuotaLabel(`${Math.max(0, 3 - used)} / 3 Kalan`);
        } else {
          setQuotaLabel('3 / Gün');
        }
      }

      const rawCourses =
        data?.courses ||
        profileUser?.courses ||
        data?.user_courses ||
        data?.data?.courses ||
        [];
      setUserCourses(normalizeCourses(rawCourses));
    } catch (error) {
      console.log('Profil verisi çekilirken hata:', error);
    } finally {
      setProfileLoading(false);
    }
  }, [token]);

  // GET /api/matches
  const fetchUserMatches = useCallback(async () => {
    if (!token) return;
    setMatchesLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/matches`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) return;
      const data = await response.json();

      const rawMatches = Array.isArray(data)
        ? data
        : Array.isArray(data?.matches)
        ? data.matches
        : Array.isArray(data?.data)
        ? data.data
        : [];

      setMatches(normalizeMatches(rawMatches));
    } catch (error) {
      console.log('Eşleşmeler çekilirken hata:', error);
    } finally {
      setMatchesLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchUserProfile();
    fetchUserMatches();
  }, [fetchUserProfile, fetchUserMatches]);

  // İsim ve soyismin baş harfleri
  const getInitials = (name?: string) => {
    if (!name) return 'SM';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Profil Düzenle modalını aç
  const handleOpenEditModal = () => {
    setModalFeedback(null);
    setPageFeedback(null);
    const nameParts = (user?.name || '').split(' ');
    setFirstName(nameParts[0] || '');
    setLastName(nameParts.slice(1).join(' ') || '');
    setDepartment(user?.department || 'Bilgisayar Mühendisliği');
    setIsModalVisible(true);
  };

  // PATCH /api/users/profile
  const handleSaveProfile = async () => {
    setModalFeedback(null);

    if (!firstName.trim() || !lastName.trim()) {
      setModalFeedback({
        type: 'error',
        text: 'Ad ve soyad alanları boş bırakılamaz.',
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/users/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          department: department.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok || response.status === 200) {
        const updatedFullName = `${firstName.trim()} ${lastName.trim()}`;
        await updateUser({
          name: updatedFullName,
          department: department.trim(),
        });

        setIsModalVisible(false);
        setPageFeedback({
          type: 'success',
          text: 'Profil bilgileriniz başarıyla güncellendi.',
        });
      } else {
        setModalFeedback({
          type: 'error',
          text: data.message || data.error || 'Profil güncellenirken bir sorun oluştu.',
        });
      }
    } catch (error) {
      setModalFeedback({
        type: 'error',
        text: 'Sunucuya ulaşılamadı. Lütfen bağlantınızı ve sunucuyu kontrol edin.',
      });
    } finally {
      setLoading(false);
    }
  };

  // POST /api/users/premium
  const handleActivatePremium = async () => {
    if (!token || premiumLoading) return;
    setPageFeedback(null);
    setPremiumLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/users/premium`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          is_premium: true,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setIsPremium(true);
        setQuotaLabel('Sınırsız');
        setPageFeedback({
          type: 'success',
          text:
            data.message ||
            'Demo Premium aktif edildi! Sınırsız çalışma oturumu yetkiniz açıldı.',
        });
      } else {
        setPageFeedback({
          type: 'error',
          text: data.message || data.error || 'Demo Premium aktifleştirilemedi.',
        });
      }
    } catch (error) {
      setPageFeedback({
        type: 'error',
        text: 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edin.',
      });
    } finally {
      setPremiumLoading(false);
    }
  };

  // GET /api/courses
  const handleOpenCourseModal = async () => {
    setCourseModalFeedback(null);
    setCourseSearch('');
    setIsCourseModalVisible(true);
    setCoursesLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/courses`, {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Ders listesi alınamadı.');
      }

      const rawList = Array.isArray(data)
        ? data
        : Array.isArray(data?.courses)
        ? data.courses
        : Array.isArray(data?.data)
        ? data.data
        : [];

      setAllCourses(normalizeCourses(rawList));
    } catch (error) {
      setCourseModalFeedback({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Dersler yüklenirken sunucu hatası oluştu.',
      });
    } finally {
      setCoursesLoading(false);
    }
  };

  // POST /api/users/courses
  const handleAddCourse = async (course: CourseItem) => {
    if (!token) return;
    setCourseModalFeedback(null);
    setAddingCourseId(course.id);

    try {
      const response = await fetch(`${API_BASE_URL}/users/courses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          course_id: course.id,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setUserCourses((prev) =>
          prev.some((c) => c.id === course.id) ? prev : [...prev, course]
        );
        setIsCourseModalVisible(false);
        setPageFeedback({
          type: 'success',
          text: `"${course.name}" ders listenize eklendi.`,
        });
      } else {
        setCourseModalFeedback({
          type: 'error',
          text: data.message || data.error || 'Ders eklenirken bir hata oluştu.',
        });
      }
    } catch (error) {
      setCourseModalFeedback({
        type: 'error',
        text: 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edin.',
      });
    } finally {
      setAddingCourseId(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/welcome');
  };

  const getMatchStatusLabel = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'active' || s === 'matched' || s === 'accepted') return 'Aktif';
    if (s === 'pending' || s === 'waiting') return 'Bekliyor';
    if (s === 'completed' || s === 'ended') return 'Tamamlandı';
    return status;
  };

  const filteredCourses = allCourses.filter((c) => {
    const query = courseSearch.trim().toLocaleLowerCase('tr-TR');
    if (!query) return true;
    return (
      c.name.toLocaleLowerCase('tr-TR').includes(query) ||
      (c.code && c.code.toLocaleLowerCase('tr-TR').includes(query))
    );
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Üst Bar: Geri Butonu, Logo ve Ayarlar */}
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.circleButton} onPress={() => router.push('/')}>
            <Ionicons name="arrow-back" size={20} color="#0F2C3D" />
          </TouchableOpacity>

          <View style={styles.logoContainer}>
            <View style={styles.logoIcon}>
              <Text style={styles.logoIconText}>S</Text>
            </View>
            <Text style={styles.logoTitle}>StudyMate</Text>
          </View>

          <TouchableOpacity
            style={styles.circleButton}
            onPress={() => router.push('/settings')}
          >
            <Ionicons name="settings-outline" size={20} color="#0F2C3D" />
          </TouchableOpacity>
        </View>

        {/* Ana Ekran Bildirim Kutusu */}
        {pageFeedback && (
          <View
            style={[
              styles.feedbackBox,
              pageFeedback.type === 'error' && styles.errorBox,
              pageFeedback.type === 'success' && styles.successBox,
              pageFeedback.type === 'info' && styles.infoBox,
              { marginBottom: 18 },
            ]}
          >
            <Ionicons
              name={
                pageFeedback.type === 'error'
                  ? 'alert-circle-outline'
                  : pageFeedback.type === 'success'
                  ? 'checkmark-circle-outline'
                  : 'information-circle-outline'
              }
              size={18}
              color={
                pageFeedback.type === 'error'
                  ? '#B91C1C'
                  : pageFeedback.type === 'success'
                  ? '#15803D'
                  : '#0F766E'
              }
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.feedbackText,
                pageFeedback.type === 'error' && styles.errorText,
                pageFeedback.type === 'success' && styles.successText,
                pageFeedback.type === 'info' && styles.infoText,
              ]}
            >
              {pageFeedback.text}
            </Text>
          </View>
        )}

        {/* Dinamik Avatar ve Kullanıcı Bilgisi Alanı */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarOuterCircle}>
            <View style={styles.avatarInnerCircle}>
              <Text style={styles.avatarInitialsText}>{getInitials(user?.name)}</Text>
            </View>
          </View>

          <View style={styles.nameBadgeRow}>
            <Text style={styles.userNameText}>{user?.name || 'Kullanıcı'}</Text>
            {isPremium && (
              <View style={styles.proPill}>
                <Ionicons name="sparkles" size={12} color="#FFF" />
                <Text style={styles.proPillText}>PRO</Text>
              </View>
            )}
          </View>

          <Text style={styles.userEmailText}>{user?.email || '@kullanici'}</Text>
          <Text style={styles.userDeptText}>{user?.department || 'Bilgisayar Mühendisliği'}</Text>
        </View>

        {/* Canlı Özet İstatistik Şeridi */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{userCourses.length}</Text>
            <Text style={styles.statLabel}>Ders</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{matches.length}</Text>
            <Text style={styles.statLabel}>Eşleşme</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{quotaLabel}</Text>
            <Text style={styles.statLabel}>Oturum Kotası</Text>
          </View>
        </View>

        {/* Üyelik Planı & Demo Premium Kartı */}
        <View style={[styles.planCard, isPremium && styles.planCardPremium]}>
          <View style={styles.planTopRow}>
            <View style={styles.planBadge}>
              <Ionicons
                name={isPremium ? 'sparkles' : 'time-outline'}
                size={14}
                color={isPremium ? '#73E2D0' : '#1A9893'}
              />
              <Text style={[styles.planBadgeText, isPremium && { color: '#73E2D0' }]}>
                {isPremium ? 'DEMO PREMIUM AKTİF' : 'ÜCRETSİZ PLAN'}
              </Text>
            </View>
          </View>

          <Text style={[styles.planTitle, isPremium && { color: '#FFF' }]}>
            {isPremium
              ? 'Sınırsız Çalışma Oturumu Yetkisi Açık'
              : 'Günde 3 ücretsiz oturum (20 dk) hakkınız var'}
          </Text>

          <Text style={[styles.planDesc, isPremium && { color: 'rgba(255,255,255,0.78)' }]}>
            {isPremium
              ? 'Günlük oturum limiti ve 20 dakika süre sınırı olmadan kesintisiz çalışabilirsiniz.'
              : 'Günlük 3 oturum ve 20 dakika süre sınırını kaldırmak için Demo Premium’u aktifleştirin.'}
          </Text>

          {!isPremium && (
            <TouchableOpacity
              style={styles.premiumActivateBtn}
              onPress={handleActivatePremium}
              disabled={premiumLoading}
            >
              {premiumLoading ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Ionicons name="sparkles-outline" size={17} color="#FFF" style={{ marginRight: 6 }} />
                  <Text style={styles.premiumActivateBtnText}>Demo Premium'u Aktifleştir</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Eşleşmelerim Kartı (GET /api/matches) */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleGroup}>
              <Ionicons name="git-compare-outline" size={18} color="#1A9893" style={{ marginRight: 8 }} />
              <Text style={styles.sectionTitle}>Eşleşmelerim</Text>
            </View>

            <TouchableOpacity style={styles.refreshIconBtn} onPress={fetchUserMatches}>
              <Ionicons name="refresh-outline" size={16} color="#0F2C3D" />
            </TouchableOpacity>
          </View>

          {matchesLoading ? (
            <View style={styles.emptyCoursesBox}>
              <ActivityIndicator size="small" color="#1A9893" />
              <Text style={styles.emptyCoursesText}>Eşleşmeler yükleniyor...</Text>
            </View>
          ) : matches.length === 0 ? (
            <View style={styles.emptyCoursesBox}>
              <Text style={styles.emptyCoursesText}>
                Henüz bir çalışma eşleşmeniz bulunmuyor. Ana sayfadan ders seçerek eşleşme başlatabilirsiniz.
              </Text>
            </View>
          ) : (
            <View style={styles.courseChipsContainer}>
              {matches.map((match) => (
                <View key={match.id} style={styles.matchItemCard}>
                  <View style={styles.matchAvatar}>
                    <Text style={styles.matchAvatarText}>{getInitials(match.partnerName)}</Text>
                  </View>

                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.matchPartnerName}>{match.partnerName}</Text>
                    <Text style={styles.matchCourseText}>
                      {match.courseName}
                      {match.level ? ` · ${match.level}` : ''}
                    </Text>
                    <Text style={styles.matchDeptText}>{match.partnerDepartment}</Text>
                  </View>

                  <View style={styles.matchStatusBadge}>
                    <View style={styles.matchStatusDot} />
                    <Text style={styles.matchStatusText}>
                      {getMatchStatusLabel(match.status)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Aldığım Dersler Kartı */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleGroup}>
              <Ionicons name="book-outline" size={18} color="#1A9893" style={{ marginRight: 8 }} />
              <Text style={styles.sectionTitle}>Aldığım Dersler</Text>
            </View>

            <TouchableOpacity style={styles.addCourseBadge} onPress={handleOpenCourseModal}>
              <Ionicons name="add" size={16} color="#FFF" />
              <Text style={styles.addCourseBadgeText}>Ders Ekle</Text>
            </TouchableOpacity>
          </View>

          {profileLoading ? (
            <View style={styles.emptyCoursesBox}>
              <ActivityIndicator size="small" color="#1A9893" />
              <Text style={styles.emptyCoursesText}>Dersler yükleniyor...</Text>
            </View>
          ) : userCourses.length === 0 ? (
            <View style={styles.emptyCoursesBox}>
              <Text style={styles.emptyCoursesText}>
                Henüz kayıtlı dersiniz bulunmuyor. Sağ üstten ders ekleyebilirsiniz.
              </Text>
            </View>
          ) : (
            <View style={styles.courseChipsContainer}>
              {userCourses.map((course) => (
                <View key={course.id} style={styles.courseChip}>
                  <View style={styles.courseChipDot} />
                  <View style={{ flex: 1 }}>
                    {course.code ? (
                      <Text style={styles.courseChipCode}>{course.code}</Text>
                    ) : null}
                    <Text style={styles.courseChipName}>{course.name}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Menü Seçenekleri Kartı */}
        <View style={styles.card}>
          <TouchableOpacity style={styles.menuRow} onPress={handleOpenEditModal}>
            <View style={styles.menuIconContainer}>
              <Ionicons name="person" size={18} color="#1A9893" />
            </View>
            <Text style={styles.menuText}>Profil Düzenle</Text>
            <Ionicons name="chevron-forward" size={18} color="#8A9A9D" />
          </TouchableOpacity>
        </View>

        {/* Çıkış Yap Butonu */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color="#FFF" style={{ marginRight: 8 }} />
          <Text style={styles.logoutButtonText}>Çıkış Yap</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Profili Düzenle Modal Formu */}
      <Modal visible={isModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Profili Düzenle</Text>

            <Text style={styles.inputLabel}>Ad</Text>
            <TextInput
              style={styles.modalInput}
              value={firstName}
              onChangeText={(text) => {
                setFirstName(text);
                if (modalFeedback) setModalFeedback(null);
              }}
              placeholder="Adınız"
            />

            <Text style={styles.inputLabel}>Soyad</Text>
            <TextInput
              style={styles.modalInput}
              value={lastName}
              onChangeText={(text) => {
                setLastName(text);
                if (modalFeedback) setModalFeedback(null);
              }}
              placeholder="Soyadınız"
            />

            <Text style={styles.inputLabel}>Bölüm</Text>
            <TextInput
              style={styles.modalInput}
              value={department}
              onChangeText={(text) => {
                setDepartment(text);
                if (modalFeedback) setModalFeedback(null);
              }}
              placeholder="Bölümünüz"
            />

            {modalFeedback && (
              <View
                style={[
                  styles.feedbackBox,
                  modalFeedback.type === 'error' ? styles.errorBox : styles.infoBox,
                  { marginTop: 14 },
                ]}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color="#B91C1C"
                  style={{ marginRight: 8 }}
                />
                <Text style={[styles.feedbackText, styles.errorText]}>
                  {modalFeedback.text}
                </Text>
              </View>
            )}

            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setIsModalVisible(false)}
                disabled={loading}
              >
                <Text style={styles.cancelBtnText}>İptal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleSaveProfile}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Kaydet</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Ders Ekle Modalı */}
      <Modal visible={isCourseModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Ders Ekle</Text>
              <TouchableOpacity onPress={() => setIsCourseModalVisible(false)}>
                <Ionicons name="close" size={24} color="#0F2C3D" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
              <Ionicons name="search-outline" size={18} color="#8A9A9D" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Ders adı veya kodu ara..."
                placeholderTextColor="#8A9A9D"
                value={courseSearch}
                onChangeText={setCourseSearch}
              />
            </View>

            {courseModalFeedback && (
              <View style={[styles.feedbackBox, styles.errorBox, { marginBottom: 12 }]}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color="#B91C1C"
                  style={{ marginRight: 8 }}
                />
                <Text style={[styles.feedbackText, styles.errorText]}>
                  {courseModalFeedback.text}
                </Text>
              </View>
            )}

            {coursesLoading ? (
              <View style={styles.modalCenterBox}>
                <ActivityIndicator size="large" color="#1A9893" />
                <Text style={styles.emptyCoursesText}>Ders listesi yükleniyor...</Text>
              </View>
            ) : filteredCourses.length === 0 ? (
              <View style={styles.modalCenterBox}>
                <Text style={styles.emptyCoursesText}>Eşleşen ders bulunamadı.</Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 4 }}>
                {filteredCourses.map((course) => {
                  const alreadyAdded = userCourses.some((c) => c.id === course.id);
                  const isAdding = addingCourseId === course.id;

                  return (
                    <TouchableOpacity
                      key={course.id}
                      style={[
                        styles.courseSelectItem,
                        alreadyAdded && styles.courseSelectItemAdded,
                      ]}
                      onPress={() => !alreadyAdded && handleAddCourse(course)}
                      disabled={alreadyAdded || isAdding}
                    >
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        {course.code ? (
                          <Text style={styles.courseSelectCode}>{course.code}</Text>
                        ) : null}
                        <Text style={styles.courseSelectName}>{course.name}</Text>
                      </View>

                      {isAdding ? (
                        <ActivityIndicator size="small" color="#1A9893" />
                      ) : alreadyAdded ? (
                        <View style={styles.addedBadge}>
                          <Ionicons name="checkmark" size={14} color="#15803D" />
                          <Text style={styles.addedBadgeText}>Eklendi</Text>
                        </View>
                      ) : (
                        <View style={styles.selectPlusBtn}>
                          <Ionicons name="add" size={18} color="#FFF" />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E4F2EE' },
  scrollContent: { paddingHorizontal: 20, paddingVertical: 16, flexGrow: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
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
  logoContainer: { flexDirection: 'row', alignItems: 'center' },
  logoIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#0F2C3D',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  logoIconText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  logoTitle: { fontSize: 20, fontWeight: 'bold', color: '#0F2C3D' },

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

  // Avatar Bölümü
  avatarSection: { alignItems: 'center', marginBottom: 20 },
  avatarOuterCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: '#CDE8E1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarInnerCircle: {
    width: 98,
    height: 98,
    borderRadius: 49,
    backgroundColor: '#1A9893',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitialsText: { color: '#FFF', fontSize: 34, fontWeight: 'bold', letterSpacing: 1 },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  userNameText: { fontSize: 24, fontWeight: 'bold', color: '#0F2C3D' },
  proPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F2C3D',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 3,
  },
  proPillText: { color: '#73E2D0', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  userEmailText: { fontSize: 14, color: '#5C7074', marginBottom: 2 },
  userDeptText: { fontSize: 13, color: '#1A9893', fontWeight: '600' },

  // Özet İstatistik Şeridi
  statsRow: {
    flexDirection: 'row',
    backgroundColor: '#F3F9F7',
    borderRadius: 18,
    paddingVertical: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E1EFEA',
    alignItems: 'center',
  },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 15, fontWeight: 'bold', color: '#0F2C3D' },
  statLabel: { fontSize: 11, color: '#5C7074', marginTop: 2 },
  statDivider: { width: 1, height: 28, backgroundColor: '#D4E6E0' },

  // Üyelik Planı & Demo Premium Kartı
  planCard: {
    backgroundColor: '#F3F9F7',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D4E6E0',
    marginBottom: 16,
  },
  planCardPremium: {
    backgroundColor: '#0F2C3D',
    borderColor: '#1F4D63',
  },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(26, 152, 147, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  planBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1A9893',
    letterSpacing: 0.6,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F2C3D',
    marginBottom: 4,
  },
  planDesc: {
    fontSize: 13,
    color: '#5C7074',
    lineHeight: 18,
  },
  premiumActivateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1A9893',
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 14,
  },
  premiumActivateBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // Kart Yapısı
  card: {
    backgroundColor: '#F3F9F7',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E1EFEA',
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitleGroup: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F2C3D' },
  addCourseBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A9893',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  addCourseBadgeText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  refreshIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#E1EFEA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyCoursesBox: {
    paddingVertical: 14,
    alignItems: 'center',
    gap: 6,
  },
  emptyCoursesText: {
    fontSize: 13,
    color: '#5C7074',
    textAlign: 'center',
    lineHeight: 18,
  },
  courseChipsContainer: { gap: 8 },
  courseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#DCECE7',
  },
  courseChipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1A9893',
    marginRight: 10,
  },
  courseChipCode: { fontSize: 11, fontWeight: '700', color: '#1A9893', marginBottom: 1 },
  courseChipName: { fontSize: 14, fontWeight: '600', color: '#0F2C3D' },

  // Eşleşmelerim Kart Öğeleri
  matchItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#DCECE7',
  },
  matchAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#0F2C3D',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  matchAvatarText: { color: '#73E2D0', fontSize: 15, fontWeight: '800' },
  matchPartnerName: { fontSize: 14, fontWeight: '700', color: '#0F2C3D' },
  matchCourseText: { fontSize: 12, fontWeight: '600', color: '#1A9893', marginTop: 2 },
  matchDeptText: { fontSize: 11, color: '#5C7074', marginTop: 1 },
  matchStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    gap: 4,
  },
  matchStatusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#15803D' },
  matchStatusText: { fontSize: 11, fontWeight: '700', color: '#15803D' },

  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  menuIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#E1EFEA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  menuText: { flex: 1, fontSize: 16, fontWeight: '600', color: '#0F2C3D' },

  // Çıkış Butonu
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

  // Modallar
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
  modalButtonContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 },
  modalBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center', marginHorizontal: 4 },
  cancelBtn: { backgroundColor: '#E4F2EE' },
  cancelBtnText: { color: '#0F2C3D', fontWeight: '600' },
  saveBtn: { backgroundColor: '#0B4754' },
  saveBtnText: { color: '#FFF', fontWeight: '600' },

  // Ders Ekle Modalı Elemanları
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F9F7',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#C8DDD7',
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0F2C3D' },
  modalCenterBox: { paddingVertical: 30, alignItems: 'center', gap: 8 },
  courseSelectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F9F7',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E1EFEA',
  },
  courseSelectItemAdded: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  courseSelectCode: { fontSize: 11, fontWeight: '700', color: '#1A9893', marginBottom: 2 },
  courseSelectName: { fontSize: 14, fontWeight: '600', color: '#0F2C3D' },
  addedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  addedBadgeText: { fontSize: 12, fontWeight: '700', color: '#15803D' },
  selectPlusBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#0B4754',
    justifyContent: 'center',
    alignItems: 'center',
  },
});