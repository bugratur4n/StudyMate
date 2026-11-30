
import React, { useState } from 'react';
import {
  Alert,
  Linking,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type Resource = {
  id: number;
  course: string;
  title: string;
  url: string;
  type: string;
};

type Message = {
  id: number;
  text: string;
  sender: string;
};

const courses = [
  'Algoritma ve Programlama',
  'Veri Yapıları',
  'Nesne Tabanlı Programlama',
  'Ayrık Matematik',
  'Yapay Zeka',
  'Bilgisayar Organizasyonu',
  'İşletim Sistemleri',
  'Veri Tabanı Yönetimi',
  'Bilgisayar Ağları',
  'Yazılım Mühendisliği',
];

const icons = ['⌘', '⌗', '◈', '∑', '✧', '▣', '⚙', '▤', '◎', '◇'];

export default function App() {
  const [screen, setScreen] = useState<'courses' | 'resources' | 'messages'>('courses');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [resourceType, setResourceType] = useState('PDF');
  const [resources, setResources] = useState<Resource[]>([]);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, text: 'Merhaba! Birlikte çalışmak isteyen var mı?', sender: 'StudyMate' },
  ]);

  const filteredResources = resources.filter(
    item => item.course === selectedCourse
  );

  const addResource = () => {
    if (!title.trim() || !url.trim()) {
      Alert.alert('Eksik bilgi', 'Kaynak adı ve bağlantı gir.');
      return;
    }

    const finalUrl = url.startsWith('http') ? url : `https://${url}`;

    setResources([
      ...resources,
      {
        id: Date.now(),
        course: selectedCourse,
        title: title.trim(),
        url: finalUrl,
        type: resourceType,
      },
    ]);

    setTitle('');
    setUrl('');
  };

  const addMessage = () => {
    if (!message.trim()) return;

    setMessages([
      ...messages,
      { id: Date.now(), text: message.trim(), sender: 'Sen' },
    ]);
    setMessage('');
  };

  const Header = () => (
    <View style={styles.header}>
      <View style={styles.logo}>
        <Text style={styles.logoText}>S</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.brand}>StudyMate</Text>
        <Text style={styles.tagline}>LEARN • SHARE • GROW</Text>
      </View>
      <View style={styles.onlineBadge}>
        <View style={styles.onlineDot} />
        <Text style={styles.onlineText}>Çevrimiçi</Text>
      </View>
    </View>
  );

  const Navigation = () => (
    <View style={styles.nav}>
      <TouchableOpacity
        style={[styles.navItem, screen === 'courses' && styles.navActive]}
        onPress={() => setScreen('courses')}
      >
        <Text style={[styles.navText, screen === 'courses' && styles.navTextActive]}>
          ◈  Dersler
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.navItem, screen === 'resources' && styles.navActive]}
onPress={() => {
  if (!selectedCourse) {
    setSelectedCourse(courses[0]);
  }
  setScreen('resources');
}}
      >
        <Text style={[styles.navText, screen === 'resources' && styles.navTextActive]}>
          ▤  Kaynaklar
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.navItem, screen === 'messages' && styles.navActive]}
        onPress={() => setScreen('messages')}
      >
        <Text style={[styles.navText, screen === 'messages' && styles.navTextActive]}>
          ◎  Mesajlar
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <Header />
      <Navigation />

      <ScrollView contentContainerStyle={styles.content}>
        {screen === 'courses' && (
          <>
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>ÖĞRENME ALANIN</Text>
              <Text style={styles.heroTitle}>Birlikte öğren,</Text>
              <Text style={styles.heroTitleGreen}>birlikte geliş.</Text>
              <Text style={styles.heroDesc}>
                Dersini seç, kaynaklarını keşfet ve çalışma arkadaşlarını bul.
              </Text>
            </View>

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Derslerin</Text>
                <Text style={styles.sectionSub}>Çalışmak istediğin dersi seç</Text>
              </View>
              <Text style={styles.count}>{courses.length} DERS</Text>
            </View>

            <View style={styles.courseGrid}>
              {courses.map((course, index) => (
                <TouchableOpacity
                  key={course}
                  style={[
                    styles.courseCard,
                    selectedCourse === course && styles.courseSelected,
                  ]}
                  onPress={() => {
                    setSelectedCourse(course);
                    setScreen('resources');
                  }}
                >
                  <View style={styles.courseTop}>
                    <View style={styles.courseIcon}>
                      <Text style={styles.courseIconText}>{icons[index]}</Text>
                    </View>
                    <Text style={styles.arrow}>↗</Text>
                  </View>
                  <Text style={styles.courseName}>{course}</Text>
                  <Text style={styles.courseAction}>Kaynakları görüntüle</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {screen === 'resources' && (
          <>
            <TouchableOpacity onPress={() => setScreen('courses')}>
              <Text style={styles.back}>← Derslere dön</Text>
            </TouchableOpacity>

            <Text style={styles.eyebrow}>SEÇİLİ DERS</Text>
            <Text style={styles.pageTitle}>{selectedCourse || 'Ders kaynakları'}</Text>
            <Text style={styles.sectionSub}>
              Bu derse ait çalışma materyallerini paylaş.
            </Text>

            <View style={styles.panel}>
              <Text style={styles.panelTitle}>Yeni kaynak ekle</Text>
              <Text style={styles.inputLabel}>KAYNAK ADI</Text>
              <TextInput
                style={styles.input}
                placeholder="Örn. Hafta 3 ders notları"
                placeholderTextColor="#718096"
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.inputLabel}>BAĞLANTI</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                placeholderTextColor="#718096"
                value={url}
                onChangeText={setUrl}
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>KAYNAK TÜRÜ</Text>
              <View style={styles.typeRow}>
                {['PDF', 'Video', 'Link'].map(type => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.typeButton, resourceType === type && styles.typeActive]}
                    onPress={() => setResourceType(type)}
                  >
                    <Text style={[styles.typeText, resourceType === type && styles.typeTextActive]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.primaryButton} onPress={addResource}>
                <Text style={styles.primaryButtonText}>＋  Kaynağı paylaş</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Paylaşılan kaynaklar</Text>
                <Text style={styles.sectionSub}>Bu derse ait materyaller</Text>
              </View>
              <Text style={styles.count}>{filteredResources.length} KAYNAK</Text>
            </View>

            {filteredResources.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>▤</Text>
                <Text style={styles.emptyTitle}>Henüz kaynak yok</Text>
                <Text style={styles.emptyText}>İlk kaynağı sen paylaşabilirsin.</Text>
              </View>
            ) : (
              filteredResources.map(item => (
                <View key={item.id} style={styles.resourceCard}>
                  <View style={styles.resourceIcon}>
                    <Text style={styles.resourceIconText}>
                      {item.type === 'PDF' ? 'PDF' : item.type === 'Video' ? '▶' : '↗'}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resourceTitle}>{item.title}</Text>
                    <Text style={styles.resourceMeta}>{item.type} • {item.course}</Text>
                  </View>
                  <TouchableOpacity onPress={() => Linking.openURL(item.url)}>
                    <Text style={styles.openLink}>Aç ↗</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </>
        )}

        {screen === 'messages' && (
          <>
            <Text style={styles.eyebrow}>TOPLULUK</Text>
            <Text style={styles.pageTitle}>Mesajlaşma</Text>
            <Text style={styles.sectionSub}>
              Çalışma arkadaşlarınla iletişim kur.
            </Text>

            <View style={styles.chatPanel}>
              <View style={styles.chatHeader}>
                <View style={styles.chatAvatar}>
                  <Text style={styles.chatAvatarText}>S</Text>
                </View>
                <View>
                  <Text style={styles.chatTitle}>StudyMate Topluluğu</Text>
                  <Text style={styles.chatOnline}>● Aktif sohbet</Text>
                </View>
              </View>

              <View style={styles.chatMessages}>
                {messages.map(item => (
                  <View
                    key={item.id}
                    style={[
                      styles.messageBubble,
                      item.sender === 'Sen' && styles.myMessage,
                    ]}
                  >
                    <Text style={styles.sender}>{item.sender}</Text>
                    <Text style={styles.messageText}>{item.text}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.messageInputRow}>
                <TextInput
                  style={styles.messageInput}
                  placeholder="Mesajını yaz..."
                  placeholderTextColor="#718096"
                  value={message}
                  onChangeText={setMessage}
                />
                <TouchableOpacity style={styles.sendButton} onPress={addMessage}>
                  <Text style={styles.sendText}>➤</Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.demoNote}>
              Not: Bu sürümde mesajlar yalnızca bu cihazdaki uygulama oturumunda tutulur.
            </Text>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>STUDYMATE</Text>
        <Text style={styles.footerDot}>●</Text>
        <Text style={styles.footerText}>BİRLİKTE DAHA GÜÇLÜ</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0FAFC' },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 22, paddingVertical: 17,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1, borderBottomColor: '#E2F0F2',
  },
  logo: {
    width: 42, height: 42, borderRadius: 13,
    backgroundColor: '#45BFCB', alignItems: 'center',
    justifyContent: 'center', marginRight: 12,
  },
  logoText: { color: '#FFFFFF', fontSize: 24, fontWeight: '900' },
  brand: { color: '#294650', fontSize: 20, fontWeight: '800' },
  tagline: { color: '#8BA2A8', fontSize: 9, letterSpacing: 2, marginTop: 3 },

  onlineBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#DDF5F8', paddingHorizontal: 10,
    paddingVertical: 7, borderRadius: 20,
  },
  onlineDot: {
    width: 7, height: 7, borderRadius: 5,
    backgroundColor: '#45BFCB', marginRight: 6,
  },
  onlineText: { color: '#238E9B', fontSize: 11, fontWeight: '600' },

  nav: {
    flexDirection: 'row', marginHorizontal: 18, marginTop: 15,
    padding: 5, backgroundColor: '#E5F3F6', borderRadius: 13,
  },
  navItem: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 9 },
  navActive: { backgroundColor: '#45BFCB' },
  navText: { color: '#78939B', fontSize: 12, fontWeight: '600' },
  navTextActive: { color: '#FFFFFF' },

  content: { padding: 20, paddingBottom: 35 },

  hero: {
    backgroundColor: '#DDF5F8', borderWidth: 1,
    borderColor: '#CBECEF', borderRadius: 20,
    padding: 24, marginBottom: 28,
  },
  eyebrow: {
    color: '#238E9B', fontSize: 10,
    fontWeight: '800', letterSpacing: 2, marginBottom: 10,
  },
  heroTitle: { color: '#294650', fontSize: 29, fontWeight: '800' },
  heroTitleGreen: { color: '#45BFCB', fontSize: 29, fontWeight: '800' },
  heroDesc: {
    color: '#78939B', fontSize: 13,
    lineHeight: 21, marginTop: 12, maxWidth: 420,
  },

  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 15, marginTop: 8,
  },
  sectionTitle: { color: '#294650', fontSize: 19, fontWeight: '800' },
  sectionSub: { color: '#8BA2A8', fontSize: 12, marginTop: 5 },
  count: { color: '#238E9B', fontSize: 10, fontWeight: '800', letterSpacing: 1 },

  courseGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  courseCard: {
    width: '48%', minHeight: 110,
    backgroundColor: '#FFFFFF', borderWidth: 1,
    borderColor: '#DCECEF', borderRadius: 16,
    padding: 14, justifyContent: 'space-between',
  },
  courseSelected: { borderColor: '#45BFCB', backgroundColor: '#E8F8FA' },
  courseTop: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center',
  },
  courseIcon: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: '#DDF5F8', alignItems: 'center',
    justifyContent: 'center',
  },
  courseIconText: { color: '#238E9B', fontSize: 19, fontWeight: '800' },
  arrow: { color: '#8BA2A8', fontSize: 17 },
  courseName: {
    color: '#36535D', fontSize: 13,
    fontWeight: '700', marginTop: 15, lineHeight: 19,
  },
  courseAction: { color: '#238E9B', fontSize: 10, marginTop: 8 },

  back: { color: '#238E9B', fontSize: 13, marginBottom: 24, fontWeight: '600' },
  pageTitle: {
    color: '#294650', fontSize: 27,
    fontWeight: '800', marginBottom: 8,
  },

  panel: {
    backgroundColor: '#FFFFFF', borderWidth: 1,
    borderColor: '#DCECEF', borderRadius: 17,
    padding: 18, marginTop: 22, marginBottom: 28,
  },
  panelTitle: { color: '#294650', fontSize: 16, fontWeight: '800', marginBottom: 18 },
  inputLabel: {
    color: '#78939B', fontSize: 10, fontWeight: '800',
    letterSpacing: 1, marginBottom: 8, marginTop: 8,
  },
  input: {
    backgroundColor: '#F5FAFB', borderWidth: 1,
    borderColor: '#DCECEF', borderRadius: 10,
    padding: 13, color: '#294650', fontSize: 13,
  },

  typeRow: { flexDirection: 'row', gap: 9, marginTop: 4 },
  typeButton: {
    borderWidth: 1, borderColor: '#DCECEF',
    borderRadius: 9, paddingVertical: 9, paddingHorizontal: 17,
  },
  typeActive: { backgroundColor: '#DDF5F8', borderColor: '#45BFCB' },
  typeText: { color: '#78939B', fontSize: 12, fontWeight: '600' },
  typeTextActive: { color: '#238E9B' },

  primaryButton: {
    backgroundColor: '#45BFCB', borderRadius: 10,
    padding: 14, alignItems: 'center', marginTop: 18,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },

  empty: {
    backgroundColor: '#FFFFFF', borderRadius: 15, padding: 30,
    alignItems: 'center', borderWidth: 1, borderColor: '#DCECEF',
  },
  emptyIcon: { color: '#45BFCB', fontSize: 30, marginBottom: 10 },
  emptyTitle: { color: '#36535D', fontSize: 15, fontWeight: '700' },
  emptyText: { color: '#8BA2A8', fontSize: 12, marginTop: 6 },

  resourceCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#FFFFFF', borderWidth: 1,
    borderColor: '#DCECEF', padding: 14,
    borderRadius: 13, marginBottom: 10,
  },
  resourceIcon: {
    width: 42, height: 42, borderRadius: 11,
    backgroundColor: '#DDF5F8', alignItems: 'center',
    justifyContent: 'center',
  },
  resourceIconText: { color: '#238E9B', fontWeight: '900', fontSize: 12 },
  resourceTitle: { color: '#36535D', fontSize: 13, fontWeight: '700' },
  resourceMeta: { color: '#8BA2A8', fontSize: 10, marginTop: 5 },
  openLink: { color: '#238E9B', fontSize: 12, fontWeight: '800' },

  chatPanel: {
    backgroundColor: '#FFFFFF', borderWidth: 1,
    borderColor: '#DCECEF', borderRadius: 17,
    marginTop: 22, overflow: 'hidden',
  },
  chatHeader: {
    flexDirection: 'row', alignItems: 'center', padding: 15,
    borderBottomWidth: 1, borderBottomColor: '#E2F0F2',
  },
  chatAvatar: {
    width: 39, height: 39, borderRadius: 13,
    backgroundColor: '#45BFCB', alignItems: 'center',
    justifyContent: 'center', marginRight: 11,
  },
  chatAvatarText: { color: '#FFFFFF', fontWeight: '900', fontSize: 19 },
  chatTitle: { color: '#294650', fontSize: 13, fontWeight: '800' },
  chatOnline: { color: '#238E9B', fontSize: 10, marginTop: 4 },

  chatMessages: { padding: 15, minHeight: 220, gap: 12 },
  messageBubble: {
    alignSelf: 'flex-start', maxWidth: '85%',
    backgroundColor: '#F0F8FA', padding: 12, borderRadius: 13,
  },
  myMessage: { alignSelf: 'flex-end', backgroundColor: '#DDF5F8' },
  sender: { color: '#238E9B', fontSize: 10, fontWeight: '800', marginBottom: 5 },
  messageText: { color: '#36535D', fontSize: 13, lineHeight: 19 },

  messageInputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 9,
    padding: 12, borderTopWidth: 1, borderTopColor: '#E2F0F2',
  },
  messageInput: {
    flex: 1, backgroundColor: '#F5FAFB', borderRadius: 10,
    paddingHorizontal: 13, paddingVertical: 12,
    color: '#294650', fontSize: 13,
  },
  sendButton: {
    width: 43, height: 43, backgroundColor: '#45BFCB',
    borderRadius: 11, alignItems: 'center', justifyContent: 'center',
  },
  sendText: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },

  demoNote: { color: '#8BA2A8', fontSize: 11, lineHeight: 17, marginTop: 13 },

  footer: {
    flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: 8, paddingVertical: 13,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1, borderTopColor: '#E2F0F2',
  },
  footerText: { color: '#8BA2A8', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  footerDot: { color: '#45BFCB', fontSize: 8 },
});
