import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject, combineLatest, map } from 'rxjs';
import seed from '../../assets/demo-data.json';
import { CuentaNueva, DemoData, Regla, Usuario, calcularRegla } from './models';

const DATA_KEY = 'kpc-demo-data-v2';
const SESSION_KEY = 'kpc-demo-session';
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

@Injectable({ providedIn: 'root' })
export class DemoStoreService {
  private readonly dataSubject = new BehaviorSubject<DemoData>(this.cargar());
  private readonly sessionSubject = new BehaviorSubject<string | null>(this.leerSesion());

  readonly data$ = this.dataSubject.asObservable();
  readonly usuario$ = combineLatest([this.data$, this.sessionSubject]).pipe(
    map(([data, id]) => data.usuarios.find((usuario) => usuario.id === id) ?? null)
  );

  constructor(private zone: NgZone) {
    const refrescar = () => this.zone.run(() => this.recargar());
    window.addEventListener('storage', (event) => {
      if (event.key === DATA_KEY || event.key === SESSION_KEY) {
        refrescar();
      }
    });
    window.addEventListener('focus', refrescar);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        refrescar();
      }
    });
  }

  recargar(): void {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      try {
        this.dataSubject.next(this.asegurarReglas(JSON.parse(raw) as DemoData));
      } catch {
        localStorage.removeItem(DATA_KEY);
      }
    }
    const sesion = this.leerSesion();
    if (sesion !== this.sessionSubject.value) {
      this.sessionSubject.next(sesion);
    }
  }

  usuarioActual(): Usuario | null {
    const id = this.sessionSubject.value;
    return this.dataSubject.value.usuarios.find((usuario) => usuario.id === id) ?? null;
  }

  entrar(correo: string, password: string): string | null {
    const usuario = this.dataSubject.value.usuarios.find(
      (item) => item.correo.toLowerCase() === correo.trim().toLowerCase() && item.password === password
    );
    if (!usuario) {
      return 'Correo o contraseña incorrectos.';
    }
    this.fijarSesion(usuario.id);
    return null;
  }

  registrar(cuenta: CuentaNueva): { mensaje: string; codigo: string } {
    const data = this.clonar(this.dataSubject.value);
    const correo = cuenta.correo.trim().toLowerCase();
    if (data.usuarios.some((usuario) => usuario.correo.toLowerCase() === correo)) {
      return { mensaje: 'Ese correo ya tiene una cuenta.', codigo: '' };
    }
    const usuario: Usuario = {
      id: crypto.randomUUID(),
      nombres: cuenta.nombres.trim(),
      apellidos: cuenta.apellidos.trim(),
      correo,
      password: cuenta.password,
      telefono: cuenta.telefono.trim(),
      fechaNacimiento: cuenta.fechaNacimiento,
      codigo: this.nuevoCodigo(data.usuarios),
      rol: 'cliente',
      puntos: 0,
      debeCambiarPassword: true,
    };
    data.usuarios.push(usuario);
    const actual = this.usuarioActual();
    this.guardar(data);
    if (!actual || actual.rol !== 'caja') {
      this.fijarSesion(usuario.id);
    }
    return { mensaje: '', codigo: usuario.codigo };
  }

  cambiarPassword(nueva: string): string | null {
    const actual = this.usuarioActual();
    if (!actual || actual.rol !== 'cliente') {
      return 'Inicia sesión para elegir tu contraseña.';
    }
    if (nueva.trim().length < 6) {
      return 'La contraseña lleva al menos 6 caracteres.';
    }
    const data = this.clonar(this.dataSubject.value);
    const usuario = data.usuarios.find((item) => item.id === actual.id);
    if (!usuario) {
      return 'No encontré la cuenta.';
    }
    usuario.password = nueva;
    usuario.debeCambiarPassword = false;
    this.guardar(data);
    return null;
  }

  salir(): void {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    this.sessionSubject.next(null);
  }

  restablecer(): void {
    localStorage.removeItem(DATA_KEY);
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    this.sessionSubject.next(null);
    this.dataSubject.next(this.cargar());
  }

  buscarCliente(codigo: string): Usuario | null {
    const normalizado = this.normalizarCodigo(codigo);
    return this.dataSubject.value.usuarios.find(
      (usuario) => usuario.rol === 'cliente' && usuario.codigo.toLowerCase() === normalizado.toLowerCase()
    ) ?? null;
  }

  cargarCompra(codigo: string, monto: number, reglaId: string): { mensaje: string; puntos?: number; descuento?: number; nombre?: string } {
    const caja = this.usuarioActual();
    if (!caja || caja.rol !== 'caja') {
      return { mensaje: 'Solo la caja puede aplicar una regla.' };
    }
    const data = this.clonar(this.dataSubject.value);
    const regla = data.reglas.find((item) => item.id === reglaId);
    if (!regla) {
      return { mensaje: 'Elige el tipo de beneficio.' };
    }
    const calculo = calcularRegla(regla, monto);
    if (!calculo.ok) {
      return { mensaje: calculo.mensaje };
    }
    const normalizado = this.normalizarCodigo(codigo);
    const cliente = data.usuarios.find(
      (usuario) => usuario.rol === 'cliente' && usuario.codigo.toLowerCase() === normalizado.toLowerCase()
    );
    if (!cliente) {
      return { mensaje: 'No hay un cliente con ese código.' };
    }
    cliente.puntos = Math.round((cliente.puntos + calculo.puntos) * 100) / 100;
    data.movimientos.unshift({
      id: crypto.randomUUID(),
      usuarioId: cliente.id,
      codigo: cliente.codigo,
      monto,
      puntos: calculo.puntos,
      descuento: calculo.descuento,
      reglaId: regla.id,
      reglaNombre: regla.nombre,
      tipo: regla.tipo,
      porcentaje: regla.porcentaje,
      cajaId: caja.id,
      cajaNombre: `${caja.nombres} ${caja.apellidos}`.trim(),
      fecha: new Date().toISOString(),
    });
    this.guardar(data);
    return { mensaje: '', puntos: calculo.puntos, descuento: calculo.descuento, nombre: regla.nombre };
  }

  guardarReglas(reglas: Regla[]): string | null {
    const caja = this.usuarioActual();
    if (!caja || caja.rol !== 'caja') {
      return 'Solo la caja puede cambiar las reglas.';
    }
    for (const regla of reglas) {
      if (!regla.nombre.trim()) {
        return 'Cada regla necesita un nombre.';
      }
      if (!Number.isFinite(Number(regla.porcentaje)) || Number(regla.porcentaje) <= 0) {
        return 'El porcentaje tiene que ser mayor que cero.';
      }
      if (!Number.isFinite(Number(regla.montoMinimo)) || Number(regla.montoMinimo) < 0) {
        return 'El monto mínimo no puede ser negativo.';
      }
    }
    const data = this.clonar(this.dataSubject.value);
    data.reglas = reglas.map((regla) => ({
      ...regla,
      nombre: regla.nombre.trim(),
      porcentaje: Number(regla.porcentaje),
      montoMinimo: Number(regla.montoMinimo),
    }));
    this.guardar(data);
    return null;
  }

  private cargar(): DemoData {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      try {
        return this.asegurarReglas(JSON.parse(raw) as DemoData);
      } catch {
        localStorage.removeItem(DATA_KEY);
      }
    }
    const data = this.asegurarReglas(JSON.parse(JSON.stringify(seed)) as DemoData);
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    return data;
  }

  private guardar(data: DemoData): void {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    this.dataSubject.next(data);
  }

  private leerSesion(): string | null {
    return localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
  }

  private fijarSesion(id: string): void {
    localStorage.setItem(SESSION_KEY, id);
    sessionStorage.removeItem(SESSION_KEY);
    this.sessionSubject.next(id);
  }

  private asegurarReglas(data: DemoData): DemoData {
    if (!Array.isArray(data.reglas) || data.reglas.length === 0) {
      data.reglas = JSON.parse(JSON.stringify((seed as DemoData).reglas)) as DemoData['reglas'];
    }
    let cambio = false;
    for (const regla of data.reglas) {
      if (regla.id === 'stive' || /^stive$/i.test(regla.nombre.trim())) {
        regla.id = 'steam';
        regla.nombre = 'STEAM';
        cambio = true;
      }
    }
    for (const movimiento of data.movimientos ?? []) {
      if (movimiento.reglaId === 'stive' || /^stive$/i.test(movimiento.reglaNombre ?? '')) {
        movimiento.reglaId = 'steam';
        movimiento.reglaNombre = 'STEAM';
        cambio = true;
      }
    }
    if (cambio) {
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
    }
    return data;
  }

  private clonar(data: DemoData): DemoData {
    return JSON.parse(JSON.stringify(data)) as DemoData;
  }

  private nuevoCodigo(usuarios: Usuario[]): string {
    for (let intento = 0; intento < 30; intento++) {
      let codigo = '';
      for (let i = 0; i < 6; i++) {
        codigo += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
      }
      if (!usuarios.some((usuario) => usuario.codigo === codigo)) {
        return codigo;
      }
    }
    return crypto.randomUUID().slice(0, 6).toUpperCase();
  }

  private normalizarCodigo(codigo: string): string {
    return codigo.trim().replace(/^kpc:/i, '');
  }
}
