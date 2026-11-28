import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { Html5Qrcode } from 'html5-qrcode';
import { avisar as mostrarAviso } from '../core/avisar';
import { DemoStoreService } from '../core/demo-store.service';
import { Movimiento, Regla, RegistroCliente, ResultadoRegla, Usuario, calcularRegla, dinero, nombreCompleto, registrosDelCliente } from '../core/models';

@Component({
  selector: 'app-caja',
  templateUrl: './caja.page.html',
  styleUrls: ['./caja.page.scss'],
  standalone: false,
})
export class CajaPage implements OnInit, OnDestroy {
  codigo = '';
  monto: number | null = null;
  reglaId = 'compra-100';
  reglas: Regla[] = [];
  cliente: Usuario | null = null;
  registros: RegistroCliente[] = [];
  error = '';
  aviso = '';
  camara = '';
  camaraActiva = false;
  confirmarReset = false;
  private lector: Html5Qrcode | null = null;
  private leyendo = false;
  private movimientos: Movimiento[] = [];

  readonly dinero = dinero;
  readonly nombreCompleto = nombreCompleto;

  constructor(
    private store: DemoStoreService,
    private router: Router,
    private zone: NgZone,
    private cambios: ChangeDetectorRef,
    private alertas: AlertController,
  ) {}

  ngOnInit(): void {
    this.store.data$.subscribe((data) => {
      this.zone.run(() => {
        this.movimientos = data.movimientos;
        this.reglas = data.reglas.filter((regla) => regla.activa);
        if (!this.reglas.some((regla) => regla.id === this.reglaId) && this.reglas[0]) {
          this.reglaId = this.reglas[0].id;
        }
        this.refrescarRegistros();
        this.cambios.detectChanges();
      });
    });
  }

  async ngOnDestroy(): Promise<void> {
    await this.cerrarCamara();
  }

  ionViewWillLeave(): void {
    void this.cerrarCamara();
  }

  async abrirCamara(): Promise<void> {
    if (this.camaraActiva) {
      await this.cerrarCamara();
      return;
    }
    this.error = '';
    this.camara = '';
    this.leyendo = false;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      this.camara = 'La cámara solo abre en una página segura. Entra por el enlace https o escribe el código.';
      return;
    }

