const API_LOGIN = "../api/login.php";
const API_PROD = "../api/productos.php";
const API_ADMIN = "../api/admin_gestion.php";

const secLogin = document.querySelector("#seccion-login");
const secPanel = document.querySelector("#seccion-panel");
const btnLogout = document.querySelector("#btn-logout");
const infoAdmin = document.querySelector("#info-admin");

let productosCache = [];

// Navegación por pestañas
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("activo"));
    document.querySelectorAll(".tab-contenido").forEach(c => c.classList.add("oculto"));
    btn.classList.add("activo");
    document.getElementById(btn.dataset.tab).classList.remove("oculto");
  });
});

// Sesión
async function verificarSesion() {
  const res = await fetch(API_LOGIN);
  if (res.ok) {
    const data = await res.json();
    secLogin.classList.add("oculto");
    secPanel.classList.remove("oculto");
    btnLogout.classList.remove("oculto");
    infoAdmin.textContent = `👤 ${data.user.nombre} (${data.user.rol})`;
    cargarTodo();
  } else {
    secLogin.classList.remove("oculto");
    secPanel.classList.add("oculto");
    btnLogout.classList.add("oculto");
    infoAdmin.textContent = "";
  }
}

document.querySelector("#form-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const datos = Object.fromEntries(new FormData(e.target));
  const res = await fetch(API_LOGIN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos)
  });
  const data = await res.json();
  if (!res.ok) return Swal.fire("Acceso denegado", data.error, "error");
  verificarSesion();
});

btnLogout.addEventListener("click", async () => {
  await fetch(API_LOGIN, { method: "DELETE" });
  verificarSesion();
});

function cargarTodo() {
  cargarProductos();
  cargarResenas();
  cargarMensajes();
  cargarUsuarios();
}

//PRODUCTOS
async function cargarProductos() {
  const res = await fetch(API_PROD);
  productosCache = await res.json();
  const cont = document.querySelector("#lista-admin");
  cont.innerHTML = productosCache.map(p => `
    <article class="item-box">
      <div>
        <img src="${p.imagen}" alt="${p.nombre}">
        <span class="badge badge-pendiente">${p.categoria}</span>
        <h3 style="margin:8px 0 4px;">${p.nombre}</h3>
        <p style="color:#D4AF37; font-weight:bold;">$${p.precio}</p>
      </div>
      <div style="display:flex; gap:8px; margin-top:10px;">
        <button type="button" class="btn-gray" data-editar="${p.id}">Editar</button>
        <button type="button" class="btn-red" data-eliminar="${p.id}">Eliminar</button>
      </div>
    </article>
  `).join("");
}

document.querySelector("#form-producto").addEventListener("submit", async (e) => {
  e.preventDefault();
  const datos = Object.fromEntries(new FormData(e.target));
  const esEdicion = Boolean(datos.id);
  const res = await fetch(esEdicion ? `${API_PROD}?id=${datos.id}` : API_PROD, {
    method: esEdicion ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos)
  });
  if (!res.ok) {
    const err = await res.json();
    return Swal.fire("Error", err.error, "error");
  }
  Swal.fire("Guardado", esEdicion ? "Platillo actualizado" : "Platillo agregado", "success");
  e.target.reset();
  document.querySelector("#prod-id").value = "";
  document.querySelector("#btn-cancelar").classList.add("oculto");
  cargarProductos();
});

