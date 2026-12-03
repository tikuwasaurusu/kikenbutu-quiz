// Firebase の部品を読み込む
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, setDoc, increment, collection, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ↓ ここを自分の firebaseConfig に置き換える
const firebaseConfig = {
    apiKey: "AIzaSyBqP1V13lO_4M8szJsa96SMeXbUGo0q_rg",
    authDomain: "kikenbutu-quiz.firebaseapp.com",
    projectId: "kikenbutu-quiz",
    storageBucket: "kikenbutu-quiz.firebasestorage.app",
    messagingSenderId: "492123229910",
    appId: "1:492123229910:web:b9a598ba2ed0f63da40377",
    measurementId: "G-F5B19EW9R1"
};


const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ログイン状態が分かるまで待つための約束
const authReady = new Promise(function (resolve) {
  const stop = onAuthStateChanged(auth, function (user) {
    stop();
    resolve(user);
  });
});

// ニックネームを登録して、ランキングに参加する
async function join(name) {
  let user = await authReady;
  if (!user) {
    const result = await signInAnonymously(auth);
    user = result.user;
  }
  await setDoc(doc(db, "users", user.uid), { nickname: name });
  localStorage.setItem("nickname", name);
}

function getWeekKey(offset = 0) {
    const d = new Date();
    const daysFromMonday = (d.getDate() + 6) % 7;
    d.setDate(d.getDate() - daysFromMonday - offset * 7);
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + month + "-" + day;
}

async function addCorrect() {
    const name = localStorage.getItem("nickname");
    if (!name) {
        return;
    }
    await authReady;
    const user = auth.currentUser;
    if (!user) {
        return;
    }
    await setDoc(
        doc(db, "weekly", getWeekKey(), "scores", user.uid), 
        {nickname: name, correct: increment(1) },
        {merge: true}
    );
}

async function getRanking(offset = 0) {
    const week = getWeekKey(offset);
    const q =query(
        collection(db, "weekly", week, "scores"),
        orderBy("correct", "desc"),
        limit(20)
    );
    const snapshot = await getDocs(q);

    const list = [];
    snapshot.forEach(function (d) {
        list.push({
            uid: d.id,
            nickname: d.data().nickname,
            correct: d.data().correct
        });
    });

    await authReady;
    return {
        week: week,
        me: auth.currentUser ? auth.currentUser.uid : null,
        list: list
    };
}

// index.html から使えるようにする
window.ranking = {
  join: join,
  addCorrect: addCorrect,
  getRanking: getRanking
};