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

function showMensagem(elementId, texto, tipo = 'sucesso') {
  const el = document.getElementById(elementId);
  el.textContent = texto;
  el.className = `mensagem ${tipo}`;
  setTimeout(() => {
    el.className = 'mensagem';
    el.textContent = '';
  }, 3000);
}

function toggleSection(section) {
  const content = document.getElementById(`section${section.charAt(0).toUpperCase() + section.slice(1)}`);
  const btn = event.target;
  if (content.style.display === 'none') {
    content.style.display = 'block';
    btn.textContent = '▼';
  } else {
    content.style.display = 'none';
    btn.textContent = '▶';
  }
}

// USUÁRIOS
let usuariosData = [];
let usuariosFiltrados = [];

const formUsuario = document.getElementById('formUsuario');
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
  const ul = document.getElementById('listaUsuarios');
  if (usuariosFiltrados.length === 0) {
    ul.innerHTML = '<li style="text-align:center;padding:20px;color:#999;">Nenhum usuário encontrado</li>';
    return;
  }
  ul.innerHTML = usuariosFiltrados.map(u => `
    <li>
      <div class="info"><strong>ID ${u.id}</strong> - ${u.nome}</div>
      <div class="actions">
        <button class="btn btn-info" onclick="editUsuario(${u.id})">✏️ Editar</button>
        <button class="btn btn-danger" onclick="delUsuario(${u.id})">🗑️ Excluir</button>
      </div>
    </li>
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
      <input type="text" name="nome" value="${usuario.nome}" placeholder="Nome" required>
    </div>
    <div class="form-group">
      <input type="password" name="senha" placeholder="Nova senha (opcional)">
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
  select.innerHTML = '<option value="">Selecione um usuário...</option>' +
    usuariosData.map(u => `<option value="${u.id}">${u.nome} (ID: ${u.id})</option>`).join('');
}

// LIVROS
let livrosData = [];
let livrosFiltrados = [];
let emprestimosData = [];

const formLivro = document.getElementById('formLivro');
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
    container.innerHTML = '<div style="text-align:center;padding:20px;color:#999;">Nenhum livro encontrado</div>';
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
        <div style="margin-top:10px;">
          <button class="btn btn-info" onclick="editLivro(${l.id})">✏️ Editar</button>
          <button class="btn btn-danger" onclick="delLivro(${l.id})">🗑️ Excluir</button>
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
      <input type="text" name="titulo" value="${livro.titulo}" placeholder="Título" required>
    </div>
    <div class="form-group">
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
  const disponiveis = livrosData.filter(l => isLivroDisponivel(l.id));
  select.innerHTML = '<option value="">Selecione um livro disponível...</option>' +
    disponiveis.map(l => `<option value="${l.id}">${l.titulo} - ${l.autor}</option>`).join('');
}

// EMPRÉSTIMOS
let emprestimosDataLocal = [];
let emprestimosFiltrados = [];

const formEmprestimo = document.getElementById('formEmprestimo');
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
  const ul = document.getElementById('listaEmprestimos');
  if (emprestimosFiltrados.length === 0) {
    ul.innerHTML = '<li style="text-align:center;padding:20px;color:#999;">Nenhum empréstimo encontrado</li>';
    return;
  }
  ul.innerHTML = emprestimosFiltrados.map(e => `
    <li class="emprestimo-card">
      <div class="info">
        <strong>ID:</strong> ${e.id}<br>
        <strong>Usuário:</strong> ${e.usuario}<br>
        <strong>Livro:</strong> ${e.livro}<br>
        <strong>Data Empréstimo:</strong> ${e.data_emprestimo || 'N/A'}<br>
        ${e.data_devolucao ? `<strong>Data Devolução:</strong> ${e.data_devolucao}` : '<strong>Status:</strong> <span style="color:#e74c3c;">Emprestado</span>'}
      </div>
      ${!e.data_devolucao ? `
        <div class="actions">
          <button class="btn btn-warning" onclick="devolverLivro(${e.id})">📥 Devolver</button>
        </div>
      ` : ''}
    </li>
  `).join('');
}

function filterEmprestimos() {
  const termo = document.getElementById('searchEmprestimo').value.toLowerCase();
  emprestimosFiltrados = emprestimosDataLocal.filter(e =>
    e.usuario.toLowerCase().includes(termo) ||
    e.livro.toLowerCase().includes(termo) ||
    e.id.toString().includes(termo)
  );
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

loadUsuarios();
loadLivros();
loadEmprestimos();