    this.camaraActiva = true;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      });
    } catch (error) {
      const nombre = error instanceof DOMException ? error.name : '';
      const bloqueada = nombre === 'NotAllowedError' || nombre === 'PermissionDeniedError' || nombre === 'SecurityError';
      if (bloqueada) {
        this.camaraActiva = false;
        this.camara = this.mensajeCamara(error);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      } catch (segundo) {
        this.camaraActiva = false;
        this.camara = this.mensajeCamara(segundo);
        return;
      }
    }

    stream.getTracks().forEach((track) => track.stop());
    await new Promise((resolver) => window.setTimeout(resolver, 300));
    if (!this.camaraActiva) {
      return;
    }
    try {
      await this.iniciarLector();
    } catch (error) {
      this.camara = this.mensajeCamara(error);
      await this.cerrarCamara();
    }
  }

  async buscar(): Promise<void> {
    this.error = '';
    this.aviso = '';
    const cliente = this.store.buscarCliente(this.codigo);
    if (!cliente) {
      this.cliente = null;
      this.error = 'No hay un cliente con ese código.';
      return;
    }
    await this.store.asegurarCodigoSteam(cliente.codigo);
    this.zone.run(() => {
      this.cliente = this.store.buscarCliente(cliente.codigo);
      this.refrescarRegistros();
      this.cambios.detectChanges();
    });
  }

  reglaElegida(): Regla | undefined {
    return this.reglas.find((regla) => regla.id === this.reglaId);
  }

  vistaPrevia(): ResultadoRegla | null {
    const regla = this.reglaElegida();
    if (!regla || this.monto === null || this.monto === undefined) {
      return null;
    }
    return calcularRegla(regla, Number(this.monto));
  }

  async confirmar(): Promise<void> {
    const monto = this.leerMonto();
    if (!this.cliente || monto === null) {
      this.error = 'Busca un cliente y escribe el monto.';
      await this.avisar('Falta un dato', this.error);
      return;
    }
    this.monto = monto;
    const resultado = await this.store.cargarCompra(this.cliente.codigo, monto, this.reglaId);
    let titulo = 'Listo';
    let mensaje = '';
    this.zone.run(() => {
      if (resultado.mensaje) {
        this.error = resultado.mensaje;
        this.aviso = '';
        titulo = 'No se aplicó';
        mensaje = resultado.mensaje;
      } else {
        this.error = '';
        this.cliente = this.store.buscarCliente(this.cliente?.codigo ?? '');
        const nombre = this.cliente ? nombreCompleto(this.cliente) : 'el cliente';
        const saldo = this.cliente?.puntos ?? 0;
        if (resultado.puntos) {
          this.aviso = `Se sumaron ${resultado.puntos} puntos a ${nombre}. Nuevo saldo: ${saldo} puntos.`;
        } else {
          this.aviso = `Descuento de ${dinero(resultado.descuento ?? 0)} con ${resultado.nombre}. El saldo sigue en ${saldo} puntos.`;
        }
        mensaje = this.aviso;
        this.monto = null;
        this.refrescarRegistros();
      }
      this.cambios.detectChanges();
    });
    await this.avisar(titulo, mensaje);
  }

  finalizarCliente(): void {
    this.cliente = null;
    this.codigo = '';
    this.monto = null;
    this.error = '';
    this.aviso = '';
    this.registros = [];
    this.leyendo = false;
    const puntos = this.reglas.find((regla) => regla.tipo === 'puntos');
    if (puntos) {
      this.reglaId = puntos.id;
    }
  }

  configuracion(): void {
    this.router.navigateByUrl('/caja/configuracion');
  }

  crearCuenta(): void {
    this.router.navigateByUrl('/create-account');
  }

  salir(): void {
    this.store.salir();
    void this.router.navigateByUrl('/home', { replaceUrl: true });
  }

  instalar(): void {
    this.router.navigateByUrl('/instalar');
  }

  pedirRestablecer(): void {
    this.confirmarReset = true;
  }

  async restablecer(): Promise<void> {
    await this.store.restablecer();
    void this.router.navigateByUrl('/home', { replaceUrl: true });
  }

  private async iniciarLector(): Promise<void> {
    await this.soltarLector();
    this.lector = new Html5Qrcode('kpc-lector', { verbose: false });
    const camaras = await Html5Qrcode.getCameras().catch(() => []);
    const trasera = [...camaras].reverse().find((camara) => /back|rear|environment|trasera|wide/i.test(camara.label));
    const elegida = trasera?.id ?? camaras[camaras.length - 1]?.id ?? camaras[0]?.id;
    const config = {
      fps: 10,
      aspectRatio: 1,
      qrbox: (ancho: number, alto: number) => {
        const lado = Math.max(50, Math.floor(Math.min(ancho, alto) * 0.7));
        return { width: lado, height: lado };
      },
    };
    const alLeer = (texto: string) => this.zone.run(() => this.usarCodigo(texto));
    if (elegida) {
      await this.lector.start(elegida, config, alLeer, () => undefined);
      return;
    }
    await this.lector.start({ facingMode: 'environment' }, config, alLeer, () => undefined);
  }

  private async usarCodigo(texto: string): Promise<void> {
    if (this.leyendo) {
      return;
    }
    const codigo = texto.replace(/^kpc:/i, '').trim();
    if (!codigo) {
      return;
    }
    this.leyendo = true;
    this.codigo = codigo;
    await this.cerrarCamara();
    await this.buscar();
    if (this.cliente) {
      const puntos = this.reglas.find((regla) => regla.tipo === 'puntos');
      if (puntos) {
        this.reglaId = puntos.id;
      }
      const tipo = this.reglaElegida();
      const steam = this.cliente.codigoSteam ? ` Código STEAM: ${this.cliente.codigoSteam}.` : '';
      await this.avisar(
        'Código leído',
        `${nombreCompleto(this.cliente)}. Saldo: ${this.cliente.puntos} puntos.${steam} Tipo: ${tipo ? tipo.nombre : 'ninguno'}. Escribe el monto y pulsa Aplicar.`
      );
      return;
    }
    await this.avisar('Código no encontrado', `Se leyó ${codigo}, pero no hay un cliente con ese código.`);
  }

  private async cerrarCamara(): Promise<void> {
    this.camaraActiva = false;
    await this.soltarLector();
  }

  private leerMonto(): number | null {
    const campo = document.getElementById('monto') as (HTMLElement & { value?: string | number }) | null;
    const nativo = campo?.querySelector('input')?.value;
    const escrito = nativo !== undefined && `${nativo}`.trim() !== '' ? nativo : this.monto;
    if (escrito === null || escrito === undefined || `${escrito}`.trim() === '') {
      return null;
    }
    const numero = Number(escrito);
    return Number.isFinite(numero) ? numero : null;
  }

  private refrescarRegistros(): void {
    if (!this.cliente) {
      this.registros = [];
      return;
    }
    const fresco = this.store.buscarCliente(this.cliente.codigo);
    if (fresco) {
      this.cliente = fresco;
    }
    this.registros = registrosDelCliente(this.cliente, this.movimientos);
  }

  private avisar(titulo: string, mensaje: string): Promise<void> {
    return mostrarAviso(this.zone, this.alertas, titulo, mensaje);
  }

  private async soltarLector(): Promise<void> {
    const lector = this.lector;
    this.lector = null;
    if (!lector) {
      return;
    }
    try {
      if (lector.isScanning) {
        await lector.stop();
      }
    } catch {
      // The camera may already be stopped.
    }
    try {
      lector.clear();
    } catch {
      // The viewfinder element may already be gone.
    }
  }

  private mensajeCamara(error: unknown): string {
    const nombre = error instanceof DOMException ? error.name : '';
    if (!window.isSecureContext || nombre === 'SecurityError') {
      return 'La cámara solo abre en una página segura. Entra por el enlace https o escribe el código.';
    }
    if (nombre === 'NotAllowedError' || nombre === 'PermissionDeniedError') {
      return 'Permite la cámara cuando el navegador lo pida. Si ya la bloqueaste, ábrela en el candado de la dirección y pulsa Abrir cámara otra vez.';
    }
    if (nombre === 'NotFoundError' || nombre === 'DevicesNotFoundError') {
      return 'Este equipo no tiene cámara. Escribe el código del cliente.';
    }
    if (nombre === 'NotReadableError' || nombre === 'TrackStartError' || nombre === 'AbortError') {
      return 'La cámara está ocupada. Ciérrala en otras apps y pulsa Abrir cámara otra vez.';
    }
    return 'No se pudo abrir la cámara. Pulsa Abrir cámara otra vez o escribe el código.';
  }
}