document.querySelector("#lista-admin").addEventListener("click", async (e) => {
  const idEditar = e.target.dataset.editar;
  const idEliminar = e.target.dataset.eliminar;
  if (idEditar) {
    const p = productosCache.find(x => x.id == idEditar);
    document.querySelector("#prod-id").value = p.id;
    document.querySelector("#prod-nombre").value = p.nombre;
    document.querySelector("#prod-precio").value = p.precio;
    document.querySelector("#prod-categoria").value = p.categoria;
    document.querySelector("#prod-imagen").value = p.imagen;
    document.querySelector("#btn-cancelar").classList.remove("oculto");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (idEliminar) {
    const ok = await Swal.fire({ title: "¿Borrar platillo?", icon: "warning", showCancelButton: true });
    if (ok.isConfirmed) {
      await fetch(`${API_PROD}?id=${idEliminar}`, { method: "DELETE" });
      cargarProductos();
    }
  }
});

document.querySelector("#btn-cancelar").addEventListener("click", () => {
  document.querySelector("#form-producto").reset();
  document.querySelector("#prod-id").value = "";
  document.querySelector("#btn-cancelar").classList.add("oculto");
});

// MODERACIÓN DE RESEÑAS
async function cargarResenas() {
  const res = await fetch(`${API_ADMIN}?modulo=resenas`);
  const resenas = await res.json();
  document.querySelector("#lista-resenas-admin").innerHTML = resenas.map(r => `
    <article class="item-box">
      <div>
        <span class="badge badge-${r.estado}">${r.estado}</span>
        <h3 style="margin:8px 0 4px;">${r.cliente} (${"★".repeat(r.calificacion)})</h3>
        <small style="color:#aaa;">Platillo: ${r.platillo}</small>
        <p style="margin-top:8px;">"${r.comentario}"</p>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px;">
        <button type="button" class="btn-gold" data-res-estado="aprobada" data-id="${r.id}">Aprobar</button>
        <button type="button" class="btn-gray" data-res-estado="oculta" data-id="${r.id}">Ocultar</button>
        <button type="button" class="btn-red" data-res-borrar="${r.id}">Eliminar</button>
      </div>
    </article>
  `).join("");
}

document.querySelector("#lista-resenas-admin").addEventListener("click", async (e) => {
  const estado = e.target.dataset.resEstado;
  const id = e.target.dataset.id;
  if (estado && id) {
    await fetch(`${API_ADMIN}?modulo=resenas&id=${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado })
    });
    Swal.fire("Actualizado", `Reseña ${estado}`, "success");
    cargarResenas();
  }
  const idBorrar = e.target.dataset.resBorrar;
  if (idBorrar) {
    await fetch(`${API_ADMIN}?modulo=resenas&id=${idBorrar}`, { method: "DELETE" });
    cargarResenas();
  }
});

// MENSAJERÍA Y AUTO-RESPUESTA
async function cargarMensajes() {
  const res = await fetch(`${API_ADMIN}?modulo=mensajes`);
  const { mensajes, config } = await res.json();
  document.querySelector("#auto-activa").checked = config.auto_respuesta_activa === "1";
  document.querySelector("#auto-texto").value = config.auto_respuesta_texto || "";

  document.querySelector("#lista-mensajes-admin").innerHTML = mensajes.map(m => `
    <article class="item-box">
      <div>
        <span class="badge ${m.respondido == 1 ? 'badge-aprobada' : 'badge-pendiente'}">
          ${m.respondido == 1 ? 'Respondido' : 'Pendiente'}
        </span>
        <h3 style="margin:8px 0 4px;">${m.asunto}</h3>
        <small style="color:#aaa;">De: ${m.remitente} (${m.email})</small>
        <p style="margin:8px 0;">${m.mensaje}</p>
        ${m.respuesta ? `<p style="background:#111; padding:8px; border-left:3px solid #D4AF37; font-size:0.9rem;"><strong>Respuesta La Jalisco:</strong> ${m.respuesta}</p>` : ""}
      </div>
      <button type="button" class="btn-gold" data-responder="${m.id}" style="margin-top:10px;">
        ${m.respondido == 1 ? 'Editar respuesta' : 'Responder mensaje'}
      </button>
    </article>
  `).join("");
}

document.querySelector("#form-autorespuesta").addEventListener("submit", async (e) => {
  e.preventDefault();
  await fetch(`${API_ADMIN}?modulo=mensajes`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      auto_respuesta_activa: document.querySelector("#auto-activa").checked,
      auto_respuesta_texto: document.querySelector("#auto-texto").value
    })
  });
  Swal.fire("Guardado", "Respuesta automática actualizada", "success");
});

document.querySelector("#lista-mensajes-admin").addEventListener("click", async (e) => {
  const id = e.target.dataset.responder;
  if (!id) return;
  const { value: texto } = await Swal.fire({
    title: "Responder en nombre de La Jalisco",
    input: "textarea",
    inputPlaceholder: "Escribe tu respuesta para el cliente...",
    showCancelButton: true
  });
  if (texto) {
    await fetch(`${API_ADMIN}?modulo=mensajes&id=${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ respuesta: texto })
    });
    Swal.fire("Enviado", "Respuesta guardada", "success");
    cargarMensajes();
  }
});

// ROLES Y PERMISOS
async function cargarUsuarios() {
  const res = await fetch(`${API_ADMIN}?modulo=usuarios`);
  const usuarios = await res.json();
  document.querySelector("#lista-usuarios-admin").innerHTML = usuarios.map(u => `
    <article class="item-box">
      <div>
        <span class="badge badge-aprobada">${u.rol}</span>
        <h3 style="margin:8px 0 4px;">${u.nombre}</h3>
        <p style="color:#aaa; font-size:0.9rem;">${u.email}</p>
        <label style="display:flex; align-items:center; gap:8px; margin-top:10px; font-size:0.9rem;">
          <input type="checkbox" data-permiso-id="${u.id}" ${u.puede_publicar == 1 ? "checked" : ""}>
          Puede modificar menú
        </label>
      </div>
    </article>
  `).join("");
}

document.querySelector("#form-usuario").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const datos = {
    nombre: fd.get("nombre"),
    email: fd.get("email"),
    password: fd.get("password"),
    rol: fd.get("rol"),
    puede_publicar: fd.get("puede_publicar") === "on"
  };
  const res = await fetch(`${API_ADMIN}?modulo=usuarios`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos)
  });
  const data = await res.json();
  if (!res.ok) return Swal.fire("Error", data.error, "error");
  Swal.fire("Autorizado", data.mensaje, "success");
  e.target.reset();
  cargarUsuarios();
});

document.querySelector("#lista-usuarios-admin").addEventListener("change", async (e) => {
  const id = e.target.dataset.permisoId;
  if (!id) return;
  await fetch(`${API_ADMIN}?modulo=usuarios&id=${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ puede_publicar: e.target.checked })
  });
  Swal.fire("Permisos actualizados", "", "success");
});

verificarSesion();