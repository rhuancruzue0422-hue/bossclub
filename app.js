import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// LOGIN
window.login = async () => {
  await signInWithEmailAndPassword(auth, email.value, senha.value);
  iniciar();
};

window.loginGoogle = async () => {
  const provider = new GoogleAuthProvider();
  await signInWithPopup(auth, provider);
  iniciar();
};

window.logout = async () => {
  await signOut(auth);
  location.reload();
};

// INICIAR
async function iniciar() {
  login.classList.add("hidden");
  app.classList.remove("hidden");
  listar();
  dashboard();
}

// CRIAR EMPRÉSTIMO
window.criarEmprestimo = async () => {
  let valor = Number(document.getElementById("valor").value);
  let parcelas = Number(document.getElementById("parcelas").value);
  let juros = Number(document.getElementById("jurosDiario").value);

  let listaParcelas = [];

  for (let i = 1; i <= parcelas; i++) {

    let vencimento = new Date();
    vencimento.setDate(vencimento.getDate() + (i * 30));

    listaParcelas.push({
      numero: i,
      valorOriginal: valor / parcelas,
      jurosDiario: juros,
      vencimento: vencimento.toISOString(),
      status: "pendente"
    });
  }

  await addDoc(collection(db, "emprestimos"), {
    cliente: cliente.value,
    parcelas: listaParcelas
  });

  alert("Empréstimo criado!");
  listar();
};

// CALCULAR JUROS
function calcular(parcela) {
  const hoje = new Date();
  const venc = new Date(parcela.vencimento);

  let dias = Math.floor((hoje - venc) / (1000 * 60 * 60 * 24));

  if (dias <= 0) {
    return {
      total: parcela.valorOriginal,
      juros: 0,
      status: "em dia"
    };
  }

  let juros = parcela.valorOriginal *
              (parcela.jurosDiario / 100) *
              dias;

  return {
    total: parcela.valorOriginal + juros,
    juros,
    status: "atrasado",
    dias
  };
}

// LISTAR
async function listar() {
  const dados = await getDocs(collection(db, "emprestimos"));
  lista.innerHTML = "";

  dados.forEach(doc => {
    let emp = doc.data();

    let htmlParcelas = "";

    emp.parcelas.forEach(p => {
      let calc = calcular(p);

      htmlParcelas += `
        <div>
          Parcela ${p.numero} - 
          R$ ${calc.total.toFixed(2)} 
          ${calc.status === "atrasado" ? "⚠️" : ""}
        </div>
      `;
    });

    lista.innerHTML += `
      <div class="card">
        <b>${emp.cliente}</b>
        ${htmlParcelas}
      </div>
    `;
  });
}

// DASHBOARD
async function dashboard() {
  const dados = await getDocs(collection(db, "emprestimos"));

  let total = 0;

  dados.forEach(doc => {
    doc.data().parcelas.forEach(p => {
      total += p.valorOriginal;
    });
  });

  document.getElementById("dashboard").innerHTML =
    `Total emprestado: R$ ${total.toFixed(2)}`;
}