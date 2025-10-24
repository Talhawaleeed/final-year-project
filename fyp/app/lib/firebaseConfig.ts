import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAj0tiNMAzaS2yzbkydw5w3mahxjkr3wXA",
  authDomain: "myappmessaging-fc844.firebaseapp.com",
  projectId: "myappmessaging-fc844",
  //   storageBucket: "myappmessaging-fc844.firebasestorage.app",
  storageBucket: "myappmessaging-fc844.appspot.com",
  messagingSenderId: "776577050480",
  appId: "1:776577050480:web:3c43f38e0d3730ed0b51b5",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };
