export type Rol = 'cliente' | 'caja';
export type TipoBeneficio = 'puntos' | 'descuento';

export interface Regla {
  id: string;
  nombre: string;
  tipo: TipoBeneficio;
  porcentaje: number;
  montoMinimo: number;
  restricciones: boolean;
  activa: boolean;
}

export interface ResultadoRegla {
  ok: boolean;
  mensaje: string;
  puntos: number;
  descuento: number;
}

export interface CodigoSteamDado {
  codigo: string;
  fecha: string;
}

export interface RegistroCliente {
  titulo: string;
  detalle: string;
  fecha: string;
}

export interface Usuario {
  id: string;
  nombres: string;
  apellidos: string;
  correo: string;
  password: string;
  telefono: string;
  fechaNacimiento: string;
  codigo: string;
  codigoSteam?: string;
  historialSteam?: CodigoSteamDado[];
  rol: Rol;
  puntos: number;
  debeCambiarPassword?: boolean;
}

export interface Movimiento {
  id: string;
  usuarioId: string;
  codigo: string;
  monto: number;
  puntos: number;
  descuento: number;
  reglaId: string;
  reglaNombre: string;
  tipo: TipoBeneficio;
  porcentaje: number;
  cajaId: string;
  cajaNombre: string;
  fecha: string;
}

export interface DemoData {
  reglas: Regla[];
  usuarios: Usuario[];
  movimientos: Movimiento[];
  revision?: number;
}

export interface CuentaNueva {
  nombres: string;
  apellidos: string;
  fechaNacimiento: string;
  correo: string;
  telefono: string;
  password: string;
}

export function dinero(valor: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(valor);
}

export function fechaLocal(iso: string): string {
  return new Date(iso).toLocaleString('es-SV', { dateStyle: 'medium', timeStyle: 'short' });
}

export function nombreCompleto(usuario: Usuario): string {
  return `${usuario.nombres} ${usuario.apellidos}`.trim();
}

export function calcularRegla(regla: Regla, monto: number): ResultadoRegla {
  if (!regla.activa) {
    return { ok: false, mensaje: 'Esa regla no está activa.', puntos: 0, descuento: 0 };
  }
  if (!Number.isFinite(monto) || monto <= 0) {
    return { ok: false, mensaje: 'Escribe el monto de la compra.', puntos: 0, descuento: 0 };
  }
  if (monto < regla.montoMinimo) {
    return { ok: false, mensaje: `Esta regla aplica desde ${dinero(regla.montoMinimo)}.`, puntos: 0, descuento: 0 };
  }
  const beneficio = Math.round((monto * regla.porcentaje) * 100) / 10000;
  if (beneficio <= 0) {
    return { ok: false, mensaje: 'El porcentaje tiene que ser mayor que cero.', puntos: 0, descuento: 0 };
  }
  if (regla.tipo === 'puntos') {
    return { ok: true, mensaje: '', puntos: beneficio, descuento: 0 };
  }
  return { ok: true, mensaje: '', puntos: 0, descuento: beneficio };
}

export function registrosDelCliente(usuario: Usuario, movimientos: Movimiento[]): RegistroCliente[] {
  const codigos = [...(usuario.historialSteam ?? [])];
  if (usuario.codigoSteam && !codigos.some((item) => item.codigo === usuario.codigoSteam)) {
    codigos.push({ codigo: usuario.codigoSteam, fecha: '' });
  }
  const filas: { orden: number; titulo: string; detalle: string; fecha: string }[] = codigos.map((item) => ({
    orden: item.fecha ? Date.parse(item.fecha) : 0,
    titulo: item.codigo,
    detalle: 'Código STEAM',
    fecha: item.fecha ? fechaLocal(item.fecha) : '',
  }));
  for (const movimiento of movimientos) {
    if (movimiento.usuarioId !== usuario.id || movimiento.tipo !== 'descuento' || movimiento.descuento <= 0) {
      continue;
    }
    filas.push({
      orden: Date.parse(movimiento.fecha),
      titulo: movimiento.reglaNombre,
      detalle: `Descuento de ${dinero(movimiento.descuento)} en una compra de ${dinero(movimiento.monto)}`,
      fecha: fechaLocal(movimiento.fecha),
    });
  }
  filas.sort((a, b) => b.orden - a.orden);
  return filas.map(({ titulo, detalle, fecha }) => ({ titulo, detalle, fecha }));
}

export function describirRegla(regla: Regla): string {
  const detalle = regla.tipo === 'puntos'
    ? `Desde ${dinero(regla.montoMinimo)}, el ${regla.porcentaje}% de la compra se vuelve puntos.`
    : `${regla.porcentaje}% de descuento${regla.montoMinimo > 0 ? ` desde ${dinero(regla.montoMinimo)}` : ''}.`;
  return regla.restricciones ? `${detalle} Restricciones aplican.` : detalle;
}
