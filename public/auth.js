// Função auxiliar para chamadas API
async function api(url, method = 'GET', data) {
  const opt = { method, headers: { 'Content-Type': 'application/json' } };
  if (data) opt.body = JSON.stringify(data);
  const res = await fetch(url, opt);
  if (!res.ok) {
    let msg = 'Erro na requisição';
    try { msg = (await res.json()).erro || msg; } catch {}
    throw new Error(msg);
  }
  return res.json();
}

// Função para exibir mensagens
function showMensagem(elementId, texto, tipo = 'sucesso') {
  const el = document.getElementById(elementId);
  el.textContent = texto;
  el.className = `mensagem ${tipo}`;
  setTimeout(() => {
    el.className = 'mensagem';
    el.textContent = '';
  }, 4000);
}

// Verificar se já está logado
const sessionUser = localStorage.getItem('user');
if (sessionUser && (window.location.pathname.includes('login.html') || window.location.pathname.includes('cadastro.html'))) {
  window.location.href = '/public/dashboard.html';
}

// ========== LOGIN ==========
const formLogin = document.getElementById('formLogin');
if (formLogin) {
  formLogin.onsubmit = async e => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(formLogin));
      const response = await api('/auth/login', 'POST', data);
      
      if (response.sucesso) {
        localStorage.setItem('user', JSON.stringify({ nome: data.nome }));
        showMensagem('mensagemLogin', '✅ Login realizado com sucesso!', 'sucesso');
        setTimeout(() => {
          window.location.href = '/public/dashboard.html';
        }, 1000);
      }
    } catch (err) {
      showMensagem('mensagemLogin', '❌ ' + err.message, 'erro');
    }
  };
}

// ========== CADASTRO ==========
const formCadastro = document.getElementById('formCadastro');
if (formCadastro) {
  formCadastro.onsubmit = async e => {
    e.preventDefault();
    try {
      const formData = new FormData(formCadastro);
      const senha = formData.get('senha');
      const confirmarSenha = formData.get('confirmarSenha');
      
      if (senha !== confirmarSenha) {
        showMensagem('mensagemCadastro', '❌ As senhas não coincidem!', 'erro');
        return;
      }
      
      if (senha.length < 4) {
        showMensagem('mensagemCadastro', '❌ A senha deve ter pelo menos 4 caracteres!', 'erro');
        return;
      }
      
      const data = {
        nome: formData.get('nome'),
        senha: senha
      };
      
      await api('/auth/cadastro', 'POST', data);
      showMensagem('mensagemCadastro', '✅ Cadastro realizado com sucesso! Redirecionando...', 'sucesso');
      
      setTimeout(() => {
        window.location.href = '/public/login.html';
      }, 1500);
    } catch (err) {
      showMensagem('mensagemCadastro', '❌ ' + err.message, 'erro');
    }
  };
}

