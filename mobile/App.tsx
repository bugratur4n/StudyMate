import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  ScrollView,
  ImageBackground,
  Linking,
} from 'react-native';

const API_URL = 'http://192.168.1.33:3000';

type Screen =
  | 'welcome'
  | 'login'
  | 'register'
  | 'home'
  | 'messages'
  | 'resources';

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<string[]>([]);
  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceCourse, setResourceCourse] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');

const [resources, setResources] = useState<
  { title: string; course: string; url: string }[]
>([]);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState('');

  const goBack = () => setScreen('home');
   
  const handleAuth = async () => {
  if (!email.trim() || !password.trim()) {
    alert('Lütfen e-posta ve şifre alanlarını doldur.');
    return;
  }

  if (screen === 'register' && (!name.trim() || !surname.trim())) {
    alert('Lütfen ad ve soyad alanlarını doldur.');
    return;
  }

  setLoading(true);

  try {
    const endpoint =
      screen === 'login' ? '/api/auth/login' : '/api/auth/register';

    const body =
      screen === 'login'
        ? { email: email.trim(), password }
        : {
            first_name: name.trim(),
            last_name: surname.trim(),
            email: email.trim(),
            password,
          };

    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || 'İşlem başarısız oldu.');
      return;
    }

    if (screen === 'login') {
      setToken(data.token);
      alert('Giriş başarılı!');
    } else {
      alert('Kayıt başarılı! Şimdi giriş yapabilirsin.');
      setScreen('login');
      setPassword('');
      return;
    }

    setScreen('home');
  } catch (error) {
    alert('Sunucuya bağlanılamadı. Backend ve Wi-Fi bağlantısını kontrol et.');
    console.error(error);
  } finally {
    setLoading(false);
  }
};
return (
 <ImageBackground
  source={require('./assets/images/welcome-bg.png')}
  style={styles.background}
  resizeMode="stretch"
>
    <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }}>
      <StatusBar style="light" />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {screen !== 'welcome' && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() =>
              setScreen(
                screen === 'login' || screen === 'register'
                  ? 'welcome'
                  : 'home'
              )
            }
          >
            <Text style={styles.backText}>← Geri</Text>
          </TouchableOpacity>
        )}

        {screen !== 'home' && (
          <View style={styles.logo}>
            <Text style={styles.logoText}>S</Text>
          </View>
        )}

        <Text style={styles.title}>
          {screen === 'welcome' || screen === 'home'
            ? 'StudyMate'
            : screen === 'login'
              ? 'Tekrar Hoş Geldin!'
              : screen === 'register'
                ? 'Bize Katıl!'
                : screen === 'messages'
                  ? 'Mesajlaşma'
                  : 'Kaynak Paylaşımı'}
        </Text>

        {screen === 'welcome' && (
          <>
            <Text style={styles.subtitle}>
              Birlikte öğren, birlikte başar!
            </Text>
            <Text style={styles.description}>
              Üniversite hayatında yeni arkadaşlar edin, ders notlarını paylaş
              ve birlikte geliş.
            </Text>
            <TouchableOpacity
              style={styles.primary}
              onPress={() => setScreen('login')}
            >
              <Text style={styles.primaryText}>Giriş Yap</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondary}
              onPress={() => setScreen('register')}
            >
              <Text style={styles.secondaryText}>Kayıt Ol</Text>
            </TouchableOpacity>
          </>
        )}

        {(screen === 'login' || screen === 'register') && (
          <>
            <Text style={styles.subtitle}>
              {screen === 'login'
                ? 'Hesabına giriş yap.'
                : 'Yeni hesabını oluştur.'}
            </Text>

            {screen === 'register' && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Ad"
                  placeholderTextColor="#94A3B8"
                  value={name}
                  onChangeText={setName}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Soyad"
                  placeholderTextColor="#94A3B8"
                  value={surname}
                  onChangeText={setSurname}
                />
              </>
            )}

            <TextInput
              style={styles.input}
              placeholder="E-posta adresi"
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              style={styles.input}
              placeholder="Şifre"
              placeholderTextColor="#94A3B8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
      <TouchableOpacity
      style={styles.primary}
      onPress={handleAuth}
      disabled={loading}
>
      <Text style={styles.primaryText}>
       {loading
      ? 'Lütfen bekle...'
      : screen === 'login'
        ? 'Giriş Yap'
        : 'Hesap Oluştur'}
      </Text>
    </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                setScreen(screen === 'login' ? 'register' : 'login')
              }
            >
              <Text style={styles.link}>
                {screen === 'login'
                  ? 'Hesabın yok mu? Kayıt Ol'
                  : 'Zaten hesabın var mı? Giriş Yap'}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {screen === 'home' && (
          <>
            <Text style={styles.subtitle}>Birlikte öğren, birlikte başar!</Text>

            <TouchableOpacity
              style={styles.menuCard}
              onPress={() => setScreen('messages')}
            >
              <Text style={styles.cardTitle}>💬 Mesajlaşma</Text>
              <Text style={styles.cardDescription}>
                Mesaj yaz ve mesaj listesini görüntüle.
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuCard}
              onPress={() => setScreen('resources')}
            >
              <Text style={styles.cardTitle}>📚 Kaynak Paylaşımı</Text>
              <Text style={styles.cardDescription}>
                Ders kaynaklarını ekle ve listele.
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondary}
              onPress={() => setScreen('welcome')}
            >
              <Text style={styles.secondaryText}>Çıkış Yap</Text>
            </TouchableOpacity>
          </>
        )}

        {screen === 'messages' && (
          <>
            <Text style={styles.subtitle}>Mesajını yaz</Text>

            {messages.length === 0 ? (
              <Text style={styles.empty}>Henüz mesaj eklenmedi.</Text>
            ) : (
              messages.map((item, index) => (
                <View key={index} style={styles.listItem}>
                  <Text style={styles.listText}>{item}</Text>
                </View>
              ))
            )}

            <TextInput
              style={styles.input}
              placeholder="Mesajını buraya yaz..."
              placeholderTextColor="#94A3B8"
              value={message}
              onChangeText={setMessage}
              multiline
            />

            <TouchableOpacity
              style={styles.primary}
              onPress={() => {
                if (!message.trim()) {
                  alert('Lütfen bir mesaj yaz.');
                  return;
                }
                setMessages([...messages, message.trim()]);
                setMessage('');
              }}
            >
              <Text style={styles.primaryText}>Mesaj Ekle</Text>
            </TouchableOpacity>

            <Text style={styles.note}>
              Bu demo sürümünde mesajlar yalnızca bu ekranda tutulur; başka
              kullanıcılara gönderilmez.
            </Text>

            <TouchableOpacity style={styles.secondary} onPress={goBack}>
              <Text style={styles.secondaryText}>Ana Menüye Dön</Text>
            </TouchableOpacity>
          </>
        )}

        {screen === 'resources' && (
          <>
            <Text style={styles.subtitle}>Ders kaynağı ekle</Text>

            <TextInput
              style={styles.input}
              placeholder="Örn. Veri Yapıları ders notları"
              placeholderTextColor="#94A3B8"
              value={resourceTitle}
              onChangeText={setResourceTitle}
            />
           <TextInput
  style={styles.input}
  placeholder="Ders adı (Örn. Veri Yapıları)"
  placeholderTextColor="#94A3B8"
  value={resourceCourse}
  onChangeText={setResourceCourse}
/>

<TextInput
  style={styles.input}
  placeholder="Kaynak bağlantısı (Google Drive vb.)"
  placeholderTextColor="#94A3B8"
  value={resourceUrl}
  onChangeText={setResourceUrl}
  autoCapitalize="none"
  keyboardType="url"
/>
            <TouchableOpacity
              style={styles.primary}
              onPress={() => {
                if (!resourceTitle.trim()) {
                  alert('Lütfen kaynak adını yaz.');
                  return;
                }
               
if (!resourceCourse.trim()) {
  alert('Lütfen ders adını yaz.');
  return;
}

if (!resourceUrl.trim()) {
  alert('Lütfen kaynak bağlantısını yaz.');
  return;
}

const formattedUrl = /^https?:\/\//i.test(resourceUrl.trim())
  ? resourceUrl.trim()
  : `https://${resourceUrl.trim()}`;

setResources([
  ...resources,
  {
    title: resourceTitle.trim(),
    course: resourceCourse.trim(),
    url: formattedUrl,
  },
]);

setResourceTitle('');
setResourceCourse('');
setResourceUrl('');

              }}
            >
              <Text style={styles.primaryText}>Kaynak Ekle</Text>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>Paylaşılan kaynaklar</Text>

            {resources.length === 0 ? (
              <Text style={styles.empty}>Henüz kaynak eklenmedi.</Text>
            ) : (
              
resources.map((item, index) => (
  <View key={index} style={styles.listItem}>
    <Text style={styles.listText}>📄 {item.title}</Text>

    <Text style={styles.listText}>
      Ders: {item.course}
    </Text>

    <TouchableOpacity
      onPress={() => {
        Linking.openURL(item.url).catch(() => {
          alert('Kaynak bağlantısı açılamadı.');
        });
      }}
    >
      <Text style={styles.link}>Kaynağı Aç</Text>
    </TouchableOpacity>
  </View>
))

            )}

            <Text style={styles.note}>
  Kaynak eklemek için kaynak adını, ders adını ve bağlantıyı gir.
  Kaynağı Aç butonuyla paylaşılan bağlantıya ulaşabilirsin.
  Dosyalar şu anda uygulamaya yüklenmez.
</Text>

            <TouchableOpacity style={styles.secondary} onPress={goBack}>
              <Text style={styles.secondaryText}>Ana Menüye Dön</Text>
            </TouchableOpacity>
          </>
        )}
         </ScrollView>
    </SafeAreaView>
  </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    width: '100%',
    height: '100%',
    flex: 1,
  },

  container: {
    flex: 1,
    backgroundColor: '#101827',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 35,
  },
  logo: {
    width: 70,
    height: 70,
    borderRadius: 21,
    backgroundColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },
  logoText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#A5B4FC',
    textAlign: 'center',
    marginBottom: 22,
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    color: '#CBD5E1',
    textAlign: 'center',
    marginBottom: 28,
  },
  primary: {
  width: 240,
  alignSelf: 'center',
  backgroundColor: '#6366F1',
  padding: 14,
  borderRadius: 12,
  alignItems: 'center',
  marginBottom: 14,
},
  primaryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondary: {
  width: 240,
  alignSelf: 'center',
  borderWidth: 1,
  borderColor: '#6366F1',
  padding: 13,
  borderRadius: 12,
  alignItems: 'center',
  marginBottom: 14,
},
  secondaryText: {
    color: '#C7D2FE',
    fontSize: 16,
    fontWeight: 'bold',
  },
  input: {
  width: 280,
  alignSelf: 'center',
  backgroundColor: '#1E293B',
  borderWidth: 1,
  borderColor: '#334155',
  borderRadius: 12,
  padding: 13,
  color: '#FFFFFF',
  fontSize: 15,
  marginBottom: 14,
},
  link: {
    color: '#A5B4FC',
    textAlign: 'center',
    padding: 12,
  },
  menuCard: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  cardDescription: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 21,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 18,
    padding: 8,
  },
  backText: {
    color: '#A5B4FC',
    fontSize: 16,
  },
  empty: {
    color: '#94A3B8',
    textAlign: 'center',
    padding: 18,
  },
  listItem: {
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  listText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
  note: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
    marginVertical: 12,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
    marginVertical: 12,
  },
});
