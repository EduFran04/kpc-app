import { getStore } from '@netlify/blobs';
import semilla from '../../src/assets/demo-data.json' with { type: 'json' };

function inicial() {
  return {
    reglas: semilla.reglas,
    usuarios: semilla.usuarios,
    movimientos: semilla.movimientos,
    revision: 1,
  };
}

function responder(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default async (req) => {
  const store = getStore({ name: 'kpc-datos', consistency: 'strong' });

  if (req.method === 'GET') {
    let data = await store.get('estado', { type: 'json' });
    if (!data) {
      data = inicial();
      await store.setJSON('estado', data);
    }
    return responder(data);
  }

  if (req.method === 'DELETE') {
    const data = inicial();
    await store.setJSON('estado', data);
    return responder(data);
  }

  if (req.method === 'PUT') {
    const body = await req.json();
    const actual = (await store.get('estado', { type: 'json' })) ?? inicial();
    if (Number(body.baseRevision) !== Number(actual.revision)) {
      return responder(actual, 409);
    }
    const datos = body.datos;
    if (!datos || !Array.isArray(datos.usuarios) || !Array.isArray(datos.reglas) || !Array.isArray(datos.movimientos)) {
      return responder({ mensaje: 'Datos incompletos.' }, 400);
    }
    const siguiente = {
      reglas: datos.reglas,
      usuarios: datos.usuarios,
      movimientos: datos.movimientos,
      revision: Number(actual.revision) + 1,
    };
    await store.setJSON('estado', siguiente);
    return responder(siguiente);
  }

  return responder({ mensaje: 'Método no permitido.' }, 405);
};
