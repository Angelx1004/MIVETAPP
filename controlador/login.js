// controlador/login.js
// Login basado en Supabase (tablas usuarios / cuenta / roles)
// Guarda la sesión en localStorage bajo la clave "veterinaryUser"

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

const sb = createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);

// Referencias al formulario e inputs
const form =
  document.querySelector('#frmLogin') ||
  document.querySelector('#loginForm');

const inpCorreo =
  document.querySelector('#correo') ||
  document.querySelector('#email');

// El input de contraseña en tu login.html se llama "contrasena"
const inpPass =
  document.querySelector('#contrasena') ||
  document.querySelector('#password');

const btnSubmit = form?.querySelector('button[type="submit"]');

if (!form || !inpCorreo || !inpPass) {
  console.error('[login.js] No se encontraron los elementos del formulario de login.');
}

// Función auxiliar para obtener usuario + cuenta + rol desde Supabase
async function fetchUsuarioPorCorreo(correo) {
  // 1) Buscar usuario por correo
  const { data: usuario, error: errUsuario } = await sb
    .from('usuarios')
    .select('id, nombre, correo, telefono, rol_id')
    .eq('correo', correo)
    .maybeSingle();

  if (errUsuario) {
    console.error('[login] Error consultando usuarios:', errUsuario);
    throw new Error('Error interno al consultar usuarios.');
  }
  if (!usuario) {
    throw new Error('Usuario no encontrado.');
  }

  // 2) Buscar cuenta vinculada
  const { data: cuenta, error: errCuenta } = await sb
    .from('cuenta')
    .select('id, contraseña')
    .eq('usuario_id', usuario.id)
    .maybeSingle();

  if (errCuenta) {
    console.error('[login] Error consultando cuenta:', errCuenta);
    throw new Error('Error interno al consultar cuenta.');
  }
  if (!cuenta) {
    throw new Error('Cuenta no encontrada para este usuario.');
  }

  // 3) Buscar rol
  let rolNombre = 'Sin rol';
  if (usuario.rol_id != null) {
    const { data: rol, error: errRol } = await sb
      .from('roles')
      .select('nombre')
      .eq('id', usuario.rol_id)
      .maybeSingle();

    if (errRol) {
      console.error('[login] Error consultando rol:', errRol);
    } else if (rol) {
      rolNombre = rol.nombre || rolNombre;
    }
  }

  return { usuario, cuenta, rolNombre };
}

// Normaliza rol para que seguridad.js pueda compararlo
function normalizarRol(rol) {
  return (rol || '').toString().trim();
}

// Manejador de submit
form?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const correo = inpCorreo.value.trim();
  const password = inpPass.value.trim();

  if (!correo || !password) {
    alert('Por favor, ingresa tu correo y contraseña.');
    return;
  }

  try {
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Validando...';
    }

    // Consultar datos en Supabase
    const { usuario, cuenta, rolNombre } = await fetchUsuarioPorCorreo(correo);

    // Comparar contraseña en texto plano (para fines académicos)
    if (cuenta.contraseña !== password) {
      alert('Correo o contraseña incorrectos.');
      return;
    }

    // Construir objeto de sesión para seguridad.js
    const userSession = {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      telefono: usuario.telefono,
      rolId: usuario.rol_id,
      rolNombre: normalizarRol(rolNombre)
    };

    // Guardar en localStorage bajo la clave esperada por seguridad.js
    localStorage.setItem('veterinaryUser', JSON.stringify(userSession));

    // Redirigir al panel principal
    window.location.href = 'index.html';

  } catch (err) {
    console.error('[login] Error al iniciar sesión:', err);
    alert(err.message || 'Ocurrió un error al iniciar sesión.');
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Ingresar';
    }
  }
});
