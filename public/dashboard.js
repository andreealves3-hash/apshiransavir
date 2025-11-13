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

// Verificar autenticação
const sessionUser = localStorage.getItem('user');
if (!sessionUser) {
  window.location.href = '/public/login.html';
} else {
  const user = JSON.parse(sessionUser);
  document.getElementById('userName').textContent = user.nome;
}

// Função de logout
function logout() {
  localStorage.removeItem('user');
  window.location.href = '/public/login.html';
}

// Função para exibir mensagens
function showMensagem(elementId, texto, tipo = 'sucesso') {
  const el = document.getElementById(elementId);
  el.textContent = texto;
  el.className = `mensagem ${tipo}`;
  setTimeout(() => {
    el.className = 'mensagem';
    el.textContent = '';
  }, 3000);
}

// Sistema de Tabs
function showTab(tabName, btnElement) {
  // Esconder todas as tabs
  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.classList.remove('active');
  });
  
  // Remover active de todos os botões
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  
  // Mostrar tab selecionada
  document.getElementById(`tab${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).classList.add('active');
  
  // Ativar botão que foi clicado
  if (btnElement) btnElement.classList.add('active');
  
  // Carregar dados da tab
  if (tabName === 'usuarios') loadUsuarios();
  if (tabName === 'livros') loadLivros();
  if (tabName === 'autores') loadAutores();
  if (tabName === 'emprestimos') loadEmprestimos();
}

// ========== USUÁRIOS ==========
let usuariosData = [];
let usuariosFiltrados = [];

const formUsuario = document.getElementById('formUsuario');
if (formUsuario) {
  formUsuario.onsubmit = async e => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(formUsuario));
      await api('/usuarios', 'POST', data);
      formUsuario.reset();
      showMensagem('mensagemUsuario', '✅ Usuário cadastrado com sucesso!');
      loadUsuarios();
    } catch (err) {
      showMensagem('mensagemUsuario', '❌ ' + err.message, 'erro');
    }
  };
}

async function loadUsuarios() {
  try {
    usuariosData = await api('/usuarios');
    usuariosFiltrados = [...usuariosData];
    renderUsuarios();
    updateSelectUsuario();
  } catch (err) {
    showMensagem('mensagemUsuario', '❌ Erro ao carregar usuários', 'erro');
  }
}

function renderUsuarios() {
  const container = document.getElementById('listaUsuarios');
  if (usuariosFiltrados.length === 0) {
    container.innerHTML = '<div class="lista-item" style="text-align:center;padding:30px;color:#999;">Nenhum usuário encontrado</div>';
    return;
  }
  container.innerHTML = usuariosFiltrados.map(u => `
    <div class="lista-item">
      <div class="info">
        <strong>ID ${u.id}</strong> - ${u.nome}
      </div>
      <div class="actions">
        <button class="btn btn-info btn-sm" onclick="editUsuario(${u.id})">✏️ Editar</button>
        <button class="btn btn-danger btn-sm" onclick="delUsuario(${u.id})">🗑️ Excluir</button>
      </div>
    </div>
  `).join('');
}

function filterUsuarios() {
  const termo = document.getElementById('searchUsuario').value.toLowerCase();
  usuariosFiltrados = usuariosData.filter(u =>
    u.nome.toLowerCase().includes(termo) || u.id.toString().includes(termo)
  );
  renderUsuarios();
}

async function delUsuario(id) {
  if (!confirm('Tem certeza que deseja excluir este usuário?')) return;
  try {
    await api('/usuarios/' + id, 'DELETE');
    showMensagem('mensagemUsuario', '✅ Usuário excluído com sucesso!');
    loadUsuarios();
  } catch (err) {
    showMensagem('mensagemUsuario', '❌ ' + err.message, 'erro');
  }
}

function editUsuario(id) {
  const usuario = usuariosData.find(u => u.id === id);
  if (!usuario) return;
  
  document.getElementById('modalTitle').textContent = 'Editar Usuário';
  document.getElementById('modalBody').innerHTML = `
    <input type="hidden" name="id" value="${usuario.id}">
    <div class="form-group">
      <label>Nome</label>
      <input type="text" name="nome" value="${usuario.nome}" placeholder="Nome" required>
    </div>
    <div class="form-group">
      <label>Nova Senha (deixe em branco para manter)</label>
      <input type="password" name="senha" placeholder="Nova senha">
    </div>
  `;
  
  document.getElementById('formEdit').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(e.target));
      if (!data.senha) delete data.senha;
      await api(`/usuarios/${usuario.id}`, 'PUT', data);
      closeModal();
      showMensagem('mensagemUsuario', '✅ Usuário atualizado com sucesso!');
      loadUsuarios();
    } catch (err) {
      showMensagem('mensagemUsuario', '❌ ' + err.message, 'erro');
    }
  };
  
  document.getElementById('modal').style.display = 'block';
}

function updateSelectUsuario() {
  const select = document.getElementById('selectUsuario');
  if (select) {
    select.innerHTML = '<option value="">Selecione um usuário...</option>' +
      usuariosData.map(u => `<option value="${u.id}">${u.nome} (ID: ${u.id})</option>`).join('');
  }
}

// ========== LIVROS ==========
let livrosData = [];
let livrosFiltrados = [];
let emprestimosData = [];

const formLivro = document.getElementById('formLivro');
if (formLivro) {
  formLivro.onsubmit = async e => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(formLivro));
      await api('/livros', 'POST', data);
      formLivro.reset();
      showMensagem('mensagemLivro', '✅ Livro cadastrado com sucesso!');
      loadLivros();
    } catch (err) {
      showMensagem('mensagemLivro', '❌ ' + err.message, 'erro');
    }
  };
}

async function loadLivros() {
  try {
    livrosData = await api('/livros');
    await loadEmprestimos();
    filterLivros();
    updateSelectLivro();
  } catch (err) {
    showMensagem('mensagemLivro', '❌ Erro ao carregar livros', 'erro');
  }
}

function isLivroDisponivel(livroId) {
  return !emprestimosData.some(e => e.id_livro === livroId && !e.data_devolucao);
}

function renderLivros() {
  const container = document.getElementById('listaLivros');
  if (livrosFiltrados.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:30px;color:#999;">Nenhum livro encontrado</div>';
    return;
  }
  container.innerHTML = livrosFiltrados.map(l => {
    const disponivel = isLivroDisponivel(l.id);
    return `
      <div class="livro-card ${disponivel ? 'disponivel' : 'emprestado'}">
        <h3>${l.titulo}</h3>
        <p><strong>Autor:</strong> ${l.autor}</p>
        <p><strong>ID:</strong> ${l.id}</p>
        <span class="status ${disponivel ? 'disponivel' : 'emprestado'}">
          ${disponivel ? '✓ Disponível' : '✗ Emprestado'}
        </span>
        <div class="actions">
          <button class="btn btn-info btn-sm" onclick="editLivro(${l.id})">✏️ Editar</button>
          <button class="btn btn-danger btn-sm" onclick="delLivro(${l.id})">🗑️ Excluir</button>
        </div>
      </div>
    `;
  }).join('');
}

function filterLivros() {
  const termo = document.getElementById('searchLivro').value.toLowerCase();
  const status = document.querySelector('input[name="filtroStatus"]:checked').value;
  
  let filtrados = livrosData.filter(l =>
    l.titulo.toLowerCase().includes(termo) ||
    l.autor.toLowerCase().includes(termo) ||
    l.id.toString().includes(termo)
  );
  
  if (status === 'disponivel') filtrados = filtrados.filter(l => isLivroDisponivel(l.id));
  if (status === 'emprestado') filtrados = filtrados.filter(l => !isLivroDisponivel(l.id));
  
  livrosFiltrados = filtrados;
  renderLivros();
}

async function delLivro(id) {
  if (!confirm('Tem certeza que deseja excluir este livro?')) return;
  try {
    await api('/livros/' + id, 'DELETE');
    showMensagem('mensagemLivro', '✅ Livro excluído com sucesso!');
    loadLivros();
  } catch (err) {
    showMensagem('mensagemLivro', '❌ ' + err.message, 'erro');
  }
}

function editLivro(id) {
  const livro = livrosData.find(l => l.id === id);
  if (!livro) return;
  
  document.getElementById('modalTitle').textContent = 'Editar Livro';
  document.getElementById('modalBody').innerHTML = `
    <input type="hidden" name="id" value="${livro.id}">
    <div class="form-group">
      <label>Título</label>
      <input type="text" name="titulo" value="${livro.titulo}" placeholder="Título" required>
    </div>
    <div class="form-group">
      <label>Autor</label>
      <input type="text" name="autor" value="${livro.autor}" placeholder="Autor" required>
    </div>
  `;
  
  document.getElementById('formEdit').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(e.target));
      await api(`/livros/${livro.id}`, 'PUT', data);
      closeModal();
      showMensagem('mensagemLivro', '✅ Livro atualizado com sucesso!');
      loadLivros();
    } catch (err) {
      showMensagem('mensagemLivro', '❌ ' + err.message, 'erro');
    }
  };
  
  document.getElementById('modal').style.display = 'block';
}

function updateSelectLivro() {
  const select = document.getElementById('selectLivro');
  if (select) {
    const disponiveis = livrosData.filter(l => isLivroDisponivel(l.id));
    select.innerHTML = '<option value="">Selecione um livro disponível...</option>' +
      disponiveis.map(l => `<option value="${l.id}">${l.titulo} - ${l.autor}</option>`).join('');
  }
}

// ========== AUTORES ==========
let autoresData = [];
let autoresFiltrados = [];

const formAutor = document.getElementById('formAutor');
if (formAutor) {
  formAutor.onsubmit = async e => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(formAutor));
      await api('/autores', 'POST', data);
      formAutor.reset();
      showMensagem('mensagemAutor', '✅ Autor cadastrado com sucesso!');
      loadAutores();
    } catch (err) {
      showMensagem('mensagemAutor', '❌ ' + err.message, 'erro');
    }
  };
}

async function loadAutores() {
  try {
    autoresData = await api('/autores');
    autoresFiltrados = [...autoresData];
    renderAutores();
  } catch (err) {
    showMensagem('mensagemAutor', '❌ Erro ao carregar autores', 'erro');
  }
}

function renderAutores() {
  const container = document.getElementById('listaAutores');
  if (autoresFiltrados.length === 0) {
    container.innerHTML = '<div class="lista-item" style="text-align:center;padding:30px;color:#999;">Nenhum autor encontrado</div>';
    return;
  }
  container.innerHTML = autoresFiltrados.map(a => `
    <div class="lista-item">
      <div class="info">
        <strong>ID ${a.id}</strong> - ${a.nome}<br>
        ${a.nacionalidade ? `<small>Nacionalidade: ${a.nacionalidade}</small><br>` : ''}
        ${a.data_nascimento ? `<small>Data de Nascimento: ${new Date(a.data_nascimento).toLocaleDateString('pt-BR')}</small>` : ''}
      </div>
      <div class="actions">
        <button class="btn btn-info btn-sm" onclick="editAutor(${a.id})">✏️ Editar</button>
        <button class="btn btn-danger btn-sm" onclick="delAutor(${a.id})">🗑️ Excluir</button>
      </div>
    </div>
  `).join('');
}

function filterAutores() {
  const termo = document.getElementById('searchAutor').value.toLowerCase();
  autoresFiltrados = autoresData.filter(a =>
    a.nome.toLowerCase().includes(termo) ||
    (a.nacionalidade && a.nacionalidade.toLowerCase().includes(termo)) ||
    a.id.toString().includes(termo)
  );
  renderAutores();
}

async function delAutor(id) {
  if (!confirm('Tem certeza que deseja excluir este autor?')) return;
  try {
    await api('/autores/' + id, 'DELETE');
    showMensagem('mensagemAutor', '✅ Autor excluído com sucesso!');
    loadAutores();
  } catch (err) {
    showMensagem('mensagemAutor', '❌ ' + err.message, 'erro');
  }
}

function editAutor(id) {
  const autor = autoresData.find(a => a.id === id);
  if (!autor) return;
  
  document.getElementById('modalTitle').textContent = 'Editar Autor';
  document.getElementById('modalBody').innerHTML = `
    <input type="hidden" name="id" value="${autor.id}">
    <div class="form-group">
      <label>Nome</label>
      <input type="text" name="nome" value="${autor.nome}" placeholder="Nome do autor" required>
    </div>
    <div class="form-group">
      <label>Nacionalidade</label>
      <input type="text" name="nacionalidade" value="${autor.nacionalidade || ''}" placeholder="Nacionalidade">
    </div>
    <div class="form-group">
      <label>Data de Nascimento</label>
      <input type="date" name="data_nascimento" value="${autor.data_nascimento || ''}">
    </div>
  `;
  
  document.getElementById('formEdit').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(e.target));
      await api(`/autores/${autor.id}`, 'PUT', data);
      closeModal();
      showMensagem('mensagemAutor', '✅ Autor atualizado com sucesso!');
      loadAutores();
    } catch (err) {
      showMensagem('mensagemAutor', '❌ ' + err.message, 'erro');
    }
  };
  
  document.getElementById('modal').style.display = 'block';
}

// ========== EMPRÉSTIMOS ==========
let emprestimosDataLocal = [];
let emprestimosFiltrados = [];

const formEmprestimo = document.getElementById('formEmprestimo');
if (formEmprestimo) {
  formEmprestimo.onsubmit = async e => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(formEmprestimo));
      const livroId = parseInt(data.id_livro);
      if (!isLivroDisponivel(livroId)) {
        showMensagem('mensagemEmprestimo', '❌ Este livro já está emprestado!', 'erro');
        return;
      }
      await api('/emprestimos', 'POST', data);
      formEmprestimo.reset();
      showMensagem('mensagemEmprestimo', '✅ Empréstimo realizado com sucesso!');
      await loadEmprestimos();
      loadLivros();
    } catch (err) {
      showMensagem('mensagemEmprestimo', '❌ ' + err.message, 'erro');
    }
  };
}

async function loadEmprestimos() {
  try {
    emprestimosDataLocal = await api('/emprestimos');
    emprestimosData = emprestimosDataLocal;
    emprestimosFiltrados = [...emprestimosDataLocal];
    renderEmprestimos();
  } catch (err) {
    showMensagem('mensagemEmprestimo', '❌ Erro ao carregar empréstimos', 'erro');
  }
}

function renderEmprestimos() {
  const container = document.getElementById('listaEmprestimos');
  if (emprestimosFiltrados.length === 0) {
    container.innerHTML = '<div class="lista-item" style="text-align:center;padding:30px;color:#999;">Nenhum empréstimo encontrado</div>';
    return;
  }
  container.innerHTML = emprestimosFiltrados.map(e => {
    // Verifica se o empréstimo está ativo (sem data_devolucao)
    const estaEmprestado = !e.data_devolucao || e.data_devolucao === null || e.data_devolucao === '';
    
    return `
    <div class="lista-item">
      <div class="info">
        <strong>ID:</strong> ${e.id}<br>
        <strong>Usuário:</strong> ${e.usuario}<br>
        <strong>Livro:</strong> ${e.livro}<br>
        <strong>Data Empréstimo:</strong> ${e.data_emprestimo || 'N/A'}<br>
        ${estaEmprestado 
          ? '<strong>Status:</strong> <span style="color:#ef4444;font-weight:bold;">📤 Emprestado</span>' 
          : `<strong>Data Devolução:</strong> <span style="color:#10b981;">✅ ${e.data_devolucao}</span>`}
      </div>
      ${estaEmprestado ? `
        <div class="actions">
          <button class="btn btn-warning btn-sm" onclick="devolverLivro(${e.id})">📥 Devolver</button>
        </div>
      ` : '<div class="actions"><span style="color:#10b981;font-weight:bold;">✓ Devolvido</span></div>'}
    </div>
  `;
  }).join('');
}

function filterEmprestimos() {
  const termo = document.getElementById('searchEmprestimo').value.toLowerCase();
  const filtroStatus = document.querySelector('input[name="filtroEmprestimo"]:checked')?.value || 'todos';
  
  let filtrados = emprestimosDataLocal.filter(e =>
    e.usuario.toLowerCase().includes(termo) ||
    e.livro.toLowerCase().includes(termo) ||
    e.id.toString().includes(termo)
  );
  
  // Filtro por status
  if (filtroStatus === 'ativos') {
    filtrados = filtrados.filter(e => !e.data_devolucao || e.data_devolucao === null || e.data_devolucao === '');
  } else if (filtroStatus === 'devolvidos') {
    filtrados = filtrados.filter(e => e.data_devolucao && e.data_devolucao !== null && e.data_devolucao !== '');
  }
  
  emprestimosFiltrados = filtrados;
  renderEmprestimos();
}

async function devolverLivro(emprestimoId) {
  if (!confirm('Confirmar devolução deste livro?')) return;
  try {
    await api(`/emprestimos/${emprestimoId}/devolver`, 'PUT');
    showMensagem('mensagemEmprestimo', '✅ Livro devolvido com sucesso!');
    await loadEmprestimos();
    loadLivros();
  } catch (err) {
    showMensagem('mensagemEmprestimo', '❌ ' + err.message, 'erro');
  }
}

function closeModal() {
  document.getElementById('modal').style.display = 'none';
}

window.onclick = function(event) {
  const modal = document.getElementById('modal');
  if (event.target === modal) closeModal();
};

// Carregar dados iniciais
loadUsuarios();
loadLivros();
loadAutores();
loadEmprestimos();

