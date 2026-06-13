
document.addEventListener("DOMContentLoaded", function () {
  // Array principal: almacena los trabajadores registrados
  const usuarios = [];
  let usuarioPendiente = null;
  let indiceEliminacionPendiente = null;

  const formUsuario = document.getElementById("formUsuario");
  const usuariosGrid = document.getElementById("usuariosGrid");
  const estadoVacio = document.getElementById("estadoVacio");
  const contadorUsuarios = document.getElementById("contadorUsuarios");
  const mensajeSistema = document.getElementById("mensajeSistema");
  const resumenUsuario = document.getElementById("resumenUsuario");
  const btnConfirmarRegistro = document.getElementById("btnConfirmarRegistro");
  const resumenEliminacion = document.getElementById("resumenEliminacion");
  const btnConfirmarEliminacion = document.getElementById("btnConfirmarEliminacion");
  const btnLimpiar = document.getElementById("btnLimpiar");

  const campos = {
    nombre: document.getElementById("nombre"),
    apellido: document.getElementById("apellido"),
    fechaNacimiento: document.getElementById("fechaNacimiento"),
    correo: document.getElementById("correo"),
    cargo: document.getElementById("cargo"),
    fechaIngreso: document.getElementById("fechaIngreso")
  };

  const modalConfirmacion = new bootstrap.Modal(document.getElementById("confirmModal"));
  const modalEliminacion = new bootstrap.Modal(document.getElementById("deleteModal"));

  function limpiarTexto(valor) {
    return valor.trim();
  }

  function normalizarCorreo(valor) {
    return valor.trim().toLowerCase();
  }

  // Crea fechas locales para evitar desfases por zona horaria
  function crearFechaLocal(valorFecha) {
    const partes = valorFecha.split("-").map(Number);
    if (partes.length !== 3 || partes.some(Number.isNaN)) {
      return null;
    }
    return new Date(partes[0], partes[1] - 1, partes[2]);
  }

  function formatearFecha(valorFecha) {
    const fecha = crearFechaLocal(valorFecha);
    if (!fecha) {
      return "No disponible";
    }
    return fecha.toLocaleDateString("es-CL", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });
  }

  // Calcula la edad.
  function calcularEdad(fechaNacimiento) {
    const nacimiento = crearFechaLocal(fechaNacimiento);
    const hoy = new Date();

    if (!nacimiento) {
      return 0;
    }

    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const diferenciaMes = hoy.getMonth() - nacimiento.getMonth();

    if (diferenciaMes < 0 || (diferenciaMes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }

    return edad;
  }

  // Valida que el trabajador tenga 18 años a la fecha de ingreso.
  function fechaIngresoPermitida(fechaNacimiento, fechaIngreso) {
    const nacimiento = crearFechaLocal(fechaNacimiento);
    const ingreso = crearFechaLocal(fechaIngreso);

    if (!nacimiento || !ingreso) {
      return false;
    }

    const fechaMinima = new Date(nacimiento);
    fechaMinima.setFullYear(nacimiento.getFullYear() + 18);
    return ingreso >= fechaMinima;
  }

  function correoValido(correo) {
    const patronCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return patronCorreo.test(correo);
  }

  // Regla de correo único.
  function correoUnico(correo) {
    const correoNormalizado = normalizarCorreo(correo);
    return !usuarios.some((usuario) => usuario.correo === correoNormalizado);
  }

  function marcarCampo(campo, valido, mensaje) {
    const feedback = campo.parentElement.querySelector(".invalid-feedback");
    campo.classList.remove("is-valid", "is-invalid");

    if (valido) {
      campo.classList.add("is-valid");
    } else {
      campo.classList.add("is-invalid");
      if (feedback) {
        feedback.textContent = mensaje;
      }
    }
  }

  function limpiarValidaciones() {
    Object.values(campos).forEach((campo) => {
      campo.classList.remove("is-valid", "is-invalid");
    });
    mensajeSistema.className = "alert d-none";
    mensajeSistema.textContent = "";
  }

  function mostrarMensaje(tipo, texto) {
    mensajeSistema.className = `alert alert-${tipo}`;
    mensajeSistema.textContent = texto;
  }

  // Reúne todas las validaciones solicitadas antes de abrir el modal.
  function validarFormulario() {
    let valido = true;

    const nombre = limpiarTexto(campos.nombre.value);
    const apellido = limpiarTexto(campos.apellido.value);
    const fechaNacimiento = campos.fechaNacimiento.value;
    const correo = normalizarCorreo(campos.correo.value);
    const cargo = campos.cargo.value;
    const fechaIngreso = campos.fechaIngreso.value;

    const nombreOk = nombre.length >= 2;
    marcarCampo(campos.nombre, nombreOk, "Ingrese un nombre de al menos 2 caracteres.");
    valido = valido && nombreOk;

    const apellidoOk = apellido.length >= 2;
    marcarCampo(campos.apellido, apellidoOk, "Ingrese un apellido de al menos 2 caracteres.");
    valido = valido && apellidoOk;

    const edadOk = fechaNacimiento !== "" && calcularEdad(fechaNacimiento) >= 18;
    marcarCampo(campos.fechaNacimiento, edadOk, "El trabajador debe tener al menos 18 años.");
    valido = valido && edadOk;

    const correoFormatoOk = correoValido(correo);
    const correoUnicoOk = correoFormatoOk && correoUnico(correo);
    marcarCampo(
      campos.correo,
      correoUnicoOk,
      correoFormatoOk ? "Este correo ya se encuentra registrado." : "Ingrese un correo electrónico válido."
    );
    valido = valido && correoUnicoOk;

    const cargoOk = cargo !== "";
    marcarCampo(campos.cargo, cargoOk, "Seleccione un cargo.");
    valido = valido && cargoOk;

    const ingresoOk = fechaIngreso !== "" && fechaIngresoPermitida(fechaNacimiento, fechaIngreso);
    marcarCampo(campos.fechaIngreso, ingresoOk, "La fecha de ingreso debe ser posterior al cumplimiento de 18 años.");
    valido = valido && ingresoOk;

    return valido;
  }

  function obtenerDatosFormulario() {
    return {
      nombre: limpiarTexto(campos.nombre.value),
      apellido: limpiarTexto(campos.apellido.value),
      fechaNacimiento: campos.fechaNacimiento.value,
      correo: normalizarCorreo(campos.correo.value),
      cargo: campos.cargo.value,
      fechaIngreso: campos.fechaIngreso.value
    };
  }

  function actualizarContador() {
    const total = usuarios.length;
    contadorUsuarios.textContent = total === 1 ? "1 registro" : `${total} registros`;
  }

  function renderizarUsuarios() {
    usuariosGrid.innerHTML = "";
    estadoVacio.style.display = usuarios.length === 0 ? "flex" : "none";
    actualizarContador();

    usuarios.forEach((usuario, indice) => {
      const columna = document.createElement("div");
      columna.className = "col-12 col-md-6 col-xl-4";

      const tarjeta = document.createElement("article");
      tarjeta.className = "card worker-card";

      tarjeta.innerHTML = `
        <div class="card-body">
          <h3 class="worker-name mb-1">${usuario.nombre} ${usuario.apellido}</h3>
          <span class="worker-role">${usuario.cargo}</span>
          <div class="worker-data">
            <span><strong>Correo:</strong> ${usuario.correo}</span>
            <span><strong>Nacimiento:</strong> ${formatearFecha(usuario.fechaNacimiento)}</span>
            <span><strong>Ingreso:</strong> ${formatearFecha(usuario.fechaIngreso)}</span>
          </div>
          <button type="button" class="btn btn-outline-danger btn-sm mt-auto" data-indice="${indice}">Eliminar</button>
        </div>
      `;

      columna.appendChild(tarjeta);
      usuariosGrid.appendChild(columna);
    });
  }

  function mostrarResumenModal(usuario) {
    resumenUsuario.innerHTML = `
      <p><strong>Nombre:</strong> ${usuario.nombre} ${usuario.apellido}</p>
      <p><strong>Cargo:</strong> ${usuario.cargo}</p>
      <p><strong>Correo:</strong> ${usuario.correo}</p>
      <p><strong>Fecha de ingreso:</strong> ${formatearFecha(usuario.fechaIngreso)}</p>
    `;
  }

  function mostrarResumenEliminacion(usuario) {
    resumenEliminacion.innerHTML = `
      <p><strong>Nombre:</strong> ${usuario.nombre} ${usuario.apellido}</p>
      <p><strong>Cargo:</strong> ${usuario.cargo}</p>
      <p><strong>Correo:</strong> ${usuario.correo}</p>
      <p><strong>Fecha de ingreso:</strong> ${formatearFecha(usuario.fechaIngreso)}</p>
    `;
  }

  formUsuario.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!validarFormulario()) {
      mostrarMensaje("danger", "Revise los campos marcados antes de continuar.");
      return;
    }

    usuarioPendiente = obtenerDatosFormulario();
    mostrarResumenModal(usuarioPendiente);
    modalConfirmacion.show();
  });

  // Confirmación final: agrega el usuario al array y actualiza la cuadrícula del DOM.
  btnConfirmarRegistro.addEventListener("click", function () {
    if (!usuarioPendiente) {
      return;
    }

    usuarios.push(usuarioPendiente);
    usuarioPendiente = null;
    renderizarUsuarios();
    formUsuario.reset();
    limpiarValidaciones();
    mostrarMensaje("success", "Trabajador agregado correctamente.");
    modalConfirmacion.hide();
  });

  usuariosGrid.addEventListener("click", function (event) {
    if (!event.target.matches("button[data-indice]")) {
      return;
    }

    const indice = Number(event.target.dataset.indice);
    const usuario = usuarios[indice];

    if (!usuario) {
      return;
    }

    // Antes de eliminar, se muestra un modal con el mismo estilo usado para confirmar registros.
    indiceEliminacionPendiente = indice;
    mostrarResumenEliminacion(usuario);
    modalEliminacion.show();
  });

  // Confirmación final de eliminación: elimina el trabajador seleccionado y actualiza el DOM.
  btnConfirmarEliminacion.addEventListener("click", function () {
    if (indiceEliminacionPendiente === null || !usuarios[indiceEliminacionPendiente]) {
      return;
    }

    usuarios.splice(indiceEliminacionPendiente, 1);
    indiceEliminacionPendiente = null;
    renderizarUsuarios();
    mostrarMensaje("warning", "Trabajador eliminado del listado.");
    modalEliminacion.hide();
  });

  btnLimpiar.addEventListener("click", function () {
    limpiarValidaciones();
  });

  document.querySelectorAll(".navbar .nav-link").forEach((link) => {
    link.addEventListener("click", function () {
      document.querySelectorAll(".navbar .nav-link").forEach((item) => item.classList.remove("active"));
      this.classList.add("active");

      const menu = document.getElementById("menuPrincipal");
      if (menu.classList.contains("show")) {
        bootstrap.Collapse.getOrCreateInstance(menu).hide();
      }
    });
  });

  renderizarUsuarios();
});
