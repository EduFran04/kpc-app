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
  private modoServidor = false;
  private revisionLocal = 0;
  private pidiendo = false;
  private readonly listo: Promise<void>;

  readonly data$ = this.dataSubject.asObservable();
  readonly usuario$ = combineLatest([this.data$, this.sessionSubject]).pipe(
    map(([data, id]) => data.usuarios.find((usuario) => usuario.id === id) ?? null)
  );

  constructor(private zone: NgZone) {
    const refrescar = () => this.zone.run(() => void this.recargar());
    window.addEventListener('storage', (event) => {
      if (event.key === SESSION_KEY) {
        refrescar();
      }
    });
    window.addEventListener('focus', refrescar);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        refrescar();
      }
    });
    this.listo = this.recargar();
    window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refrescar();
      }
    }, 2000);
  }

  async recargar(): Promise<void> {
    if (this.pidiendo) {
      return;
    }
    this.pidiendo = true;
    try {
      const remoto = await this.traerServidor();
      if (remoto) {
        this.publicar(remoto);
      }
    } finally {
      this.pidiendo = false;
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

  leerDatos(): DemoData {
    return this.dataSubject.value;
  }

  async entrar(correo: string, password: string): Promise<string | null> {
    await this.listo;
    const usuario = this.dataSubject.value.usuarios.find(
      (item) => item.correo.toLowerCase() === correo.trim().toLowerCase() && item.password === password
    );
    if (!usuario) {
      return 'Correo o contraseña incorrectos.';
    }
    this.fijarSesion(usuario.id);
    return null;
  }

  async registrar(cuenta: CuentaNueva): Promise<{ mensaje: string; codigo: string; codigoSteam: string }> {
    const correo = cuenta.correo.trim().toLowerCase();
    let codigo = '';
    let codigoSteam = '';
    let mensaje = '';
    const fallo = await this.cambiar((data) => {
      if (data.usuarios.some((usuario) => usuario.correo.toLowerCase() === correo)) {
        mensaje = 'Ese correo ya tiene una cuenta.';
        return mensaje;
      }
      const codigoCliente = this.nuevoCodigo(data.usuarios);
      const codigoNuevo = this.nuevoCodigoSteam(data.usuarios, codigoCliente);
      const usuario: Usuario = {
        id: crypto.randomUUID(),
        nombres: cuenta.nombres.trim(),
        apellidos: cuenta.apellidos.trim(),
        correo,
        password: cuenta.password,
        telefono: cuenta.telefono.trim(),
        fechaNacimiento: cuenta.fechaNacimiento,
        codigo: codigoCliente,
        codigoSteam: codigoNuevo,
        historialSteam: [{ codigo: codigoNuevo, fecha: new Date().toISOString() }],
        rol: 'cliente',
        puntos: 0,
        debeCambiarPassword: true,
      };
      codigo = usuario.codigo;
      codigoSteam = usuario.codigoSteam ?? '';
      data.usuarios.push(usuario);
      return null;
    });
    if (mensaje) {
      return { mensaje, codigo: '', codigoSteam: '' };
    }
    if (fallo) {
      return { mensaje: fallo, codigo: '', codigoSteam: '' };
    }
    const actual = this.usuarioActual();
    if (!actual || actual.rol !== 'caja') {
      const creado = this.dataSubject.value.usuarios.find((usuario) => usuario.codigo === codigo);
      if (creado) {
        this.fijarSesion(creado.id);
      }
    }
    return { mensaje: '', codigo, codigoSteam };
  }

  async asegurarCodigoSteam(codigo: string): Promise<string> {
    const existente = this.buscarCliente(codigo);
    if (!existente) {
      return '';
    }
    const yaEsta = (existente.historialSteam ?? []).some((item) => item.codigo === existente.codigoSteam);
    if (existente.codigoSteam && yaEsta) {
      return existente.codigoSteam;
    }
    let asignado = existente.codigoSteam ?? '';
    const fallo = await this.cambiar((data) => {
      const normalizado = this.normalizarCodigo(codigo);
      const cliente = data.usuarios.find(
        (usuario) => usuario.rol === 'cliente' && usuario.codigo.toLowerCase() === normalizado.toLowerCase()
      );
      if (!cliente) {
        return 'No hay un cliente con ese código.';
      }
      if (!cliente.codigoSteam) {
        cliente.codigoSteam = this.nuevoCodigoSteam(data.usuarios);
      }
      if (!cliente.historialSteam) {
        cliente.historialSteam = [];
      }
      if (!cliente.historialSteam.some((item) => item.codigo === cliente.codigoSteam)) {
        cliente.historialSteam.unshift({ codigo: cliente.codigoSteam ?? '', fecha: new Date().toISOString() });
      }
      asignado = cliente.codigoSteam ?? '';
      return null;
    });
    return fallo ? (existente.codigoSteam ?? '') : asignado;
  }

  async cambiarPassword(nueva: string): Promise<string | null> {
    const actual = this.usuarioActual();
    if (!actual || actual.rol !== 'cliente') {
      return 'Inicia sesión para elegir tu contraseña.';
    }
    if (nueva.trim().length < 6) {
      return 'La contraseña lleva al menos 6 caracteres.';
    }
    return this.cambiar((data) => {
      const usuario = data.usuarios.find((item) => item.id === actual.id);
      if (!usuario) {
        return 'No encontré la cuenta.';
      }
      usuario.password = nueva;
      usuario.debeCambiarPassword = false;
      return null;
    });
  }

  salir(): void {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    this.sessionSubject.next(null);
  }

  async restablecer(): Promise<void> {
    await this.listo;
    if (this.modoServidor) {
      const respuesta = await fetch('/api/datos', { method: 'DELETE' });
      if (respuesta.ok) {
        this.publicar((await respuesta.json()) as DemoData);
      }
    } else {
      localStorage.removeItem(DATA_KEY);
      this.publicar(this.cargar());
    }
    this.salir();
  }

  buscarCliente(codigo: string): Usuario | null {
    const normalizado = this.normalizarCodigo(codigo);
    return this.dataSubject.value.usuarios.find(
      (usuario) => usuario.rol === 'cliente' && usuario.codigo.toLowerCase() === normalizado.toLowerCase()
    ) ?? null;
  }

  async cargarCompra(codigo: string, monto: number, reglaId: string): Promise<{ mensaje: string; puntos?: number; descuento?: number; nombre?: string }> {
    const caja = this.usuarioActual();
    if (!caja || caja.rol !== 'caja') {
      return { mensaje: 'Solo la caja puede aplicar una regla.' };
    }
    const salida: { valor: { mensaje: string; puntos?: number; descuento?: number; nombre?: string } | null } = { valor: null };
    const fallo = await this.cambiar((data) => {
      const regla = data.reglas.find((item) => item.id === reglaId);
      if (!regla) {
        salida.valor = { mensaje: 'Elige el tipo de beneficio.' };
        return salida.valor.mensaje;
      }
      const calculo = calcularRegla(regla, monto);
      if (!calculo.ok) {
        salida.valor = { mensaje: calculo.mensaje };
        return calculo.mensaje;
      }
      const normalizado = this.normalizarCodigo(codigo);
      const cliente = data.usuarios.find(
        (usuario) => usuario.rol === 'cliente' && usuario.codigo.toLowerCase() === normalizado.toLowerCase()
      );
      if (!cliente) {
        salida.valor = { mensaje: 'No hay un cliente con ese código.' };
        return salida.valor.mensaje;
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
      salida.valor = { mensaje: '', puntos: calculo.puntos, descuento: calculo.descuento, nombre: regla.nombre };
      return null;
    });
    if (salida.valor?.mensaje) {
      return salida.valor;
    }
    if (fallo) {
      return { mensaje: fallo };
    }
    return salida.valor ?? { mensaje: 'No se pudo enviar al archivo compartido. Intenta otra vez.' };
  }

  async guardarReglas(reglas: Regla[]): Promise<string | null> {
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
    return this.cambiar((data) => {
      data.reglas = reglas.map((regla) => ({
        ...regla,
        nombre: regla.nombre.trim(),
        porcentaje: Number(regla.porcentaje),
        montoMinimo: Number(regla.montoMinimo),
      }));
      return null;
    });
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

  private async cambiar(aplicar: (data: DemoData) => string | null): Promise<string | null> {
    await this.listo;
    for (let intento = 0; intento < 3; intento++) {
      const remoto = this.modoServidor ? await this.traerServidor() : null;
      const data = this.clonar(remoto ?? this.dataSubject.value);
      const error = aplicar(data);
      if (error) {
        return error;
      }
      if (!this.modoServidor) {
        this.publicar(data);
        return null;
      }
      const guardado = await this.enviarServidor(data, remoto?.revision ?? 0);
      if (guardado === 'conflicto') {
        continue;
      }
      if (!guardado) {
        return 'No se pudo enviar al archivo compartido. Intenta otra vez.';
      }
      this.publicar(guardado);
      return null;
    }
    return 'Otro teléfono guardó al mismo tiempo. Intenta otra vez.';
  }

  private async traerServidor(): Promise<DemoData | null> {
    try {
      const respuesta = await fetch('/api/datos', { cache: 'no-store' });
      if (!respuesta.ok) {
        return null;
      }
      const data = (await respuesta.json()) as DemoData;
      if (!Array.isArray(data.usuarios) || !Array.isArray(data.reglas) || !Array.isArray(data.movimientos)) {
        return null;
      }
      this.modoServidor = true;
      return data;
    } catch {
      return null;
    }
  }

  private async enviarServidor(datos: DemoData, baseRevision: number): Promise<DemoData | 'conflicto' | null> {
    try {
      const respuesta = await fetch('/api/datos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baseRevision,
          datos: {
            reglas: datos.reglas,
            usuarios: datos.usuarios,
            movimientos: datos.movimientos,
          },
        }),
      });
      if (respuesta.status === 409) {
        return 'conflicto';
      }
      if (!respuesta.ok) {
        return null;
      }
      const data = (await respuesta.json()) as DemoData;
      return Array.isArray(data.usuarios) ? data : null;
    } catch {
      return null;
    }
  }

  private publicar(data: DemoData): void {
    const revision = data.revision ?? 0;
    if (revision < this.revisionLocal) {
      return;
    }
    this.revisionLocal = revision;
    const listo = this.asegurarReglas(data);
    localStorage.setItem(DATA_KEY, JSON.stringify(listo));
    this.dataSubject.next(listo);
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
    return this.codigoLibre(usuarios, '');
  }

  private nuevoCodigoSteam(usuarios: Usuario[], reservado = ''): string {
    return `STM-${this.codigoLibre(usuarios, 'STM-', reservado)}`;
  }

  private codigoLibre(usuarios: Usuario[], prefijo: string, reservado = ''): string {
    for (let intento = 0; intento < 30; intento++) {
      let cuerpo = '';
      for (let i = 0; i < 6; i++) {
        cuerpo += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
      }
      const codigo = `${prefijo}${cuerpo}`;
      const ocupado = cuerpo === reservado || usuarios.some((usuario) => usuario.codigo === codigo || usuario.codigoSteam === codigo || usuario.codigo === cuerpo);
      if (!ocupado) {
        return cuerpo;
      }
    }
    return crypto.randomUUID().slice(0, 6).toUpperCase();
  }

  private normalizarCodigo(codigo: string): string {
    return codigo.trim().replace(/^kpc:/i, '');
  }
}
