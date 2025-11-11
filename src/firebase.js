import{ initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAmGvPNE7R_IgLSwRstLwyibGk8v13Gu64",
  authDomain: "savvix-ai.firebaseapp.com",
  projectId: "savvix-ai",
  storageBucket: "savvix-ai.firebasestorage.app",
  messagingSenderId: "312576626317",
  appId: "1:312576626317:web:63c4d129d66b1bbb8f1cc4"
};
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default  app;