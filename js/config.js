// Configuración web de Firebase. No es secreta: la seguridad la ponen las reglas de firestore.rules.
export const firebaseConfig = {
  apiKey: 'AIzaSyB6jVr40rC4XF3V-NY-mChi6g1mmS_EiYQ',
  authDomain: 'escalada-dani-y-miquel.firebaseapp.com',
  projectId: 'escalada-dani-y-miquel',
  storageBucket: 'escalada-dani-y-miquel.firebasestorage.app',
  messagingSenderId: '135085621899',
  appId: '1:135085621899:web:f7937d43bc6c5283794a8e',
};

// En false mientras se programa la app: sin usuario ni contraseña, se entra como Dani y los datos
// se quedan en el dispositivo (sin sincronizar). Ponlo en true para volver al acceso normal.
export const LOGIN = false;
