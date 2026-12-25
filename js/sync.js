// Sincronización con Firebase (solo se carga si hay configuración)
import { firebaseConfig } from './config.js';

export const enabled = !!firebaseConfig;
const CDN = 'https://www.gstatic.com/firebasejs/11.0.0/';
let fb, auth, db;

export async function init(onUser) {
  const [app, a, f] = await Promise.all(['app', 'auth', 'firestore'].map(m => import(`${CDN}firebase-${m}.js`)));
  const instance = app.initializeApp(firebaseConfig);
  fb = { ...a, ...f };
  auth = a.getAuth(instance);
  db = f.getFirestore(instance);
  a.onAuthStateChanged(auth, onUser);
}

export const register = (email, pass) => fb.createUserWithEmailAndPassword(auth, email, pass);
export const login = (email, pass) => fb.signInWithEmailAndPassword(auth, email, pass);
export const logout = () => fb.signOut(auth);

const member = (group, uid) => fb.doc(db, 'groups', group, 'members', uid);

export const push = (group, uid, data) => fb.setDoc(member(group, uid), data);
export async function pull(group, uid) {
  const snap = await fb.getDoc(member(group, uid));
  return snap.exists() ? snap.data() : null;
}
export const watch = (group, onData, onError) =>
  fb.onSnapshot(fb.collection(db, 'groups', group, 'members'),
    s => onData(s.docs.map(d => ({ uid: d.id, ...d.data() }))), onError);
